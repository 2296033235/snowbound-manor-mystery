import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { CHARACTERS, CONTRADICTIONS, EVIDENCES } from '../data/caseData';
import { getRoundtableStatements } from '../engine/gameEngine';
import type {
  AiCharacterId,
  ContradictionId,
  CounterattackOption,
  EvidenceId,
  GameState,
  StanceType,
  StatementSlot,
} from '../types/game';
import { CharacterPortrait } from './svg/CharacterPortrait';
import { EvidenceIcon } from './svg/EvidenceIcon';
import { WaxSealStamp } from './svg/WaxSealStamp';

interface RoundtablePhaseProps {
  state: GameState;
  selectedContradictionId: ContradictionId | null;
  onSelectContradiction: (id: ContradictionId | null) => void;
  onPresentEvidence: (
    contradictionId: ContradictionId,
    evidenceId: EvidenceId,
  ) => void;
  onTacticalAction: (targetAiId: AiCharacterId, stance: StanceType) => void;
  onResolveCounterattack: (
    option: CounterattackOption,
    allyId?: AiCharacterId,
  ) => void;
  onFinishRoundtable: () => void;
  slamTriggerCount: number;
  lastExposeWasSuccess: boolean;
}

function HighlightedStatement({
  slot,
  isSelected,
  onSelect,
}: {
  slot: StatementSlot;
  isSelected: boolean;
  onSelect: () => void;
}) {
  if (slot.isExposed) {
    return (
      <div className="relative rounded-xl border border-crimson/50 bg-[#F2E7D0] px-3.5 py-3 text-xs sm:text-sm text-ink shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1 pr-14">
            <span className="inline-block rounded bg-crimson px-1.5 py-0.5 text-[10px] font-bold text-[#F8E7C9]">
              已拍桌拆穿
            </span>
            <p className="leading-relaxed font-medium">{slot.text}</p>
          </div>
          <div className="absolute -top-2 -right-2 pointer-events-none">
            <WaxSealStamp label="拆穿" size="sm" animate={false} />
          </div>
        </div>
      </div>
    );
  }

  if (!slot.contradictionId || !slot.suspectSpan) {
    return (
      <div className="rounded-xl border border-white/10 bg-manor-bg/65 px-3.5 py-3 text-xs sm:text-sm text-parchment/85 leading-relaxed">
        {slot.text}
      </div>
    );
  }

  const idx = slot.text.indexOf(slot.suspectSpan);
  const before = idx >= 0 ? slot.text.slice(0, idx) : slot.text;
  const match = idx >= 0 ? slot.suspectSpan : '';
  const after = idx >= 0 ? slot.text.slice(idx + slot.suspectSpan.length) : '';

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      className={`w-full text-left rounded-xl border p-3.5 text-xs sm:text-sm leading-relaxed transition-all ${
        isSelected
          ? 'border-candle bg-candle/15 text-parchment shadow-[0_0_16px_rgba(217,155,67,0.25)]'
          : 'border-candle/25 bg-manor-bg/85 text-parchment/90 hover:border-candle/70 hover:bg-manor-bg'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span
          className={`text-[10px] font-bold px-2 py-0.5 rounded ${
            isSelected
              ? 'bg-candle text-ink'
              : 'bg-candle/15 text-candle-soft border border-candle/35'
          }`}
        >
          {isSelected ? '✓ 已锁定质疑此句（请在下方或手札选物证拍桌）' : '可疑证词 · 点击锁定质疑'}
        </span>
      </div>
      <p>
        “{before}
        {match && (
          <span className="underline decoration-candle decoration-dashed decoration-2 underline-offset-4 text-candle-soft font-semibold">
            {match}
          </span>
        )}
        {after}”
      </p>
    </button>
  );
}

export function RoundtablePhase({
  state,
  selectedContradictionId,
  onSelectContradiction,
  onPresentEvidence,
  onTacticalAction,
  onResolveCounterattack,
  onFinishRoundtable,
  slamTriggerCount,
  lastExposeWasSuccess,
}: RoundtablePhaseProps) {
  const statements = useMemo(() => getRoundtableStatements(state), [state]);
  const aliveAiIds = useMemo(
    () =>
      state.aliveIds.filter((id): id is AiCharacterId => id !== 'player'),
    [state.aliveIds],
  );

  // 按角色分组陈述
  const statementsByChar = useMemo(() => {
    const map: Partial<Record<AiCharacterId, StatementSlot[]>> = {};
    for (const aiId of aliveAiIds) {
      map[aiId] = statements.filter((s) => s.characterId === aiId);
    }
    return map;
  }, [aliveAiIds, statements]);

  // 拍桌成功全屏盖印浮层短暂展示控制
  const [showStampOverlay, setShowStampOverlay] = useState(false);
  const [shakeActive, setShakeActive] = useState(false);

  useEffect(() => {
    if (slamTriggerCount === 0) {
      return;
    }
    setShakeActive(true);
    if (lastExposeWasSuccess) {
      setShowStampOverlay(true);
    }
    const shakeTimer = setTimeout(() => setShakeActive(false), 380);
    const stampTimer = setTimeout(() => setShowStampOverlay(false), 1150);
    return () => {
      clearTimeout(shakeTimer);
      clearTimeout(stampTimer);
    };
  }, [slamTriggerCount, lastExposeWasSuccess]);

  // 反咬危机原生 <dialog> 控制
  const counterDialogRef = useRef<HTMLDialogElement | null>(null);
  const [selectedAllyId, setSelectedAllyId] = useState<AiCharacterId | undefined>(
    undefined,
  );

  useEffect(() => {
    const dialog = counterDialogRef.current;
    if (!dialog) {
      return;
    }
    if (state.activeCounterattack) {
      setSelectedAllyId(state.activeCounterattack.eligibleAllies[0]);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [state.activeCounterattack]);

  const canAct =
    state.roundtableActionsRemaining > 0 && state.activeCounterattack === null;

  const selectedContradiction =
    selectedContradictionId &&
    !state.exposedContradictionIds.includes(selectedContradictionId) &&
    state.aliveIds.includes(CONTRADICTIONS[selectedContradictionId].characterId)
      ? CONTRADICTIONS[selectedContradictionId]
      : null;

  return (
    <section
      aria-labelledby="roundtable-heading"
      className={`relative space-y-5 ${shakeActive ? 'animate-shake' : ''}`}
    >
      {/* 拍桌成功火漆印章瞬时盖印浮层 */}
      {showStampOverlay && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/20"
        >
          <WaxSealStamp label="异议拆穿" size="lg" animate={true} />
        </div>
      )}

      {/* 顶部指令与行动点栏 */}
      <div className="rounded-2xl border border-candle/35 bg-manor-walnut/95 p-4 sm:p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1
              id="roundtable-heading"
              className="font-serif text-xl sm:text-2xl font-bold text-candle-soft"
            >
              第 {state.round} 夜 · 圆桌质询与举证博弈
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-parchment/75">
              点击宾客带有<span className="text-candle-soft underline decoration-dashed underline-offset-4 mx-1">琥珀虚线</span>的陈述，随后出示克制物证拍桌拆穿，或通过立场博弈争取投票盟友。
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-candle/50 bg-manor-bg px-3.5 py-2 shrink-0">
            <span className="text-xs text-parchment/75">圆桌行动</span>
            <span className="font-serif text-lg font-bold text-candle-soft tabular-nums">
              {state.roundtableActionsRemaining} / 4
            </span>
          </div>
        </div>

        {/* 最新行动反馈 */}
        {state.lastActionFeedback && (
          <div
            role="status"
            aria-live="polite"
            className={`mt-4 rounded-xl border p-3.5 shadow-md ${
              state.lastActionFeedback.kind === 'success'
                ? 'parchment-surface border-candle'
                : state.lastActionFeedback.kind === 'danger'
                  ? 'border-crimson bg-crimson/20 text-[#F9D6D6]'
                  : state.lastActionFeedback.kind === 'warning'
                    ? 'border-amber-500/50 bg-amber-950/40 text-amber-100'
                    : 'border-candle/30 bg-manor-bg/85 text-parchment'
            }`}
          >
            <div className="font-serif text-sm font-bold">
              {state.lastActionFeedback.title}
            </div>
            <p className="mt-1 text-xs sm:text-sm leading-relaxed">
              {state.lastActionFeedback.detail}
            </p>
            {state.lastActionFeedback.newlyAcquiredEvidenceIds &&
              state.lastActionFeedback.newlyAcquiredEvidenceIds.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {state.lastActionFeedback.newlyAcquiredEvidenceIds.map(
                    (eid) => (
                      <span
                        key={eid}
                        className="inline-flex items-center gap-1.5 rounded bg-ink/85 px-2.5 py-1 text-xs font-semibold text-candle-soft"
                      >
                        📜 额外获得物证：《{EVIDENCES[eid].name}》
                      </span>
                    ),
                  )}
                </div>
              )}
          </div>
        )}
      </div>

      {/* 存活 AI 宾客圆桌席位 */}
      <div className="space-y-4">
        {aliveAiIds.map((aiId) => {
          const profile = CHARACTERS[aiId];
          const isCleared = state.clearedInnocents.includes(aiId);
          const charSlots = statementsByChar[aiId] ?? [];
          const isFlipped = aiId === 'sebastian' && state.coverupFlipped;

          return (
            <article
              key={aiId}
              className={`rounded-2xl border p-4 sm:p-5 shadow-xl transition-colors ${
                isCleared
                  ? 'border-candle/50 bg-manor-walnut/95'
                  : 'border-white/12 bg-manor-walnut/90'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <CharacterPortrait
                    characterId={aiId}
                    status={isCleared ? 'cleared' : 'alive'}
                    size="sm"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-serif text-base sm:text-lg font-bold text-parchment">
                        {profile.name}
                      </h2>
                      <span className="text-xs text-parchment/65">
                        {profile.title}
                      </span>
                      {isFlipped && (
                        <span className="rounded bg-emerald-800/80 border border-emerald-400/50 px-2 py-0.5 text-[10px] font-bold text-emerald-100">
                          已倒戈指证艾琳
                        </span>
                      )}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs">
                      <span className="text-emerald-300/90">
                        对林澈信任：<strong>{state.trust[aiId]}</strong>
                      </span>
                      <span className="text-[#F4A8A8]">
                        受怀疑度：<strong>{state.suspicion[aiId]}</strong>
                      </span>
                    </div>
                  </div>
                </div>

                {/* 立场博弈操作按钮组 */}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={!canAct}
                    onClick={() => onTacticalAction(aiId, 'press')}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      canAct
                        ? 'border-crimson/55 bg-crimson/15 text-[#F7C5C5] hover:bg-crimson/30'
                        : 'border-white/10 bg-white/5 text-parchment/35 cursor-not-allowed'
                    }`}
                  >
                    追问 (-1)
                  </button>
                  <button
                    type="button"
                    disabled={!canAct}
                    onClick={() => onTacticalAction(aiId, 'soothe')}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      canAct
                        ? 'border-emerald-500/45 bg-emerald-950/50 text-emerald-200 hover:bg-emerald-900/60'
                        : 'border-white/10 bg-white/5 text-parchment/35 cursor-not-allowed'
                    }`}
                  >
                    安抚 (-1)
                  </button>
                  <button
                    type="button"
                    disabled={!canAct}
                    onClick={() => onTacticalAction(aiId, 'deflect')}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      canAct
                        ? 'border-candle/50 bg-candle/15 text-candle-soft hover:bg-candle/25'
                        : 'border-white/10 bg-white/5 text-parchment/35 cursor-not-allowed'
                    }`}
                  >
                    转移矛头 (-1)
                  </button>
                </div>
              </div>

              {/* 证词列表 */}
              <div className="mt-3.5 space-y-2.5">
                {charSlots.map((slot) => (
                  <Fragment key={slot.slotId}>
                    <HighlightedStatement
                      slot={slot}
                      isSelected={
                        slot.contradictionId !== null &&
                        selectedContradiction?.id === slot.contradictionId
                      }
                      onSelect={() => {
                        if (!slot.contradictionId || slot.isExposed) {
                          return;
                        }
                        onSelectContradiction(
                          selectedContradiction?.id === slot.contradictionId
                            ? null
                            : slot.contradictionId,
                        );
                      }}
                    />
                  </Fragment>
                ))}
              </div>
            </article>
          );
        })}
      </div>

      {/* 快捷拍桌选证区：锁定可疑证词后直接呈现可用物证列表 */}
      {selectedContradiction && (
        <div
          aria-label="拍桌举证物证选择区"
          className="parchment-surface rounded-2xl border-2 border-crimson p-4 sm:p-5 shadow-2xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/15 pb-3">
            <div>
              <span className="inline-block rounded bg-crimson px-2 py-0.5 text-[11px] font-bold text-[#F8E7C9]">
                准备拍桌举证
              </span>
              <h3 className="mt-1 font-serif text-base font-bold text-ink">
                质疑 {CHARACTERS[selectedContradiction.characterId].name}：「
                {selectedContradiction.suspectSpan}」
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onSelectContradiction(null)}
              className="rounded-lg border border-ink/25 px-3 py-1 text-xs font-semibold text-ink hover:bg-black/5"
            >
              取消锁定
            </button>
          </div>

          {!canAct ? (
            <p className="mt-3 text-xs sm:text-sm font-semibold text-crimson">
              当前圆桌行动次数已用尽，无法继续拍桌，请点击下方进入公开唱票。
            </p>
          ) : state.collectedEvidenceIds.length === 0 ? (
            <p className="mt-3 text-xs sm:text-sm text-ink-muted">
              你的案卷手札目前暂无任何物证，无法拍桌举证，可使用立场博弈或直接进入投票。
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {state.collectedEvidenceIds.map((evId) => {
                const ev = EVIDENCES[evId];
                return (
                  <button
                    key={evId}
                    type="button"
                    onClick={() =>
                      onPresentEvidence(selectedContradiction.id, evId)
                    }
                    className="flex items-center gap-2.5 rounded-xl border border-[#8B6A3E]/70 bg-[#F6ECDA] p-2.5 text-left hover:border-crimson hover:bg-[#FCEFD9] shadow-sm transition-all"
                  >
                    <EvidenceIcon
                      iconType={ev.iconType}
                      className="w-8 h-8 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-serif text-xs sm:text-sm font-bold text-ink truncate">
                        {ev.name}
                      </div>
                      <div className="text-[11px] text-ink-muted truncate">
                        {ev.summary}
                      </div>
                    </div>
                    <span className="shrink-0 rounded bg-crimson px-2 py-1 text-[11px] font-bold text-[#F8E7C9]">
                      出示 (-1)
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 随时结束讨论，开始投票 */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-candle/35 bg-manor-walnut/95 p-4">
        <p className="text-xs sm:text-sm text-parchment/80">
          {state.roundtableActionsRemaining === 0
            ? '本夜圆桌行动已耗尽，请进入公开唱票决定放逐对象。'
            : `剩余 ${state.roundtableActionsRemaining} 次行动，你也可随时点击结束讨论开始投票。`}
        </p>
        <button
          type="button"
          onClick={onFinishRoundtable}
          disabled={state.activeCounterattack !== null}
          className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 font-serif text-sm sm:text-base font-bold transition-all ${
            state.roundtableActionsRemaining === 0
              ? 'bg-gradient-to-b from-crimson to-[#731B1C] text-[#F8E7C9] shadow-[0_0_20px_rgba(158,42,43,0.45)] hover:brightness-110'
              : 'border border-candle/60 bg-candle/15 text-candle-soft hover:bg-candle/25'
          }`}
        >
          <span>结束讨论，开始投票</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>

      {/* 反咬危机原生 <dialog>（不可跳过，不消耗行动次数） */}
      <dialog
        ref={counterDialogRef}
        aria-labelledby="counterattack-title"
        onCancel={(e) => {
          // 反咬危机必须作出回应不可 Esc 绕过
          e.preventDefault();
        }}
        className="w-[94vw] max-w-xl rounded-2xl border-2 border-crimson bg-manor-walnut text-parchment p-0 shadow-2xl"
      >
        {state.activeCounterattack && (
          <div className="p-5 sm:p-7 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-crimson/40 pb-3">
              <div>
                <span className="inline-block rounded bg-crimson px-2.5 py-0.5 text-xs font-bold text-[#F8E7C9]">
                  ⚠ 圆桌反咬危机 · 应对不消耗行动次数
                </span>
                <h2
                  id="counterattack-title"
                  className="mt-2 font-serif text-xl font-bold text-candle-soft"
                >
                  {CHARACTERS[state.activeCounterattack.attackerId].name} 突然发难反咬！
                </h2>
              </div>
              <CharacterPortrait
                characterId={state.activeCounterattack.attackerId}
                size="sm"
              />
            </div>

            <p className="text-xs text-[#F5BDBD]">
              触发原因：{state.activeCounterattack.triggerReason}
            </p>

            <blockquote className="parchment-surface rounded-xl border border-crimson/50 p-4 text-sm font-medium text-ink leading-relaxed">
              {state.activeCounterattack.accusationText}
            </blockquote>

            <div className="space-y-2.5 pt-1">
              {/* 选项 1：出示物证自证 */}
              <button
                type="button"
                disabled={!state.activeCounterattack.canSelfProve}
                onClick={() => onResolveCounterattack('self_prove')}
                className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                  state.activeCounterattack.canSelfProve
                    ? 'border-candle bg-candle/15 hover:bg-candle/25 text-parchment'
                    : 'border-white/10 bg-black/30 text-parchment/40 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-serif text-sm font-bold">
                    1. 出示物证自证清白
                  </span>
                  <span className="text-[11px] font-semibold">
                    {state.activeCounterattack.canSelfProve
                      ? '公信力 +8 · 怀疑 -10'
                      : '条件不足（需 ≥2 核心物证或遗嘱草案）'}
                  </span>
                </div>
              </button>

              {/* 选项 2：请求盟友力保 */}
              <div
                className={`rounded-xl border p-3.5 ${
                  state.activeCounterattack.eligibleAllies.length > 0
                    ? 'border-emerald-500/45 bg-emerald-950/35 text-parchment'
                    : 'border-white/10 bg-black/30 text-parchment/40'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-serif text-sm font-bold">
                    2. 请求高信任盟友力保
                  </span>
                  <span className="text-[11px] font-semibold">
                    {state.activeCounterattack.eligibleAllies.length > 0
                      ? '怀疑 -12 · 盟友信任 +5'
                      : '暂无信任度 ≥ 60 的存活盟友'}
                  </span>
                </div>
                {state.activeCounterattack.eligibleAllies.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {state.activeCounterattack.eligibleAllies.map((ally) => (
                      <button
                        key={ally}
                        type="button"
                        onClick={() => onResolveCounterattack('ally_vouch', ally)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                          selectedAllyId === ally
                            ? 'border-emerald-400 bg-emerald-700 text-white hover:bg-emerald-600'
                            : 'border-emerald-500/50 bg-emerald-900/60 text-emerald-100 hover:bg-emerald-800'
                        }`}
                      >
                        请 {CHARACTERS[ally].shortName}（信任 {state.trust[ally]}）担保
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 选项 3：冷静辩解（保底必可选） */}
              <button
                type="button"
                autoFocus
                onClick={() => onResolveCounterattack('calm_defense')}
                className="w-full rounded-xl border border-white/25 bg-manor-bg/90 p-3.5 text-left hover:border-candle/60 hover:bg-manor-bg transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-serif text-sm font-bold text-parchment">
                    3. 冷静辩解（保底必定可用）
                  </span>
                  <span className="text-[11px] text-parchment/70">
                    自身怀疑 +8 · 公信力 -5
                  </span>
                </div>
                <p className="mt-1 text-xs text-parchment/65">
                  暂压下当场风波并立即恢复正常质询流程。
                </p>
              </button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
