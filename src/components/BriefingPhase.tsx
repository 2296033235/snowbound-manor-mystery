import { BRIEFINGS, CHARACTER_IDS, CHARACTERS } from '../data/caseData';
import type { GameState } from '../types/game';
import { CharacterPortrait, type PortraitStatus } from './svg/CharacterPortrait';

interface BriefingPhaseProps {
  state: GameState;
  onStartInvestigation: () => void;
}

export function BriefingPhase({
  state,
  onStartInvestigation,
}: BriefingPhaseProps) {
  const briefing = BRIEFINGS[state.round];

  return (
    <section
      aria-labelledby="briefing-heading"
      className="space-y-5"
    >
      {/* 晨间羊皮纸卷轴通报 */}
      <article className="parchment-surface rounded-2xl border-2 border-[#8B6A3E]/75 p-5 sm:p-8 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/15 pb-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-xs font-bold text-candle-soft">
            <span>{state.isPowerOutage ? '🕯' : '❄'}</span>
            <span>第 {state.round} 夜 · 晨间案情通报</span>
          </span>
          <span className="text-xs font-medium text-ink-muted">
            {state.isPowerOutage
              ? '全堡彻底断电 · 双通道补证已激活'
              : '备用发电机供电 · 封山进行中'}
          </span>
        </div>

        <h1
          id="briefing-heading"
          className="mt-4 font-serif text-2xl sm:text-3xl font-bold text-ink"
        >
          {briefing.headline}
        </h1>

        <p className="mt-3 text-sm sm:text-base text-ink leading-relaxed">
          {briefing.narration}
        </p>

        {/* 本夜变故摘要（第 2/3 夜） */}
        {state.lastNightSummary && (
          <div className="mt-4 rounded-xl border border-crimson/40 bg-crimson/10 px-4 py-3 text-xs sm:text-sm text-ink">
            <div className="font-bold text-crimson flex items-center gap-1.5">
              <span aria-hidden="true">⚠</span>
              <span>昨夜最新变故：{state.lastNightSummary.headline}</span>
            </div>
            <p className="mt-1 leading-relaxed">
              {state.lastNightSummary.description}
            </p>
            <p className="mt-1.5 text-xs font-semibold text-ink-muted">
              💡 {state.lastNightSummary.unlockedHint}
            </p>
          </div>
        )}

        {/* 本回合核心侦查目标 */}
        <div className="mt-5 rounded-xl border border-[#8B6A3E]/50 bg-[#DFCFAF]/75 px-4 py-3">
          <div className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            本回合侦查目标
          </div>
          <p className="mt-1 font-serif text-sm sm:text-base font-bold text-ink">
            {briefing.objective}
          </p>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onStartInvestigation}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-crimson to-[#731B1C] px-7 py-3.5 font-serif text-base font-bold text-[#F8E7C9] shadow-lg hover:brightness-110 active:translate-y-0.5 transition-all"
          >
            <span>开启古堡搜证（3 AP）</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </article>

      {/* 当前在场人员状态一览 */}
      <div className="rounded-2xl border border-candle/25 bg-manor-walnut/85 p-4 sm:p-5">
        <h2 className="font-serif text-sm font-bold text-candle-soft mb-3">
          渡鸦堡在场与退场名录（存活 {state.aliveIds.length} / 6 人）
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {CHARACTER_IDS.map((cid) => {
            const profile = CHARACTERS[cid];
            const status: PortraitStatus = state.exiledIds.includes(cid)
              ? 'exiled'
              : state.murderedIds.includes(cid)
                ? 'murdered'
                : state.clearedInnocents.includes(cid)
                  ? 'cleared'
                  : 'alive';

            return (
              <div
                key={cid}
                className={`flex items-center gap-2.5 rounded-xl border p-2.5 ${
                  status === 'exiled' || status === 'murdered'
                    ? 'border-crimson/35 bg-black/35 opacity-65'
                    : 'border-white/10 bg-manor-bg/75'
                }`}
              >
                <CharacterPortrait
                  characterId={cid}
                  status={status}
                  size="xs"
                />
                <div className="min-w-0">
                  <div className="font-serif text-xs sm:text-sm font-bold text-parchment truncate">
                    {profile.shortName}
                  </div>
                  <div className="text-[11px] text-parchment/65 truncate">
                    {status === 'exiled'
                      ? '已放逐入窖'
                      : status === 'murdered'
                        ? '昨夜遇害'
                        : status === 'cleared'
                          ? '已核实非凶手'
                          : profile.title}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
