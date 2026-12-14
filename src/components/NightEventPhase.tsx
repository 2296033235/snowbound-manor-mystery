import { CHARACTERS } from '../data/caseData';
import type { GameState } from '../types/game';
import { CharacterPortrait } from './svg/CharacterPortrait';

interface NightEventPhaseProps {
  state: GameState;
  onAdvanceNight: () => void;
}

export function NightEventPhase({
  state,
  onAdvanceNight,
}: NightEventPhaseProps) {
  const isFirstNightEnd = state.round === 1;

  return (
    <section aria-labelledby="night-event-heading" className="space-y-5">
      <div className="rounded-2xl border-2 border-crimson/55 bg-gradient-to-b from-[#161318] to-[#0D0E12] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-candle-soft">
          <span>🕯</span>
          <span>第 {state.round} 夜结束 · 暴风雪深夜通报</span>
        </div>

        <h1
          id="night-event-heading"
          className="mt-3 font-serif text-2xl sm:text-3xl font-bold text-parchment"
        >
          {isFirstNightEnd
            ? '风雪袭夜 · 渡鸦堡的危机正在加剧'
            : '第二夜终了 · 黎明前最后的倒计时'}
        </h1>

        <p className="mt-3 text-sm sm:text-base text-parchment/80 leading-relaxed">
          {isFirstNightEnd
            ? '地下室铁门已经落锁，但真正的凶手依然潜伏在剩余宾客之中。暴风雪正在狂啸着逼近备用发电机的排气管，暗夜里的脚步声悄然响起……'
            : '幸存者们在烛影暗夜中各自紧守房门。暴风雪即将迎来清晨后的平息，明天救援铲雪队到达之时，便是真相最后清算之刻。'}
        </p>

        {state.lastVoteResolution && (
          <div className="mt-5 rounded-xl border border-white/10 bg-black/40 p-4 flex items-center gap-3">
            <CharacterPortrait
              characterId={state.lastVoteResolution.exiledId}
              status="exiled"
              size="sm"
            />
            <div className="text-xs sm:text-sm">
              <div className="font-serif font-bold text-parchment">
                {CHARACTERS[state.lastVoteResolution.exiledId].name} 已被关入地下室
              </div>
              <div className="text-parchment/65 mt-0.5">
                但案情并未结束，请继续进入下一夜晨间通报查明变故。
              </div>
            </div>
          </div>
        )}

        <div className="mt-7 flex justify-end">
          <button
            type="button"
            onClick={onAdvanceNight}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-candle to-[#B67A27] px-7 py-3.5 font-serif text-base font-bold text-ink shadow-lg hover:brightness-110 transition-all"
          >
            <span>
              {isFirstNightEnd
                ? '迎接第 2 夜晨间通报 →'
                : '进入第 3 夜终局对决 →'}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
