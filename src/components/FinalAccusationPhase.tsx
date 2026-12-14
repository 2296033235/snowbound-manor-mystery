import { useState } from 'react';
import { EVIDENCES, MOTIVE_OPTIONS } from '../data/caseData';
import type {
  AccusationEvidenceOptionId,
  GameState,
  MotiveId,
} from '../types/game';
import { CharacterPortrait } from './svg/CharacterPortrait';
import { EvidenceIcon } from './svg/EvidenceIcon';

interface FinalAccusationPhaseProps {
  state: GameState;
  onSubmitAccusation: (
    evidenceId: AccusationEvidenceOptionId,
    motiveId: MotiveId,
  ) => void;
}

export function FinalAccusationPhase({
  state,
  onSubmitAccusation,
}: FinalAccusationPhaseProps) {
  const [selectedEvidence, setSelectedEvidence] =
    useState<AccusationEvidenceOptionId | null>(null);
  const [selectedMotive, setSelectedMotive] = useState<MotiveId | null>(null);

  const canSubmit = selectedEvidence !== null && selectedMotive !== null;

  return (
    <section aria-labelledby="accusation-heading" className="space-y-5">
      <div className="parchment-surface rounded-2xl border-2 border-[#8B6A3E] p-5 sm:p-7 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/15 pb-4">
          <div>
            <span className="inline-block rounded bg-crimson px-2.5 py-0.5 text-xs font-bold text-[#F8E7C9]">
              终局结案指控仪式
            </span>
            <h1
              id="accusation-heading"
              className="mt-2 font-serif text-2xl sm:text-3xl font-bold text-ink"
            >
              艾琳已被锁入地下室 · 指认作案铁证与动机
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-ink-muted">
              为了在黎明警察到场时彻底定罪，请从手札呈递一件直接证明毒杀与调包的作案物证，并指明艾琳的真实杀机动机。
            </p>
          </div>
          <CharacterPortrait characterId="irene" status="exiled" size="md" />
        </div>

        {/* 1. 选择核心作案物证 */}
        <div className="mt-6">
          <h2 className="font-serif text-base sm:text-lg font-bold text-ink">
            第一步：呈递最核心的作案物证（仅列本局已收入手札之证物）
          </h2>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {state.collectedEvidenceIds.map((evId) => {
              const ev = EVIDENCES[evId];
              const active = selectedEvidence === evId;
              return (
                <button
                  key={evId}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedEvidence(evId)}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all ${
                    active
                      ? 'border-crimson bg-crimson/15 ring-2 ring-crimson/40'
                      : 'border-[#8B6A3E]/55 bg-[#F4EAD4] hover:border-crimson/65'
                  }`}
                >
                  <EvidenceIcon
                    iconType={ev.iconType}
                    className="w-8 h-8 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-serif text-sm font-bold text-ink">
                      {ev.name}
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted line-clamp-2">
                      {ev.summary}
                    </p>
                  </div>
                </button>
              );
            })}

            {/* 防软锁保底项 */}
            <button
              type="button"
              aria-pressed={selectedEvidence === 'accuse_intuition_fallback'}
              onClick={() => setSelectedEvidence('accuse_intuition_fallback')}
              className={`sm:col-span-2 flex items-center justify-between gap-3 rounded-xl border border-dashed p-3.5 text-left transition-all ${
                selectedEvidence === 'accuse_intuition_fallback'
                  ? 'border-crimson bg-crimson/15 ring-2 ring-crimson/40'
                  : 'border-ink/35 bg-black/5 hover:border-crimson/60'
              }`}
            >
              <div>
                <div className="font-serif text-sm font-bold text-ink">
                  仅凭口供与直觉指控（未掌握关键作案物证）
                </div>
                <p className="mt-0.5 text-xs text-ink-muted">
                  若尚未搜得直接作案物证，可选此项强行提交结案。
                </p>
              </div>
              <span className="shrink-0 rounded bg-ink/10 px-2 py-1 text-[11px] font-semibold text-ink">
                保底结案项
              </span>
            </button>
          </div>
        </div>

        {/* 2. 选择核心作案动机（4 选 1） */}
        <div className="mt-7">
          <h2 className="font-serif text-base sm:text-lg font-bold text-ink">
            第二步：判定艾琳杀害克莱恩男爵的真实动机（4 选 1）
          </h2>
          <div className="mt-3 space-y-2.5">
            {MOTIVE_OPTIONS.map((motive) => {
              const active = selectedMotive === motive.id;
              return (
                <button
                  key={motive.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedMotive(motive.id)}
                  className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                    active
                      ? 'border-crimson bg-crimson/15 ring-2 ring-crimson/40'
                      : 'border-[#8B6A3E]/55 bg-[#F4EAD4] hover:border-crimson/65'
                  }`}
                >
                  <div className="font-serif text-sm sm:text-base font-bold text-ink">
                    {motive.label}
                  </div>
                  <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                    {motive.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-7 flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-ink/15">
          <p className="text-xs text-ink-muted">
            {canSubmit
              ? '物证与动机已备妥，呈递后将立刻揭晓本案最终结局与全部真相。'
              : '请先同时选定 1 项「作案物证」与 1 项「作案动机」。'}
          </p>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() =>
              selectedEvidence &&
              selectedMotive &&
              onSubmitAccusation(selectedEvidence, selectedMotive)
            }
            className={`w-full sm:w-auto rounded-xl px-7 py-3.5 font-serif text-sm sm:text-base font-bold transition-all ${
              canSubmit
                ? 'bg-gradient-to-b from-crimson to-[#731B1C] text-[#F8E7C9] shadow-lg hover:brightness-110'
                : 'bg-ink/20 text-ink/45 cursor-not-allowed'
            }`}
          >
            呈递终局结案指控书 →
          </button>
        </div>
      </div>
    </section>
  );
}
