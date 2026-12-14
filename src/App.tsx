import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getMuted,
  playBellChime,
  playPageFlip,
  playSlamDesk,
  startAmbience,
  toggleMute,
  unlockAudio,
} from './audio/soundEngine';
import { BriefingPhase } from './components/BriefingPhase';
import { DossierDrawer } from './components/DossierDrawer';
import { EndingReport } from './components/EndingReport';
import { FinalAccusationPhase } from './components/FinalAccusationPhase';
import { InvestigationPhase } from './components/InvestigationPhase';
import { NightEventPhase } from './components/NightEventPhase';
import { RoundtablePhase } from './components/RoundtablePhase';
import { TitleScreen } from './components/TitleScreen';
import { TopStatusBar } from './components/TopStatusBar';
import { VotingPhase } from './components/VotingPhase';
import {
  advanceFromBriefing,
  advanceNightEvent,
  createInitialState,
  finishInvestigation,
  finishRoundtable,
  investigateRoom,
  presentEvidence,
  probeCharacter,
  resolveCounterattack,
  resolveVoting,
  submitFinalAccusation,
  tacticalAction,
} from './engine/gameEngine';
import type {
  AccusationEvidenceOptionId,
  AiCharacterId,
  CharacterId,
  ContradictionId,
  CounterattackOption,
  EvidenceId,
  GameState,
  MotiveId,
  Phase,
  RoomId,
  StanceType,
} from './types/game';
import {
  loadEndingProgress,
  recordEndingResult,
  type EndingProgressRecord,
} from './utils/storage';

export default function App() {
  const [hasEnteredManor, setHasEnteredManor] = useState(false);
  const [gameState, setGameState] = useState<GameState>(() =>
    createInitialState(),
  );
  const [endingProgress, setEndingProgress] = useState<EndingProgressRecord>(
    () => loadEndingProgress(),
  );
  const [isMuted, setIsMuted] = useState<boolean>(() => getMuted());
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedContradictionId, setSelectedContradictionId] =
    useState<ContradictionId | null>(null);
  const [pendingVoteReveal, setPendingVoteReveal] = useState(false);
  const [slamTriggerCount, setSlamTriggerCount] = useState(0);
  const [lastExposeWasSuccess, setLastExposeWasSuccess] = useState(false);
  const [isRestartDialogOpen, setIsRestartDialogOpen] = useState(false);

  const stateRef = useRef<GameState>(gameState);
  stateRef.current = gameState;

  const recordedCurrentRunRef = useRef(false);
  const restartDialogRef = useRef<HTMLDialogElement | null>(null);

  // 确保首次任意交互可唤醒 AudioContext
  const ensureAudioReady = useCallback(() => {
    unlockAudio();
  }, []);

  const handleToggleMute = useCallback(() => {
    ensureAudioReady();
    const nextMuted = toggleMute();
    setIsMuted(nextMuted);
  }, [ensureAudioReady]);

  const handleStartGame = useCallback(() => {
    ensureAudioReady();
    startAmbience();
    playBellChime();
    recordedCurrentRunRef.current = false;
    const initial = createInitialState();
    stateRef.current = initial;
    setGameState(initial);
    setSelectedContradictionId(null);
    setPendingVoteReveal(false);
    setSlamTriggerCount(0);
    setIsDrawerOpen(false);
    setHasEnteredManor(true);
  }, [ensureAudioReady]);

  const handleConfirmRestart = useCallback(() => {
    ensureAudioReady();
    playPageFlip();
    recordedCurrentRunRef.current = false;
    const initial = createInitialState();
    stateRef.current = initial;
    setGameState(initial);
    setSelectedContradictionId(null);
    setPendingVoteReveal(false);
    setSlamTriggerCount(0);
    setIsDrawerOpen(false);
    setIsRestartDialogOpen(false);
    // 刷新读取最新图鉴（保留 localStorage 记录）
    setEndingProgress(loadEndingProgress());
  }, [ensureAudioReady]);

  // 控制重开确认原生 <dialog>
  useEffect(() => {
    const dialog = restartDialogRef.current;
    if (!dialog) {
      return;
    }
    if (isRestartDialogOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isRestartDialogOpen && dialog.open) {
      dialog.close();
    }
  }, [isRestartDialogOpen]);

  // 当真正进入 ended 结局报告视图时，持久化写入结局图鉴（每局仅计一次）
  useEffect(() => {
    if (
      gameState.phase === 'ended' &&
      gameState.endingReport &&
      !pendingVoteReveal &&
      !recordedCurrentRunRef.current
    ) {
      recordedCurrentRunRef.current = true;
      const updated = recordEndingResult(gameState.endingReport.endingType);
      setEndingProgress(updated);
    }
  }, [gameState.phase, gameState.endingReport, pendingVoteReveal]);

  // 各阶段动作处理器（全部纯计算后外层统一 setState 与播放音效，杜绝更新器内副作用）
  const handleStartInvestigation = useCallback(() => {
    ensureAudioReady();
    const prev = stateRef.current;
    const next = advanceFromBriefing(prev);
    if (next !== prev) {
      stateRef.current = next;
      setGameState(next);
      playPageFlip();
    }
  }, [ensureAudioReady]);

  const handleInvestigateRoom = useCallback(
    (roomId: RoomId) => {
      ensureAudioReady();
      const prev = stateRef.current;
      const next = investigateRoom(prev, roomId);
      if (next !== prev) {
        stateRef.current = next;
        setGameState(next);
        if (next.collectedEvidenceIds.length > prev.collectedEvidenceIds.length) {
          playPageFlip();
        }
      }
    },
    [ensureAudioReady],
  );

  const handleProbeCharacter = useCallback(
    (aiId: AiCharacterId) => {
      ensureAudioReady();
      const prev = stateRef.current;
      const next = probeCharacter(prev, aiId);
      if (next !== prev) {
        stateRef.current = next;
        setGameState(next);
        playPageFlip();
      }
    },
    [ensureAudioReady],
  );

  const handleFinishInvestigation = useCallback(() => {
    ensureAudioReady();
    const prev = stateRef.current;
    const next = finishInvestigation(prev);
    if (next !== prev) {
      stateRef.current = next;
      setGameState(next);
      setSelectedContradictionId(null);
      playBellChime();
    }
  }, [ensureAudioReady]);

  const handlePresentEvidence = useCallback(
    (contradictionId: ContradictionId, evidenceId: EvidenceId) => {
      ensureAudioReady();
      const prev = stateRef.current;
      const next = presentEvidence(prev, contradictionId, evidenceId);
      if (next !== prev) {
        stateRef.current = next;
        setGameState(next);
        const hit = next.exposedContradictionIds.includes(contradictionId);
        playSlamDesk();
        setLastExposeWasSuccess(hit);
        setSlamTriggerCount((c) => c + 1);
        if (hit) {
          setSelectedContradictionId(null);
        }
      }
    },
    [ensureAudioReady],
  );

  const handlePresentFromDossier = useCallback(
    (evidenceId: EvidenceId) => {
      if (!selectedContradictionId) {
        return;
      }
      handlePresentEvidence(selectedContradictionId, evidenceId);
    },
    [selectedContradictionId, handlePresentEvidence],
  );

  const handleTacticalAction = useCallback(
    (targetAiId: AiCharacterId, stance: StanceType) => {
      ensureAudioReady();
      const prev = stateRef.current;
      const next = tacticalAction(prev, targetAiId, stance);
      if (next !== prev) {
        stateRef.current = next;
        setGameState(next);
        playPageFlip();
      }
    },
    [ensureAudioReady],
  );

  const handleResolveCounterattack = useCallback(
    (option: CounterattackOption, allyId?: AiCharacterId) => {
      ensureAudioReady();
      const prev = stateRef.current;
      const next = resolveCounterattack(prev, option, allyId);
      if (next !== prev) {
        stateRef.current = next;
        setGameState(next);
        playPageFlip();
      }
    },
    [ensureAudioReady],
  );

  const handleFinishRoundtable = useCallback(() => {
    ensureAudioReady();
    const prev = stateRef.current;
    const next = finishRoundtable(prev);
    if (next !== prev) {
      stateRef.current = next;
      setGameState(next);
      if (next.phase === 'voting') {
        playBellChime();
        setSelectedContradictionId(null);
      }
    }
  }, [ensureAudioReady]);

  const handleCastVote = useCallback(
    (targetId: CharacterId) => {
      ensureAudioReady();
      const prev = stateRef.current;
      const next = resolveVoting(prev, targetId);
      if (next !== prev) {
        stateRef.current = next;
        setGameState(next);
        if (next.lastVoteResolution) {
          setPendingVoteReveal(true);
          playBellChime();
        }
      }
    },
    [ensureAudioReady],
  );

  const handleContinueAfterVote = useCallback(() => {
    ensureAudioReady();
    playBellChime();
    setPendingVoteReveal(false);
  }, [ensureAudioReady]);

  const handleAdvanceNight = useCallback(() => {
    ensureAudioReady();
    const prev = stateRef.current;
    const next = advanceNightEvent(prev);
    if (next !== prev) {
      stateRef.current = next;
      setGameState(next);
      playBellChime();
    }
  }, [ensureAudioReady]);

  const handleSubmitAccusation = useCallback(
    (evidenceId: AccusationEvidenceOptionId, motiveId: MotiveId) => {
      ensureAudioReady();
      const prev = stateRef.current;
      const next = submitFinalAccusation(prev, evidenceId, motiveId);
      if (next !== prev) {
        stateRef.current = next;
        setGameState(next);
        playSlamDesk();
      }
    },
    [ensureAudioReady],
  );

  if (!hasEnteredManor) {
    return (
      <TitleScreen
        endingProgress={endingProgress}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onStartGame={handleStartGame}
      />
    );
  }

  const effectiveVotingScreen =
    gameState.phase === 'voting' || pendingVoteReveal;
  const effectivePhase: Phase = pendingVoteReveal ? 'voting' : gameState.phase;
  const topBarState: GameState =
    effectivePhase === gameState.phase
      ? gameState
      : { ...gameState, phase: effectivePhase };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-manor-bg text-parchment flex flex-col">
      <TopStatusBar
        state={topBarState}
        isMuted={isMuted}
        isDrawerOpen={isDrawerOpen}
        onToggleMute={handleToggleMute}
        onOpenDrawer={() => {
          ensureAudioReady();
          playPageFlip();
          setIsDrawerOpen(true);
        }}
        onRequestRestart={() => {
          ensureAudioReady();
          setIsRestartDialogOpen(true);
        }}
      />

      {/* 主舞台 + 桌面常驻案卷手札双栏 */}
      <div className="mx-auto w-full max-w-[1440px] flex-1 px-3 sm:px-6 py-4 sm:py-6 flex flex-col xl:flex-row gap-5 items-start">
        <main className="w-full xl:flex-1 min-w-0">
          {effectiveVotingScreen ? (
            <VotingPhase
              state={gameState}
              showingResolution={pendingVoteReveal}
              onCastVote={handleCastVote}
              onContinueAfterVote={handleContinueAfterVote}
            />
          ) : gameState.phase === 'briefing' ? (
            <BriefingPhase
              state={gameState}
              onStartInvestigation={handleStartInvestigation}
            />
          ) : gameState.phase === 'investigation' ? (
            <InvestigationPhase
              state={gameState}
              onInvestigateRoom={handleInvestigateRoom}
              onProbeCharacter={handleProbeCharacter}
              onFinishInvestigation={handleFinishInvestigation}
            />
          ) : gameState.phase === 'roundtable' ? (
            <RoundtablePhase
              state={gameState}
              selectedContradictionId={selectedContradictionId}
              onSelectContradiction={setSelectedContradictionId}
              onPresentEvidence={handlePresentEvidence}
              onTacticalAction={handleTacticalAction}
              onResolveCounterattack={handleResolveCounterattack}
              onFinishRoundtable={handleFinishRoundtable}
              slamTriggerCount={slamTriggerCount}
              lastExposeWasSuccess={lastExposeWasSuccess}
            />
          ) : gameState.phase === 'night_event' ? (
            <NightEventPhase
              state={gameState}
              onAdvanceNight={handleAdvanceNight}
            />
          ) : gameState.phase === 'final_accusation' ? (
            <FinalAccusationPhase
              state={gameState}
              onSubmitAccusation={handleSubmitAccusation}
            />
          ) : (
            <EndingReport
              state={gameState}
              endingProgress={endingProgress}
              onRestartGame={handleConfirmRestart}
            />
          )}
        </main>

        <DossierDrawer
          state={gameState}
          isOpenMobile={isDrawerOpen}
          onCloseMobile={() => setIsDrawerOpen(false)}
          selectedContradictionId={selectedContradictionId}
          onPresentEvidenceFromDossier={handlePresentFromDossier}
        />
      </div>

      {/* 原生 <dialog> 重新挑战确认弹窗 */}
      <dialog
        ref={restartDialogRef}
        aria-labelledby="restart-dialog-title"
        onClose={() => setIsRestartDialogOpen(false)}
        onClick={(e) => {
          if (e.target === restartDialogRef.current) {
            setIsRestartDialogOpen(false);
          }
        }}
        className="w-[92vw] max-w-md rounded-2xl border border-candle/50 bg-manor-walnut text-parchment p-0 shadow-2xl"
      >
        <div className="p-5 sm:p-6">
          <h2
            id="restart-dialog-title"
            className="font-serif text-lg font-bold text-candle-soft"
          >
            重新挑战《雪夜古堡：三夜疑云》？
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-parchment/80 leading-relaxed">
            将清空本局当前昼夜进度、手札物证与信任度，从第 1 夜重新开始。你已解锁的{' '}
            <strong className="text-candle-soft">
              {endingProgress.unlockedEndings.length} / 4 结局图鉴
            </strong>{' '}
            会完整保留。
          </p>
          <div className="mt-5 flex items-center justify-end gap-2.5">
            <button
              type="button"
              autoFocus
              onClick={() => setIsRestartDialogOpen(false)}
              className="rounded-xl border border-white/20 bg-manor-bg px-4 py-2 text-xs sm:text-sm font-semibold text-parchment hover:border-candle/60"
            >
              继续当前调查
            </button>
            <button
              type="button"
              onClick={handleConfirmRestart}
              className="rounded-xl bg-crimson px-4 py-2 text-xs sm:text-sm font-bold text-[#F8E7C9] hover:brightness-110"
            >
              确认重新开始
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
