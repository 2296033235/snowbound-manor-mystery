import { useMemo, useState } from 'react';
import {
  AI_CHARACTER_IDS,
  CHARACTERS,
  EVIDENCES,
  PROBE_DIALOGUES,
  ROOM_LIST,
  ROOMS,
} from '../data/caseData';
import { getRoomAvailableEvidence } from '../engine/gameEngine';
import type { AiCharacterId, GameState, RoomId } from '../types/game';
import { CharacterPortrait } from './svg/CharacterPortrait';
import { EvidenceIcon } from './svg/EvidenceIcon';
import { ManorMapSvg } from './svg/ManorMapSvg';

interface InvestigationPhaseProps {
  state: GameState;
  onInvestigateRoom: (roomId: RoomId) => void;
  onProbeCharacter: (aiId: AiCharacterId) => void;
  onFinishInvestigation: () => void;
}

export function InvestigationPhase({
  state,
  onInvestigateRoom,
  onProbeCharacter,
  onFinishInvestigation,
}: InvestigationPhaseProps) {
  const [selectedRoomId, setSelectedRoomId] = useState<RoomId>('study');

  const availableByRoom = useMemo(() => {
    const counts: Record<RoomId, number> = {
      study: 0,
      corridor: 0,
      hall: 0,
      cellar: 0,
      conservatory: 0,
    };
    for (const room of ROOM_LIST) {
      counts[room.id] = getRoomAvailableEvidence(state, room.id).length;
    }
    return counts;
  }, [state]);

  const selectedRoom = ROOMS[selectedRoomId];
  const selectedRoomAvail = availableByRoom[selectedRoomId];
  const probedSet = new Set(state.probedCharactersByRound[state.round]);
  const aliveAiIds = AI_CHARACTER_IDS.filter((id) =>
    state.aliveIds.includes(id),
  );

  const canInvestigateSelected =
    state.actionPoints > 0 && selectedRoomAvail > 0;

  return (
    <section aria-labelledby="investigation-heading" className="space-y-5">
      {/* 阶段横幅 */}
      <div className="rounded-2xl border border-candle/35 bg-manor-walnut/90 p-4 sm:p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1
              id="investigation-heading"
              className="font-serif text-xl sm:text-2xl font-bold text-candle-soft"
            >
              第 {state.round} 夜 · 古堡搜证与私下试探
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-parchment/75">
              点击平面图任意房间查看详情并搜证（一次性收获该室当前全部线索），或私下试探存活宾客。
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-candle/50 bg-manor-bg px-3.5 py-2">
            <span className="text-xs text-parchment/75">剩余行动点</span>
            <span className="font-serif text-lg font-bold text-candle-soft tabular-nums">
              {state.actionPoints} / 3
            </span>
          </div>
        </div>

        {/* 行动反馈羊皮纸卡 */}
        {state.lastActionFeedback && (
          <div
            role="status"
            aria-live="polite"
            className={`mt-4 rounded-xl border p-3.5 shadow-md ${
              state.lastActionFeedback.kind === 'success'
                ? 'parchment-surface border-candle'
                : state.lastActionFeedback.kind === 'warning'
                  ? 'border-amber-500/50 bg-amber-950/40 text-amber-100'
                  : 'border-candle/30 bg-manor-bg/85 text-parchment'
            }`}
          >
            <div className="font-serif text-sm font-bold">
              {state.lastActionFeedback.title}
            </div>
            <p className="mt-1 text-xs sm:text-sm leading-relaxed opacity-95">
              {state.lastActionFeedback.detail}
            </p>

            {state.lastActionFeedback.newlyAcquiredEvidenceIds &&
              state.lastActionFeedback.newlyAcquiredEvidenceIds.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {state.lastActionFeedback.newlyAcquiredEvidenceIds.map(
                    (eid) => {
                      const ev = EVIDENCES[eid];
                      return (
                        <div
                          key={eid}
                          className="inline-flex items-center gap-2 rounded-lg border border-[#8B6A3E]/60 bg-[#F4EAD4] px-2.5 py-1.5 text-xs font-semibold text-ink shadow-sm"
                        >
                          <EvidenceIcon
                            iconType={ev.iconType}
                            className="w-6 h-6 shrink-0"
                          />
                          <span>{ev.name}</span>
                        </div>
                      );
                    },
                  )}
                </div>
              )}
          </div>
        )}
      </div>

      {/* 交互式古堡剖面图 + 房间搜查控制台 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7">
          <ManorMapSvg
            selectedRoomId={selectedRoomId}
            availableCounts={availableByRoom}
            isPowerOutage={state.isPowerOutage}
            onSelectRoom={setSelectedRoomId}
          />
          {/* 快速房间切换药丸栏（方便手机端单手点选） */}
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {ROOM_LIST.map((room) => {
              const cnt = availableByRoom[room.id];
              const active = selectedRoomId === room.id;
              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => setSelectedRoomId(room.id)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-candle bg-candle/20 text-candle-soft'
                      : 'border-white/10 bg-manor-walnut text-parchment/80 hover:border-candle/40'
                  }`}
                >
                  {room.floorLabel} · {room.name}
                  {cnt > 0 ? ` (${cnt})` : ' ✓'}
                </button>
              );
            })}
          </div>
        </div>

        {/* 右侧选中房间详情与搜查按钮 */}
        <div className="lg:col-span-5 parchment-surface rounded-2xl border-2 border-[#8B6A3E]/70 p-4 sm:p-5 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded bg-ink px-2 py-0.5 text-[11px] font-bold text-candle-soft">
              {selectedRoom.floorLabel}
            </span>
            <span
              className={`text-xs font-bold ${
                selectedRoomAvail > 0 ? 'text-crimson' : 'text-emerald-800'
              }`}
            >
              {selectedRoomAvail > 0
                ? `发现 ${selectedRoomAvail} 处可疑点`
                : '✓ 当前已搜彻'}
            </span>
          </div>

          <h2 className="mt-2.5 font-serif text-xl font-bold text-ink">
            {selectedRoom.name}
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-ink leading-relaxed">
            {selectedRoom.description}
          </p>
          <p className="mt-2.5 rounded-lg border border-ink/15 bg-black/5 px-3 py-2 text-xs text-ink-muted italic">
            现场气息：{selectedRoom.atmosphereHint}
          </p>

          <button
            type="button"
            disabled={!canInvestigateSelected}
            onClick={() => onInvestigateRoom(selectedRoomId)}
            className={`mt-4 w-full rounded-xl px-4 py-3 font-serif text-sm font-bold shadow-md transition-all ${
              canInvestigateSelected
                ? 'bg-crimson text-[#F8E7C9] hover:brightness-110 active:translate-y-0.5'
                : 'bg-ink/20 text-ink/50 cursor-not-allowed'
            }`}
          >
            {selectedRoomAvail === 0
              ? '当前已搜彻（不消耗 AP）'
              : state.actionPoints <= 0
                ? '行动点已耗尽'
                : `搜查「${selectedRoom.name}」(-1 AP)`}
          </button>
        </div>
      </div>

      {/* 私下试探存活宾客 */}
      <div className="rounded-2xl border border-candle/25 bg-manor-walnut/90 p-4 sm:p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <div>
            <h2 className="font-serif text-base sm:text-lg font-bold text-candle-soft">
              私下试探存活宾客（-1 AP / 每人每夜限 1 次）
            </h2>
            <p className="text-xs text-parchment/70 mt-0.5">
              试探可提升对方信任度（+6），部分坦诚宾客还可能提前交出辅助物证。
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {aliveAiIds.map((aiId) => {
            const profile = CHARACTERS[aiId];
            const alreadyProbed = probedSet.has(aiId);
            const isCleared = state.clearedInnocents.includes(aiId);
            const canProbe = state.actionPoints > 0 && !alreadyProbed;
            const roundQuote = PROBE_DIALOGUES[aiId].byRound[state.round];

            return (
              <div
                key={aiId}
                className="rounded-xl border border-white/10 bg-manor-bg/85 p-3.5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <CharacterPortrait
                    characterId={aiId}
                    status={isCleared ? 'cleared' : 'alive'}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif text-sm font-bold text-parchment">
                        {profile.name}
                      </span>
                      <span className="text-[11px] text-candle-soft">
                        信任 {state.trust[aiId]}
                      </span>
                    </div>
                    <p className="text-[11px] text-parchment/65 mt-0.5">
                      {profile.title} · {profile.personality}
                    </p>
                  </div>
                </div>

                {alreadyProbed ? (
                  <div className="rounded-lg border border-candle/30 bg-candle/10 p-2.5 text-xs text-parchment/90 leading-relaxed">
                    <span className="text-candle-soft font-semibold">
                      本夜试探记录：
                    </span>
                    {roundQuote}
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!canProbe}
                    onClick={() => onProbeCharacter(aiId)}
                    className={`w-full rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      canProbe
                        ? 'border-candle/50 bg-candle/15 text-candle-soft hover:bg-candle/25'
                        : 'border-white/10 bg-white/5 text-parchment/40 cursor-not-allowed'
                    }`}
                  >
                    {state.actionPoints <= 0
                      ? 'AP 已耗尽'
                      : `私下试探 ${profile.shortName} (-1 AP)`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 随时结束搜证进入圆桌 */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-candle/35 bg-manor-walnut/95 p-4">
        <p className="text-xs sm:text-sm text-parchment/80">
          {state.actionPoints === 0
            ? '本回合搜证行动点已全部用尽，请前往圆桌质询宾客。'
            : `你仍剩余 ${state.actionPoints} 点 AP，也可随时提前结束搜证进入圆桌。`}
        </p>
        <button
          type="button"
          onClick={onFinishInvestigation}
          className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 font-serif text-sm sm:text-base font-bold transition-all ${
            state.actionPoints === 0
              ? 'bg-gradient-to-b from-candle to-[#B67A27] text-ink shadow-[0_0_20px_rgba(217,155,67,0.35)] hover:brightness-110'
              : 'border border-candle/60 bg-candle/15 text-candle-soft hover:bg-candle/25'
          }`}
        >
          <span>结束搜证，进入圆桌质询</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}
