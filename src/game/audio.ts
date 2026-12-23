import type { ItemKind, LevelConfig } from './levels';

type RoomId = LevelConfig['id'];

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private volume = 0.8;
  private ambienceEnabled = true;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private musicStep = 0;

  private lastStepTime = 0;
  private stepToggle = false;
  private lastBumpTime = 0;
  private comboCount = 0;
  private lastPickupTime = 0;

  private activeRoom: RoomId = 'bedroom';
  private ambienceTimer: number | null = null;
  private ambiencePlaying = false;
  private windSource: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;

  setConfig(muted: boolean, volume: number, ambienceEnabled: boolean, musicEnabled = true) {
    this.muted = muted;
    this.volume = Math.max(0, Math.min(1, volume));
    const prevAmb = this.ambienceEnabled;
    const prevMusic = this.musicEnabled;
    this.ambienceEnabled = ambienceEnabled;
    this.musicEnabled = musicEnabled;

    if (this.masterGain && this.ctx) {
      const target = this.muted ? 0 : this.volume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
    }

    if (this.muted || !this.ambienceEnabled) {
      this.stopAmbienceLoops();
    } else if ((!prevAmb || !this.ambiencePlaying) && this.ctx && this.ctx.state === 'running') {
      this.startAmbienceForRoom(this.activeRoom);
    }

    if (this.muted || !this.musicEnabled) {
      this.stopMusicLoop();
    } else if ((!prevMusic || this.musicTimer === null) && this.ctx && this.ctx.state === 'running') {
      this.startMusicLoop();
    }
  }

  unlock() {
    this.ensureContext();
  }

  setRoom(room: RoomId, active: boolean) {
    const changed = room !== this.activeRoom;
    this.activeRoom = room;
    if (!active || this.muted || !this.ambienceEnabled) {
      this.stopAmbienceLoops();
      return;
    }
    if ((changed || !this.ambiencePlaying) && this.ctx && this.ctx.state === 'running') {
      this.startAmbienceForRoom(room);
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.005, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.18, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime);

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Shared 2-second white noise buffer for footsteps, paper, fabric, grass, and breeze
      const sampleRate = this.ctx.sampleRate;
      const len = sampleRate * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, len, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          if (!this.muted && this.ambienceEnabled && !this.ambiencePlaying) {
            this.startAmbienceForRoom(this.activeRoom);
          }
          if (!this.muted && this.musicEnabled && this.musicTimer === null) {
            this.startMusicLoop();
          }
        })
        .catch(() => {});
    }
    return this.ctx;
  }

  private getOutput(): AudioNode | null {
    return this.compressor ?? this.masterGain ?? this.ctx?.destination ?? null;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
  ) {
    const ctx = this.ensureContext();
    const out = this.getOutput();
    if (!ctx || !out) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(35, endFreq), t0 + duration);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t0);
    osc.stop(t0 + duration + 0.03);
  }

  private playNoise(
    duration: number,
    filterType: BiquadFilterType,
    freq: number,
    q: number,
    volume: number,
    delay = 0,
    endFreq?: number,
  ) {
    const ctx = this.ensureContext();
    const out = this.getOutput();
    if (!ctx || !out || !this.noiseBuffer) return;

    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, t0);
    if (endFreq && endFreq !== freq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), t0 + duration);
    }
    filter.Q.setValueAtTime(q, t0);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    const offset = Math.random() * 1.4;
    src.start(t0, offset, duration + 0.04);
    src.stop(t0 + duration + 0.05);
  }

  private stopAmbienceLoops() {
    this.ambiencePlaying = false;
    if (this.ambienceTimer !== null) {
      window.clearTimeout(this.ambienceTimer);
      this.ambienceTimer = null;
    }
    if (this.windSource) {
      try {
        this.windSource.stop();
      } catch {
        // already stopped
      }
      this.windSource.disconnect();
      this.windSource = null;
    }
    if (this.windGain) {
      this.windGain.disconnect();
      this.windGain = null;
    }
  }

  private startAmbienceForRoom(room: RoomId) {
    this.stopAmbienceLoops();
    if (this.muted || !this.ambienceEnabled || !this.ctx || this.ctx.state !== 'running') return;

    const out = this.getOutput();
    if (!out) return;
    this.ambiencePlaying = true;

    // Subtle continuous texture bed for outdoor garden / rooftop / laundry / kitchen / garage
    if (
      this.noiseBuffer &&
      (room === 'garden' ||
        room === 'rooftop' ||
        room === 'laundry' ||
        room === 'kitchen' ||
        room === 'garage' ||
        room === 'storage')
    ) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      if (room === 'garden' || room === 'rooftop') {
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(room === 'rooftop' ? 420 : 520, this.ctx.currentTime);
        filter.Q.setValueAtTime(0.6, this.ctx.currentTime);
        gain.gain.setValueAtTime(0.014, this.ctx.currentTime);
      } else if (room === 'laundry') {
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(160, this.ctx.currentTime);
        filter.Q.setValueAtTime(1.8, this.ctx.currentTime);
        gain.gain.setValueAtTime(0.018, this.ctx.currentTime);
      } else if (room === 'garage' || room === 'storage') {
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(room === 'storage' ? 190 : 240, this.ctx.currentTime);
        filter.Q.setValueAtTime(0.9, this.ctx.currentTime);
        gain.gain.setValueAtTime(0.012, this.ctx.currentTime);
      } else {
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(950, this.ctx.currentTime);
        filter.Q.setValueAtTime(1.2, this.ctx.currentTime);
        gain.gain.setValueAtTime(0.01, this.ctx.currentTime);
      }

      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start();
      this.windSource = src;
      this.windGain = gain;
    }

    const scheduleDetail = () => {
      if (!this.ambiencePlaying || this.muted || !this.ambienceEnabled) return;
      if (this.activeRoom === 'garden' || this.activeRoom === 'rooftop') {
        const base = 1850 + Math.random() * 600;
        this.playTone(base, base * 1.28, 0.08, 'sine', 0.018, 0);
        this.playTone(base * 1.18, base * 0.92, 0.09, 'sine', 0.014, 0.11);
        if (Math.random() > 0.45) {
          this.playTone(base * 1.32, base * 1.55, 0.075, 'sine', 0.014, 0.25);
        }
        this.ambienceTimer = window.setTimeout(scheduleDetail, 2600 + Math.random() * 3400);
      } else if (
        this.activeRoom === 'bedroom' ||
        this.activeRoom === 'living' ||
        this.activeRoom === 'dining' ||
        this.activeRoom === 'playroom'
      ) {
        const tickFreq = Math.random() > 0.5 ? 1120 : 940;
        this.playTone(tickFreq, tickFreq * 0.65, 0.024, 'triangle', 0.011, 0);
        this.ambienceTimer = window.setTimeout(scheduleDetail, 1250);
      } else if (this.activeRoom === 'kitchen') {
        const popF = 420 + Math.random() * 240;
        this.playTone(popF, popF * 1.7, 0.05, 'sine', 0.012, 0);
        this.ambienceTimer = window.setTimeout(scheduleDetail, 1100 + Math.random() * 1400);
      } else if (this.activeRoom === 'laundry') {
        this.playNoise(0.28, 'bandpass', 260, 0.8, 0.015, 0, 140);
        this.ambienceTimer = window.setTimeout(scheduleDetail, 1550);
      } else if (this.activeRoom === 'bathroom') {
        // Gentle water drop plink
        const dropF = 1150 + Math.random() * 420;
        this.playTone(dropF, dropF * 1.85, 0.07, 'sine', 0.015, 0);
        this.ambienceTimer = window.setTimeout(scheduleDetail, 1800 + Math.random() * 2200);
      } else if (this.activeRoom === 'garage' || this.activeRoom === 'storage') {
        // Occasional soft metallic workshop / creaking storage clink
        this.playTone(this.activeRoom === 'storage' ? 320 + Math.random() * 140 : 640 + Math.random() * 220, 260, 0.055, 'triangle', 0.01, 0);
        this.ambienceTimer = window.setTimeout(scheduleDetail, 2600 + Math.random() * 2400);
      } else if (this.activeRoom === 'partsRace') {
        // Subtle energetic race clock tick
        this.playTone(1040, 920, 0.025, 'sine', 0.009, 0);
        this.ambienceTimer = window.setTimeout(scheduleDetail, 950);
      }
    };

    this.ambienceTimer = window.setTimeout(scheduleDetail, 700);
  }

  // Distinct surface footsteps per room + Zain (heavier) vs Yasser (lighter)
  playStep(room: RoomId, isZain: boolean, speedLevel = 0, onStone = false) {
    const now = performance.now();
    const minInterval = Math.max(175, 255 - speedLevel * 18);
    if (now - this.lastStepTime < minInterval) return;
    this.lastStepTime = now;

    this.stepToggle = !this.stepToggle;
    const footMult = this.stepToggle ? 1.0 : 1.07;
    const charMult = isZain ? 0.94 : 1.12;
    const pitch = footMult * charMult * (0.97 + Math.random() * 0.06);

    if (room === 'garden') {
      if (onStone) {
        // Crisp cobblestone tap
        this.playTone(230 * pitch, 110 * pitch, 0.055, 'triangle', 0.048);
        this.playNoise(0.04, 'bandpass', 1400 * pitch, 1.8, 0.032);
      } else {
        // Soft grass rustle & earth thump
        this.playNoise(0.085, 'bandpass', 1100 * pitch, 0.9, 0.045, 0, 620);
        this.playTone(105 * pitch, 58, 0.045, 'sine', 0.025);
      }
      return;
    }

    if (room === 'laundry' || room === 'kitchen' || room === 'bathroom') {
      // Bright ceramic tile click-clack (soft splash undertone in bathroom)
      this.playTone((room === 'bathroom' ? 350 : 300) * pitch, 130 * pitch, 0.05, 'triangle', 0.042);
      this.playNoise(0.042, 'highpass', 1750 * pitch, 0.8, 0.03);
      return;
    }

    if (room === 'garage' || room === 'storage') {
      // Crisp concrete / dusty plank scuff
      this.playTone((room === 'storage' ? 140 : 185) * pitch, 72 * pitch, 0.055, 'triangle', 0.045);
      this.playNoise(0.055, 'bandpass', 960 * pitch, 1.3, 0.035);
      return;
    }

    // Bedroom & Living room warm hardwood plank tap
    this.playTone(150 * pitch, 68 * pitch, 0.065, 'sine', 0.055);
    this.playTone(255 * pitch, 140 * pitch, 0.032, 'triangle', 0.028);
    this.playNoise(0.035, 'bandpass', 720 * pitch, 1.4, 0.018);
  }

  // Soft hint twinkle when walking into pickup range of a valid item
  playNearItem(isZain: boolean) {
    const f = isZain ? 880 : 987.77;
    this.playTone(f, f * 1.12, 0.09, 'sine', 0.036, 0);
    this.playTone(f * 1.5, f * 1.5, 0.12, 'sine', 0.022, 0.04);
  }

  // Soft thud when brothers bump shoulders gently
  playBump() {
    const now = performance.now();
    if (now - this.lastBumpTime < 520) return;
    this.lastBumpTime = now;
    this.playTone(125, 62, 0.08, 'sine', 0.045);
  }

  // Material-specific foley + ascending pentatonic pickup chime!
  playPickup(isZain: boolean, kind: ItemKind) {
    const now = performance.now();
    if (now - this.lastPickupTime < 5500) {
      this.comboCount = Math.min(PENTATONIC.length - 1, this.comboCount + 1);
    } else {
      this.comboCount = 0;
    }
    this.lastPickupTime = now;

    // 1. Item-specific foley layer
    switch (kind) {
      case 'pillow':
      case 'cushion':
      case 'towel':
      case 'socks':
      case 'shirt':
        // Soft fluffy fabric swoosh
        this.playNoise(0.14, 'bandpass', 620, 0.7, 0.075, 0, 1150);
        break;
      case 'paper':
      case 'book':
        // Crisp page snap / book thump
        this.playNoise(0.1, 'highpass', 1800, 0.8, 0.065, 0, 2900);
        this.playTone(185, 115, 0.06, 'triangle', 0.05);
        break;
      case 'pot':
      case 'pan':
      case 'wateringCan':
      case 'bucket':
        // Bright metallic kitchen/garden clink
        this.playTone(980, 1020, 0.2, 'sine', 0.07, 0);
        this.playTone(1490, 1460, 0.16, 'triangle', 0.045, 0.01);
        break;
      case 'mug':
      case 'vase':
        // Delicate ceramic clink
        this.playTone(1280, 1340, 0.12, 'sine', 0.065, 0);
        this.playTone(1920, 1900, 0.1, 'sine', 0.032, 0.015);
        break;
      case 'spoon':
      case 'chair':
      case 'box':
      case 'basket':
        // Warm wooden knock
        this.playTone(320, 210, 0.07, 'triangle', 0.075, 0);
        this.playTone(540, 420, 0.05, 'sine', 0.045, 0.02);
        break;
      case 'leafBag':
        // Leafy bag crunch
        this.playNoise(0.18, 'bandpass', 1350, 0.8, 0.085, 0, 760);
        break;
      case 'toy':
      case 'remote':
      case 'chip':
      case 'walkie':
      case 'battery':
        // Playful toy / gadget beep-pop
        this.playTone(460, 740, 0.07, 'square', 0.028, 0);
        this.playTone(690, 920, 0.08, 'triangle', 0.05, 0.045);
        break;
      case 'gear':
      case 'bolt':
      case 'key':
      case 'compass':
      case 'flashlight':
        // Crisp metallic part clink
        this.playTone(1120, 1280, 0.14, 'triangle', 0.075, 0);
        this.playTone(1680, 1520, 0.12, 'sine', 0.05, 0.03);
        break;
      case 'rubberDuck':
        // Cute squeaky duck!
        this.playTone(760, 1280, 0.09, 'sine', 0.09, 0);
        this.playTone(1120, 820, 0.08, 'sine', 0.07, 0.08);
        break;
      case 'shampoo':
      case 'soap':
      case 'sponge':
      case 'toothbrushCup':
        // Clean bubbly plop
        this.playTone(540, 960, 0.09, 'sine', 0.07, 0);
        this.playNoise(0.08, 'bandpass', 1400, 1.1, 0.04, 0.02, 2400);
        break;
      case 'wrench':
      case 'toolbox':
      case 'oilCan':
        // Solid metallic garage clank
        this.playTone(840, 620, 0.14, 'triangle', 0.08, 0);
        this.playTone(1540, 1480, 0.11, 'sine', 0.045, 0.01);
        break;
      case 'helmet':
      case 'cone':
      case 'hose':
        // Hollow plastic / rubber tap
        this.playTone(280, 175, 0.09, 'triangle', 0.075, 0);
        this.playNoise(0.07, 'bandpass', 920, 1.1, 0.045);
        break;
    }

    // 2. Joyful harmonic pickup chime with combo ascent
    const base = PENTATONIC[this.comboCount] * (isZain ? 1.0 : 1.06);
    this.playTone(base, base * 1.12, 0.12, 'triangle', 0.115, 0.02);
    this.playTone(base * 1.5, base * 1.5, 0.2, 'sine', 0.095, 0.075);
    this.playTone(base * 2.0, base * 2.0, 0.22, 'sine', 0.045, 0.115);
  }

  playWrongItem() {
    // Playful cartoon "uh-uh!" double boop
    this.playTone(255, 190, 0.11, 'triangle', 0.085, 0);
    this.playTone(215, 145, 0.16, 'sawtooth', 0.032, 0.095);
  }

  playSwitchBrother(isZain: boolean) {
    // Crisp air whoosh + brother pitch tag
    this.playNoise(0.09, 'bandpass', isZain ? 500 : 880, 1.2, 0.045, 0, isZain ? 950 : 520);
    if (isZain) {
      this.playTone(330, 440, 0.09, 'triangle', 0.08, 0.01);
      this.playTone(494, 494, 0.11, 'sine', 0.045, 0.055);
    } else {
      this.playTone(440, 587.33, 0.09, 'triangle', 0.08, 0.01);
      this.playTone(659.25, 659.25, 0.11, 'sine', 0.045, 0.055);
    }
  }

  playBrotherReward() {
    // Shimmering coin cascade arpeggio
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this.playTone(n, n, 0.22, 'triangle', 0.1, i * 0.065);
      this.playTone(n * 2, n * 2, 0.16, 'sine', 0.038, i * 0.065 + 0.02);
    });
  }

  playLevelComplete(stars = 3) {
    const notes = [523.25, 659.25, 783.99, 659.25, 1046.5];
    const delays = [0, 0.09, 0.18, 0.28, 0.37];
    const durs = [0.14, 0.14, 0.16, 0.13, 0.48];
    notes.forEach((n, i) => {
      this.playTone(n, n, durs[i], 'triangle', 0.12, delays[i]);
    });
    // Add star sparkles matching earned rating!
    for (let s = 0; s < stars; s++) {
      const f = 1046.5 * (1 + s * 0.25);
      this.playTone(f, f * 1.05, 0.32, 'sine', 0.065, 0.56 + s * 0.14);
    }
  }

  playGameComplete() {
    const melody = [523.25, 659.25, 783.99, 1046.5, 880, 1046.5, 1318.5];
    const times = [0, 0.1, 0.2, 0.32, 0.46, 0.58, 0.72];
    const durs = [0.16, 0.16, 0.18, 0.2, 0.18, 0.22, 0.65];
    melody.forEach((n, i) => {
      this.playTone(n, n, durs[i], 'triangle', 0.12, times[i]);
      if (i >= 3) this.playTone(n * 0.5, n * 0.5, durs[i], 'sine', 0.055, times[i]);
    });
  }

  playStartGame() {
    // Cozy warm home doorbell chime
    this.playTone(659.25, 659.25, 0.28, 'sine', 0.1, 0);
    this.playTone(523.25, 523.25, 0.36, 'sine', 0.1, 0.16);
    this.playTone(783.99, 783.99, 0.34, 'triangle', 0.055, 0.18);
  }

  playPauseToggle(paused: boolean) {
    if (paused) {
      this.playTone(460, 320, 0.11, 'sine', 0.07);
    } else {
      this.playTone(320, 480, 0.11, 'sine', 0.07);
    }
  }

  playRoomPreview() {
    this.playTone(390, 470, 0.065, 'triangle', 0.055);
  }

  playPurchase() {
    // Bright coin sparkle ka-ching
    this.playTone(987.77, 987.77, 0.09, 'sine', 0.1, 0);
    this.playTone(1318.5, 1318.5, 0.28, 'triangle', 0.12, 0.065);
    this.playTone(1975.5, 1975.5, 0.2, 'sine', 0.045, 0.09);
  }

  playClick() {
    this.playTone(520, 620, 0.05, 'sine', 0.05);
  }

  playDropOff(isZain: boolean) {
    // Satisfying bank drop thump + sparkling chime
    const f = isZain ? 587.33 : 659.25;
    this.playTone(220, 140, 0.08, 'triangle', 0.085, 0);
    this.playTone(f, f * 1.15, 0.14, 'triangle', 0.11, 0.03);
    this.playTone(f * 1.5, f * 1.5, 0.24, 'sine', 0.09, 0.09);
    this.playTone(f * 2.0, f * 2.0, 0.2, 'sine', 0.05, 0.15);
  }

  playSweep(hasVacuum: boolean) {
    if (hasVacuum) {
      this.playNoise(0.22, 'bandpass', 720, 1.1, 0.085, 0, 1550);
      this.playTone(320, 640, 0.16, 'sine', 0.05, 0.02);
    } else {
      this.playNoise(0.18, 'bandpass', 1100, 0.9, 0.07, 0, 560);
      this.playTone(520, 780, 0.12, 'triangle', 0.06, 0.08);
    }
    this.playTone(1046.5, 1318.5, 0.16, 'sine', 0.06, 0.14);
  }

  playMessSpawn() {
    this.playTone(380, 680, 0.1, 'triangle', 0.07, 0);
    this.playTone(720, 480, 0.14, 'sine', 0.065, 0.09);
  }

  private stopMusicLoop() {
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private startMusicLoop() {
    this.stopMusicLoop();
    if (this.muted || !this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
    // Cozy storybook music box pattern (C major pentatonic)
    const melody = [
      523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 880.0, 783.99,
      659.25, 523.25, 587.33, 493.88, 523.25, 0, 783.99, 0,
    ];
    const tick = () => {
      if (this.muted || !this.musicEnabled || !this.ctx) {
        this.musicTimer = null;
        return;
      }
      const note = melody[this.musicStep % melody.length];
      if (note > 0) {
        this.playTone(note, note, 0.42, 'sine', 0.022, 0);
        if (this.musicStep % 4 === 0) {
          this.playTone(note * 0.5, note * 0.5, 0.58, 'triangle', 0.015, 0);
        }
      }
      this.musicStep++;
      this.musicTimer = window.setTimeout(tick, 440);
    };
    this.musicTimer = window.setTimeout(tick, 600);
  }

  playMeow() {
    this.playTone(620, 940, 0.14, 'sine', 0.065, 0);
    this.playTone(940, 560, 0.22, 'triangle', 0.055, 0.11);
  }

  playDash() {
    this.playNoise(0.16, 'bandpass', 780, 0.8, 0.075, 0, 1850);
    this.playTone(320, 620, 0.12, 'triangle', 0.055, 0);
  }

  playHighFive() {
    this.playNoise(0.08, 'highpass', 1600, 1.0, 0.09, 0);
    this.playTone(659.25, 880, 0.16, 'triangle', 0.09, 0.02);
    this.playTone(1046.5, 1318.5, 0.24, 'sine', 0.075, 0.07);
  }

  playChoreComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playTone(f, f * 1.02, 0.22, 'triangle', 0.085, i * 0.06);
    });
  }

  playBanterPop() {
    this.playTone(620, 820, 0.045, 'sine', 0.022, 0);
  }

  playDoorbell() {
    this.playTone(659.25, 659.25, 0.24, 'sine', 0.1, 0);
    this.playTone(523.25, 523.25, 0.36, 'sine', 0.1, 0.2);
  }

  playPowerUp() {
    const notes = [587.33, 783.99, 987.77, 1318.5];
    notes.forEach((f, i) => {
      this.playTone(f, f * 1.05, 0.18, 'triangle', 0.085, i * 0.045);
    });
  }

  playChoreTick(progress: number) {
    const f = 420 + progress * 440;
    this.playTone(f, f * 1.06, 0.055, 'triangle', 0.04, 0);
  }

  dispose() {
    this.stopAmbienceLoops();
    this.stopMusicLoop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const sound = new SoundEngine();
