import {
  BRIEFINGS,
  CHARACTERS,
  CONTRADICTION_LIST,
  CONTRADICTIONS,
  CORRECT_ACCUSATION_EVIDENCE_IDS,
  ENDINGS,
  EVIDENCE_LIST,
  EVIDENCES,
  INNOCENT_IDS,
  MOTIVE_OPTIONS,
  NIGHT_MURDER_PRIORITY,
  PROBE_DIALOGUES,
  ROOMS,
} from '../data/caseData';
import type {
  AccusationEvidenceOptionId,
  AiCharacterId,
  CharacterId,
  ContradictionId,
  ContradictionSeverity,
  CounterattackEvent,
  CounterattackOption,
  EndingReportData,
  EndingType,
  EvidenceId,
  EvidenceItem,
  GameEventLog,
  GameState,
  MotiveId,
  Phase,
  RoomId,
  RoundNumber,
  StanceType,
  StatementSlot,
  VoteCast,
  VoteResolution,
} from '../types/game';

const TIE_BREAKER_ORDER: CharacterId[] = [
  'victor',
  'clara',
  'arthur',
  'sebastian',
  'irene',
  'player',
];

const SEVERITY_RANK: Record<ContradictionSeverity, number> = {
  fatal: 3,
  major: 2,
  minor: 1,
};

const SEVERITY_VOTE_WEIGHT: Record<ContradictionSeverity, number> = {
  minor: 8,
  major: 22,
  fatal: 32,
};

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function appendLog(
  logs: GameEventLog[],
  entry: Omit<GameEventLog, 'id'>,
): GameEventLog[] {
  const id = `log_${logs.length + 1}`;
  return [...logs, { ...entry, id }];
}

function uniqueAppend<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list : [...list, item];
}

function isInnocentId(id: CharacterId): id is AiCharacterId {
  return (INNOCENT_IDS as CharacterId[]).includes(id);
}

export function getInnocentCasualties(state: Pick<GameState, 'exiledIds' | 'murderedIds'>): number {
  const affected = new Set<CharacterId>([
    ...state.exiledIds,
    ...state.murderedIds,
  ]);
  return INNOCENT_IDS.filter((id) => affected.has(id)).length;
}

function buildEndingReport(
  state: GameState,
  endingType: EndingType,
  selectedEvidenceId: AccusationEvidenceOptionId | null,
  selectedMotiveId: MotiveId | null,
  correctEvidence: boolean,
  correctMotive: boolean,
): EndingReportData {
  const info = ENDINGS[endingType];
  const caughtMastermind =
    state.exiledIds.includes('irene') && !state.exiledIds.includes('player');
  const innocentCasualties = getInnocentCasualties(state);

  return {
    endingType,
    title: info.title,
    subtitle: info.subtitle,
    summary: info.epilogue,
    caughtMastermind,
    correctEvidence,
    correctMotive,
    innocentCasualties,
    selectedEvidenceId,
    selectedMotiveId,
    roundsPlayed: state.round,
    exposedCount: state.exposedContradictionIds.length,
    evidenceCollectedCount: state.collectedEvidenceIds.length,
    finalCredibility: state.credibility,
  };
}

export function createInitialState(): GameState {
  const briefing = BRIEFINGS[1];
  return {
    round: 1,
    phase: 'briefing',
    aliveIds: ['player', 'irene', 'sebastian', 'victor', 'clara', 'arthur'],
    exiledIds: [],
    murderedIds: [],
    clearedInnocents: [],
    credibility: 65,
    trust: {
      irene: 50,
      sebastian: 50,
      victor: 45,
      clara: 55,
      arthur: 50,
    },
    suspicion: {
      player: 20,
      irene: 28,
      sebastian: 30,
      victor: 32,
      clara: 25,
      arthur: 18,
    },
    collectedEvidenceIds: [],
    probedCharactersByRound: {
      1: [],
      2: [],
      3: [],
    },
    exposedContradictionIds: [],
    exposedInCurrentRound: [],
    coverupFlipped: false,
    actionPoints: 3,
    roundtableActionsRemaining: 4,
    counterattackTriggeredThisRound: false,
    activeCounterattack: null,
    isPowerOutage: false,
    lastVoteResolution: null,
    lastNightSummary: null,
    lastActionFeedback: null,
    eventLog: [
      {
        id: 'log_1',
        round: 1,
        phase: 'briefing',
        type: 'briefing',
        actorId: 'system',
        summary: `${briefing.headline}：奥古斯特男爵倒毙于反锁的二楼书房，暴风雪彻底封山。`,
      },
    ],
    endingReport: null,
  };
}

export function advanceFromBriefing(state: GameState): GameState {
  if (state.phase !== 'briefing') {
    return state;
  }
  return {
    ...state,
    phase: 'investigation',
    actionPoints: 3,
    lastActionFeedback: {
      kind: 'info',
      title: `第 ${state.round} 夜搜证开始`,
      detail: '你有 3 点行动点，可搜查古堡平面图房间或私下试探存活宾客。',
    },
  };
}

export function getRoomAvailableEvidence(
  state: GameState,
  roomId: RoomId,
): EvidenceItem[] {
  return EVIDENCE_LIST.filter((ev) => {
    if (state.collectedEvidenceIds.includes(ev.id)) {
      return false;
    }
    if (ev.primaryRoom === roomId) {
      return true;
    }
    if (
      ev.fallbackRoom === roomId &&
      ev.fallbackUnlockRound !== null &&
      state.round >= ev.fallbackUnlockRound
    ) {
      return true;
    }
    return false;
  });
}

export function investigateRoom(state: GameState, roomId: RoomId): GameState {
  if (state.phase !== 'investigation') {
    return state;
  }
  if (state.actionPoints <= 0) {
    return {
      ...state,
      lastActionFeedback: {
        kind: 'warning',
        title: '行动点已耗尽',
        detail: '本回合搜证行动点已用尽，请点击「结束搜证，进入圆桌」。',
      },
    };
  }

  const available = getRoomAvailableEvidence(state, roomId);
  if (available.length === 0) {
    return {
      ...state,
      lastActionFeedback: {
        kind: 'warning',
        title: '当前已搜彻',
        detail: `${ROOMS[roomId].name}在当前回合已无尚未收集的线索，本次未消耗行动点。`,
      },
    };
  }

  const newIds = available.map((item) => item.id);
  const nextCollected = [...state.collectedEvidenceIds, ...newIds];
  const names = available.map((item) => `《${item.name}》`).join('、');

  const nextLogs = appendLog(state.eventLog, {
    round: state.round,
    phase: 'investigation',
    type: 'investigate',
    actorId: 'player',
    roomId,
    evidenceId: newIds[0],
    summary: `林澈搜查了${ROOMS[roomId].name}，发现了${names}。`,
  });

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    collectedEvidenceIds: nextCollected,
    eventLog: nextLogs,
    lastActionFeedback: {
      kind: 'success',
      title: `搜查「${ROOMS[roomId].name}」有所斩获`,
      detail: `成功收入案卷手札：${names}。`,
      newlyAcquiredEvidenceIds: newIds,
    },
  };
}

export function probeCharacter(
  state: GameState,
  aiId: AiCharacterId,
): GameState {
  if (state.phase !== 'investigation') {
    return state;
  }
  if (!state.aliveIds.includes(aiId)) {
    return {
      ...state,
      lastActionFeedback: {
        kind: 'warning',
        title: '无法试探',
        detail: `${CHARACTERS[aiId].name}已不在圆桌现场，无法私下试探。`,
      },
    };
  }
  const probedThisRound = state.probedCharactersByRound[state.round];
  if (probedThisRound.includes(aiId)) {
    return {
      ...state,
      lastActionFeedback: {
        kind: 'warning',
        title: '本回合已试探',
        detail: `本回合已私下试探过${CHARACTERS[aiId].shortName}，不会重复消耗行动点。`,
      },
    };
  }
  if (state.actionPoints <= 0) {
    return {
      ...state,
      lastActionFeedback: {
        kind: 'warning',
        title: '行动点已耗尽',
        detail: '本回合搜证行动点已用尽，请结束搜证进入圆桌。',
      },
    };
  }

  const dialogue = PROBE_DIALOGUES[aiId];
  const quote = dialogue.byRound[state.round];
  let nextCollected = state.collectedEvidenceIds;
  const acquired: EvidenceId[] = [];
  let extraNote = '';

  if (
    dialogue.rewardEvidenceId &&
    !nextCollected.includes(dialogue.rewardEvidenceId)
  ) {
    nextCollected = [...nextCollected, dialogue.rewardEvidenceId];
    acquired.push(dialogue.rewardEvidenceId);
    extraNote = dialogue.rewardNote ? ` ${dialogue.rewardNote}` : '';
  }

  const nextTrust = {
    ...state.trust,
    [aiId]: clamp(state.trust[aiId] + 6),
  };

  const nextProbed = {
    ...state.probedCharactersByRound,
    [state.round]: [...probedThisRound, aiId],
  };

  const nextLogs = appendLog(state.eventLog, {
    round: state.round,
    phase: 'investigation',
    type: 'probe',
    actorId: 'player',
    targetId: aiId,
    evidenceId: acquired[0],
    summary: `林澈私下试探了${CHARACTERS[aiId].shortName}，对方态度略有松动（信任度 +6）。${
      acquired.length > 0
        ? `顺带获得《${EVIDENCES[acquired[0]].name}》。`
        : ''
    }`,
  });

  return {
    ...state,
    actionPoints: state.actionPoints - 1,
    trust: nextTrust,
    collectedEvidenceIds: nextCollected,
    probedCharactersByRound: nextProbed,
    eventLog: nextLogs,
    lastActionFeedback: {
      kind: 'info',
      title: `私下试探：${CHARACTERS[aiId].name}`,
      detail: `${quote}${extraNote}`,
      newlyAcquiredEvidenceIds: acquired.length > 0 ? acquired : undefined,
    },
  };
}

export function finishInvestigation(state: GameState): GameState {
  if (state.phase !== 'investigation') {
    return state;
  }
  return {
    ...state,
    phase: 'roundtable',
    roundtableActionsRemaining: 4,
    activeCounterattack: null,
    lastActionFeedback: {
      kind: 'info',
      title: `第 ${state.round} 夜圆桌质询`,
      detail:
        '请审阅存活宾客的陈述：点击带琥珀虚线的可疑证词，再从手札点选克制物证「拍桌质证」。',
    },
  };
}

function buildDynamicFollowupText(
  aiId: AiCharacterId,
  state: GameState,
): string {
  const latestExpose = [...state.eventLog]
    .reverse()
    .find(
      (l) =>
        l.type === 'expose_success' &&
        l.round === state.round &&
        l.targetId === aiId,
    );
  const latestMurder = state.murderedIds.length > 0
    ? CHARACTERS[state.murderedIds[state.murderedIds.length - 1]].shortName
    : null;

  if (aiId === 'sebastian') {
    if (state.coverupFlipped) {
      return '我已经把当年病历的把柄和今晚的遮掩全盘托出了！艾琳就是下毒并逼我伪造死因的人，请各位务必投她！';
    }
    if (latestExpose && latestExpose.targetId === 'sebastian' && latestExpose.evidenceId) {
      return `既然《${EVIDENCES[latestExpose.evidenceId].name}》已经摆在桌面上，我无话可辩，但下毒杀害男爵的绝不是我！`;
    }
    if (state.credibility < 45) {
      return '林律师，你接连出错却还在质疑专业诊断，大家很难再信任你的判断。';
    }
    return '关于男爵的遗体检验我已说完能说的部分，眼下当务之急是找出真正进过书房并碰过茶杯的人。';
  }

  if (aiId === 'irene') {
    if (latestExpose && latestExpose.targetId === 'irene' && latestExpose.evidenceId) {
      return `林澈，别以为凭一份《${EVIDENCES[latestExpose.evidenceId].name}》就能给我定罪！你当年经手父亲海外信托的账本难道干净吗？`;
    }
    if (latestMurder) {
      return `${latestMurder}刚在停电暗夜里出事，现在真正握有全员底细、又到处翻找遗嘱的林律师难道不才是最可疑的吗？`;
    }
    return '在没有看到无可辩驳的作案链条之前，请不要把莫须有的罪名往我头上扣。';
  }

  if (aiId === 'victor') {
    if (state.clearedInnocents.includes('victor')) {
      return state.trust.victor >= 55
        ? '行了，我偷窥保险箱的丑事都抖露光了！眼下谁还藏着掖着不敢说实话，我这票就投谁！'
        : '老子的底细已经交代干净，别再拿二楼鞋印缠着我！抓紧时间锁定真凶吧。';
    }
    if (latestMurder) {
      return `${latestMurder}昨晚才刚刚遇害，这个屋子里谁心里有鬼大家最好自己掂量清楚！`;
    }
    return '我该说的都说完了，谁再胡乱指控，别怪我不客气。';
  }

  if (aiId === 'clara') {
    if (state.clearedInnocents.includes('clara')) {
      return state.trust.clara >= 65
        ? '林律师，谢谢你查明真相洗清了我的嫌疑……我愿意相信你的判断，请你一定不要放过害死男爵的真凶。'
        : '我承认我曾经怨过男爵，但我绝对没有下毒……温室里被割走的乌头草才是关键啊。';
    }
    return '我已经把知道的事情都讲出来了，暴风雪越来越大，我只希望真正害人的人早点被关进地下室。';
  }

  // arthur
  if (state.clearedInnocents.includes('arthur')) {
    return state.trust.arthur >= 60
      ? '林先生，老朽惭愧，此前为顾及家族颜面隐瞒了电闸丝线。如今已无所隐瞒，愿凭先生差遣指认凶徒！'
      : '电闸被人为拉断之事老朽已坦白认错，但愿早日查清真凶，告慰老爷在天之灵。';
  }
  return '渡鸦堡百年清誉不容有失，请各位务必凭真凭实据投票，切勿冤枉无辜之人。';
}

export function getRoundtableStatements(state: GameState): StatementSlot[] {
  const slots: StatementSlot[] = [];

  for (const id of state.aliveIds) {
    if (id === 'player') {
      continue;
    }

    const aiId = id as AiCharacterId;
    const allForChar = CONTRADICTION_LIST.filter((c) => c.characterId === aiId);

    const unexposedUnlocked = allForChar
      .filter((c) => {
        if (state.exposedContradictionIds.includes(c.id)) {
          return false;
        }
        const roundReached = c.minRound <= state.round;
        const evidenceBypass =
          c.unlockOnEvidence &&
          state.collectedEvidenceIds.includes(c.requiredEvidenceId);
        return roundReached || evidenceBypass;
      })
      .sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]);

    const exposedThisRound = allForChar.filter((c) =>
      state.exposedInCurrentRound.includes(c.id),
    );

    for (const c of exposedThisRound) {
      slots.push({
        slotId: `${aiId}_${c.id}_exposed`,
        characterId: aiId,
        contradictionId: c.id,
        text: c.revealedTestimony,
        suspectSpan: null,
        isExposed: true,
        severity: c.severity,
        evidenceHintId: c.requiredEvidenceId,
      });
    }

    for (const c of unexposedUnlocked) {
      slots.push({
        slotId: `${aiId}_${c.id}`,
        characterId: aiId,
        contradictionId: c.id,
        text: c.testimony,
        suspectSpan: c.suspectSpan,
        isExposed: false,
        severity: c.severity,
        evidenceHintId: null,
      });
    }

    if (unexposedUnlocked.length === 0) {
      slots.push({
        slotId: `${aiId}_dynamic_r${state.round}`,
        characterId: aiId,
        contradictionId: null,
        text: buildDynamicFollowupText(aiId, state),
        suspectSpan: null,
        isExposed: false,
        severity: null,
        evidenceHintId: null,
      });
    }
  }

  return slots;
}

function createCounterattackIfNeeded(
  state: GameState,
  triggerKind: 'wrong_expose' | 'hit_truth',
  hitSeverity?: ContradictionSeverity,
): GameState {
  if (state.counterattackTriggeredThisRound) {
    return state;
  }

  const ireneAlive = state.aliveIds.includes('irene');
  const sebastianAlive = state.aliveIds.includes('sebastian');
  if (!ireneAlive && !sebastianAlive) {
    return state;
  }

  const ireneOrSebastianExposedCount = state.exposedContradictionIds.filter(
    (cid) => {
      const charId = CONTRADICTIONS[cid].characterId;
      return charId === 'irene' || charId === 'sebastian';
    },
  ).length;

  let shouldTrigger = false;
  let triggerReason = '';

  if (triggerKind === 'wrong_expose' && state.credibility < 40) {
    shouldTrigger = true;
    triggerReason = '连续出错导致你的公信力跌破 40，对手趁机发难反咬！';
  } else if (
    triggerKind === 'hit_truth' &&
    (hitSeverity === 'fatal' || ireneOrSebastianExposedCount >= 2)
  ) {
    shouldTrigger = true;
    triggerReason = '你的质证已直击核心要害，真凶阵营狗急跳墙发起反咬！';
  }

  if (!shouldTrigger) {
    return state;
  }

  const attackerId: AiCharacterId = ireneAlive ? 'irene' : 'sebastian';
  const coreCollectedCount = state.collectedEvidenceIds.filter(
    (eid) => EVIDENCES[eid].isCore,
  ).length;
  const canSelfProve =
    coreCollectedCount >= 2 ||
    state.collectedEvidenceIds.includes('ev_will_draft');

  const eligibleAllies = state.aliveIds.filter(
    (id): id is AiCharacterId =>
      id !== 'player' && id !== attackerId && state.trust[id] >= 60,
  );

  const counterattack: CounterattackEvent = {
    round: state.round,
    attackerId,
    triggerReason,
    accusationText:
      attackerId === 'irene'
        ? '“各位别被林澈牵着鼻子走了！三年前他经手父亲海外灰色信托案被暂扣过律师执照，今晚又恰好急着接触遗嘱——谁知道他是不是趁乱自导自演？”'
        : '“林律师，你口口声声指证别人，却一直绝口不提你三年前替男爵操盘灰色信托而被暂扣执业执照的旧案！你来渡鸦堡究竟怀着什么私心？”',
    canSelfProve,
    eligibleAllies,
  };

  const nextLogs = appendLog(state.eventLog, {
    round: state.round,
    phase: 'roundtable',
    type: 'counterattack_trigger',
    actorId: attackerId,
    targetId: 'player',
    summary: `${CHARACTERS[attackerId].shortName}在圆桌上突然发难，抛出林澈三年前海外信托旧账进行反咬！`,
  });

  return {
    ...state,
    counterattackTriggeredThisRound: true,
    activeCounterattack: counterattack,
    eventLog: nextLogs,
  };
}

export function presentEvidence(
  state: GameState,
  contradictionId: ContradictionId,
  evidenceId: EvidenceId,
): GameState {
  if (
    state.phase !== 'roundtable' ||
    state.activeCounterattack !== null ||
    state.roundtableActionsRemaining <= 0
  ) {
    return state;
  }

  const contradiction = CONTRADICTIONS[contradictionId];
  if (!contradiction || !state.aliveIds.includes(contradiction.characterId)) {
    return state;
  }
  if (state.exposedContradictionIds.includes(contradictionId)) {
    return state;
  }
  if (!state.collectedEvidenceIds.includes(evidenceId)) {
    return state;
  }

  const targetId = contradiction.characterId;
  const remainingActions = state.roundtableActionsRemaining - 1;

  if (contradiction.requiredEvidenceId === evidenceId) {
    const eff = contradiction.effect;
    const nextSuspicion = {
      ...state.suspicion,
      [targetId]: clamp(
        state.suspicion[targetId] + eff.targetSuspicionDelta,
      ),
    };
    if (eff.extraSuspicionDeltas) {
      for (const [k, delta] of Object.entries(eff.extraSuspicionDeltas)) {
        const cid = k as CharacterId;
        if (typeof delta === 'number') {
          nextSuspicion[cid] = clamp(nextSuspicion[cid] + delta);
        }
      }
    }

    const nextTrust = {
      ...state.trust,
      [targetId]: clamp(state.trust[targetId] + eff.targetTrustDelta),
    };
    if (eff.setsSebastianMinTrust !== undefined) {
      nextTrust.sebastian = Math.max(
        nextTrust.sebastian,
        eff.setsSebastianMinTrust,
      );
    }

    let nextCleared = state.clearedInnocents;
    if (eff.setsClearedInnocent) {
      nextCleared = uniqueAppend(nextCleared, targetId);
    }

    let nextCollected = state.collectedEvidenceIds;
    const newlyAcquired: EvidenceId[] = [];
    if (eff.bonusEvidenceId && !nextCollected.includes(eff.bonusEvidenceId)) {
      nextCollected = [...nextCollected, eff.bonusEvidenceId];
      newlyAcquired.push(eff.bonusEvidenceId);
    }

    const nextExposed = uniqueAppend(
      state.exposedContradictionIds,
      contradictionId,
    );
    const nextExposedRound = uniqueAppend(
      state.exposedInCurrentRound,
      contradictionId,
    );

    const nextLogs = appendLog(state.eventLog, {
      round: state.round,
      phase: 'roundtable',
      type: 'expose_success',
      actorId: 'player',
      targetId,
      evidenceId,
      contradictionId,
      summary: `林澈出示《${EVIDENCES[evidenceId].name}》当场拍桌拆穿了${CHARACTERS[targetId].shortName}的谎言！${
        newlyAcquired.length > 0
          ? `对方交出《${EVIDENCES[newlyAcquired[0]].name}》。`
          : ''
      }`,
    });

    const updatedState: GameState = {
      ...state,
      roundtableActionsRemaining: remainingActions,
      credibility: clamp(state.credibility + eff.credibilityDelta),
      suspicion: nextSuspicion,
      trust: nextTrust,
      clearedInnocents: nextCleared,
      collectedEvidenceIds: nextCollected,
      exposedContradictionIds: nextExposed,
      exposedInCurrentRound: nextExposedRound,
      coverupFlipped: state.coverupFlipped || Boolean(eff.setsCoverupFlipped),
      eventLog: nextLogs,
      lastActionFeedback: {
        kind: 'success',
        title: `异议拆穿：${CHARACTERS[targetId].shortName}防线动摇！`,
        detail: contradiction.effectSummary,
        newlyAcquiredEvidenceIds:
          newlyAcquired.length > 0 ? newlyAcquired : undefined,
        contradictionId,
      },
    };

    const triggerHit =
      targetId === 'irene' ||
      targetId === 'sebastian' ||
      contradiction.severity === 'fatal';
    return triggerHit
      ? createCounterattackIfNeeded(
          updatedState,
          'hit_truth',
          contradiction.severity,
        )
      : updatedState;
  }

  // 出错惩罚
  const nextCredibility = clamp(state.credibility - 10);
  const nextSuspicion = {
    ...state.suspicion,
    player: clamp(state.suspicion.player + 12),
  };
  const nextTrust = {
    ...state.trust,
    [targetId]: clamp(state.trust[targetId] - 8),
  };

  const nextLogs = appendLog(state.eventLog, {
    round: state.round,
    phase: 'roundtable',
    type: 'expose_fail',
    actorId: 'player',
    targetId,
    evidenceId,
    contradictionId,
    summary: `错误指证风波：林澈误用《${EVIDENCES[evidenceId].name}》质疑${CHARACTERS[targetId].shortName}，未能命中要害，公信力下降至 ${nextCredibility}。`,
  });

  const updatedState: GameState = {
    ...state,
    roundtableActionsRemaining: remainingActions,
    credibility: nextCredibility,
    suspicion: nextSuspicion,
    trust: nextTrust,
    eventLog: nextLogs,
    lastActionFeedback: {
      kind: 'danger',
      title: '拍桌失误：物证与证词并不矛盾',
      detail: `公信力 -10（当前 ${nextCredibility}），全场对你的怀疑 +12，${CHARACTERS[targetId].shortName}对你信任 -8。`,
    },
  };

  return createCounterattackIfNeeded(updatedState, 'wrong_expose');
}

export function tacticalAction(
  state: GameState,
  targetAiId: AiCharacterId,
  stanceType: StanceType,
): GameState {
  if (
    state.phase !== 'roundtable' ||
    state.activeCounterattack !== null ||
    state.roundtableActionsRemaining <= 0 ||
    !state.aliveIds.includes(targetAiId)
  ) {
    return state;
  }

  const targetName = CHARACTERS[targetAiId].shortName;
  let nextSuspicion = { ...state.suspicion };
  let nextTrust = { ...state.trust };
  let title = '';
  let detail = '';

  if (stanceType === 'press') {
    const hasUnexposedLie = CONTRADICTION_LIST.some(
      (c) =>
        c.characterId === targetAiId &&
        !state.exposedContradictionIds.includes(c.id),
    );
    const susGain = hasUnexposedLie ? 14 : 10;
    nextSuspicion[targetAiId] = clamp(nextSuspicion[targetAiId] + susGain);
    nextTrust[targetAiId] = clamp(nextTrust[targetAiId] - 8);
    title = `追问施压：${targetName}`;
    detail = `你紧盯${targetName}的言辞破绽步步紧逼，其受怀疑度 +${susGain}，对你信任 -8。`;
  } else if (stanceType === 'soothe') {
    const isInnocent = INNOCENT_IDS.includes(targetAiId);
    const trustGain = isInnocent ? 18 : 14;
    nextTrust[targetAiId] = clamp(nextTrust[targetAiId] + trustGain);
    nextSuspicion.player = clamp(nextSuspicion.player - 4);
    title = `安抚拉拢：${targetName}`;
    detail = `你主动缓和气氛并释出善意，${targetName}对你信任 +${trustGain}，你自身怀疑 -4。`;
  } else {
    const strongCred = state.credibility >= 35;
    const targetSusGain = strongCred ? 10 : 5;
    const playerSusDrop = strongCred ? 6 : 3;
    nextSuspicion[targetAiId] = clamp(
      nextSuspicion[targetAiId] + targetSusGain,
    );
    nextSuspicion.player = clamp(nextSuspicion.player - playerSusDrop);
    nextTrust[targetAiId] = clamp(nextTrust[targetAiId] - 6);
    title = `转移矛头：${targetName}`;
    detail = strongCred
      ? `你凭借公信力将舆论焦点引向${targetName}（其怀疑 +${targetSusGain}，你怀疑 -${playerSusDrop}，对方信任 -6）。`
      : `由于公信力低于 35 说服力折半，${targetName}怀疑 +${targetSusGain}，你怀疑 -${playerSusDrop}，对方信任 -6。`;
  }

  const nextLogs = appendLog(state.eventLog, {
    round: state.round,
    phase: 'roundtable',
    type: 'stance',
    actorId: 'player',
    targetId: targetAiId,
    stanceType,
    summary: `${title}：${detail}`,
  });

  return {
    ...state,
    roundtableActionsRemaining: state.roundtableActionsRemaining - 1,
    suspicion: nextSuspicion,
    trust: nextTrust,
    eventLog: nextLogs,
    lastActionFeedback: {
      kind: stanceType === 'soothe' ? 'success' : 'info',
      title,
      detail,
    },
  };
}

export function resolveCounterattack(
  state: GameState,
  option: CounterattackOption,
  allyId?: AiCharacterId,
): GameState {
  if (state.phase !== 'roundtable' || state.activeCounterattack === null) {
    return state;
  }

  const evt = state.activeCounterattack;
  let nextCredibility = state.credibility;
  let nextSuspicion = { ...state.suspicion };
  let nextTrust = { ...state.trust };
  let detail = '';

  if (option === 'self_prove') {
    if (!evt.canSelfProve) {
      return {
        ...state,
        lastActionFeedback: {
          kind: 'warning',
          title: '物证不足以自证',
          detail: '需至少持有 2 件核心物证或《撕成两半的遗嘱草案》，请改选盟友力保或冷静辩解。',
        },
      };
    }
    nextCredibility = clamp(state.credibility + 8);
    nextSuspicion.player = clamp(state.suspicion.player - 10);
    detail = '你亮出调查线索自证清白，稳住了圆桌话语权（公信力 +8，自身怀疑 -10）。';
  } else if (option === 'ally_vouch') {
    const chosenAlly =
      allyId && evt.eligibleAllies.includes(allyId)
        ? allyId
        : evt.eligibleAllies[0];
    if (!chosenAlly) {
      return {
        ...state,
        lastActionFeedback: {
          kind: 'warning',
          title: '暂无高信任盟友',
          detail: '当前没有信任度 ≥ 60 的存活宾客愿为你出面担保，请选择其他回应。',
        },
      };
    }
    nextSuspicion.player = clamp(state.suspicion.player - 12);
    nextTrust[chosenAlly] = clamp(state.trust[chosenAlly] + 5);
    detail = `${CHARACTERS[chosenAlly].shortName}站出来为你做人品担保，有效化解了围攻（自身怀疑 -12，${CHARACTERS[chosenAlly].shortName}信任 +5）。`;
  } else {
    nextSuspicion.player = clamp(state.suspicion.player + 8);
    nextCredibility = clamp(state.credibility - 5);
    detail = '你保持冷静勉强辩解，暂压下风波但仍留有疑影（自身怀疑 +8，公信力 -5）。';
  }

  const nextLogs = appendLog(state.eventLog, {
    round: state.round,
    phase: 'roundtable',
    type: 'counterattack_resolve',
    actorId: 'player',
    targetId: evt.attackerId,
    summary: `应对反咬：${detail}`,
  });

  return {
    ...state,
    credibility: nextCredibility,
    suspicion: nextSuspicion,
    trust: nextTrust,
    activeCounterattack: null,
    eventLog: nextLogs,
    lastActionFeedback: {
      kind: option === 'calm_defense' ? 'warning' : 'success',
      title: '反咬风波已化解',
      detail,
    },
  };
}

export function finishRoundtable(state: GameState): GameState {
  if (state.phase !== 'roundtable') {
    return state;
  }
  if (state.activeCounterattack !== null) {
    return {
      ...state,
      lastActionFeedback: {
        kind: 'warning',
        title: '请先应对当前反咬指控',
        detail: '反咬风波尚未平息，处理完毕后即可立刻进入公开唱票。',
      },
    };
  }
  return {
    ...state,
    phase: 'voting',
    lastActionFeedback: {
      kind: 'info',
      title: '进入公开唱票阶段',
      detail: '请选择一名宾客投票放逐锁入地下室，其余存活宾客将逐一亮票并陈述理由。',
    },
  };
}

function getCurrentRoundTargetMaxSeverity(
  state: GameState,
  targetId: CharacterId,
): ContradictionSeverity | null {
  let maxRank = 0;
  let maxSev: ContradictionSeverity | null = null;
  for (const cid of state.exposedInCurrentRound) {
    const item = CONTRADICTIONS[cid];
    if (item.characterId === targetId) {
      const rank = SEVERITY_RANK[item.severity];
      if (rank > maxRank) {
        maxRank = rank;
        maxSev = item.severity;
      }
    }
  }
  return maxSev;
}

function hasMajorOrFatalExposed(state: GameState, targetId: CharacterId): boolean {
  return state.exposedContradictionIds.some((cid) => {
    const item = CONTRADICTIONS[cid];
    return (
      item.characterId === targetId &&
      (item.severity === 'major' || item.severity === 'fatal')
    );
  });
}

function getTotalExposedCountForTarget(
  state: GameState,
  targetId: CharacterId,
): number {
  return state.exposedContradictionIds.filter(
    (cid) => CONTRADICTIONS[cid].characterId === targetId,
  ).length;
}

function getCurrentRoundExposedCountForTarget(
  state: GameState,
  targetId: CharacterId,
): number {
  return state.exposedInCurrentRound.filter(
    (cid) => CONTRADICTIONS[cid].characterId === targetId,
  ).length;
}

export function buildVoteReason(
  voter: AiCharacterId,
  target: CharacterId,
  state: GameState,
): string {
  const targetName = CHARACTERS[target].shortName;
  const voterTrust = state.trust[voter];

  // 槽位 2：遮掩者倒戈槽位
  const sebastianFlipped =
    state.coverupFlipped || state.suspicion.irene >= 78;
  if (voter === 'sebastian' && sebastianFlipped && target === 'irene') {
    if (state.coverupFlipped) {
      return `《篡改病历的焦角副本》已经彻彻底底揭穿了交易，艾琳正是投毒并逼我隐瞒死因的主谋，我必须投票给${targetName}自保！`;
    }
    return `艾琳的怀疑度已飙升至 ${state.suspicion.irene}，所有关键疑点全指向她，我不会再替${targetName}遮掩！`;
  }

  // 槽位 1：物证拆穿槽位（优先本回合，其次累计）
  const exposedLog = [...state.eventLog]
    .reverse()
    .find(
      (l) =>
        l.type === 'expose_success' &&
        l.targetId === target &&
        l.evidenceId !== undefined,
    );
  if (exposedLog && exposedLog.evidenceId) {
    const evName = EVIDENCES[exposedLog.evidenceId].name;
    return `《${evName}》已经摆在桌面，${targetName}在圆桌上的说辞前后矛盾、根本无法自圆其说，这票我投${targetName}。`;
  }

  // 槽位 3a：投给玩家时的真实原因（错指风波 / 公信力 / 信任度）
  if (target === 'player') {
    const failLog = [...state.eventLog]
      .reverse()
      .find((l) => l.type === 'expose_fail');
    if (failLog && failLog.evidenceId) {
      return `林律师此前错拿《${EVIDENCES[failLog.evidenceId].name}》胡乱拍桌、公信力仅剩 ${state.credibility}，难以服众，我只能先防备林澈。`;
    }
    if (state.credibility < 50 || voterTrust < 48) {
      return `林律师当前公信力仅 ${state.credibility}（我对你信任度仅 ${voterTrust}），手握遗嘱隐情却拿不出令我信服的铁证，我投${targetName}。`;
    }
    return `比起其他已见端倪的宾客，林律师一直掌握着遗嘱与信托底细，眼下${targetName}的嫌疑分数最高，我选择投你。`;
  }

  // 槽位 3b：夜间遇害事件 + 怀疑度或博弈记录槽位
  if (state.murderedIds.length > 0) {
    const victimName =
      CHARACTERS[state.murderedIds[state.murderedIds.length - 1]].shortName;
    return `${victimName}昨晚才刚刚惨死在黑夜里，${targetName}目前受怀疑度高达 ${state.suspicion[target]} 且一直未能自证清白，这票必须投给${targetName}！`;
  }

  const pressLog = [...state.eventLog]
    .reverse()
    .find(
      (l) =>
        l.type === 'stance' &&
        l.targetId === target &&
        l.round === state.round &&
        (l.stanceType === 'press' || l.stanceType === 'deflect'),
    );
  if (pressLog) {
    return `经过刚才圆桌上的交锋追问，${targetName}的受怀疑度升至 ${state.suspicion[target]}，对比全场局势，我决定把票投给${targetName}。`;
  }

  if (state.clearedInnocents.includes(voter)) {
    return `我已如实交代自身隐情洗清了嫌疑，目前场上以${targetName}（怀疑度 ${state.suspicion[target]}）的动向最为可疑，我投${targetName}。`;
  }

  return `综合第 ${state.round} 夜各方陈述与动机疑点，${targetName}当前的怀疑度达到 ${state.suspicion[target]}，在我看来嫌疑最大，因此投票放逐${targetName}。`;
}

function computeAiVoteTarget(
  voter: AiCharacterId,
  state: GameState,
): { targetId: CharacterId; scoreBreakdown: Partial<Record<CharacterId, number>> } {
  const candidates = state.aliveIds.filter((c) => c !== voter);
  const scores: Partial<Record<CharacterId, number>> = {};

  // 先算出存活候选中基础 suspicion 最高值，供维克多性格修正使用
  const maxBaseSuspicion = Math.max(
    ...candidates.map((c) => state.suspicion[c]),
  );

  const coreEvidenceCount = state.collectedEvidenceIds.filter(
    (eid) => EVIDENCES[eid].isCore,
  ).length;
  const hasExposedIreneOrSebastian = state.exposedContradictionIds.some(
    (cid) => {
      const ch = CONTRADICTIONS[cid].characterId;
      return ch === 'irene' || ch === 'sebastian';
    },
  );
  const sebastianFlipped =
    state.coverupFlipped || state.suspicion.irene >= 78;

  for (const c of candidates) {
    let score = state.suspicion[c];

    // 1. 已核实无辜者减分
    if (state.clearedInnocents.includes(c) && isInnocentId(voter)) {
      score -= 15;
    }

    // 2. 本回合刚被拍穿谎言且不在 clearedInnocents 中的加权
    const maxSev = getCurrentRoundTargetMaxSeverity(state, c);
    if (maxSev && !state.clearedInnocents.includes(c)) {
      score += SEVERITY_VOTE_WEIGHT[maxSev];
    }

    // 3. 无辜者阵营逻辑
    if (isInnocentId(voter)) {
      if (c === 'player') {
        score +=
          (50 - state.trust[voter]) * 0.65 - (state.credibility - 50) * 0.45;
        if (voter === 'clara' && state.trust.clara >= 65) {
          score -= 15;
        }
      }
      if (voter === 'victor' && state.suspicion[c] === maxBaseSuspicion) {
        score += 6;
      }
      if (voter === 'arthur' && hasMajorOrFatalExposed(state, c)) {
        score += 12;
      }
    }

    // 4. 遮掩者逻辑
    if (voter === 'sebastian') {
      if (!sebastianFlipped) {
        if (c === 'irene') {
          score -= 999;
        } else if (c === 'player') {
          score += 18 + (55 - state.trust.sebastian) * 0.4;
        } else if (isInnocentId(c)) {
          score += 8;
        }
      } else if (c === 'irene') {
        score += 65;
      }
    }

    // 5. 真凶逻辑
    if (voter === 'irene') {
      const playerThreat = coreEvidenceCount >= 3 || hasExposedIreneOrSebastian;
      if (c === 'player' && playerThreat) {
        score += 26;
      }
      if (
        isInnocentId(c) &&
        state.suspicion[c] >= state.suspicion.player + 15
      ) {
        score += 18;
      }
    }

    scores[c] = Number(score.toFixed(2));
  }

  let bestTarget = candidates[0];
  let bestScore = scores[bestTarget] ?? -Infinity;

  for (const c of candidates.slice(1)) {
    const s = scores[c] ?? -Infinity;
    if (
      s > bestScore ||
      (s === bestScore &&
        (state.suspicion[c] > state.suspicion[bestTarget] ||
          (state.suspicion[c] === state.suspicion[bestTarget] &&
            TIE_BREAKER_ORDER.indexOf(c) < TIE_BREAKER_ORDER.indexOf(bestTarget))))
    ) {
      bestTarget = c;
      bestScore = s;
    }
  }

  return { targetId: bestTarget, scoreBreakdown: scores };
}

function resolveTieDeterministic(
  tiedIds: CharacterId[],
  state: GameState,
): { exiledId: CharacterId; tieBreakerNote: string } {
  const tiedNames = tiedIds.map((id) => CHARACTERS[id].shortName).join('、');

  // 规则 1：取 suspicion 最高者
  const maxSus = Math.max(...tiedIds.map((id) => state.suspicion[id]));
  const step1 = tiedIds.filter((id) => state.suspicion[id] === maxSus);
  if (step1.length === 1) {
    return {
      exiledId: step1[0],
      tieBreakerNote: `出现平票（${tiedNames}），依平票裁定规则第 1 条「当前受怀疑度最高者优先」，由${CHARACTERS[step1[0]].shortName}（怀疑度 ${maxSus}）被放逐。`,
    };
  }

  // 规则 2：若 player 在内，credibility < 50 裁定 player 出局；否则从其余平票者筛选
  let step2 = step1;
  if (step1.includes('player')) {
    if (state.credibility < 50) {
      return {
        exiledId: 'player',
        tieBreakerNote: `出现平票（${tiedNames}）且怀疑度相同，依规则第 2 条「律师公信力低于 50（当前 ${state.credibility}）须担责出局」，裁定林澈被放逐。`,
      };
    }
    const others = step1.filter((id) => id !== 'player');
    if (others.length === 1) {
      return {
        exiledId: others[0],
        tieBreakerNote: `出现平票（${tiedNames}），因林澈公信力达标（${state.credibility} ≥ 50）免于裁定，由${CHARACTERS[others[0]].shortName}被放逐。`,
      };
    }
    if (others.length > 1) {
      step2 = others;
    }
  }

  // 规则 3：本回合被拍穿谎言次数较多者（若仍平手再参考累计）
  const maxRoundExposed = Math.max(
    ...step2.map((id) => getCurrentRoundExposedCountForTarget(state, id)),
  );
  const step3 = step2.filter(
    (id) => getCurrentRoundExposedCountForTarget(state, id) === maxRoundExposed,
  );
  if (step3.length === 1) {
    return {
      exiledId: step3[0],
      tieBreakerNote: `出现平票（${tiedNames}），依规则第 3 条「本回合被拍穿谎言次数较多者优先」，裁定${CHARACTERS[step3[0]].shortName}被放逐。`,
    };
  }

  const maxTotalExposed = Math.max(
    ...step3.map((id) => getTotalExposedCountForTarget(state, id)),
  );
  const step3b = step3.filter(
    (id) => getTotalExposedCountForTarget(state, id) === maxTotalExposed,
  );
  if (step3b.length === 1) {
    return {
      exiledId: step3b[0],
      tieBreakerNote: `出现平票（${tiedNames}），依累计被拆穿谎言次数较多者规则，裁定${CHARACTERS[step3b[0]].shortName}被放逐。`,
    };
  }

  // 规则 4：固定顺位保底
  const sorted = [...step3b].sort(
    (a, b) => TIE_BREAKER_ORDER.indexOf(a) - TIE_BREAKER_ORDER.indexOf(b),
  );
  return {
    exiledId: sorted[0],
    tieBreakerNote: `出现平票（${tiedNames}）且多项指标均相等，依规则第 4 条「固定宾客顺位保底裁定」，由${CHARACTERS[sorted[0]].shortName}被放逐。`,
  };
}

export function resolveVoting(
  state: GameState,
  playerTargetId: CharacterId,
): GameState {
  if (state.phase !== 'voting') {
    return state;
  }
  if (
    playerTargetId === 'player' ||
    !state.aliveIds.includes(playerTargetId)
  ) {
    return {
      ...state,
      lastActionFeedback: {
        kind: 'warning',
        title: '无效投票目标',
        detail: '不可自投、不可弃票，只能选择一名存活的宾客进行放逐。',
      },
    };
  }

  const votes: VoteCast[] = [
    {
      voterId: 'player',
      targetId: playerTargetId,
      reason: `林澈整合本回合证物与圆桌对质线索，投票放逐${CHARACTERS[playerTargetId].shortName}。`,
    },
  ];

  for (const id of state.aliveIds) {
    if (id === 'player') {
      continue;
    }
    const aiId = id as AiCharacterId;
    const { targetId, scoreBreakdown } = computeAiVoteTarget(aiId, state);
    const reason = buildVoteReason(aiId, targetId, state);
    votes.push({
      voterId: aiId,
      targetId,
      reason,
      scoreBreakdown,
    });
  }

  const tally: Partial<Record<CharacterId, number>> = {};
  for (const v of votes) {
    tally[v.targetId] = (tally[v.targetId] ?? 0) + 1;
  }

  const maxVotes = Math.max(...Object.values(tally).map((n) => n ?? 0));
  const tiedIds = (Object.keys(tally) as CharacterId[]).filter(
    (cid) => (tally[cid] ?? 0) === maxVotes,
  );

  const isTie = tiedIds.length > 1;
  let exiledId: CharacterId;
  let tieBreakerNote: string | null = null;

  if (isTie) {
    const resolved = resolveTieDeterministic(tiedIds, state);
    exiledId = resolved.exiledId;
    tieBreakerNote = resolved.tieBreakerNote;
  } else {
    exiledId = tiedIds[0];
  }

  const resolution: VoteResolution = {
    round: state.round,
    votes,
    tally,
    exiledId,
    isTie,
    tiedIds,
    tieBreakerNote,
  };

  const nextAliveIds = state.aliveIds.filter((id) => id !== exiledId);
  const nextExiledIds = [...state.exiledIds, exiledId];

  let nextLogs = appendLog(state.eventLog, {
    round: state.round,
    phase: 'voting',
    type: 'vote',
    actorId: 'system',
    targetId: exiledId,
    summary: `第 ${state.round} 夜公开唱票结束：${votes
      .map((v) => `${CHARACTERS[v.voterId].shortName}→${CHARACTERS[v.targetId].shortName}`)
      .join('，')}。${isTie ? tieBreakerNote : ''}`,
  });

  nextLogs = appendLog(nextLogs, {
    round: state.round,
    phase: 'voting',
    type: 'exile',
    actorId: 'system',
    targetId: exiledId,
    summary: `${CHARACTERS[exiledId].name}被众人锁入地下室放逐。`,
  });

  const baseState: GameState = {
    ...state,
    aliveIds: nextAliveIds,
    exiledIds: nextExiledIds,
    lastVoteResolution: resolution,
    eventLog: nextLogs,
  };

  if (exiledId === 'player') {
    const endingReport = buildEndingReport(
      baseState,
      'scapegoat',
      null,
      null,
      false,
      false,
    );
    const endLogs = appendLog(nextLogs, {
      round: state.round,
      phase: 'ended',
      type: 'ending',
      actorId: 'system',
      summary: `结局达成：${endingReport.title}。`,
    });
    return {
      ...baseState,
      phase: 'ended',
      eventLog: endLogs,
      endingReport,
      lastActionFeedback: {
        kind: 'danger',
        title: '你被投票放逐了',
        detail: '地下室沉重的铁门在你身后关上，真正的凶手仍在楼上笑看风雪。',
      },
    };
  }

  if (exiledId === 'irene') {
    return {
      ...baseState,
      phase: 'final_accusation',
      lastActionFeedback: {
        kind: 'success',
        title: '真凶艾琳已被控制！',
        detail: '艾琳已被锁入地下室，请完成最后的「关键作案物证与动机指控」以正式结案！',
      },
    };
  }

  if (state.round === 3) {
    const endingReport = buildEndingReport(
      baseState,
      'three_nights_lost',
      null,
      null,
      false,
      false,
    );
    const endLogs = appendLog(nextLogs, {
      round: state.round,
      phase: 'ended',
      type: 'ending',
      actorId: 'system',
      summary: `结局达成：${endingReport.title}。`,
    });
    return {
      ...baseState,
      phase: 'ended',
      eventLog: endLogs,
      endingReport,
      lastActionFeedback: {
        kind: 'danger',
        title: '三夜失守：救援已至，真凶逍遥法外',
        detail: '第三夜终局放逐未能锁定艾琳，暴风雪散去后真相随之埋葬。',
      },
    };
  }

  return {
    ...baseState,
    phase: 'night_event',
    lastActionFeedback: {
      kind: 'warning',
      title: `${CHARACTERS[exiledId].shortName}已被放逐`,
      detail: '夜幕降临，山风呼啸，城堡内的隐患似乎仍未消除……',
    },
  };
}

export function advanceNightEvent(state: GameState): GameState {
  if (state.phase !== 'night_event') {
    return state;
  }

  if (state.round === 1) {
    const victimId =
      NIGHT_MURDER_PRIORITY.find((id) => state.aliveIds.includes(id)) ?? null;
    const nextAlive = victimId
      ? state.aliveIds.filter((id) => id !== victimId)
      : state.aliveIds;
    const nextMurdered = victimId
      ? [...state.murderedIds, victimId]
      : state.murderedIds;

    let nextLogs = appendLog(state.eventLog, {
      round: 1,
      phase: 'night_event',
      type: 'night_blackout',
      actorId: 'system',
      summary:
        '深夜暴雪彻底堵死柴油发电机室外排气管，渡鸦堡全面断电陷入黑暗，仅余烛火与壁炉微光。',
    });

    if (victimId) {
      nextLogs = appendLog(nextLogs, {
        round: 1,
        phase: 'night_event',
        type: 'night_murder',
        actorId: 'irene',
        targetId: victimId,
        summary: `夜间惨案：${CHARACTERS[victimId].name}在暗夜独自核查线索时遭真凶袭击遇害！`,
      });
    }

    const nextRound: RoundNumber = 2;
    const nextBriefing = BRIEFINGS[nextRound];
    nextLogs = appendLog(nextLogs, {
      round: nextRound,
      phase: 'briefing',
      type: 'briefing',
      actorId: 'system',
      summary: `${nextBriefing.headline}：全部 8 件核心物证的双通道补搜点已解锁。`,
    });

    const nightSummary = {
      round: 1 as RoundNumber,
      headline: '暴雪断电与暗夜谋杀',
      description: victimId
        ? `凌晨暴风雪堵死排气管导致全堡彻底停电。更令人战栗的是，${CHARACTERS[victimId].name}在暗夜排查途中遭到灭口！这证明真正的凶手仍在场上。`
        : '凌晨暴风雪堵死排气管导致全堡彻底停电，渡鸦堡陷入一片漆黑。',
      victimId,
      unlockedHint:
        '第 2 夜「核心物证双通道」已全面激活：即使首夜跳过了某些房间，搜查其余房间同样可以收集全部核心铁证！',
    };

    return {
      ...state,
      round: nextRound,
      phase: 'briefing' as Phase,
      aliveIds: nextAlive,
      murderedIds: nextMurdered,
      isPowerOutage: true,
      exposedInCurrentRound: [],
      counterattackTriggeredThisRound: false,
      activeCounterattack: null,
      actionPoints: 3,
      roundtableActionsRemaining: 4,
      lastNightSummary: nightSummary,
      eventLog: nextLogs,
      lastActionFeedback: {
        kind: 'danger',
        title: nightSummary.headline,
        detail: nightSummary.description,
      },
    };
  }

  // round === 2 结束：触发终局对决夜警报，绝不再减员，保证第 3 夜至少 3 人
  const nextRound: RoundNumber = 3;
  const nextBriefing = BRIEFINGS[nextRound];
  const nextLogs = appendLog(state.eventLog, {
    round: nextRound,
    phase: 'briefing',
    type: 'briefing',
    actorId: 'system',
    summary: `${nextBriefing.headline}：黎明铲雪队即将抵达，这是最后一次锁定真凶的机会。`,
  });

  const nightSummary = {
    round: 2 as RoundNumber,
    headline: '暴风雪封山最后通牒',
    description:
      '幸存者们在烛火旁彼此戒备熬过整夜，所幸无人再遭毒手。暴雪已近尾声，清晨山路一通，此夜将是最后的对决。',
    victimId: null,
    unlockedHint:
      '若仍有尚未取齐的 8 件核心物证，请利用第 3 夜最后的 3 点行动点从双通道房间补全证据链。',
  };

  return {
    ...state,
    round: nextRound,
    phase: 'briefing' as Phase,
    exposedInCurrentRound: [],
    counterattackTriggeredThisRound: false,
    activeCounterattack: null,
    actionPoints: 3,
    roundtableActionsRemaining: 4,
    lastNightSummary: nightSummary,
    eventLog: nextLogs,
    lastActionFeedback: {
      kind: 'warning',
      title: nightSummary.headline,
      detail: nightSummary.description,
    },
  };
}

export function submitFinalAccusation(
  state: GameState,
  evidenceId: AccusationEvidenceOptionId,
  motiveId: MotiveId,
): GameState {
  if (state.phase !== 'final_accusation') {
    return state;
  }

  const caughtMastermind =
    state.exiledIds.includes('irene') && !state.exiledIds.includes('player');
  const correctEvidence =
    evidenceId !== 'accuse_intuition_fallback' &&
    CORRECT_ACCUSATION_EVIDENCE_IDS.includes(evidenceId) &&
    state.collectedEvidenceIds.includes(evidenceId);
  const correctMotive = MOTIVE_OPTIONS.some(
    (m) => m.id === motiveId && m.isCorrect,
  );
  const innocentCasualties = getInnocentCasualties(state);

  const endingType: EndingType =
    caughtMastermind &&
    correctEvidence &&
    correctMotive &&
    innocentCasualties <= 1
      ? 'perfect_truth'
      : 'pyrrhic_closure';

  const endingReport = buildEndingReport(
    state,
    endingType,
    evidenceId,
    motiveId,
    correctEvidence,
    correctMotive,
  );

  const nextLogs = appendLog(state.eventLog, {
    round: state.round,
    phase: 'ended',
    type: 'ending',
    actorId: 'player',
    targetId: 'irene',
    evidenceId:
      evidenceId === 'accuse_intuition_fallback' ? undefined : evidenceId,
    summary: `终局结案：${endingReport.title}（物证${
      correctEvidence ? '准确' : '有偏差'
    }，动机${correctMotive ? '准确' : '有偏差'}，无辜者损失 ${innocentCasualties} 人）。`,
  });

  return {
    ...state,
    phase: 'ended',
    eventLog: nextLogs,
    endingReport,
    lastActionFeedback: {
      kind: endingType === 'perfect_truth' ? 'success' : 'warning',
      title: endingReport.title,
      detail: endingReport.subtitle,
    },
  };
}
