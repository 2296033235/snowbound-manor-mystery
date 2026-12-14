import { useEffect, useRef, useState } from 'react';
import {
  AI_CHARACTER_IDS,
  CHARACTERS,
  CONTRADICTIONS,
  CORE_EVIDENCE_IDS,
  EVIDENCES,
  ROOMS,
} from '../data/caseData';
import type {
  CharacterId,
  ContradictionId,
  EvidenceId,
  GameState,
} from '../types/game';
import { CharacterPortrait, type PortraitStatus } from './svg/CharacterPortrait';
import { EvidenceIcon } from './svg/EvidenceIcon';

interface DossierDrawerProps {
  state: GameState;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  selectedContradictionId: ContradictionId | null;
  onPresentEvidenceFromDossier?: (evidenceId: EvidenceId) => void;
}

type DossierTab = 'evidence' | 'suspects' | 'timeline';

function getCharStatus(state: GameState, id: CharacterId): PortraitStatus {
  if (state.exiledIds.includes(id)) {
    return 'exiled';
  }
  if (state.murderedIds.includes(id)) {
    return 'murdered';
  }
  if (state.clearedInnocents.includes(id)) {
    return 'cleared';
  }
  return 'alive';
}

function DossierInner({
  state,
  selectedContradictionId,
  onPresentEvidenceFromDossier,
  onCloseMobile,
  isMobile,
}: {
  state: GameState;
  selectedContradictionId: ContradictionId | null;
  onPresentEvidenceFromDossier?: (evidenceId: EvidenceId) => void;
  onCloseMobile: () => void;
  isMobile: boolean;
}) {
  const [activeTab, setActiveTab] = useState<DossierTab>('evidence');

  const collectedCoreCount = state.collectedEvidenceIds.filter((id) =>
    CORE_EVIDENCE_IDS.includes(id),
  ).length;

  const canPresentNow =
    state.phase === 'roundtable' &&
    state.activeCounterattack === null &&
    state.roundtableActionsRemaining > 0 &&
    selectedContradictionId !== null &&
    Boolean(onPresentEvidenceFromDossier);

  const selectedContradiction = selectedContradictionId
    ? CONTRADICTIONS[selectedContradictionId]
    : null;

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* 头部标题 */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-candle/25 bg-manor-walnut">
        <div>
          <h2
            id={isMobile ? 'drawer-title' : undefined}
            className="font-serif text-base font-bold text-candle-soft flex items-center gap-2"
          >
            <span aria-hidden="true">📜</span>
            <span>案卷手札</span>
          </h2>
          <p className="text-[11px] text-parchment/65 mt-0.5">
            已录物证 {state.collectedEvidenceIds.length}/14 · 核心铁证{' '}
            {collectedCoreCount}/8
          </p>
        </div>

        {isMobile && (
          <button
            type="button"
            autoFocus
            onClick={onCloseMobile}
            aria-label="关闭案卷手札"
            className="rounded-lg border border-candle/40 bg-manor-bg px-3 py-1.5 text-xs font-semibold text-parchment hover:border-candle hover:text-candle-soft"
          >
            关闭 ✕
          </button>
        )}
      </div>

      {/* 标签切换栏 */}
      <div
        role="tablist"
        aria-label="案卷手札栏目"
        className="grid grid-cols-3 border-b border-candle/20 bg-manor-bg/80 p-1 gap-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'evidence'}
          onClick={() => setActiveTab('evidence')}
          className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
            activeTab === 'evidence'
              ? 'bg-candle text-ink shadow-sm'
              : 'text-parchment/75 hover:text-parchment hover:bg-white/5'
          }`}
        >
          物证 ({state.collectedEvidenceIds.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'suspects'}
          onClick={() => setActiveTab('suspects')}
          className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
            activeTab === 'suspects'
              ? 'bg-candle text-ink shadow-sm'
              : 'text-parchment/75 hover:text-parchment hover:bg-white/5'
          }`}
        >
          人物与疑点
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'timeline'}
          onClick={() => setActiveTab('timeline')}
          className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
            activeTab === 'timeline'
              ? 'bg-candle text-ink shadow-sm'
              : 'text-parchment/75 hover:text-parchment hover:bg-white/5'
          }`}
        >
          事件日志 ({state.eventLog.length})
        </button>
      </div>

      {/* 圆桌联动提示条 */}
      {state.phase === 'roundtable' && selectedContradiction && (
        <div className="px-3.5 py-2 bg-candle/15 border-b border-candle/35 text-xs text-candle-soft">
          <div className="font-semibold">
            当前锁定质疑：{CHARACTERS[selectedContradiction.characterId].shortName}
          </div>
          <div className="text-[11px] text-parchment/85 truncate mt-0.5">
            「{selectedContradiction.suspectSpan}」
          </div>
        </div>
      )}

      {/* 内容滚动区 */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {activeTab === 'evidence' && (
          <>
            {state.collectedEvidenceIds.length === 0 ? (
              <div className="rounded-xl border border-dashed border-candle/30 bg-manor-bg/50 p-6 text-center text-xs text-parchment/65 leading-relaxed">
                手札尚空。请前往古堡各房间搜查物证，或私下试探宾客获取关键线索。
              </div>
            ) : (
              state.collectedEvidenceIds.map((evId) => {
                const ev = EVIDENCES[evId];
                return (
                  <article
                    key={ev.id}
                    className="parchment-surface rounded-xl border border-[#8B6A3E]/60 p-3 shadow-md"
                  >
                    <div className="flex items-start gap-2.5">
                      <EvidenceIcon
                        iconType={ev.iconType}
                        className="w-9 h-9 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-1.5">
                          <h3 className="font-serif text-sm font-bold text-ink leading-snug">
                            {ev.name}
                          </h3>
                          {ev.isCore && (
                            <span className="shrink-0 rounded bg-crimson px-1.5 py-0.5 text-[10px] font-bold text-[#F8E7C9]">
                              核心铁证
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-ink-muted">
                          <span>📍 {ROOMS[ev.primaryRoom].name}</span>
                          <span>🕒 {ev.relatedTime}</span>
                        </div>
                      </div>
                    </div>

                    <p className="mt-2 text-xs text-ink leading-relaxed">
                      {ev.detail}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-ink/10">
                      <span className="text-[11px] text-ink-muted">
                        关联：
                        {ev.relatedCharacters
                          .map((cid) => CHARACTERS[cid].shortName)
                          .join('、')}
                      </span>

                      {canPresentNow && (
                        <button
                          type="button"
                          onClick={() => {
                            onPresentEvidenceFromDossier?.(ev.id);
                            if (isMobile) {
                              onCloseMobile();
                            }
                          }}
                          className="rounded-lg bg-crimson px-2.5 py-1 text-[11px] font-bold text-[#F8E7C9] hover:brightness-110 shadow-sm transition-all"
                        >
                          拍桌出示此物证 (-1)
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </>
        )}

        {activeTab === 'suspects' && (
          <div className="space-y-3">
            {/* 玩家林澈概览 */}
            <div className="rounded-xl border border-candle/35 bg-manor-bg/85 p-3">
              <div className="flex items-center gap-3">
                <CharacterPortrait
                  characterId="player"
                  status={getCharStatus(state, 'player')}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-sm font-bold text-candle-soft">
                      {CHARACTERS.player.name}
                    </span>
                    <span className="text-[11px] text-parchment/70">
                      {CHARACTERS.player.title}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-parchment/65">公信力：</span>
                      <span className="font-bold text-candle-soft">
                        {state.credibility}
                      </span>
                    </div>
                    <div>
                      <span className="text-parchment/65">自身怀疑度：</span>
                      <span className="font-bold text-[#F4B8B8]">
                        {state.suspicion.player}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 5 名 AI 宾客 */}
            {AI_CHARACTER_IDS.map((aiId) => {
              const char = CHARACTERS[aiId];
              const status = getCharStatus(state, aiId);
              const trustVal = state.trust[aiId];
              const susVal = state.suspicion[aiId];

              return (
                <div
                  key={aiId}
                  className={`rounded-xl border p-3 transition-colors ${
                    status === 'exiled' || status === 'murdered'
                      ? 'border-crimson/35 bg-black/40 opacity-75'
                      : status === 'cleared'
                        ? 'border-candle/50 bg-manor-bg/90'
                        : 'border-white/10 bg-manor-bg/80'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <CharacterPortrait
                      characterId={aiId}
                      status={status}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-serif text-sm font-bold text-parchment">
                          {char.name}
                        </span>
                        <span className="text-[10px] rounded px-1.5 py-0.5 bg-white/10 text-parchment/80">
                          {status === 'exiled'
                            ? '已放逐入窖'
                            : status === 'murdered'
                              ? '夜杀遇害'
                              : status === 'cleared'
                                ? '已核实非凶手'
                                : char.personality}
                        </span>
                      </div>
                      <p className="text-[11px] text-parchment/65 mt-0.5">
                        {char.title}
                      </p>

                      {/* 信任度 & 怀疑度进度条 */}
                      <div className="mt-2 space-y-1.5">
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="w-12 text-parchment/70 shrink-0">
                            信任 {trustVal}
                          </span>
                          <div className="flex-1 h-1.5 rounded-full bg-black/50 overflow-hidden">
                            <div
                              className="h-full bg-emerald-500/80 transition-all"
                              style={{ width: `${trustVal}%` }}
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="w-12 text-parchment/70 shrink-0">
                            怀疑 {susVal}
                          </span>
                          <div className="flex-1 h-1.5 rounded-full bg-black/50 overflow-hidden">
                            <div
                              className="h-full bg-crimson transition-all"
                              style={{ width: `${susVal}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] text-parchment/75 leading-relaxed border-t border-white/10 pt-2">
                    <span className="text-candle/90 font-semibold">不在场声明：</span>
                    {char.publicAlibi}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'timeline' && (
          <div className="space-y-2.5">
            {[...state.eventLog].reverse().map((log) => {
              const badgeColor =
                log.type === 'expose_success'
                  ? 'border-candle/50 bg-candle/10 text-candle-soft'
                  : log.type === 'expose_fail' ||
                      log.type === 'night_murder' ||
                      log.type === 'counterattack_trigger'
                    ? 'border-crimson/50 bg-crimson/15 text-[#F6C0C0]'
                    : 'border-white/15 bg-manor-bg/75 text-parchment/85';

              return (
                <div
                  key={log.id}
                  className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${badgeColor}`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] opacity-75 mb-1">
                    <span>第 {log.round} 夜</span>
                    <span>#{log.id.replace('log_', '')}</span>
                  </div>
                  <p>{log.summary}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function DossierDrawer({
  state,
  isOpenMobile,
  onCloseMobile,
  selectedContradictionId,
  onPresentEvidenceFromDossier,
}: DossierDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (isOpenMobile && !dialog.open) {
      dialog.showModal();
    } else if (!isOpenMobile && dialog.open) {
      dialog.close();
    }
  }, [isOpenMobile]);

  // 当视口切换到 xl 桌面端时自动关闭移动端抽屉
  useEffect(() => {
    const mql = window.matchMedia('(min-width: 1280px)');
    const handleChange = (e: MediaQueryListEvent) => {
      if (e.matches && isOpenMobile) {
        onCloseMobile();
      }
    };
    mql.addEventListener('change', handleChange);
    return () => mql.removeEventListener('change', handleChange);
  }, [isOpenMobile, onCloseMobile]);

  return (
    <>
      {/* 桌面端常驻右侧栏（>=1280px，约 32% 宽度） */}
      <aside
        aria-label="案卷手札"
        className="hidden xl:flex xl:flex-col w-full xl:w-[32%] xl:max-w-[440px] shrink-0 rounded-2xl border border-candle/30 bg-manor-walnut/90 shadow-2xl overflow-hidden xl:sticky xl:top-[68px] xl:h-[calc(100vh-88px)]"
      >
        <DossierInner
          state={state}
          selectedContradictionId={selectedContradictionId}
          onPresentEvidenceFromDossier={onPresentEvidenceFromDossier}
          onCloseMobile={onCloseMobile}
          isMobile={false}
        />
      </aside>

      {/* 手机端原生 <dialog> 抽屉 */}
      <dialog
        ref={dialogRef}
        id="mobile-dossier-drawer"
        aria-labelledby="drawer-title"
        onClose={onCloseMobile}
        onClick={(e) => {
          // 点击遮罩区域关闭
          if (e.target === dialogRef.current) {
            onCloseMobile();
          }
        }}
        className="xl:hidden m-0 ml-auto h-[100dvh] max-h-none w-[92vw] max-w-md bg-manor-walnut text-parchment border-l border-candle/40 p-0 shadow-2xl"
      >
        <div className="h-full flex flex-col">
          <DossierInner
            state={state}
            selectedContradictionId={selectedContradictionId}
            onPresentEvidenceFromDossier={onPresentEvidenceFromDossier}
            onCloseMobile={onCloseMobile}
            isMobile={true}
          />
        </div>
      </dialog>
    </>
  );
}
