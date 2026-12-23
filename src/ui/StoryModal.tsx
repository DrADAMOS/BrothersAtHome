import { BookOpen, Heart, Sparkles, Users, X } from 'lucide-react';
import { t } from '../game/i18n';
import { useGameStore } from '../game/store';
import { sound } from '../game/audio';

export default function StoryModal() {
  const storyOpen = useGameStore((s) => s.storyOpen);
  const lang = useGameStore((s) => s.lang);
  const dismissStory = useGameStore((s) => s.dismissStory);

  if (!storyOpen) return null;

  const isEn = lang === 'en';

  const panels = [
    {
      icon: Users,
      tone: 'bg-blue-50 border-blue-200 text-blue-950',
      iconTone: 'bg-blue-500 text-white',
      title: isEn ? 'Zain & Yasser' : 'زين وياسر',
      body: isEn
        ? 'Two energetic brothers sharing one big lively home. Zain takes the blue items, Yasser takes the red items!'
        : 'أخوان نشيطان يتشاركان بيتًا دافئًا ومليئًا بالحيوية. زين يرتب الأغراض الزرقاء، وياسر يرتب الأغراض الحمراء!',
    },
    {
      icon: Heart,
      tone: 'bg-rose-50 border-rose-200 text-rose-950',
      iconTone: 'bg-rose-500 text-white',
      title: isEn ? 'Mom & Mishmish' : 'ماما والقط مشمش',
      body: isEn
        ? 'Mom cheers you on with sweet cookie surprises, while playful Mishmish the cat loves pets (and leaves cheeky paw prints!).'
        : 'ماما تشجعكم وتفاجئكم بالبسكويت اللذيذ، والقط مشمش يحب المداعبة ويترك أحيانًا آثار أقدام ظريفة!',
    },
    {
      icon: Sparkles,
      tone: 'bg-amber-50 border-amber-200 text-amber-950',
      iconTone: 'bg-amber-500 text-amber-950',
      title: isEn ? '10 Cozy Rooms' : '10 غرف ممتعة',
      body: isEn
        ? 'From the bedroom to the rooftop terrace, chain alternating deposits for Team Combos, grab Power Stars, and save postcards of your wins.'
        : 'من غرفة النوم إلى الشرفة، تناوبوا على تسليم الأغراض لرفع سلسلة التعاون، والتقطوا نجوم القوة، واحفظوا بطاقات تذكارية!',
    },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
      <div className="storybook-card-cream animate-modal-pop rounded-3xl w-full max-w-xl p-5 sm:p-6">
        <div className="flex items-center justify-between border-b-2 border-amber-200 pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 border-2 border-amber-600 flex items-center justify-center text-amber-950">
              <BookOpen className="w-5 h-5" />
            </div>
            <h2 className="text-2xl font-black text-stone-900">{t(lang, 'storyTitle')}</h2>
          </div>
          <button
            onClick={() => {
              sound.playClick();
              dismissStory();
            }}
            className="rounded-xl p-1.5 bg-stone-200 hover:bg-stone-300 text-stone-800 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {panels.map(({ icon: Icon, tone, iconTone, title, body }, idx) => (
            <div
              key={idx}
              className={`rounded-2xl border-2 p-3.5 flex flex-col gap-2 ${tone}`}
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${iconTone}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="font-black text-base leading-tight">{title}</div>
              <p className="text-xs font-semibold opacity-90 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>

        <button
          onClick={() => {
            sound.unlock();
            sound.playStartGame();
            dismissStory();
          }}
          className="btn-amber w-full mt-5 rounded-2xl py-3 text-lg font-black cursor-pointer"
        >
          {t(lang, 'storyClose')}
        </button>
      </div>
    </div>
  );
}
