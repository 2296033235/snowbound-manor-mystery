import {
  CHARACTER_IDS,
  CHARACTERS,
  ENDINGS,
  EVIDENCES,
  MOTIVE_OPTIONS,
  ROOMS,
  TRUTH_TIMELINE,
} from '../data/caseData';
import type { GameState } from '../types/game';
import type { EndingProgressRecord } from '../utils/storage';
import { ALL_ENDING_TYPES } from '../utils/storage';
import { CharacterPortrait, type PortraitStatus } from './svg/CharacterPortrait';
import { WaxSealStamp } from './svg/WaxSealStamp';

interface EndingReportProps {
  state: GameState;
  endingProgress: EndingProgressRecord;
  onRestartGame: () => void;
}

export function EndingReport({
  state,
  endingProgress,
  onRestartGame,
}: EndingReportProps) {
  const report = state.endingReport;
  if (!report) {
    return null;
  }

  const endingInfo = ENDINGS[report.endingType];
  const isVictory = report.endingType === 'perfect_truth';
  const unlockedCount = endingProgress.unlockedEndings.length;

  const selectedEvidenceLabel =
    report.selectedEvidenceId === null
      ? '未及指认（提前终局）'
      : report.selectedEvidenceId === 'accuse_intuition_fallback'
        ? '仅凭口供与直觉指控（未呈递关键物证）'
        : EVIDENCES[report.selectedEvidenceId].name;

  const selectedMotiveLabel =
    report.selectedMotiveId === null
      ? '未及指认'
      : MOTIVE_OPTIONS.find((m) => m.id === report.selectedMotiveId)?.label ??
        '未知动机';

  return (
    <section aria-labelledby="ending-heading" className="space-y-6">
      {/* 结局主判词羊皮纸卡 */}
      <article className="parchment-surface rounded-2xl border-2 border-candle p-5 sm:p-8 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-ink/15 pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded px-2.5 py-0.5 text-xs font-bold ${
                  isVictory
                    ? 'bg-emerald-800 text-emerald-50'
                    : 'bg-crimson text-[#F8E7C9]'
                }`}
              >
                {endingInfo.badgeText}
              </span>
              <span className="rounded bg-ink/10 px-2.5 py-0.5 text-xs font-bold text-ink">
                结局图鉴已解锁 {unlockedCount} / 4
              </span>
            </div>

            <h1
              id="ending-heading"
              className="mt-2.5 font-serif text-2xl sm:text-3xl font-bold text-ink"
            >
              {report.title}
            </h1>
            <p className="mt-1 text-sm font-semibold text-ink-muted">
              {report.subtitle}
            </p>
          </div>

          <div className="shrink-0 self-start">
            <WaxSealStamp
              label={endingInfo.badgeText}
              size="md"
              animate={true}
            />
          </div>
        </div>

        <p className="mt-4 text-sm sm:text-base text-ink leading-relaxed">
          {report.summary}
        </p>

        {/* 本局核心结算核对 */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-xl border border-ink/15 bg-[#F4EAD4] p-3">
            <div className="text-[11px] text-ink-muted">真凶归案</div>
            <div
              className={`mt-1 font-serif text-sm font-bold ${
                report.caughtMastermind ? 'text-emerald-800' : 'text-crimson'
              }`}
            >
              {report.caughtMastermind ? '✓ 成功放逐艾琳' : '✕ 未能放逐真凶'}
            </div>
          </div>

          <div className="rounded-xl border border-ink/15 bg-[#F4EAD4] p-3">
            <div className="text-[11px] text-ink-muted">物证指认</div>
            <div
              className={`mt-1 font-serif text-sm font-bold ${
                report.correctEvidence ? 'text-emerald-800' : 'text-crimson'
              }`}
            >
              {report.correctEvidence ? '✓ 命中作案铁证' : '✕ 缺乏关键实证'}
            </div>
          </div>

          <div className="rounded-xl border border-ink/15 bg-[#F4EAD4] p-3">
            <div className="text-[11px] text-ink-muted">动机指认</div>
            <div
              className={`mt-1 font-serif text-sm font-bold ${
                report.correctMotive ? 'text-emerald-800' : 'text-crimson'
              }`}
            >
              {report.correctMotive ? '✓ 动机完全吻合' : '✕ 动机判断偏差'}
            </div>
          </div>

          <div className="rounded-xl border border-ink/15 bg-[#F4EAD4] p-3">
            <div className="text-[11px] text-ink-muted">无辜者损失</div>
            <div
              className={`mt-1 font-serif text-sm font-bold ${
                report.innocentCasualties <= 1
                  ? 'text-emerald-800'
                  : 'text-crimson'
              }`}
            >
              {report.innocentCasualties} / 3 人
            </div>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-ink/10 bg-black/5 px-3.5 py-2.5 text-xs text-ink-muted flex flex-wrap gap-x-4 gap-y-1">
          <span>历经回合：第 {report.roundsPlayed} 夜</span>
          <span>搜集物证：{report.evidenceCollectedCount} / 14</span>
          <span>拍穿谎言：{report.exposedCount} / 11</span>
          <span>最终公信力：{report.finalCredibility}</span>
          <span>指认物证：{selectedEvidenceLabel}</span>
          <span>指认动机：{selectedMotiveLabel}</span>
        </div>

        {/* 4 结局图鉴总览条 */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2">
          {ALL_ENDING_TYPES.map((type) => {
            const info = ENDINGS[type];
            const unlocked = endingProgress.unlockedEndings.includes(type);
            const isCurrent = report.endingType === type;
            return (
              <div
                key={type}
                className={`rounded-lg border px-2.5 py-2 text-xs ${
                  isCurrent
                    ? 'border-crimson bg-crimson/15 text-ink font-bold'
                    : unlocked
                      ? 'border-ink/25 bg-[#F3E8D1] text-ink'
                      : 'border-ink/10 bg-black/5 text-ink-muted/60'
                }`}
              >
                <div className="truncate">
                  {unlocked ? `✓ ${info.badgeText}` : '🔒 未解锁'}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onRestartGame}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-crimson to-[#731B1C] px-8 py-3.5 font-serif text-base font-bold text-[#F8E7C9] shadow-lg hover:brightness-110 transition-all"
          >
            <span>↺ 重新挑战（保留结局图鉴）</span>
          </button>
        </div>
      </article>

      {/* 完整案发真相时间线 */}
      <div className="rounded-2xl border border-candle/30 bg-manor-walnut/95 p-5 sm:p-6 shadow-xl">
        <h2 className="font-serif text-lg sm:text-xl font-bold text-candle-soft">
          渡鸦堡案发夜完整真相还原
        </h2>
        <div className="mt-4 space-y-3 border-l-2 border-candle/40 pl-4">
          {TRUTH_TIMELINE.map((entry, idx) => (
            <div key={idx} className="relative">
              <span
                aria-hidden="true"
                className={`absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full ${
                  entry.isKeyTurningPoint ? 'bg-crimson ring-2 ring-candle' : 'bg-candle'
                }`}
              />
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold text-candle-soft">{entry.time}</span>
                <span className="font-serif text-sm font-bold text-parchment">
                  {entry.title}
                </span>
                {entry.roomId && (
                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-parchment/75">
                    {ROOMS[entry.roomId].name}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs sm:text-sm text-parchment/80 leading-relaxed">
                {entry.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 全员隐藏秘密档案揭晓 */}
      <div className="rounded-2xl border border-candle/30 bg-manor-walnut/95 p-5 sm:p-6 shadow-xl">
        <h2 className="font-serif text-lg sm:text-xl font-bold text-candle-soft">
          全员真实身份与秘密档案揭晓
        </h2>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {CHARACTER_IDS.map((cid) => {
            const char = CHARACTERS[cid];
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
                className="rounded-xl border border-white/10 bg-manor-bg/85 p-3.5 flex items-start gap-3"
              >
                <CharacterPortrait characterId={cid} status={status} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-serif text-sm font-bold text-parchment">
                      {char.name}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        char.role === 'mastermind'
                          ? 'bg-crimson text-[#F8E7C9]'
                          : char.role === 'coverup'
                            ? 'bg-amber-900/80 text-amber-200'
                            : 'bg-white/10 text-parchment/80'
                      }`}
                    >
                      {char.roleLabel}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-parchment/80 leading-relaxed">
                    <span className="text-candle-soft font-semibold">隐藏隐情：</span>
                    {char.secretScandal}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 本局关键行动复盘 */}
      <div className="rounded-2xl border border-candle/25 bg-manor-walnut/90 p-5 sm:p-6 shadow-xl">
        <h2 className="font-serif text-lg font-bold text-candle-soft">
          本局侦查行动复盘（共 {state.eventLog.length} 条记录）
        </h2>
        <div className="mt-3 max-h-72 overflow-y-auto space-y-2 pr-1">
          {state.eventLog.map((log) => (
            <div
              key={log.id}
              className="rounded-lg border border-white/10 bg-manor-bg/75 px-3 py-2 text-xs text-parchment/85"
            >
              <span className="text-candle font-semibold mr-2">
                [第 {log.round} 夜]
              </span>
              <span>{log.summary}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
