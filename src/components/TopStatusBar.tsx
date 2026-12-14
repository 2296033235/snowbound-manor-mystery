import type { GameState, Phase } from '../types/game';

interface TopStatusBarProps {
  state: GameState;
  isMuted: boolean;
  isDrawerOpen: boolean;
  onToggleMute: () => void;
  onOpenDrawer: () => void;
  onRequestRestart: () => void;
}

const PHASE_LABELS: Record<Phase, string> = {
  briefing: '晨间通报',
  investigation: '古堡搜证',
  roundtable: '圆桌质询',
  voting: '公开唱票',
  night_event: '夜间变故',
  final_accusation: '终局指控',
  ended: '结案报告',
};

export function TopStatusBar({
  state,
  isMuted,
  isDrawerOpen,
  onToggleMute,
  onOpenDrawer,
  onRequestRestart,
}: TopStatusBarProps) {
  const showAp =
    state.phase === 'investigation' || state.phase === 'roundtable';
  const apLabel =
    state.phase === 'investigation'
      ? `搜证 AP ${state.actionPoints}/3`
      : `圆桌行动 ${state.roundtableActionsRemaining}/4`;

  const credColor =
    state.credibility >= 60
      ? 'bg-candle'
      : state.credibility >= 40
        ? 'bg-amber-500'
        : 'bg-crimson';

  return (
    <header className="sticky top-0 z-30 w-full border-b border-candle/30 bg-manor-walnut/95 backdrop-blur-md">
      <div className="mx-auto max-w-[1440px] px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
        {/* 左侧：昼夜 + 阶段 + 停电标记 */}
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 rounded-md border border-candle/45 bg-manor-bg px-2.5 py-1 font-serif text-xs sm:text-sm font-bold text-candle-soft shrink-0">
            <span>{state.isPowerOutage ? '🕯' : '❄'}</span>
            <span>第 {state.round} 夜</span>
          </span>

          <span className="inline-flex items-center rounded-md bg-white/5 border border-white/10 px-2 py-1 text-xs font-medium text-parchment shrink-0">
            {PHASE_LABELS[state.phase]}
          </span>

          {state.isPowerOutage && (
            <span className="hidden sm:inline-flex items-center rounded-md bg-crimson/25 border border-crimson/50 px-2 py-1 text-[11px] font-semibold text-[#F6B8B8] shrink-0">
              全堡断电 · 烛影暗夜
            </span>
          )}
        </div>

        {/* 中间：公信力与当前行动点 */}
        <div className="flex items-center gap-3 sm:gap-5">
          <div className="flex items-center gap-2">
            <span className="text-[11px] sm:text-xs text-parchment/75 whitespace-nowrap">
              公信力
            </span>
            <div
              className="w-16 sm:w-24 h-2 rounded-full bg-black/50 border border-white/10 overflow-hidden"
              role="progressbar"
              aria-label="律师公信力"
              aria-valuenow={state.credibility}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`h-full transition-all duration-300 ${credColor}`}
                style={{ width: `${state.credibility}%` }}
              />
            </div>
            <span className="text-xs font-bold tabular-nums text-candle-soft">
              {state.credibility}
            </span>
          </div>

          {showAp && (
            <span className="inline-flex items-center rounded-md bg-candle/15 border border-candle/45 px-2 py-0.5 text-[11px] sm:text-xs font-bold text-candle-soft whitespace-nowrap">
              {apLabel}
            </span>
          )}
        </div>

        {/* 右侧：手机端手札按钮 + 静音按钮 + 重新挑战 */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-controls="mobile-dossier-drawer"
            aria-expanded={isDrawerOpen}
            className="xl:hidden inline-flex items-center gap-1 rounded-lg border border-candle/50 bg-candle/15 px-2.5 py-1.5 text-xs font-semibold text-candle-soft hover:bg-candle/25 transition-colors"
          >
            <span aria-hidden="true">📜</span>
            <span>手札 ({state.collectedEvidenceIds.length})</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? '开启音效' : '静音音效'}
            title={isMuted ? '开启音效' : '静音'}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-manor-bg/80 px-2.5 py-1.5 text-xs font-medium text-parchment/90 hover:border-candle/50 hover:text-candle-soft transition-colors"
          >
            <span aria-hidden="true">{isMuted ? '🔇' : '🔊'}</span>
            <span className="hidden sm:inline">
              {isMuted ? '已静音' : '音效'}
            </span>
          </button>

          <button
            type="button"
            onClick={onRequestRestart}
            className="inline-flex items-center gap-1 rounded-lg border border-crimson/50 bg-crimson/15 px-2.5 py-1.5 text-xs font-semibold text-[#F4B8B8] hover:bg-crimson/30 transition-colors"
          >
            <span aria-hidden="true">↺</span>
            <span className="hidden sm:inline">重新挑战</span>
            <span className="sm:hidden">重开</span>
          </button>
        </div>
      </div>
    </header>
  );
}
