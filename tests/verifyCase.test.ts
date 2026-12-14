import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  AI_CHARACTER_IDS,
  BRIEFINGS,
  CHARACTER_IDS,
  CHARACTERS,
  CONTRADICTION_LIST,
  CONTRADICTIONS,
  CORE_EVIDENCE_IDS,
  CORRECT_ACCUSATION_EVIDENCE_IDS,
  ENDINGS,
  EVIDENCE_LIST,
  EVIDENCES,
  INNOCENT_IDS,
  MOTIVE_OPTIONS,
  NIGHT_MURDER_PRIORITY,
  PROBE_DIALOGUES,
  ROOM_LIST,
  ROOMS,
  TRUTH_TIMELINE,
} from '../src/data/caseData';
import {
  advanceFromBriefing,
  advanceNightEvent,
  createInitialState,
  finishInvestigation,
  finishRoundtable,
  getRoomAvailableEvidence,
  getRoundtableStatements,
  investigateRoom,
  presentEvidence,
  resolveCounterattack,
  resolveVoting,
  submitFinalAccusation,
  tacticalAction,
} from '../src/engine/gameEngine';
import type {
  AiCharacterId,
  CharacterId,
  EvidenceId,
  GameState,
  RoomId,
  RoundNumber,
} from '../src/types/game';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

function assertValidRange(value: number, label: string) {
  expect(Number.isNaN(value), `${label} 不得为 NaN`).toBe(false);
  expect(Number.isFinite(value), `${label} 必须为有限数字`).toBe(true);
  expect(value, `${label} 不可小于 0`).toBeGreaterThanOrEqual(0);
  expect(value, `${label} 不可大于 100`).toBeLessThanOrEqual(100);
}

function assertStateInvariants(state: GameState) {
  // 1. 数值健康度（无 NaN / 越界）
  assertValidRange(state.credibility, 'credibility');
  expect(Number.isNaN(state.actionPoints)).toBe(false);
  expect(Number.isNaN(state.roundtableActionsRemaining)).toBe(false);
  expect(state.actionPoints).toBeGreaterThanOrEqual(0);
  expect(state.roundtableActionsRemaining).toBeGreaterThanOrEqual(0);

  for (const cid of CHARACTER_IDS) {
    assertValidRange(state.suspicion[cid], `suspicion.${cid}`);
  }
  for (const aiId of AI_CHARACTER_IDS) {
    assertValidRange(state.trust[aiId], `trust.${aiId}`);
  }

  // 2. 存活 / 放逐 / 遇害集合必须互斥且并集恰好覆盖全员 6 人
  const aliveSet = new Set(state.aliveIds);
  const exiledSet = new Set(state.exiledIds);
  const murderedSet = new Set(state.murderedIds);

  expect(aliveSet.size).toBe(state.aliveIds.length);
  expect(exiledSet.size).toBe(state.exiledIds.length);
  expect(murderedSet.size).toBe(state.murderedIds.length);

  for (const id of state.aliveIds) {
    expect(exiledSet.has(id)).toBe(false);
    expect(murderedSet.has(id)).toBe(false);
  }
  for (const id of state.exiledIds) {
    expect(murderedSet.has(id)).toBe(false);
  }

  const union = new Set([...state.aliveIds, ...state.exiledIds, ...state.murderedIds]);
  expect(union.size).toBe(CHARACTER_IDS.length);
  for (const id of CHARACTER_IDS) {
    expect(union.has(id)).toBe(true);
  }

  // 3. 已放逐或已遇害角色绝不可出现在圆桌陈述列表中
  const eliminated = new Set<CharacterId>([...state.exiledIds, ...state.murderedIds]);
  const statements = getRoundtableStatements(state);
  for (const slot of statements) {
    expect(eliminated.has(slot.characterId)).toBe(false);
    expect(aliveSet.has(slot.characterId)).toBe(true);
    expect(slot.text.trim().length).toBeGreaterThan(0);
    if (slot.suspectSpan !== null) {
      expect(slot.text.includes(slot.suspectSpan)).toBe(true);
    }
  }

  // 4. 若当前已产生投票结果，检查投票者/目标均未包含此前已淘汰角色，且每条唱票理由非空并引用真实上下文
  if (state.lastVoteResolution) {
    const res = state.lastVoteResolution;
    expect(res.votes.length).toBeGreaterThanOrEqual(2);
    const voterSet = new Set<CharacterId>();
    const contextNamePool = [
      ...CHARACTER_IDS.map((id) => CHARACTERS[id].shortName),
      ...CHARACTER_IDS.map((id) => CHARACTERS[id].name),
      ...EVIDENCE_LIST.map((ev) => ev.name),
      '怀疑度',
      '公信力',
      '信任度',
      '线索',
    ];

    for (const v of res.votes) {
      expect(voterSet.has(v.voterId)).toBe(false);
      voterSet.add(v.voterId);
      expect(v.voterId).not.toBe(v.targetId);
      expect(v.reason.trim().length).toBeGreaterThan(8);
      if (v.voterId !== 'player') {
        const hasContextRef = contextNamePool.some((kw) => v.reason.includes(kw));
        expect(
          hasContextRef,
          `AI(${v.voterId}) 唱票理由缺乏真实上下文引用: ${v.reason}`,
        ).toBe(true);
      }
    }

    if (res.isTie) {
      expect(res.tiedIds.length).toBeGreaterThan(1);
      expect(res.tieBreakerNote).not.toBeNull();
      expect((res.tieBreakerNote ?? '').trim().length).toBeGreaterThan(0);
      expect(res.tiedIds).toContain(res.exiledId);
    } else {
      expect(res.tiedIds.length).toBe(1);
      expect(res.tiedIds[0]).toBe(res.exiledId);
    }
  }
}

function listFilesRecursively(dir: string): string[] {
  const result: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      result.push(...listFilesRecursively(fullPath));
    } else if (entry.isFile()) {
      result.push(fullPath);
    }
  }
  return result;
}

describe('1. 结构完整性与引用一致性校验', () => {
  it('满足场景、物证、谎言矛盾、结局与角色阵营的体量底线', () => {
    expect(ROOM_LIST.length).toBeGreaterThanOrEqual(4);
    expect(ROOM_LIST.length).toBeLessThanOrEqual(5);
    expect(Object.keys(ROOMS).length).toBe(5);

    expect(EVIDENCE_LIST.length).toBeGreaterThanOrEqual(10);
    expect(EVIDENCE_LIST.length).toBe(14);

    expect(CONTRADICTION_LIST.length).toBeGreaterThanOrEqual(6);
    expect(CONTRADICTION_LIST.length).toBe(11);

    expect(Object.keys(ENDINGS).length).toBeGreaterThanOrEqual(4);
    expect(Object.keys(ENDINGS).length).toBe(4);

    expect(CHARACTER_IDS.length).toBe(6);
    expect(AI_CHARACTER_IDS.length).toBe(5);
    expect(INNOCENT_IDS.length).toBe(3);

    const allProfiles = Object.values(CHARACTERS);
    expect(allProfiles.filter((c) => c.role === 'investigator').length).toBe(1);
    expect(allProfiles.filter((c) => c.role === 'mastermind').length).toBe(1);
    expect(allProfiles.filter((c) => c.role === 'coverup').length).toBe(1);
    expect(allProfiles.filter((c) => c.role === 'innocent').length).toBe(3);

    for (const profile of allProfiles) {
      expect(profile.name.trim().length).toBeGreaterThan(0);
      expect(profile.title.trim().length).toBeGreaterThan(0);
      expect(profile.personality.trim().length).toBeGreaterThan(0);
      expect(profile.publicAlibi.trim().length).toBeGreaterThan(0);
      expect(profile.secretScandal.trim().length).toBeGreaterThan(0);
    }
  });

  it('14 件物证唯一 ID、主/备搜查房间、试探来源与关联角色全部有效', () => {
    const seenIds = new Set<EvidenceId>();
    for (const ev of EVIDENCE_LIST) {
      expect(seenIds.has(ev.id)).toBe(false);
      seenIds.add(ev.id);
      expect(EVIDENCES[ev.id]).toBe(ev);
      expect(ROOMS[ev.primaryRoom]).toBeDefined();

      if (ev.fallbackRoom !== null) {
        expect(ROOMS[ev.fallbackRoom]).toBeDefined();
        expect(ev.fallbackRoom).not.toBe(ev.primaryRoom);
        expect(ev.fallbackUnlockRound).not.toBeNull();
      } else {
        expect(ev.fallbackUnlockRound).toBeNull();
      }

      if (ev.probeRewardFrom) {
        for (const aiId of ev.probeRewardFrom) {
          expect(AI_CHARACTER_IDS).toContain(aiId);
          expect(PROBE_DIALOGUES[aiId].rewardEvidenceId).toBe(ev.id);
        }
      }

      expect(ev.relatedCharacters.length).toBeGreaterThan(0);
      for (const cid of ev.relatedCharacters) {
        expect(CHARACTER_IDS).toContain(cid);
      }
      expect(ev.name.trim().length).toBeGreaterThan(0);
      expect(ev.summary.trim().length).toBeGreaterThan(0);
      expect(ev.detail.trim().length).toBeGreaterThan(0);
    }
  });

  it('11 处 CONTRADICTION_LIST 的角色、物证、数值 delta 与 suspectSpan 精确子串完全一致', () => {
    const seenIds = new Set<string>();
    for (const item of CONTRADICTION_LIST) {
      expect(seenIds.has(item.id)).toBe(false);
      seenIds.add(item.id);
      expect(CONTRADICTIONS[item.id]).toBe(item);

      expect(AI_CHARACTER_IDS).toContain(item.characterId);
      expect(CHARACTERS[item.characterId]).toBeDefined();
      expect(EVIDENCES[item.requiredEvidenceId]).toBeDefined();

      expect(item.suspectSpan.trim().length).toBeGreaterThan(0);
      expect(
        item.testimony.includes(item.suspectSpan),
        `矛盾 ${item.id} 的 suspectSpan 必须是 testimony 的精确非空子串`,
      ).toBe(true);
      expect(item.revealedTestimony.trim().length).toBeGreaterThan(0);

      expect(Number.isFinite(item.effect.credibilityDelta)).toBe(true);
      expect(Number.isFinite(item.effect.targetSuspicionDelta)).toBe(true);
      expect(Number.isFinite(item.effect.targetTrustDelta)).toBe(true);

      if (item.effect.extraSuspicionDeltas) {
        for (const [charKey, delta] of Object.entries(item.effect.extraSuspicionDeltas)) {
          expect(CHARACTER_IDS).toContain(charKey as CharacterId);
          expect(Number.isFinite(delta)).toBe(true);
        }
      }
      if (item.effect.bonusEvidenceId) {
        expect(EVIDENCES[item.effect.bonusEvidenceId]).toBeDefined();
      }
    }
  });

  it('PROBE_DIALOGUES、MOTIVE_OPTIONS、BRIEFINGS、TRUTH_TIMELINE 与 NIGHT_MURDER_PRIORITY 引用全部有效', () => {
    // PROBE_DIALOGUES
    for (const aiId of AI_CHARACTER_IDS) {
      const dlg = PROBE_DIALOGUES[aiId];
      expect(dlg).toBeDefined();
      expect(dlg.characterId).toBe(aiId);
      for (const r of [1, 2, 3] as RoundNumber[]) {
        expect(dlg.byRound[r].trim().length).toBeGreaterThan(0);
      }
      if (dlg.rewardEvidenceId) {
        expect(EVIDENCES[dlg.rewardEvidenceId]).toBeDefined();
        expect(EVIDENCES[dlg.rewardEvidenceId].probeRewardFrom).toContain(aiId);
      }
    }

    // MOTIVE_OPTIONS
    expect(MOTIVE_OPTIONS.length).toBe(4);
    const correctMotives = MOTIVE_OPTIONS.filter((m) => m.isCorrect);
    expect(correctMotives.length).toBe(1);
    for (const m of MOTIVE_OPTIONS) {
      expect(m.label.trim().length).toBeGreaterThan(0);
      expect(m.description.trim().length).toBeGreaterThan(0);
    }

    // CORRECT_ACCUSATION_EVIDENCE_IDS
    expect(CORRECT_ACCUSATION_EVIDENCE_IDS.length).toBeGreaterThanOrEqual(1);
    for (const evId of CORRECT_ACCUSATION_EVIDENCE_IDS) {
      expect(EVIDENCES[evId]).toBeDefined();
      expect(EVIDENCES[evId].isCore).toBe(true);
    }

    // BRIEFINGS
    for (const r of [1, 2, 3] as RoundNumber[]) {
      expect(BRIEFINGS[r]).toBeDefined();
      expect(BRIEFINGS[r].round).toBe(r);
      expect(BRIEFINGS[r].headline.trim().length).toBeGreaterThan(0);
      expect(BRIEFINGS[r].narration.trim().length).toBeGreaterThan(0);
      expect(BRIEFINGS[r].objective.trim().length).toBeGreaterThan(0);
    }

    // TRUTH_TIMELINE
    expect(TRUTH_TIMELINE.length).toBeGreaterThanOrEqual(5);
    for (const entry of TRUTH_TIMELINE) {
      expect(entry.time.trim().length).toBeGreaterThan(0);
      expect(entry.title.trim().length).toBeGreaterThan(0);
      expect(entry.description.trim().length).toBeGreaterThan(0);
      if (entry.roomId) {
        expect(ROOMS[entry.roomId]).toBeDefined();
      }
      for (const cid of entry.involvedIds) {
        expect(CHARACTER_IDS).toContain(cid);
      }
    }

    // NIGHT_MURDER_PRIORITY 不得包含玩家与真凶
    expect(NIGHT_MURDER_PRIORITY.length).toBe(4);
    expect(NIGHT_MURDER_PRIORITY).not.toContain('player');
    expect(NIGHT_MURDER_PRIORITY).not.toContain('irene');
    for (const aiId of NIGHT_MURDER_PRIORITY) {
      expect(AI_CHARACTER_IDS).toContain(aiId);
    }
  });
});

describe('2. 8 件核心必破物证双通道可达性证明', () => {
  const EXPECTED_CORE_IDS: EvidenceId[] = [
    'ev_broken_clock',
    'ev_terrace_snow',
    'ev_forged_paintings',
    'ev_charred_rag',
    'ev_tampered_power',
    'ev_pill_bottle',
    'ev_blackmail_record',
    'ev_aconite_clipping',
  ];

  it('8 件核心必破物证均同时配置了互不相同的 primaryRoom 与第 2 夜解锁的 fallbackRoom', () => {
    expect(CORE_EVIDENCE_IDS.length).toBe(8);
    expect(new Set(CORE_EVIDENCE_IDS)).toEqual(new Set(EXPECTED_CORE_IDS));

    for (const coreId of CORE_EVIDENCE_IDS) {
      const ev = EVIDENCES[coreId];
      expect(ev.isCore).toBe(true);
      expect(ROOMS[ev.primaryRoom]).toBeDefined();
      expect(ev.fallbackRoom).not.toBeNull();
      expect(ROOMS[ev.fallbackRoom as RoomId]).toBeDefined();
      expect(ev.fallbackRoom).not.toBe(ev.primaryRoom);
      expect(ev.fallbackUnlockRound).toBe(2);
    }
  });

  it('在全程彻底跳过任意 1 个房间且不试探任何 AI 的条件下，3 回合内通过其余 4 个房间均可 100% 集齐全部 8 件核心物证', () => {
    const allRooms = ROOM_LIST.map((r) => r.id);

    for (const skippedRoom of allRooms) {
      const allowedRooms = allRooms.filter((r) => r !== skippedRoom);
      let state = createInitialState();

      // 第 1 夜：搜查前 3 个允许房间，第 1 夜放逐一名非玩家非真凶角色触发第 2 夜
      state = advanceFromBriefing(state);
      for (const roomId of allowedRooms.slice(0, 3)) {
        state = investigateRoom(state, roomId);
      }
      state = finishInvestigation(state);
      state = finishRoundtable(state);
      state = resolveVoting(state, 'victor');
      if (state.phase === 'night_event') {
        state = advanceNightEvent(state);
      }

      // 若首夜因 AI 投票凑巧未结束而进入了第 2 夜（实际上上面第 1 夜 victor/irene 情况验证一下）
      if (state.phase === 'briefing') {
        state = advanceFromBriefing(state);
        // 第 2 夜搜第 4 个允许房间，并补搜已激活 fallback 的前 3 个房间
        for (const roomId of allowedRooms) {
          if (state.actionPoints > 0 && getRoomAvailableEvidence(state, roomId).length > 0) {
            state = investigateRoom(state, roomId);
          }
        }
        // 若仍有剩余 AP 留到第 3 夜再搜
        const missingAfterR2 = CORE_EVIDENCE_IDS.filter(
          (id) => !state.collectedEvidenceIds.includes(id),
        );
        if (missingAfterR2.length > 0) {
          state = finishInvestigation(state);
          state = finishRoundtable(state);
          const candidate = state.aliveIds.find(
            (id) => id !== 'player' && id !== 'irene',
          )!;
          state = resolveVoting(state, candidate);
          if (state.phase === 'night_event') {
            state = advanceNightEvent(state);
            state = advanceFromBriefing(state);
            for (const roomId of allowedRooms) {
              if (state.actionPoints > 0 && getRoomAvailableEvidence(state, roomId).length > 0) {
                state = investigateRoom(state, roomId);
              }
            }
          }
        }
      }

      for (const coreId of CORE_EVIDENCE_IDS) {
        expect(
          state.collectedEvidenceIds,
          `跳过房间 ${skippedRoom} 时仍应集齐核心物证 ${coreId}`,
        ).toContain(coreId);
      }
    }
  });

  it('第 1 夜仅搜 3 个房间的全部 C(5,3)=10 种组合，第 2–3 夜补搜其余房间即可 100% 集齐全部 8 件核心物证（无视 AI 存活与试探）', () => {
    const allRooms = ROOM_LIST.map((r) => r.id);
    const combinations: RoomId[][] = [];

    for (let i = 0; i < allRooms.length; i++) {
      for (let j = i + 1; j < allRooms.length; j++) {
        for (let k = j + 1; k < allRooms.length; k++) {
          combinations.push([allRooms[i], allRooms[j], allRooms[k]]);
        }
      }
    }
    expect(combinations.length).toBe(10);

    for (const r1Rooms of combinations) {
      let state = createInitialState();
      state = advanceFromBriefing(state);
      for (const r of r1Rooms) {
        state = investigateRoom(state, r);
      }
      expect(state.actionPoints).toBe(0);

      state = finishInvestigation(state);
      state = finishRoundtable(state);
      // 尽量推进到第 2 夜（若第 1 夜未抓真凶）
      const nonIreneTarget = state.aliveIds.find(
        (id) => id !== 'player' && id !== 'irene',
      ) as AiCharacterId;
      state = resolveVoting(state, nonIreneTarget);
      if (state.phase === 'night_event') {
        state = advanceNightEvent(state);
        state = advanceFromBriefing(state);
        const remainingRooms = allRooms.filter((r) => !r1Rooms.includes(r));
        for (const r of remainingRooms) {
          state = investigateRoom(state, r);
        }
      }

      for (const coreId of CORE_EVIDENCE_IDS) {
        expect(
          state.collectedEvidenceIds,
          `第 1 夜搜查 [${r1Rooms.join(',')}] 后第 2 夜补搜仍应集齐 ${coreId}`,
        ).toContain(coreId);
      }
    }
  });
});

describe('3. 多路径端到端状态机模拟与防软锁校验', () => {
  it('路径 A：搜证 → 拍桌拆穿无辜者/遮掩者/真凶并应对反咬 → 放逐艾琳 → 提交正确物证与动机 → perfect_truth', () => {
    let state = createInitialState();
    assertStateInvariants(state);

    // 第 1 夜：搜查 study、hall、corridor
    state = advanceFromBriefing(state);
    state = investigateRoom(state, 'study');
    state = investigateRoom(state, 'hall');
    state = investigateRoom(state, 'corridor');
    expect(state.actionPoints).toBe(0);
    // 已搜彻房间再次点击不扣 AP
    const afterEmptySearch = investigateRoom(state, 'study');
    expect(afterEmptySearch.actionPoints).toBe(0);

    state = finishInvestigation(state);
    assertStateInvariants(state);

    // 圆桌：1) 拆穿无辜者 arthur 自证清白；2) 拆穿遮掩者 sebastian 倒戈；3) 拆穿 irene fatal 谎言触发反咬并解决；4) 拆穿 irene 动机
    state = presentEvidence(state, 'c_arthur_blackout', 'ev_tampered_power');
    expect(state.clearedInnocents).toContain('arthur');
    expect(state.collectedEvidenceIds).toContain('ev_silver_tray_log');
    assertStateInvariants(state);

    state = presentEvidence(state, 'c_sebastian_blackmail', 'ev_blackmail_record');
    expect(state.coverupFlipped).toBe(true);
    expect(state.trust.sebastian).toBeGreaterThanOrEqual(70);
    // 命中 fatal 触发反咬
    expect(state.activeCounterattack).not.toBeNull();
    expect(state.activeCounterattack?.canSelfProve).toBe(true);
    // 反咬未解决时 finishRoundtable 被拦截
    expect(finishRoundtable(state).phase).toBe('roundtable');

    const actionsBeforeResolve = state.roundtableActionsRemaining;
    state = resolveCounterattack(state, 'self_prove');
    expect(state.activeCounterattack).toBeNull();
    expect(state.roundtableActionsRemaining).toBe(actionsBeforeResolve);
    assertStateInvariants(state);

    state = presentEvidence(state, 'c_irene_rag', 'ev_charred_rag');
    state = presentEvidence(state, 'c_irene_motive', 'ev_forged_paintings');
    expect(state.roundtableActionsRemaining).toBe(0);
    assertStateInvariants(state);

    // 确认已拆穿谎言反映在圆桌陈述中，且未留下已拆穿的矛盾未替换
    const slots = getRoundtableStatements(state);
    expect(
      slots.some((s) => s.contradictionId === 'c_irene_rag' && s.isExposed),
    ).toBe(true);

    state = finishRoundtable(state);
    expect(state.phase).toBe('voting');
    state = resolveVoting(state, 'irene');
    assertStateInvariants(state);

    expect(state.lastVoteResolution?.exiledId).toBe('irene');
    expect(state.phase).toBe('final_accusation');

    state = submitFinalAccusation(state, 'ev_charred_rag', 'motive_paintings');
    expect(state.phase).toBe('ended');
    expect(state.endingReport).not.toBeNull();
    expect(state.endingReport?.endingType).toBe('perfect_truth');
    expect(state.endingReport?.caughtMastermind).toBe(true);
    expect(state.endingReport?.correctEvidence).toBe(true);
    expect(state.endingReport?.correctMotive).toBe(true);
    expect(state.endingReport?.innocentCasualties).toBe(0);
    assertStateInvariants(state);
  });

  it('路径 B1：零物证保底指认路径（不搜证直接施压放逐艾琳 + 保底项 accuse_intuition_fallback）→ pyrrhic_closure', () => {
    let state = createInitialState();
    state = advanceFromBriefing(state);
    // 随时跳过搜证（剩余 3 AP 直接跳过）
    state = finishInvestigation(state);
    expect(state.collectedEvidenceIds.length).toBe(0);

    // 仅使用 4 次施压立场博弈把 irene 怀疑度抬到 >= 78 使 sebastian 倒戈且全员投 irene
    for (let i = 0; i < 4; i++) {
      state = tacticalAction(state, 'irene', 'press');
    }
    expect(state.suspicion.irene).toBeGreaterThanOrEqual(78);

    state = finishRoundtable(state);
    state = resolveVoting(state, 'irene');
    assertStateInvariants(state);
    expect(state.lastVoteResolution?.exiledId).toBe('irene');
    expect(state.phase).toBe('final_accusation');

    // 无核心物证时仍可通过保底直觉项顺利结案而不卡死
    state = submitFinalAccusation(
      state,
      'accuse_intuition_fallback',
      'motive_paintings',
    );
    expect(state.phase).toBe('ended');
    expect(state.endingReport?.endingType).toBe('pyrrhic_closure');
    expect(state.endingReport?.correctEvidence).toBe(false);
    expect(state.endingReport?.correctMotive).toBe(true);
    assertStateInvariants(state);
  });

  it('路径 B2：选对物证但错选动机，或牺牲 >=2 名无辜者时即使选对物证与动机仍落入 pyrrhic_closure', () => {
    // 子变体 A：正确物证 + 错误动机
    let stateA = createInitialState();
    stateA = advanceFromBriefing(stateA);
    stateA = investigateRoom(stateA, 'hall'); // 得 ev_charred_rag
    stateA = finishInvestigation(stateA);
    stateA = presentEvidence(stateA, 'c_irene_rag', 'ev_charred_rag');
    if (stateA.activeCounterattack) {
      stateA = resolveCounterattack(stateA, 'calm_defense');
    }
    stateA = tacticalAction(stateA, 'irene', 'press');
    stateA = tacticalAction(stateA, 'irene', 'press');
    stateA = finishRoundtable(stateA);
    stateA = resolveVoting(stateA, 'irene');
    expect(stateA.phase).toBe('final_accusation');

    stateA = submitFinalAccusation(stateA, 'ev_charred_rag', 'motive_will_revenge');
    expect(stateA.phase).toBe('ended');
    expect(stateA.endingReport?.endingType).toBe('pyrrhic_closure');
    expect(stateA.endingReport?.correctEvidence).toBe(true);
    expect(stateA.endingReport?.correctMotive).toBe(false);

    // 子变体 B：第 1 夜放逐无辜者 victor（1），第 2 夜夜杀无辜者 clara（2），第 2 夜放逐 irene 并全选对 → 仍因 innocentCasualties=2 得 pyrrhic_closure
    let stateB = createInitialState();
    stateB = advanceFromBriefing(stateB);
    stateB = investigateRoom(stateB, 'hall');
    stateB = finishInvestigation(stateB);
    stateB = tacticalAction(stateB, 'victor', 'press');
    stateB = tacticalAction(stateB, 'victor', 'press');
    stateB = finishRoundtable(stateB);
    stateB = resolveVoting(stateB, 'victor');
    expect(stateB.lastVoteResolution?.exiledId).toBe('victor');
    stateB = advanceNightEvent(stateB);
    expect(stateB.murderedIds).toContain('clara');

    stateB = advanceFromBriefing(stateB);
    stateB = finishInvestigation(stateB);
    stateB = presentEvidence(stateB, 'c_irene_rag', 'ev_charred_rag');
    if (stateB.activeCounterattack) {
      stateB = resolveCounterattack(stateB, 'calm_defense');
    }
    stateB = tacticalAction(stateB, 'irene', 'press');
    stateB = tacticalAction(stateB, 'irene', 'press');
    stateB = tacticalAction(stateB, 'irene', 'press');
    stateB = finishRoundtable(stateB);
    stateB = resolveVoting(stateB, 'irene');
    expect(stateB.phase).toBe('final_accusation');

    stateB = submitFinalAccusation(stateB, 'ev_charred_rag', 'motive_paintings');
    expect(stateB.phase).toBe('ended');
    expect(stateB.endingReport?.innocentCasualties).toBe(2);
    expect(stateB.endingReport?.correctEvidence).toBe(true);
    expect(stateB.endingReport?.correctMotive).toBe(true);
    expect(stateB.endingReport?.endingType).toBe('pyrrhic_closure');
  });

  it('路径 C：错误拍桌降公信力并在 roundtableActionsRemaining === 0 时触发反咬，解决反咬不耗 Action 仍可进投票 → scapegoat', () => {
    let state = createInitialState();
    state = advanceFromBriefing(state);
    state = investigateRoom(state, 'study'); // 获得 ev_broken_clock 等，供误指使用
    state = finishInvestigation(state);

    // 第 1 次行动：用普通施压（消耗 1 Action，剩 3）
    state = tacticalAction(state, 'arthur', 'press');
    expect(state.roundtableActionsRemaining).toBe(3);
    expect(state.credibility).toBe(65);

    // 第 2、3、4 次行动：用不匹配的 ev_broken_clock 对 arthur 的 c_arthur_blackout 连续错拍 3 次
    state = presentEvidence(state, 'c_arthur_blackout', 'ev_broken_clock'); // cred 55, rem 2
    expect(state.activeCounterattack).toBeNull();
    state = presentEvidence(state, 'c_arthur_blackout', 'ev_broken_clock'); // cred 45, rem 1
    expect(state.activeCounterattack).toBeNull();
    state = presentEvidence(state, 'c_arthur_blackout', 'ev_broken_clock'); // cred 35 (<40), rem 0 -> 触发反咬！

    expect(state.roundtableActionsRemaining).toBe(0);
    expect(state.credibility).toBe(35);
    expect(state.activeCounterattack).not.toBeNull();
    assertStateInvariants(state);

    // 反咬未解决时不可直接进投票
    expect(finishRoundtable(state).phase).toBe('roundtable');

    // 在 remaining === 0 时使用保底选项「冷静辩解」解除反咬（不消耗 Action）
    state = resolveCounterattack(state, 'calm_defense');
    expect(state.activeCounterattack).toBeNull();
    expect(state.roundtableActionsRemaining).toBe(0);
    assertStateInvariants(state);

    // 顺利进入投票，最终玩家公信力崩盘且怀疑度高企被投出局
    state = finishRoundtable(state);
    expect(state.phase).toBe('voting');
    state = resolveVoting(state, 'victor');
    assertStateInvariants(state);

    expect(state.lastVoteResolution?.exiledId).toBe('player');
    expect(state.exiledIds).toContain('player');
    expect(state.aliveIds).not.toContain('player');
    expect(state.phase).toBe('ended');
    expect(state.endingReport?.endingType).toBe('scapegoat');
  });

  it('路径 D：连续三夜未放逐真凶（第 2 夜停电减员 1 人，第 3 夜不再减员且存活 >=3 人）→ three_nights_lost', () => {
    let state = createInitialState();

    // 第 1 夜：不拍桌，对 victor 施压并放逐 victor
    state = advanceFromBriefing(state);
    state = finishInvestigation(state);
    state = tacticalAction(state, 'victor', 'press');
    state = tacticalAction(state, 'victor', 'press');
    state = finishRoundtable(state);
    state = resolveVoting(state, 'victor');
    assertStateInvariants(state);

    expect(state.lastVoteResolution?.exiledId).toBe('victor');
    expect(state.phase).toBe('night_event');

    // 第 1 夜结束 -> 第 2 夜停电新变故 + 夜杀 1 人（clara）
    state = advanceNightEvent(state);
    assertStateInvariants(state);
    expect(state.round).toBe(2);
    expect(state.phase).toBe('briefing');
    expect(state.isPowerOutage).toBe(true);
    expect(state.murderedIds).toEqual(['clara']);
    expect(state.aliveIds.length).toBe(4);
    expect(state.aliveIds.length).toBeGreaterThanOrEqual(3);

    // 验证被放逐的 victor 和被夜杀的 clara 绝不出现在第 2 夜陈述与投票中
    const r2Statements = getRoundtableStatements(state);
    expect(r2Statements.some((s) => s.characterId === 'victor')).toBe(false);
    expect(r2Statements.some((s) => s.characterId === 'clara')).toBe(false);

    // 第 2 夜：对 arthur 施压并放逐 arthur
    state = advanceFromBriefing(state);
    state = finishInvestigation(state);
    state = tacticalAction(state, 'arthur', 'press');
    state = tacticalAction(state, 'arthur', 'press');
    state = tacticalAction(state, 'arthur', 'press');
    state = finishRoundtable(state);
    state = resolveVoting(state, 'arthur');
    assertStateInvariants(state);

    expect(state.lastVoteResolution?.exiledId).toBe('arthur');
    for (const v of state.lastVoteResolution!.votes) {
      expect(v.voterId).not.toBe('victor');
      expect(v.voterId).not.toBe('clara');
      expect(v.targetId).not.toBe('victor');
      expect(v.targetId).not.toBe('clara');
    }
    expect(state.phase).toBe('night_event');

    // 第 2 夜结束 -> 第 3 夜不再减员，存活保持 3 人（player, irene, sebastian）
    state = advanceNightEvent(state);
    assertStateInvariants(state);
    expect(state.round).toBe(3);
    expect(state.phase).toBe('briefing');
    expect(state.murderedIds).toEqual(['clara']);
    expect(state.aliveIds.length).toBe(3);
    expect(new Set(state.aliveIds)).toEqual(new Set(['player', 'irene', 'sebastian']));

    // 第 3 夜：对 sebastian 施压并放逐 sebastian，艾琳成功脱身
    state = advanceFromBriefing(state);
    state = finishInvestigation(state);
    state = tacticalAction(state, 'sebastian', 'press');
    state = tacticalAction(state, 'sebastian', 'press');
    state = tacticalAction(state, 'sebastian', 'press');
    state = tacticalAction(state, 'sebastian', 'press');
    state = finishRoundtable(state);
    state = resolveVoting(state, 'sebastian');
    assertStateInvariants(state);

    expect(state.lastVoteResolution?.exiledId).toBe('sebastian');
    expect(state.lastVoteResolution?.votes.length).toBe(3);
    expect(state.phase).toBe('ended');
    expect(state.endingReport?.endingType).toBe('three_nights_lost');
    expect(state.endingReport?.caughtMastermind).toBe(false);
  });

  it('确定性平票裁定（isTie + tieBreakerNote）与随时跳过搜证/圆桌进入投票校验', () => {
    let state = createInitialState();
    state = advanceFromBriefing(state);
    // 第 1 夜只用 1 AP 搜 study 后立刻提前跳过搜证
    state = investigateRoom(state, 'study');
    expect(state.actionPoints).toBe(2);
    state = finishInvestigation(state);
    expect(state.phase).toBe('roundtable');

    // 第 1 夜对 victor 施压 2 次并转移矛头 1 次后（剩余 1 Action），提前跳过圆桌放逐 victor
    state = tacticalAction(state, 'victor', 'press');
    state = tacticalAction(state, 'victor', 'press');
    state = tacticalAction(state, 'victor', 'deflect');
    expect(state.roundtableActionsRemaining).toBe(1);
    state = finishRoundtable(state);
    expect(state.phase).toBe('voting');
    state = resolveVoting(state, 'victor');
    expect(state.lastVoteResolution?.exiledId).toBe('victor');
    state = advanceNightEvent(state); // clara 遇害，第 2 夜存活 4 人：player, irene, sebastian, arthur

    // 第 2 夜：直接跳过搜证进入圆桌，拍穿 c_irene_window（剩余 3 Action 随时跳过进入投票）
    // 投票分布：player->irene, arthur->irene；irene->player, sebastian->player（2:2 确定性平票）
    state = advanceFromBriefing(state);
    state = finishInvestigation(state);
    state = presentEvidence(state, 'c_irene_window', 'ev_terrace_snow');
    expect(state.activeCounterattack).toBeNull();
    expect(state.roundtableActionsRemaining).toBe(3);

    state = finishRoundtable(state);
    expect(state.phase).toBe('voting');

    const res1 = resolveVoting(state, 'irene');
    const res2 = resolveVoting(state, 'irene');
    assertStateInvariants(res1);

    expect(res1.lastVoteResolution?.isTie).toBe(true);
    expect(new Set(res1.lastVoteResolution?.tiedIds)).toEqual(
      new Set(['irene', 'player']),
    );
    expect(res1.lastVoteResolution?.tieBreakerNote).toBeTruthy();
    // 规则第 1 条：怀疑度较高者（irene=53 > player=14）优先被放逐，且多次调用完全确定
    expect(res1.lastVoteResolution?.exiledId).toBe('irene');
    expect(res2.lastVoteResolution).toEqual(res1.lastVoteResolution);
  });
});

describe('4. 零外部依赖静态扫描', () => {
  it('index.html 与 src/ 全部源码禁止 fetch(、axios、大模型 SDK、Google Fonts 及任何外部 http(s) URL', () => {
    const filesToScan = [
      path.join(PROJECT_ROOT, 'index.html'),
      ...listFilesRecursively(path.join(PROJECT_ROOT, 'src')),
    ];

    expect(filesToScan.length).toBeGreaterThan(1);

    const forbiddenPatterns: Array<{ label: string; regex: RegExp }> = [
      { label: 'fetch(', regex: /\bfetch\s*\(/i },
      { label: 'axios', regex: /\baxios\b/i },
      { label: 'openai', regex: /\bopenai\b/i },
      { label: 'anthropic', regex: /\banthropic\b/i },
      { label: '@google/genai', regex: /@google\/genai/i },
      { label: 'generativelanguage', regex: /generativelanguage/i },
      { label: 'Google Fonts', regex: /fonts\.googleapis\.com|fonts\.gstatic\.com/i },
    ];

    for (const filePath of filesToScan) {
      const content = fs.readFileSync(filePath, 'utf8');
      const relPath = path.relative(PROJECT_ROOT, filePath);

      for (const { label, regex } of forbiddenPatterns) {
        expect(
          regex.test(content),
          `${relPath} 不得包含违禁外部依赖关键字 ${label}`,
        ).toBe(false);
      }

      // 仅允许内联 SVG XML 命名空间 http://www.w3.org/2000/svg
      const sanitized = content.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, '');
      const urlMatches = sanitized.match(/https?:\/\/[^\s"'`)>]+/gi);
      expect(
        urlMatches,
        `${relPath} 发现未豁免的外部 HTTP(S) URL: ${urlMatches?.join(', ')}`,
      ).toBeNull();
    }
  });
});
