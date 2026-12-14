import { useState } from 'react';
import { CHARACTERS } from '../data/caseData';
import type { CharacterId, GameState, VoteResolution } from '../types/game';
import { CharacterPortrait } from './svg/CharacterPortrait';
import { WaxSealStamp } from './svg/WaxSealStamp';

interface VotingPhaseProps {
  state: GameState;
  showingResolution: boolean;
  onCastVote: (targetId: CharacterId) => void;
  onContinueAfterVote: () => void;
}

export function VotingPhase({
  state,
  showingResolution,
  onCastVote,
  onContinueAfterVote,
}: VotingPhaseProps) {
  const candidates = state.aliveIds.filter((id) => id !== 'player');
  const [selectedTarget, setSelectedTarget] = useState<CharacterId | null>(null);

  const resolution: VoteResolution | null = showingResolution
    ? state.lastVoteResolution
    : null;

  // 唱票结果展示视图
  if (resolution) {
    const exiledChar = CHARACTERS[resolution.exiledId];
    const totalVotes = resolution.votes.length;
    const sortedTally = Object.entries(resolution.tally)
      .map(([cid, count]) => ({
        cid: cid as CharacterId,
        count: count ?? 0,
      }))
      .sort((a, b) => b.count - a.count);

    return (
      <section aria-labelledby="vote-result-heading" className="space-y-5">
        <div className="parchment-surface rounded-2xl border-2 border-crimson/70 p-5 sm:p-7 shadow-2xl">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink/15 pb-4">
            <div>
              <span className="inline-block rounded bg-crimson px-2.5 py-0.5 text-xs font-bold text-[#F8E7C9]">
                第 {resolution.round} 夜 · 公开唱票结果
              </span>
              <h1
                id="vote-result-heading"
                className="mt-2 font-serif text-2xl sm:text-3xl font-bold text-ink"
              >
                {exiledChar.name} 被锁入地下室放逐
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-ink-muted">
                {exiledChar.title} · 共 {totalVotes} 位在场者完成亮票
              </p>
            </div>

            <div className="flex items-center gap-3">
              <CharacterPortrait
                characterId={resolution.exiledId}
                status="exiled"
                size="md"
              />
            </div>
          </div>

          {/* 平票裁定说明框 */}
          {resolution.isTie && resolution.tieBreakerNote && (
            <div
              role="note"
              className="mt-4 rounded-xl border-2 border-crimson/60 bg-crimson/10 p-3.5 text-xs sm:text-sm text-ink"
            >
              <div className="font-serif font-bold text-crimson">
                ⚖ 触发确定性平票裁定机制
              </div>
              <p className="mt-1 leading-relaxed">
                {resolution.tieBreakerNote}
              </p>
            </div>
          )}

          {/* 票数统计柱状条 */}
          <div className="mt-5 space-y-2.5">
            <h2 className="font-serif text-sm font-bold text-ink">
              得票汇总
            </h2>
            {sortedTally.map(({ cid, count }) => {
              const char = CHARACTERS[cid];
              const pct = Math.round((count / Math.max(1, totalVotes)) * 100);
              const isExiled = cid === resolution.exiledId;
              return (
                <div key={cid} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-ink">
                    <span className="flex items-center gap-1.5">
                      <span>{char.name}</span>
                      {isExiled && (
                        <span className="rounded bg-crimson px-1.5 py-0.5 text-[10px] text-[#F8E7C9]">
                          放逐对象
                        </span>
                      )}
                    </span>
                    <span className="tabular-nums">{count} 票</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-ink/15 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        isExiled ? 'bg-crimson' : 'bg-[#7A6448]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* 逐一亮票理由 */}
          <div className="mt-6 space-y-2.5">
            <h2 className="font-serif text-sm font-bold text-ink">
              在场者逐一亮票与陈述理由
            </h2>
            <div className="space-y-2">
              {resolution.votes.map((v) => {
                const voter = CHARACTERS[v.voterId];
                const target = CHARACTERS[v.targetId];
                return (
                  <div
                    key={v.voterId}
                    className="rounded-xl border border-ink/15 bg-[#F5EBDA] p-3 text-xs sm:text-sm text-ink"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-serif font-bold">
                        {voter.name}
                      </span>
                      <span className="rounded bg-ink px-2 py-0.5 text-[11px] font-bold text-candle-soft">
                        投给 → {target.shortName}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-ink/85 leading-relaxed">
                      “{v.reason}”
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3 pt-4 border-t border-ink/15">
            <WaxSealStamp
              label={resolution.exiledId === 'irene' ? '真凶落网' : '放逐入窖'}
              size="sm"
              animate={false}
            />
            <button
              type="button"
              onClick={onContinueAfterVote}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-crimson to-[#731B1C] px-7 py-3.5 font-serif text-sm sm:text-base font-bold text-[#F8E7C9] shadow-lg hover:brightness-110 transition-all"
            >
              <span>
                {state.phase === 'final_accusation'
                  ? '进入终局作案指控 →'
                  : state.phase === 'ended'
                    ? '查看终局复盘报告 →'
                    : '推进至夜间事件 →'}
              </span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  // 投票选择视图
  return (
    <section aria-labelledby="voting-heading" className="space-y-5">
      <div className="rounded-2xl border border-candle/35 bg-manor-walnut/95 p-5 sm:p-6 shadow-xl">
        <span className="inline-block rounded bg-crimson/25 border border-crimson/55 px-2.5 py-0.5 text-xs font-bold text-[#F7C2C2]">
          第 {state.round} 夜 · 公开唱票放逐
        </span>
        <h1
          id="voting-heading"
          className="mt-2 font-serif text-2xl font-bold text-candle-soft"
        >
          选择本夜要锁入地下室的放逐对象
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm text-parchment/75 leading-relaxed">
          不可弃票、不可自投。提交后所有存活宾客将依照怀疑度、已拆穿谎言与对你的信任度逐一亮票并说明理由；若出现平票将按确定性规则裁定。
        </p>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {candidates.map((cid) => {
            const char = CHARACTERS[cid];
            const isSelected = selectedTarget === cid;
            const isCleared = state.clearedInnocents.includes(cid);

            return (
              <button
                key={cid}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedTarget(cid)}
                className={`rounded-xl border p-3.5 text-left transition-all flex items-start gap-3 ${
                  isSelected
                    ? 'border-crimson bg-crimson/20 shadow-[0_0_18px_rgba(158,42,43,0.35)]'
                    : 'border-white/12 bg-manor-bg/85 hover:border-candle/55'
                }`}
              >
                <CharacterPortrait
                  characterId={cid}
                  status={isCleared ? 'cleared' : 'alive'}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-base font-bold text-parchment">
                      {char.name}
                    </span>
                    <span className="text-xs font-bold text-[#F4A8A8]">
                      怀疑 {state.suspicion[cid]}
                    </span>
                  </div>
                  <p className="text-[11px] text-parchment/65 mt-0.5">
                    {char.title}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="text-emerald-300/85">
                      对你的信任：{state.trust[cid]}
                    </span>
                    <span
                      className={`font-bold ${
                        isSelected ? 'text-[#F8E7C9]' : 'text-candle/80'
                      }`}
                    >
                      {isSelected ? '✓ 已选定' : '点击选中'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-white/10">
          <p className="text-xs text-parchment/70">
            {selectedTarget
              ? `已选定放逐目标：${CHARACTERS[selectedTarget].name}`
              : '请先点选上方任意一位存活宾客作为你的投票目标。'}
          </p>
          <button
            type="button"
            disabled={!selectedTarget}
            onClick={() => selectedTarget && onCastVote(selectedTarget)}
            className={`w-full sm:w-auto rounded-xl px-7 py-3.5 font-serif text-sm sm:text-base font-bold transition-all ${
              selectedTarget
                ? 'bg-gradient-to-b from-crimson to-[#731B1C] text-[#F8E7C9] shadow-lg hover:brightness-110'
                : 'bg-white/10 text-parchment/35 cursor-not-allowed'
            }`}
          >
            确认投出此票 · 公开唱票
          </button>
        </div>
      </div>
    </section>
  );
}
