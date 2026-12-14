import { useState } from 'react';
import { CASE_TITLE, ENDINGS, MANOR_NAME } from '../data/caseData';
import type { EndingProgressRecord } from '../utils/storage';
import { ALL_ENDING_TYPES } from '../utils/storage';
import { WaxSealStamp } from './svg/WaxSealStamp';

interface TitleScreenProps {
  endingProgress: EndingProgressRecord;
  isMuted: boolean;
  onToggleMute: () => void;
  onStartGame: () => void;
}

export function TitleScreen({
  endingProgress,
  isMuted,
  onToggleMute,
  onStartGame,
}: TitleScreenProps) {
  const [showCodex, setShowCodex] = useState(false);
  const unlockedCount = endingProgress.unlockedEndings.length;

  return (
    <main className="relative min-h-screen w-full overflow-x-hidden bg-manor-bg text-parchment flex flex-col items-center justify-center px-4 py-8 sm:py-12">
      {/* 暴风雪古堡内联 SVG 氛围背景 */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden opacity-45"
      >
        <svg
          viewBox="0 0 1200 720"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <radialGradient id="titleMoonGlow" cx="50%" cy="22%" r="55%">
              <stop offset="0%" stopColor="#3B4963" stopOpacity="0.35" />
              <stop offset="50%" stopColor="#141821" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#0F1115" stopOpacity="0.95" />
            </radialGradient>
            <radialGradient id="titleCandleGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#D99B43" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#D99B43" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1200" height="720" fill="url(#titleMoonGlow)" />
          {/* 远山与松树 */}
          <path
            d="M0 590 L140 470 L280 540 L430 430 L600 520 L790 420 L960 515 L1100 455 L1200 530 L1200 720 L0 720 Z"
            fill="#0A0C10"
          />
          {/* 渡鸦堡剪影 */}
          <g fill="#121114" stroke="#2D251E" strokeWidth="1.2">
            <rect x="440" y="340" width="320" height="230" />
            <polygon points="420,340 600,235 780,340" />
            <rect x="468" y="255" width="44" height="100" />
            <polygon points="462,255 490,210 518,255" />
            <rect x="690" y="275" width="42" height="80" />
            <polygon points="684,275 711,232 738,275" />
            {/* 玻璃温室剪影 */}
            <path d="M350 470 Q395 420 440 470 L440 570 L350 570 Z" />
          </g>
          {/* 暖色烛窗光晕 */}
          <g className="animate-candle-flicker">
            <rect x="528" y="382" width="22" height="36" rx="11" fill="#D99B43" fillOpacity="0.65" />
            <rect x="648" y="382" width="22" height="36" rx="11" fill="#D99B43" fillOpacity="0.55" />
            <rect x="586" y="458" width="28" height="46" rx="14" fill="#9E2A2B" fillOpacity="0.55" />
            <circle cx="539" cy="400" r="55" fill="url(#titleCandleGlow)" />
            <circle cx="659" cy="400" r="55" fill="url(#titleCandleGlow)" />
          </g>
          {/* 飘雪颗粒 */}
          <g fill="#E2EAF2" className="animate-snow-drift">
            <circle cx="150" cy="120" r="2" opacity="0.6" />
            <circle cx="290" cy="210" r="1.8" opacity="0.5" />
            <circle cx="460" cy="95" r="2.2" opacity="0.7" />
            <circle cx="710" cy="150" r="1.6" opacity="0.55" />
            <circle cx="910" cy="110" r="2.1" opacity="0.6" />
            <circle cx="1060" cy="240" r="1.8" opacity="0.5" />
            <circle cx="220" cy="360" r="1.9" opacity="0.45" />
            <circle cx="840" cy="310" r="2" opacity="0.5" />
          </g>
        </svg>
      </div>

      {/* 主视觉羊皮纸卷轴卡 */}
      <section className="relative z-10 w-full max-w-3xl rounded-2xl border border-candle/45 bg-manor-walnut/95 shadow-[0_24px_60px_rgba(0,0,0,0.8)] overflow-hidden">
        {/* 顶部火漆金线装饰带 */}
        <div className="h-1.5 w-full bg-gradient-to-r from-crimson via-candle to-crimson" />

        <div className="p-6 sm:p-10">
          {/* 顶部导航行：地点标牌与静音开关同行对齐，避免窄屏滚动遮挡火漆印章 */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-candle/20">
            <p className="text-xs tracking-[0.18em] uppercase text-candle font-semibold">
              {MANOR_NAME}
            </p>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? '开启壁炉与音效' : '静音全部音效'}
              className="inline-flex items-center gap-1.5 rounded-full border border-candle/35 bg-manor-bg/85 px-3 py-1 text-xs font-medium text-parchment hover:border-candle hover:text-candle-soft transition-colors"
            >
              <span aria-hidden="true">{isMuted ? '🔇' : '🕯'}</span>
              <span>{isMuted ? '已静音' : '音效开启'}</span>
            </button>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-wide text-parchment">
                {CASE_TITLE}
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-parchment/80 leading-relaxed max-w-xl">
                风雪封山三夜，男爵倒毙在从内反锁的二楼书房。你作为受邀宣读遗嘱的律师林澈，必须在三夜内搜查物证、在圆桌之上拍桌拆穿谎言，并揪出潜伏在五位宾客中的真凶。
              </p>
            </div>

            <div className="self-start sm:self-center shrink-0">
              <WaxSealStamp label="封山密案" size="sm" animate={false} />
            </div>
          </div>

          {/* 3 步极简规则说明 */}
          <div className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="rounded-xl border border-candle/25 bg-manor-bg/75 p-4">
              <div className="flex items-center gap-2 text-candle font-serif font-bold text-sm">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-candle/20 text-candle-soft text-xs">
                  1
                </span>
                <span>搜查平面图 (3 AP)</span>
              </div>
              <p className="mt-1.5 text-xs text-parchment/75 leading-relaxed">
                在古堡 5 处场景搜寻 14 件物证，或私下试探存活宾客获取松口线索。
              </p>
            </div>

            <div className="rounded-xl border border-candle/25 bg-manor-bg/75 p-4">
              <div className="flex items-center gap-2 text-candle font-serif font-bold text-sm">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-candle/20 text-candle-soft text-xs">
                  2
                </span>
                <span>圆桌拍桌拆穿</span>
              </div>
              <p className="mt-1.5 text-xs text-parchment/75 leading-relaxed">
                锁定带琥珀虚线的可疑证词，从手札出示克制物证当场拍桌拆穿，警惕反咬危机！
              </p>
            </div>

            <div className="rounded-xl border border-candle/25 bg-manor-bg/75 p-4">
              <div className="flex items-center gap-2 text-candle font-serif font-bold text-sm">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-candle/20 text-candle-soft text-xs">
                  3
                </span>
                <span>公开唱票与结案</span>
              </div>
              <p className="mt-1.5 text-xs text-parchment/75 leading-relaxed">
                三夜内投票放逐真凶并指认核心作案物证与动机；错投或公信力崩盘将导向不同结局。
              </p>
            </div>
          </div>

          {/* 4 结局收集图鉴徽章区 */}
          <div className="mt-6 rounded-xl border border-candle/25 bg-manor-bg/65 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center rounded-md bg-candle/15 border border-candle/40 px-2.5 py-0.5 text-xs font-bold text-candle-soft">
                  结局图鉴 {unlockedCount} / 4
                </span>
                <span className="text-xs text-parchment/70">
                  {endingProgress.totalRuns > 0
                    ? `累计推演 ${endingProgress.totalRuns} 局`
                    : '尚未开启首次调查'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowCodex((v) => !v)}
                aria-expanded={showCodex}
                className="text-xs font-medium text-candle hover:text-candle-soft underline underline-offset-4"
              >
                {showCodex ? '收起图鉴详情' : '查看 4 大结局状态'}
              </button>
            </div>

            {showCodex && (
              <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ALL_ENDING_TYPES.map((type) => {
                  const info = ENDINGS[type];
                  const unlocked = endingProgress.unlockedEndings.includes(type);
                  return (
                    <div
                      key={type}
                      className={`rounded-lg border px-3 py-2.5 text-xs transition-colors ${
                        unlocked
                          ? 'border-candle/50 bg-candle/10 text-parchment'
                          : 'border-white/10 bg-black/25 text-parchment/45'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif font-bold">
                          {unlocked ? info.title : '？？？ · 未解锁结局'}
                        </span>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            unlocked
                              ? 'bg-candle text-ink'
                              : 'bg-white/10 text-parchment/50'
                          }`}
                        >
                          {unlocked ? info.badgeText : '未达成'}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed">
                        {unlocked
                          ? info.subtitle
                          : '通过不同的推理深度、投票选择或存活策略解锁此结局。'}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 踏入古堡行动按钮 */}
          <div className="mt-7 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xs text-parchment/60 text-center sm:text-left">
              点击「踏入古堡」将唤醒壁炉木柴声与翻页钟声（纯 Web Audio 合成，可随时静音）。
            </p>
            <button
              type="button"
              onClick={onStartGame}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-candle to-[#B67A27] px-8 py-3.5 font-serif text-base font-bold text-ink shadow-[0_8px_24px_rgba(217,155,67,0.32)] hover:brightness-110 active:translate-y-0.5 transition-all"
            >
              <span>踏入古堡 · 开启第 1 夜</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
