import { useEffect, useRef } from 'react';
import { BrothersGameEngine } from './game/engine';
import { useGameStore } from './game/store';
import TitleOverlay from './ui/TitleOverlay';
import GameHUD from './ui/GameHUD';
import Modals from './ui/Modals';
import ShopModal from './ui/ShopModal';
import QuestsModal from './ui/QuestsModal';
import RecordsModal from './ui/RecordsModal';
import HouseMapModal from './ui/HouseMapModal';
import AchievementsModal from './ui/AchievementsModal';
import StoryModal from './ui/StoryModal';
import NeighborhoodModal from './ui/NeighborhoodModal';
import SupermarketModal from './ui/SupermarketModal';
import RoomCustomizerModal from './ui/RoomCustomizerModal';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BrothersGameEngine | null>(null);
  const phase = useGameStore((s) => s.phase);
  const customizerOpen = useGameStore((s) => s.customizerOpen);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new BrothersGameEngine(el);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden select-none">
      {/* Dedicated isolated WebGL canvas container — React HUD updates never tear down the 3D scene */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {phase === 'menu' && !customizerOpen && <TitleOverlay />}

      <GameHUD
        onPickupAction={() => engineRef.current?.triggerPickupAction()}
        onDash={() => engineRef.current?.triggerDash()}
        onVirtualMove={(x, z) => engineRef.current?.setVirtualMove(x, z)}
        onOrbitCamera={(d) => engineRef.current?.orbitCamera(d)}
        onZoomCamera={(d) => engineRef.current?.zoomCamera(d)}
      />

      <Modals
        onSavePostcard={(title, stars, elapsed, lang) =>
          engineRef.current?.capturePostcard(title, stars, elapsed, lang)
        }
      />
      <ShopModal />
      <QuestsModal />
      <RecordsModal />
      <HouseMapModal />
      <AchievementsModal />
      <StoryModal />
      <NeighborhoodModal />
      <SupermarketModal />
      <RoomCustomizerModal />
    </div>
  );
}
