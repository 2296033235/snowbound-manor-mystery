export type CharacterId =
  | 'player'
  | 'irene'
  | 'sebastian'
  | 'victor'
  | 'clara'
  | 'arthur';

export type AiCharacterId = Exclude<CharacterId, 'player'>;

export type CharacterRole =
  | 'investigator'
  | 'mastermind'
  | 'coverup'
  | 'innocent';

export type RoomId =
  | 'study'
  | 'corridor'
  | 'hall'
  | 'cellar'
  | 'conservatory';

export type EvidenceId =
  | 'ev_broken_clock'
  | 'ev_terrace_snow'
  | 'ev_forged_paintings'
  | 'ev_will_draft'
  | 'ev_charred_rag'
  | 'ev_tampered_power'
  | 'ev_burned_letter'
  | 'ev_pill_bottle'
  | 'ev_silver_tray_log'
  | 'ev_cellar_wine'
  | 'ev_corridor_watch'
  | 'ev_brass_key'
  | 'ev_blackmail_record'
  | 'ev_aconite_clipping';

export type EvidenceIconType =
  | 'clock'
  | 'snow'
  | 'painting'
  | 'document'
  | 'cloth'
  | 'switch'
  | 'letter'
  | 'bottle'
  | 'ledger'
  | 'wine'
  | 'cufflink'
  | 'key'
  | 'medical'
  | 'plant';

export type ContradictionId =
  | 'c_sebastian_time'
  | 'c_sebastian_pills'
  | 'c_sebastian_blackmail'
  | 'c_irene_window'
  | 'c_irene_rag'
  | 'c_irene_knife'
  | 'c_irene_motive'
  | 'c_victor_cellar'
  | 'c_clara_greenhouse'
  | 'c_arthur_blackout'
  | 'c_victor_wine';

export type ContradictionSeverity = 'minor' | 'major' | 'fatal';

export type RoundNumber = 1 | 2 | 3;

export type Phase =
  | 'briefing'
  | 'investigation'
  | 'roundtable'
  | 'voting'
  | 'night_event'
  | 'final_accusation'
  | 'ended';

export type EndingType =
  | 'perfect_truth'
  | 'pyrrhic_closure'
  | 'scapegoat'
  | 'three_nights_lost';

export type MotiveId =
  | 'motive_paintings'
  | 'motive_will_revenge'
  | 'motive_medical_cover'
  | 'motive_identity_blackmail';

export type AccusationEvidenceOptionId = EvidenceId | 'accuse_intuition_fallback';

export type StanceType = 'press' | 'soothe' | 'deflect';

export type CounterattackOption = 'self_prove' | 'ally_vouch' | 'calm_defense';

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  shortName: string;
  title: string;
  role: CharacterRole;
  roleLabel: string;
  personality: string;
  publicAlibi: string;
  secretScandal: string;
  portraitPalette: {
    primary: string;
    accent: string;
    hair: string;
  };
}

export interface RoomInfo {
  id: RoomId;
  name: string;
  floorLabel: string;
  description: string;
  atmosphereHint: string;
}

export interface EvidenceItem {
  id: EvidenceId;
  name: string;
  isCore: boolean;
  primaryRoom: RoomId;
  fallbackRoom: RoomId | null;
  fallbackUnlockRound: RoundNumber | null;
  fallbackDescription?: string;
  probeRewardFrom?: AiCharacterId[];
  relatedTime: string;
  relatedCharacters: CharacterId[];
  iconType: EvidenceIconType;
  summary: string;
  detail: string;
}

export interface ContradictionEffect {
  credibilityDelta: number;
  targetSuspicionDelta: number;
  targetTrustDelta: number;
  extraSuspicionDeltas?: Partial<Record<CharacterId, number>>;
  setsClearedInnocent?: boolean;
  setsCoverupFlipped?: boolean;
  setsSebastianMinTrust?: number;
  bonusEvidenceId?: EvidenceId;
}

export interface ContradictionItem {
  id: ContradictionId;
  characterId: AiCharacterId;
  minRound: RoundNumber;
  unlockOnEvidence: boolean;
  testimony: string;
  suspectSpan: string;
  requiredEvidenceId: EvidenceId;
  severity: ContradictionSeverity;
  revealedTestimony: string;
  effectSummary: string;
  effect: ContradictionEffect;
}

export interface ProbeDialogue {
  characterId: AiCharacterId;
  byRound: Record<RoundNumber, string>;
  rewardEvidenceId?: EvidenceId;
  rewardNote?: string;
}

export interface MotiveOption {
  id: MotiveId;
  label: string;
  description: string;
  isCorrect: boolean;
}

export interface EndingInfo {
  type: EndingType;
  title: string;
  subtitle: string;
  badgeText: string;
  epilogue: string;
}

export interface TimelineEntry {
  time: string;
  title: string;
  description: string;
  roomId?: RoomId;
  involvedIds: CharacterId[];
  isKeyTurningPoint?: boolean;
}

export interface BriefingContent {
  round: RoundNumber;
  headline: string;
  narration: string;
  objective: string;
}

export type GameEventType =
  | 'briefing'
  | 'investigate'
  | 'probe'
  | 'expose_success'
  | 'expose_fail'
  | 'stance'
  | 'counterattack_trigger'
  | 'counterattack_resolve'
  | 'vote'
  | 'exile'
  | 'night_murder'
  | 'night_blackout'
  | 'ending';

export interface GameEventLog {
  id: string;
  round: RoundNumber;
  phase: Phase;
  type: GameEventType;
  actorId: CharacterId | 'system';
  targetId?: CharacterId;
  roomId?: RoomId;
  evidenceId?: EvidenceId;
  contradictionId?: ContradictionId;
  stanceType?: StanceType;
  summary: string;
}

export interface StatementSlot {
  slotId: string;
  characterId: AiCharacterId;
  contradictionId: ContradictionId | null;
  text: string;
  suspectSpan: string | null;
  isExposed: boolean;
  severity: ContradictionSeverity | null;
  evidenceHintId: EvidenceId | null;
}

export interface VoteCast {
  voterId: CharacterId;
  targetId: CharacterId;
  reason: string;
  scoreBreakdown?: Partial<Record<CharacterId, number>>;
}

export interface VoteResolution {
  round: RoundNumber;
  votes: VoteCast[];
  tally: Partial<Record<CharacterId, number>>;
  exiledId: CharacterId;
  isTie: boolean;
  tiedIds: CharacterId[];
  tieBreakerNote: string | null;
}

export interface CounterattackEvent {
  round: RoundNumber;
  attackerId: AiCharacterId;
  triggerReason: string;
  accusationText: string;
  canSelfProve: boolean;
  eligibleAllies: AiCharacterId[];
}

export interface NightEventSummary {
  round: RoundNumber;
  headline: string;
  description: string;
  victimId: AiCharacterId | null;
  unlockedHint: string;
}

export interface ActionFeedback {
  kind: 'info' | 'success' | 'warning' | 'danger';
  title: string;
  detail: string;
  newlyAcquiredEvidenceIds?: EvidenceId[];
  contradictionId?: ContradictionId;
}

export interface EndingReportData {
  endingType: EndingType;
  title: string;
  subtitle: string;
  summary: string;
  caughtMastermind: boolean;
  correctEvidence: boolean;
  correctMotive: boolean;
  innocentCasualties: number;
  selectedEvidenceId: AccusationEvidenceOptionId | null;
  selectedMotiveId: MotiveId | null;
  roundsPlayed: number;
  exposedCount: number;
  evidenceCollectedCount: number;
  finalCredibility: number;
}

export interface GameState {
  round: RoundNumber;
  phase: Phase;
  aliveIds: CharacterId[];
  exiledIds: CharacterId[];
  murderedIds: CharacterId[];
  clearedInnocents: CharacterId[];
  credibility: number;
  trust: Record<AiCharacterId, number>;
  suspicion: Record<CharacterId, number>;
  collectedEvidenceIds: EvidenceId[];
  probedCharactersByRound: Record<RoundNumber, AiCharacterId[]>;
  exposedContradictionIds: ContradictionId[];
  exposedInCurrentRound: ContradictionId[];
  coverupFlipped: boolean;
  actionPoints: number;
  roundtableActionsRemaining: number;
  counterattackTriggeredThisRound: boolean;
  activeCounterattack: CounterattackEvent | null;
  isPowerOutage: boolean;
  lastVoteResolution: VoteResolution | null;
  lastNightSummary: NightEventSummary | null;
  lastActionFeedback: ActionFeedback | null;
  eventLog: GameEventLog[];
  endingReport: EndingReportData | null;
}
