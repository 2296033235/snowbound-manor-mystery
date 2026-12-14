import { afterEach, describe, expect, it } from 'vitest';
import {
  AI_CHARACTER_IDS,
  CONTRADICTION_LIST,
  CORE_EVIDENCE_IDS,
  INNOCENT_IDS,
  NIGHT_MURDER_PRIORITY,
  ROOM_LIST,
} from '../src/data/caseData';
import {
  advanceFromBriefing,
  advanceNightEvent,
  buildVoteReason,
  createInitialState,
  finishInvestigation,
  finishRoundtable,
  getRoomAvailableEvidence,
  getRoundtableStatements,
  investigateRoom,
  presentEvidence,
  probeCharacter,
  resolveCounterattack,
  resolveVoting,
  submitFinalAccusation,
  tacticalAction,
} from '../src/engine/gameEngine';
import type {
  AiCharacterId,
  GameState,
} from '../src/types/game';
import {
  ENDING_STORAGE_KEY,
  loadEndingProgress,
  recordEndingResult,
  resetEndingProgress,
} from '../src/utils/storage';

function cloneSnapshot<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

describe('Challenger 探针 1：状态不可变性与重复操作防重入', () => {
  it('investigateRoom：同一房间重复调用不破坏不可变性、不重复扣减 AP、不产生重复物证', () => {
    const s0 = advanceFromBriefing(createInitialState());
    const s0Snapshot = cloneSnapshot(s0);

    // 对同一个 GameState 重复调用两次，原状态必须保持完全不可变
    const branchA = investigateRoom(s0, 'study');
    const branchB = investigateRoom(s0, 'study');
    expect(s0).toEqual(s0Snapshot);
    expect(branchA.collectedEvidenceIds).toEqual(branchB.collectedEvidenceIds);
    expect(branchA.actionPoints).toBe(2);
    expect(branchB.actionPoints).toBe(2);

    // 连续对同一房间再次搜查：AP 不再扣减，物证不重复，不新增 investigate 日志
    const afterSecond = investigateRoom(branchA, 'study');
    expect(afterSecond.actionPoints).toBe(2);
    expect(afterSecond.collectedEvidenceIds).toEqual(branchA.collectedEvidenceIds);
    expect(new Set(afterSecond.collectedEvidenceIds).size).toBe(
      afterSecond.collectedEvidenceIds.length,
    );
    expect(afterSecond.eventLog.length).toBe(branchA.eventLog.length);
    expect(afterSecond.lastActionFeedback?.title).toBe('当前已搜彻');
  });

  it('investigateRoom：第 2 夜在已搜过的房间仅补全双通道物证，若物证已从主房间取得则不扣 AP', () => {
    let state = advanceFromBriefing(createInitialState());
    // 第 1 夜搜完 study、hall、cellar，已包含 ev_charred_rag 和 ev_pill_bottle
    state = investigateRoom(state, 'study');
    state = investigateRoom(state, 'hall');
    state = investigateRoom(state, 'cellar');
    state = finishInvestigation(state);
    state = tacticalAction(state, 'victor', 'press');
    state = tacticalAction(state, 'victor', 'press');
    state = finishRoundtable(state);
    state = resolveVoting(state, 'victor');
    state = advanceNightEvent(state);
    state = advanceFromBriefing(state);

    expect(state.round).toBe(2);
    expect(state.actionPoints).toBe(3);
    // study 的 fallback 为 ev_charred_rag 和 ev_pill_bottle，均已在第 1 夜拿过
    expect(getRoomAvailableEvidence(state, 'study')).toEqual([]);
    const afterStudyR2 = investigateRoom(state, 'study');
    expect(afterStudyR2.actionPoints).toBe(3);
    expect(new Set(afterStudyR2.collectedEvidenceIds).size).toBe(
      afterStudyR2.collectedEvidenceIds.length,
    );
  });

  it('probeCharacter：同回合重复试探同一 AI 不扣 AP、不重复加信任度、不重复发放奖励物证', () => {
    const s0 = advanceFromBriefing(createInitialState());
    const s0Snapshot = cloneSnapshot(s0);

    const s1 = probeCharacter(s0, 'victor');
    expect(s0).toEqual(s0Snapshot);
    expect(s1.actionPoints).toBe(2);
    expect(s1.trust.victor).toBe(51); // 45 + 6
    expect(s1.collectedEvidenceIds).toContain('ev_brass_key');
    expect(s1.probedCharactersByRound[1]).toEqual(['victor']);

    const s2 = probeCharacter(s1, 'victor');
    expect(s2.actionPoints).toBe(2);
    expect(s2.trust.victor).toBe(51);
    expect(s2.probedCharactersByRound[1]).toEqual(['victor']);
    expect(
      s2.collectedEvidenceIds.filter((id) => id === 'ev_brass_key').length,
    ).toBe(1);
    expect(s2.eventLog.length).toBe(s1.eventLog.length);

    // 若事先通过搜查 corridor 已取得 ev_brass_key，再试探 victor 也不产生重复
    let sAlt = advanceFromBriefing(createInitialState());
    sAlt = investigateRoom(sAlt, 'corridor');
    const keyCountBefore = sAlt.collectedEvidenceIds.filter(
      (id) => id === 'ev_brass_key',
    ).length;
    expect(keyCountBefore).toBe(1);
    sAlt = probeCharacter(sAlt, 'victor');
    expect(
      sAlt.collectedEvidenceIds.filter((id) => id === 'ev_brass_key').length,
    ).toBe(1);
  });

  it('presentEvidence：对已拆穿矛盾、未收集物证或反咬期间重复调用均不会损坏状态或重复扣减 Action', () => {
    let state = advanceFromBriefing(createInitialState());
    state = investigateRoom(state, 'hall'); // ev_charred_rag, ev_tampered_power, ev_burned_letter
    state = finishInvestigation(state);

    const beforeExpose = cloneSnapshot(state);
    const exposed = presentEvidence(state, 'c_arthur_blackout', 'ev_tampered_power');
    expect(state).toEqual(beforeExpose);
    expect(exposed.roundtableActionsRemaining).toBe(3);
    expect(exposed.exposedContradictionIds).toEqual(['c_arthur_blackout']);
    expect(exposed.credibility).toBe(77);

    // 再次对已拆穿矛盾 c_arthur_blackout 调用 presentEvidence
    const dupExposed = presentEvidence(
      exposed,
      'c_arthur_blackout',
      'ev_tampered_power',
    );
    expect(dupExposed).toBe(exposed);
    expect(dupExposed.roundtableActionsRemaining).toBe(3);
    expect(dupExposed.exposedContradictionIds).toEqual(['c_arthur_blackout']);
    expect(dupExposed.credibility).toBe(77);

    // 出示未收集物证（ev_broken_clock 未搜查）不生效且不扣 Action
    const uncollectedAttempt = presentEvidence(
      exposed,
      'c_sebastian_time',
      'ev_broken_clock',
    );
    expect(uncollectedAttempt).toBe(exposed);

    // 触发 fatal 反咬后，未解决反咬前继续调用 presentEvidence / tacticalAction 均被拦截
    const triggered = presentEvidence(exposed, 'c_irene_rag', 'ev_charred_rag');
    expect(triggered.activeCounterattack).not.toBeNull();
    expect(triggered.roundtableActionsRemaining).toBe(2);

    const blockedPresent = presentEvidence(
      triggered,
      'c_clara_greenhouse',
      'ev_burned_letter',
    );
    const blockedTactical = tacticalAction(triggered, 'irene', 'press');
    expect(blockedPresent).toBe(triggered);
    expect(blockedTactical).toBe(triggered);
  });

  it('非对应阶段调用各阶段方法均安全返回原状态引用且不报错', () => {
    const briefingState = createInitialState();
    expect(investigateRoom(briefingState, 'study')).toBe(briefingState);
    expect(probeCharacter(briefingState, 'irene')).toBe(briefingState);
    expect(finishInvestigation(briefingState)).toBe(briefingState);
    expect(
      presentEvidence(briefingState, 'c_irene_rag', 'ev_charred_rag'),
    ).toBe(briefingState);
    expect(tacticalAction(briefingState, 'irene', 'press')).toBe(briefingState);
    expect(resolveCounterattack(briefingState, 'calm_defense')).toBe(
      briefingState,
    );
    expect(finishRoundtable(briefingState)).toBe(briefingState);
    expect(resolveVoting(briefingState, 'irene')).toBe(briefingState);
    expect(advanceNightEvent(briefingState)).toBe(briefingState);
    expect(
      submitFinalAccusation(
        briefingState,
        'accuse_intuition_fallback',
        'motive_paintings',
      ),
    ).toBe(briefingState);

    const invState = advanceFromBriefing(briefingState);
    expect(advanceFromBriefing(invState)).toBe(invState);
    expect(finishRoundtable(invState)).toBe(invState);
    expect(resolveVoting(invState, 'victor')).toBe(invState);
    expect(advanceNightEvent(invState)).toBe(invState);

    // 终局后所有状态流转函数均保持幂等拦截
    const rt = finishInvestigation(invState);
    let winState = rt;
    for (let i = 0; i < 4; i++) {
      winState = tacticalAction(winState, 'irene', 'press');
    }
    winState = finishRoundtable(winState);
    winState = resolveVoting(winState, 'irene');
    expect(winState.phase).toBe('final_accusation');
    expect(resolveVoting(winState, 'victor')).toBe(winState);

    const endedState = submitFinalAccusation(
      winState,
      'accuse_intuition_fallback',
      'motive_paintings',
    );
    expect(endedState.phase).toBe('ended');
    expect(advanceFromBriefing(endedState)).toBe(endedState);
    expect(investigateRoom(endedState, 'study')).toBe(endedState);
    expect(probeCharacter(endedState, 'victor')).toBe(endedState);
    expect(finishInvestigation(endedState)).toBe(endedState);
    expect(tacticalAction(endedState, 'victor', 'soothe')).toBe(endedState);
    expect(finishRoundtable(endedState)).toBe(endedState);
    expect(resolveVoting(endedState, 'victor')).toBe(endedState);
    expect(advanceNightEvent(endedState)).toBe(endedState);
    expect(
      submitFinalAccusation(
        endedState,
        'accuse_intuition_fallback',
        'motive_paintings',
      ),
    ).toBe(endedState);
  });
});

describe('Challenger 探针 2：第 1 夜放逐不同角色组合对第 2/3 夜的连锁影响', () => {
  it('情景 1：第 1 夜放逐 sebastian 后第 2 夜自动夜杀 clara，第 2/3 夜绝不再出现 sebastian 或 clara，且其余房间仍可集齐全部 8 件核心物证', () => {
    let state = advanceFromBriefing(createInitialState());
    // 第 1 夜跳过 conservatory（故意只搜 study, cellar, corridor）
    state = investigateRoom(state, 'study');
    state = investigateRoom(state, 'cellar');
    state = investigateRoom(state, 'corridor');
    state = finishInvestigation(state);

    // 拆穿 sebastian 两条谎言确保第 1 夜放逐 sebastian
    state = presentEvidence(state, 'c_sebastian_time', 'ev_broken_clock');
    state = presentEvidence(state, 'c_sebastian_pills', 'ev_pill_bottle');
    if (state.activeCounterattack) {
      state = resolveCounterattack(state, 'self_prove');
    }
    state = finishRoundtable(state);
    state = resolveVoting(state, 'sebastian');

    expect(state.lastVoteResolution?.exiledId).toBe('sebastian');
    expect(state.exiledIds).toContain('sebastian');
    expect(state.aliveIds).not.toContain('sebastian');
    expect(state.phase).toBe('night_event');

    // 第 2 夜自动夜杀优先级首位 clara
    state = advanceNightEvent(state);
    expect(state.round).toBe(2);
    expect(state.murderedIds).toEqual(['clara']);
    expect(state.lastNightSummary?.victimId).toBe('clara');
    expect(new Set(state.aliveIds)).toEqual(
      new Set(['player', 'irene', 'victor', 'arthur']),
    );

    // 验证第 2 夜陈述、试探、投票绝不出现 sebastian 或 clara
    const r2Statements = getRoundtableStatements(state);
    expect(r2Statements.some((s) => s.characterId === 'sebastian')).toBe(false);
    expect(r2Statements.some((s) => s.characterId === 'clara')).toBe(false);

    state = advanceFromBriefing(state);
    const apBeforeInvalidProbe = state.actionPoints;
    const afterProbeSeb = probeCharacter(state, 'sebastian');
    expect(afterProbeSeb.actionPoints).toBe(apBeforeInvalidProbe);
    const afterProbeClara = probeCharacter(afterProbeSeb, 'clara');
    expect(afterProbeClara.actionPoints).toBe(apBeforeInvalidProbe);

    // 第 2 夜补搜 hall 与 conservatory（即便跳过了第 1 夜其他搜查方式也不靠试探，仍可集齐全部 8 件核心物证）
    state = investigateRoom(afterProbeClara, 'hall');
    state = investigateRoom(state, 'conservatory');
    for (const coreId of CORE_EVIDENCE_IDS) {
      expect(state.collectedEvidenceIds).toContain(coreId);
    }

    // 第 2 夜放逐 victor，验证投票名单不包含 sebastian/clara 且无效目标被拒
    state = finishInvestigation(state);
    state = tacticalAction(state, 'victor', 'press');
    state = tacticalAction(state, 'victor', 'press');
    state = finishRoundtable(state);

    const rejectedSeb = resolveVoting(state, 'sebastian');
    expect(rejectedSeb.phase).toBe('voting');
    expect(rejectedSeb.aliveIds).toEqual(state.aliveIds);
    expect(rejectedSeb.exiledIds).toEqual(state.exiledIds);
    expect(rejectedSeb.lastVoteResolution).toEqual(state.lastVoteResolution);
    expect(rejectedSeb.lastActionFeedback?.title).toBe('无效投票目标');

    const rejectedClara = resolveVoting(state, 'clara');
    expect(rejectedClara.phase).toBe('voting');
    expect(rejectedClara.aliveIds).toEqual(state.aliveIds);
    expect(rejectedClara.exiledIds).toEqual(state.exiledIds);
    expect(rejectedClara.lastVoteResolution).toEqual(state.lastVoteResolution);
    expect(rejectedClara.lastActionFeedback?.title).toBe('无效投票目标');
    state = resolveVoting(state, 'victor');
    expect(state.lastVoteResolution?.exiledId).toBe('victor');
    for (const v of state.lastVoteResolution!.votes) {
      expect(['sebastian', 'clara']).not.toContain(v.voterId);
      expect(['sebastian', 'clara']).not.toContain(v.targetId);
    }

    // 推进至第 3 夜，再次验证 sebastian/clara/victor 彻底不出现在第 3 夜陈述/试探/投票中
    state = advanceNightEvent(state);
    expect(state.round).toBe(3);
    expect(new Set(state.aliveIds)).toEqual(new Set(['player', 'irene', 'arthur']));
    const r3Statements = getRoundtableStatements(state);
    expect(
      r3Statements.every((s) => ['irene', 'arthur'].includes(s.characterId)),
    ).toBe(true);

    state = advanceFromBriefing(state);
    expect(probeCharacter(state, 'sebastian').actionPoints).toBe(3);
    state = finishInvestigation(state);
    for (let i = 0; i < 4; i++) {
      state = tacticalAction(state, 'arthur', 'press');
    }
    state = finishRoundtable(state);
    state = resolveVoting(state, 'arthur');
    for (const v of state.lastVoteResolution!.votes) {
      expect(['sebastian', 'clara', 'victor']).not.toContain(v.voterId);
      expect(['sebastian', 'clara', 'victor']).not.toContain(v.targetId);
    }
    expect(state.lastVoteResolution?.exiledId).toBe('arthur');
    expect(state.phase).toBe('ended');
    expect(state.endingReport?.endingType).toBe('three_nights_lost');
  });

  it('情景 2：第 1 夜放逐 clara 后，第 2 夜自动顺延夜杀下一优先级无辜者 arthur，绝不夜杀 player、irene 或已放逐的 clara', () => {
    let state = advanceFromBriefing(createInitialState());
    state = finishInvestigation(state);

    // 第 1 夜连续施压 clara 将其怀疑度推至 81，在投票中放逐 clara
    for (let i = 0; i < 4; i++) {
      state = tacticalAction(state, 'clara', 'press');
    }
    expect(state.suspicion.clara).toBe(81);
    state = finishRoundtable(state);
    state = resolveVoting(state, 'clara');

    expect(state.lastVoteResolution?.exiledId).toBe('clara');
    expect(state.exiledIds).toEqual(['clara']);
    expect(state.phase).toBe('night_event');

    // 验证顺延至 NIGHT_MURDER_PRIORITY 的第 2 位 arthur
    expect(NIGHT_MURDER_PRIORITY[0]).toBe('clara');
    expect(NIGHT_MURDER_PRIORITY[1]).toBe('arthur');

    state = advanceNightEvent(state);
    expect(state.round).toBe(2);
    expect(state.murderedIds).toEqual(['arthur']);
    expect(state.lastNightSummary?.victimId).toBe('arthur');
    expect(state.murderedIds).not.toContain('player');
    expect(state.murderedIds).not.toContain('irene');
    expect(state.murderedIds).not.toContain('clara');
    expect(new Set(state.aliveIds)).toEqual(
      new Set(['player', 'irene', 'victor', 'sebastian']),
    );

    const r2Statements = getRoundtableStatements(state);
    expect(r2Statements.some((s) => s.characterId === 'clara')).toBe(false);
    expect(r2Statements.some((s) => s.characterId === 'arthur')).toBe(false);
  });
});

describe('Challenger 探针 3：极端数值边界与遮掩者倒戈阈值', () => {
  it('公信力砸到 0 后再次错拍/冷静辩解绝不出现负数，且所有 trust 与 suspicion 始终严格钳位在 [0, 100]', () => {
    // 1) 自然流程推进至公信力归零（第 1 夜放逐 victor 后，第 2 夜连错 4 次）
    let state = advanceFromBriefing(createInitialState());
    state = investigateRoom(state, 'study'); // 取 ev_broken_clock 供错拍
    state = finishInvestigation(state);

    // 第 1 夜：错拍 2 次 (cred 65 -> 55 -> 45, player susp 20 -> 32 -> 44) + 施压 victor 2 次 (60)
    state = presentEvidence(state, 'c_arthur_blackout', 'ev_broken_clock');
    state = presentEvidence(state, 'c_arthur_blackout', 'ev_broken_clock');
    state = tacticalAction(state, 'victor', 'press');
    state = tacticalAction(state, 'victor', 'press');
    expect(state.credibility).toBe(45);
    state = finishRoundtable(state);
    state = resolveVoting(state, 'victor');
    expect(state.lastVoteResolution?.exiledId).toBe('victor');
    state = advanceNightEvent(state);

    // 第 2 夜：连错 4 次，第 1 次跌至 35 触发反咬并选 calm_defense (-5 -> 30)，第 2/3/4 次 30 -> 20 -> 10 -> 0
    state = advanceFromBriefing(state);
    state = finishInvestigation(state);
    state = presentEvidence(state, 'c_arthur_blackout', 'ev_broken_clock');
    expect(state.credibility).toBe(35);
    expect(state.activeCounterattack).not.toBeNull();
    state = resolveCounterattack(state, 'calm_defense');
    expect(state.credibility).toBe(30);

    state = presentEvidence(state, 'c_arthur_blackout', 'ev_broken_clock');
    expect(state.credibility).toBe(20);
    state = presentEvidence(state, 'c_arthur_blackout', 'ev_broken_clock');
    expect(state.credibility).toBe(10);
    state = presentEvidence(state, 'c_arthur_blackout', 'ev_broken_clock');
    expect(state.credibility).toBe(0);
    expect(state.suspicion.player).toBe(100);

    // 2) 直接构造在 credibility === 0 且仍有 roundtableActionsRemaining 时再次错拍与 calm_defense，验证仍为 0 而不为负
    const atZeroCredState: GameState = {
      ...state,
      roundtableActionsRemaining: 3,
      counterattackTriggeredThisRound: false,
      activeCounterattack: null,
    };
    const afterWrongAtZero = presentEvidence(
      atZeroCredState,
      'c_arthur_blackout',
      'ev_broken_clock',
    );
    expect(afterWrongAtZero.credibility).toBe(0);
    expect(afterWrongAtZero.suspicion.player).toBe(100);
    expect(afterWrongAtZero.activeCounterattack).not.toBeNull();

    const afterCalmAtZero = resolveCounterattack(afterWrongAtZero, 'calm_defense');
    expect(afterCalmAtZero.credibility).toBe(0);
    expect(afterCalmAtZero.suspicion.player).toBe(100);

    // 3) 验证 trust 上下界 [0, 100] 与 suspicion.player 下界 0 钳位
    let clampProbe = finishInvestigation(advanceFromBriefing(createInitialState()));
    clampProbe = {
      ...clampProbe,
      trust: {
        ...clampProbe.trust,
        clara: 95,
        irene: 3,
      },
      suspicion: {
        ...clampProbe.suspicion,
        player: 2,
        irene: 96,
      },
    };
    // soothe clara (+18 -> clamp 100), suspicion.player (-4 -> clamp 0)
    clampProbe = tacticalAction(clampProbe, 'clara', 'soothe');
    expect(clampProbe.trust.clara).toBe(100);
    expect(clampProbe.suspicion.player).toBe(0);

    // press irene (+14 -> clamp 100, trust -8 -> clamp 0)
    clampProbe = tacticalAction(clampProbe, 'irene', 'press');
    expect(clampProbe.suspicion.irene).toBe(100);
    expect(clampProbe.trust.irene).toBe(0);
  });

  it('sebastian 未被拆穿 c_sebastian_blackmail 时，suspicion.irene === 77 不倒戈，=== 78 准确触发倒戈投向 irene', () => {
    let base = advanceFromBriefing(createInitialState());
    base = finishInvestigation(base);
    base = finishRoundtable(base);

    expect(base.coverupFlipped).toBe(false);
    expect(base.exposedContradictionIds).not.toContain('c_sebastian_blackmail');

    // 临界下侧：suspicion.irene === 77，sebastian 不倒戈（给 irene -999，不投 irene）
    const at77: GameState = {
      ...base,
      suspicion: {
        ...base.suspicion,
        irene: 77,
        player: 20,
      },
    };
    const res77 = resolveVoting(at77, 'irene');
    const sebVote77 = res77.lastVoteResolution!.votes.find(
      (v) => v.voterId === 'sebastian',
    )!;
    expect(sebVote77.targetId).not.toBe('irene');
    expect(sebVote77.scoreBreakdown?.irene).toBeLessThan(-900);

    // 精确阈值：suspicion.irene === 78，sebastian 触发倒戈（+65 投向 irene）
    const at78: GameState = {
      ...base,
      suspicion: {
        ...base.suspicion,
        irene: 78,
        player: 20,
      },
    };
    const res78 = resolveVoting(at78, 'irene');
    const sebVote78 = res78.lastVoteResolution!.votes.find(
      (v) => v.voterId === 'sebastian',
    )!;
    expect(sebVote78.targetId).toBe('irene');
    expect(sebVote78.scoreBreakdown?.irene).toBe(78 + 65);
    expect(sebVote78.reason).toContain('78');
    expect(sebVote78.reason).not.toContain('篡改病历的焦角副本');

    // 自然流程验证：未搜证直接施压 irene 4 次使其 suspicion >= 78，sebastian 亦同样倒戈投 irene
    let natural = finishInvestigation(advanceFromBriefing(createInitialState()));
    for (let i = 0; i < 4; i++) {
      natural = tacticalAction(natural, 'irene', 'press');
    }
    expect(natural.coverupFlipped).toBe(false);
    expect(natural.suspicion.irene).toBe(84);
    natural = finishRoundtable(natural);
    natural = resolveVoting(natural, 'irene');
    const sebNaturalVote = natural.lastVoteResolution!.votes.find(
      (v) => v.voterId === 'sebastian',
    )!;
    expect(sebNaturalVote.targetId).toBe('irene');
    expect(natural.lastVoteResolution?.exiledId).toBe('irene');
  });

  it('立场博弈 press / soothe / deflect 在 credibility < 35 与 >= 35 下的精确数值变化与 eventLog 记录', () => {
    let state = advanceFromBriefing(createInitialState());
    state = investigateRoom(state, 'hall'); // 拿 ev_tampered_power
    state = finishInvestigation(state);

    // 1) press：目标存在未拆穿谎言时 +14，所有谎言已拆穿后 +10
    const beforePressUnexposed = state.suspicion.arthur;
    const beforeTrustArthur = state.trust.arthur;
    state = tacticalAction(state, 'arthur', 'press');
    expect(state.suspicion.arthur).toBe(beforePressUnexposed + 14);
    expect(state.trust.arthur).toBe(beforeTrustArthur - 8);
    expect(state.eventLog[state.eventLog.length - 1]).toMatchObject({
      type: 'stance',
      actorId: 'player',
      targetId: 'arthur',
    });

    // 拆穿 arthur 唯一谎言 c_arthur_blackout 后再次 press，只加 +10
    state = presentEvidence(state, 'c_arthur_blackout', 'ev_tampered_power');
    const susAfterExpose = state.suspicion.arthur;
    const trustAfterExpose = state.trust.arthur;
    state = tacticalAction(state, 'arthur', 'press');
    expect(state.suspicion.arthur).toBe(susAfterExpose + 10);
    expect(state.trust.arthur).toBe(trustAfterExpose - 8);

    // 2) soothe：无辜者 +18 信任，非无辜者（irene/sebastian）+14 信任，自身怀疑 -4
    const claraTrustBefore = state.trust.clara;
    const playerSusBefore = state.suspicion.player;
    state = tacticalAction(state, 'clara', 'soothe');
    expect(state.trust.clara).toBe(claraTrustBefore + 18);
    expect(state.suspicion.player).toBe(playerSusBefore - 4);

    // 重置剩余行动点测试非无辜者 soothe
    let sNonInnocent: GameState = { ...state, roundtableActionsRemaining: 4 };
    const ireneTrustBefore = sNonInnocent.trust.irene;
    const pSus2 = sNonInnocent.suspicion.player;
    sNonInnocent = tacticalAction(sNonInnocent, 'irene', 'soothe');
    expect(sNonInnocent.trust.irene).toBe(ireneTrustBefore + 14);
    expect(sNonInnocent.suspicion.player).toBe(pSus2 - 4);

    // 3) deflect：credibility === 35 (>=35) 时不折半（target +10, player -6, trust -6）
    const atCred35: GameState = {
      ...sNonInnocent,
      credibility: 35,
      roundtableActionsRemaining: 4,
      suspicion: { ...sNonInnocent.suspicion, player: 40, victor: 32 },
      trust: { ...sNonInnocent.trust, victor: 45 },
    };
    const afterDeflect35 = tacticalAction(atCred35, 'victor', 'deflect');
    expect(afterDeflect35.suspicion.victor).toBe(42);
    expect(afterDeflect35.suspicion.player).toBe(34);
    expect(afterDeflect35.trust.victor).toBe(39);
    const log35 = afterDeflect35.eventLog[afterDeflect35.eventLog.length - 1];
    expect(log35.type).toBe('stance');
    expect(log35.summary).not.toContain('折半');

    // 4) deflect：credibility === 34 (<35) 时严格折半（target +5, player -3, trust -6）
    const atCred34: GameState = {
      ...atCred35,
      credibility: 34,
    };
    const afterDeflect34 = tacticalAction(atCred34, 'victor', 'deflect');
    expect(afterDeflect34.suspicion.victor).toBe(37);
    expect(afterDeflect34.suspicion.player).toBe(37);
    expect(afterDeflect34.trust.victor).toBe(39);
    const log34 = afterDeflect34.eventLog[afterDeflect34.eventLog.length - 1];
    expect(log34.type).toBe('stance');
    expect(log34.summary).toContain('公信力低于 35 说服力折半');
  });

  it('全部 11 条矛盾均被拆穿后，getRoundtableStatements(state) 仍返回非空动态陈述且无报错', () => {
    let state = advanceFromBriefing(createInitialState());
    for (const room of ROOM_LIST) {
      state = { ...state, actionPoints: 3 };
      state = investigateRoom(state, room.id);
    }
    state = finishInvestigation(state);
    state = { ...state, round: 2 };

    // 依次真实调用 presentEvidence 拆穿全部 11 条矛盾（期间若触发反咬则正常解除并补充行动点模拟连续质询）
    for (const item of CONTRADICTION_LIST) {
      state = {
        ...state,
        roundtableActionsRemaining: 4,
        activeCounterattack: null,
      };
      state = presentEvidence(state, item.id, item.requiredEvidenceId);
      if (state.activeCounterattack) {
        state = resolveCounterattack(state, 'self_prove');
      }
    }

    expect(state.exposedContradictionIds.length).toBe(11);
    expect(state.coverupFlipped).toBe(true);
    for (const innocentId of INNOCENT_IDS) {
      expect(state.clearedInnocents).toContain(innocentId);
    }

    // 场景 A：同回合刚拆穿全部 11 条（含 exposedInCurrentRound 与动态槽位）
    const slotsSameRound = getRoundtableStatements(state);
    expect(slotsSameRound.length).toBeGreaterThanOrEqual(AI_CHARACTER_IDS.length);
    const dynamicSlotsA = slotsSameRound.filter((s) => s.contradictionId === null);
    expect(dynamicSlotsA.length).toBe(AI_CHARACTER_IDS.length);
    for (const slot of slotsSameRound) {
      expect(slot.text.trim().length).toBeGreaterThan(0);
    }
    for (const dyn of dynamicSlotsA) {
      expect(dyn.suspectSpan).toBeNull();
      expect(dyn.isExposed).toBe(false);
    }

    // 场景 B：跨回合（exposedInCurrentRound 清空，仅留动态陈述）
    const nextRoundState: GameState = {
      ...state,
      round: 3,
      exposedInCurrentRound: [],
      murderedIds: ['clara'],
      aliveIds: ['player', 'irene', 'sebastian', 'victor', 'arthur'],
    };
    const slotsNextRound = getRoundtableStatements(nextRoundState);
    expect(slotsNextRound.length).toBe(4);
    for (const slot of slotsNextRound) {
      expect(slot.contradictionId).toBeNull();
      expect(slot.text.trim().length).toBeGreaterThan(0);
      expect(slot.characterId).not.toBe('clara');
    }

    // 验证 buildVoteReason 在该极端状态下也无异常
    for (const ai of ['irene', 'sebastian', 'victor', 'arthur'] as AiCharacterId[]) {
      const reason = buildVoteReason(ai, 'irene', nextRoundState);
      expect(reason.trim().length).toBeGreaterThan(5);
    }
  });
});

describe('Challenger 探针 4：持久化与异常容错（storage.ts）', () => {
  const originalWindowDescriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    'window',
  );

  function installMockStorage(mockStorage: Partial<Storage>) {
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      writable: true,
      value: {
        localStorage: mockStorage,
      },
    });
  }

  afterEach(() => {
    if (originalWindowDescriptor) {
      Object.defineProperty(globalThis, 'window', originalWindowDescriptor);
    } else {
      delete (globalThis as Record<string, unknown>).window;
    }
  });

  it('无 window 环境（SSR/纯 Node）下 loadEndingProgress / recordEndingResult / resetEndingProgress 均不抛异常', () => {
    delete (globalThis as Record<string, unknown>).window;
    const loaded = loadEndingProgress();
    expect(loaded.unlockedEndings).toEqual([]);
    expect(loaded.totalRuns).toBe(0);

    const recorded = recordEndingResult('perfect_truth');
    expect(recorded.unlockedEndings).toEqual(['perfect_truth']);
    expect(recorded.totalRuns).toBe(1);

    const reset = resetEndingProgress();
    expect(reset.unlockedEndings).toEqual([]);
    expect(reset.totalRuns).toBe(0);
  });

  it('localStorage 写入畸形 JSON、null/数组、非法结局 ID 与缺失/非法字段时安全降级清洗', () => {
    const store = new Map<string, string>();
    installMockStorage({
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    });

    // 1) 畸形 JSON / JSON null / JSON 数组
    for (const malformed of ['{bad json', 'null', '123', '"oops"', '[]']) {
      store.set(ENDING_STORAGE_KEY, malformed);
      const res = loadEndingProgress();
      expect(res.unlockedEndings).toEqual([]);
      expect(res.totalRuns).toBe(0);
      expect(res.lastEnding).toBeUndefined();
    }

    // 2) 非法结局 ID + 重复合法 ID + 负数 totalRuns + 非法 lastEnding
    store.set(
      ENDING_STORAGE_KEY,
      JSON.stringify({
        unlockedEndings: [
          'perfect_truth',
          'hacked_ending',
          'perfect_truth',
          42,
          null,
          'scapegoat',
        ],
        totalRuns: -5,
        lastEnding: 'unknown_ending',
        updatedAt: 12345,
      }),
    );
    const cleaned = loadEndingProgress();
    expect(cleaned.unlockedEndings).toEqual(['perfect_truth', 'scapegoat']);
    expect(cleaned.totalRuns).toBe(2); // 回退为去重后的 unlockedEndings.length
    expect(cleaned.lastEnding).toBeUndefined();
    expect(typeof cleaned.updatedAt).toBe('string');

    // 3) 缺失字段（空对象）与小数 totalRuns 向下取整
    store.set(ENDING_STORAGE_KEY, JSON.stringify({}));
    expect(loadEndingProgress()).toMatchObject({
      unlockedEndings: [],
      totalRuns: 0,
      lastEnding: undefined,
    });

    store.set(
      ENDING_STORAGE_KEY,
      JSON.stringify({
        unlockedEndings: ['three_nights_lost'],
        totalRuns: 4.8,
        lastEnding: 'three_nights_lost',
      }),
    );
    expect(loadEndingProgress()).toMatchObject({
      unlockedEndings: ['three_nights_lost'],
      totalRuns: 4,
      lastEnding: 'three_nights_lost',
    });
  });

  it('localStorage.getItem / setItem / removeItem 抛异常（隐私模式/配额满）时绝不抛错并降级返回', () => {
    installMockStorage({
      getItem: () => {
        throw new Error('SecurityError: access denied');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {
        throw new Error('SecurityError: access denied');
      },
    });

    expect(() => loadEndingProgress()).not.toThrow();
    expect(loadEndingProgress().unlockedEndings).toEqual([]);
    expect(loadEndingProgress().totalRuns).toBe(0);

    expect(() => recordEndingResult('pyrrhic_closure')).not.toThrow();
    const res = recordEndingResult('pyrrhic_closure');
    expect(res.unlockedEndings).toEqual(['pyrrhic_closure']);
    expect(res.totalRuns).toBe(1);
    expect(res.lastEnding).toBe('pyrrhic_closure');

    expect(() => resetEndingProgress()).not.toThrow();
    expect(resetEndingProgress().unlockedEndings).toEqual([]);
  });

  it('重复记录同一结局不重复计入 unlockedEndings，但正确递增 totalRuns 并更新 lastEnding', () => {
    const store = new Map<string, string>();
    installMockStorage({
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    });

    let prog = recordEndingResult('perfect_truth');
    expect(prog.unlockedEndings).toEqual(['perfect_truth']);
    expect(prog.totalRuns).toBe(1);
    expect(prog.lastEnding).toBe('perfect_truth');

    prog = recordEndingResult('perfect_truth');
    expect(prog.unlockedEndings).toEqual(['perfect_truth']);
    expect(prog.totalRuns).toBe(2);

    prog = recordEndingResult('perfect_truth');
    expect(prog.unlockedEndings).toEqual(['perfect_truth']);
    expect(prog.totalRuns).toBe(3);

    prog = recordEndingResult('scapegoat');
    expect(prog.unlockedEndings).toEqual(['perfect_truth', 'scapegoat']);
    expect(prog.totalRuns).toBe(4);
    expect(prog.lastEnding).toBe('scapegoat');

    // 从持久化 JSON 重新读取校验一致
    const reloaded = loadEndingProgress();
    expect(reloaded.unlockedEndings).toEqual(['perfect_truth', 'scapegoat']);
    expect(reloaded.totalRuns).toBe(4);
    expect(reloaded.lastEnding).toBe('scapegoat');
  });
});
