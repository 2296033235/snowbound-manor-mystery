import { useId } from 'react';
import { CHARACTERS } from '../../data/caseData';
import type { CharacterId } from '../../types/game';

export type PortraitStatus = 'alive' | 'cleared' | 'exiled' | 'murdered';

interface CharacterPortraitProps {
  characterId: CharacterId;
  status?: PortraitStatus;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CharacterPortraitProps['size']>, string> = {
  xs: 'w-10 h-10',
  sm: 'w-14 h-14',
  md: 'w-20 h-20',
  lg: 'w-28 h-28',
};

export function CharacterPortrait({
  characterId,
  status = 'alive',
  size = 'md',
  className = '',
}: CharacterPortraitProps) {
  const uid = useId();
  const profile = CHARACTERS[characterId];
  const { primary, accent, hair } = profile.portraitPalette;
  const clipId = `clip_${uid}`;
  const bgId = `bg_${uid}`;

  const isEliminated = status === 'exiled' || status === 'murdered';

  return (
    <div className={`relative inline-block shrink-0 ${SIZE_CLASSES[size]} ${className}`}>
      <svg
        viewBox="0 0 120 120"
        role="img"
        aria-label={`${profile.name}肖像${
          status === 'exiled'
            ? '（已放逐）'
            : status === 'murdered'
              ? '（已遇害）'
              : status === 'cleared'
                ? '（已核实非凶手）'
                : ''
        }`}
        className={`w-full h-full rounded-lg border ${
          status === 'exiled' || status === 'murdered'
            ? 'border-crimson/60 saturate-50 brightness-75'
            : status === 'cleared'
              ? 'border-candle shadow-[0_0_12px_rgba(217,155,67,0.28)]'
              : 'border-candle/40'
        }`}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <clipPath id={clipId}>
            <rect x="2" y="2" width="116" height="116" rx="10" />
          </clipPath>
          <radialGradient id={bgId} cx="50%" cy="32%" r="72%">
            <stop offset="0%" stopColor={primary} stopOpacity="0.95" />
            <stop offset="100%" stopColor="#121113" />
          </radialGradient>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          {/* 哥特暗夜底色与微弱弧形窗框光 */}
          <rect x="0" y="0" width="120" height="120" fill={`url(#${bgId})`} />
          <path
            d="M22 120 L22 46 Q60 12 98 46 L98 120 Z"
            fill="#0D0E12"
            fillOpacity="0.32"
            stroke={accent}
            strokeOpacity="0.22"
            strokeWidth="1.2"
          />

          {/* 角色专属半身剪影与面貌细节 */}
          {characterId === 'player' && (
            <g>
              {/* 林澈：风衣领、白衬衫、领带与金丝眼镜 */}
              <path d="M18 120 Q24 85 45 80 L75 80 Q96 85 102 120 Z" fill="#1F2A36" />
              <path d="M44 80 L55 104 L60 95 L65 104 L76 80 Z" fill="#E8DCC4" />
              <path d="M57 86 L63 86 L61 116 L59 116 Z" fill="#8E292B" />
              {/* 风衣翻领 */}
              <path d="M36 84 L48 112 L54 96 L44 78 Z" fill="#324254" stroke={accent} strokeOpacity="0.45" strokeWidth="1" />
              <path d="M84 84 L72 112 L66 96 L76 78 Z" fill="#324254" stroke={accent} strokeOpacity="0.45" strokeWidth="1" />
              {/* 颈与头 */}
              <rect x="52" y="69" width="16" height="15" rx="4" fill="#D9B79C" />
              <ellipse cx="60" cy="52" rx="18" ry="22" fill="#E4C4AA" />
              {/* 利落短发 */}
              <path d="M40 50 Q40 24 61 24 Q82 25 80 50 Q74 36 60 35 Q48 36 40 50 Z" fill={hair} />
              <path d="M46 32 Q60 28 73 36 L66 38 Q56 34 46 39 Z" fill="#2F2926" />
              {/* 五官与金丝眼镜 */}
              <path d="M47 46 L55 45 M65 45 L73 46" stroke="#231D1A" strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="51" cy="51" r="5.8" fill="#E8DCC4" fillOpacity="0.14" stroke={accent} strokeWidth="1.4" />
              <circle cx="69" cy="51" r="5.8" fill="#E8DCC4" fillOpacity="0.14" stroke={accent} strokeWidth="1.4" />
              <line x1="56.8" y1="51" x2="63.2" y2="51" stroke={accent} strokeWidth="1.3" />
              <circle cx="51" cy="51" r="1.5" fill="#1A1614" />
              <circle cx="69" cy="51" r="1.5" fill="#1A1614" />
              <path d="M56 64 Q60 66 64 64" stroke="#7A4F42" strokeWidth="1.4" fill="none" strokeLinecap="round" />
            </g>
          )}

          {characterId === 'irene' && (
            <g>
              {/* 艾琳：高雅盘发、丝绒露肩礼服、珍珠耳坠 */}
              <path d="M18 120 Q24 85 45 81 L75 81 Q96 85 102 120 Z" fill="#4A1D24" />
              <path d="M43 81 Q60 97 77 81 L73 102 Q60 112 47 102 Z" fill="#2A0E13" />
              {/* 颈部丝绒项链与金扣 */}
              <path d="M51 74 Q60 79 69 74" stroke="#180A0C" strokeWidth="2.4" fill="none" />
              <circle cx="60" cy="77" r="2.2" fill={accent} />
              {/* 盘发发髻 */}
              <circle cx="60" cy="24" r="11" fill={hair} />
              <path d="M40 54 Q40 27 60 27 Q80 27 80 54 Z" fill={hair} />
              <rect x="53" y="69" width="14" height="14" rx="4" fill="#DFBEAA" />
              <ellipse cx="60" cy="52" rx="16.5" ry="20.5" fill="#EAD0BD" />
              {/* 偏分鬓发 */}
              <path d="M42 46 Q51 31 66 31 Q77 35 78 49 Q71 38 59 38 Q48 39 42 46 Z" fill={hair} />
              {/* 珍珠耳坠 */}
              <circle cx="42.5" cy="59" r="2.6" fill="#F6EFE2" stroke={accent} strokeWidth="0.7" />
              <circle cx="77.5" cy="59" r="2.6" fill="#F6EFE2" stroke={accent} strokeWidth="0.7" />
              {/* 精致冷艳眉眼与红唇 */}
              <path d="M47 46 Q52 43 56 46 M64 46 Q68 43 73 46" stroke="#2B181A" strokeWidth="1.5" fill="none" />
              <ellipse cx="52" cy="51" rx="2.2" ry="1.5" fill="#231618" />
              <ellipse cx="68" cy="51" rx="2.2" ry="1.5" fill="#231618" />
              <path d="M55 63 Q60 66 65 63" stroke="#9E2A2B" strokeWidth="2" fill="none" strokeLinecap="round" />
            </g>
          )}

          {characterId === 'sebastian' && (
            <g>
              {/* 莫里斯医生：灰褐背头、金边半框眼镜、深色西服 + 听诊器 */}
              <path d="M18 120 Q23 84 44 80 L76 80 Q97 84 102 120 Z" fill="#23332D" />
              <path d="M49 80 L60 112 L71 80 Z" fill="#E2D9C8" />
              <path d="M57 82 L63 82 L61.5 110 L58.5 110 Z" fill="#3B4F46" />
              {/* 听诊器挂于肩颈 */}
              <path d="M40 82 Q36 102 47 110 M80 82 Q84 102 72 110" stroke="#C4C9CE" strokeWidth="2.4" fill="none" />
              <circle cx="72" cy="110" r="4.2" fill="#8C939A" stroke="#E5E9EC" strokeWidth="1.2" />
              {/* 头部 */}
              <rect x="52" y="69" width="16" height="14" rx="4" fill="#D5B69F" />
              <ellipse cx="60" cy="52" rx="17.5" ry="21.5" fill="#E0C1AA" />
              {/* 后梳灰褐背头 */}
              <path d="M42 47 Q43 24 60 23 Q77 24 78 47 Q72 34 60 34 Q48 34 42 47 Z" fill={hair} />
              <path d="M46 31 Q60 27 74 31" stroke="#75706B" strokeWidth="1.5" fill="none" />
              {/* 半框眼镜与疲惫眼袋 */}
              <path d="M46 49 L56 49 M64 49 L74 49" stroke={accent} strokeWidth="1.4" />
              <path d="M47 49 Q51 55 55.5 49 M64.5 49 Q69 55 73 49" stroke={accent} strokeWidth="1.2" fill="#E8DCC4" fillOpacity="0.15" />
              <circle cx="51.5" cy="50.5" r="1.5" fill="#1C1917" />
              <circle cx="68.5" cy="50.5" r="1.5" fill="#1C1917" />
              <path d="M55 64 L65 64" stroke="#6E4E42" strokeWidth="1.4" strokeLinecap="round" />
            </g>
          )}

          {characterId === 'victor' && (
            <g>
              {/* 维克多：宽肩马甲、金色怀表链、浓眉方颌络腮鬓角 */}
              <path d="M16 120 Q22 84 44 79 L76 79 Q98 84 104 120 Z" fill="#3B2C22" />
              <path d="M47 80 L60 112 L73 80 Z" fill="#D8CBB8" />
              <path d="M45 81 L54 118 M75 81 L66 118" stroke="#5E4535" strokeWidth="4" />
              {/* 金色怀表链 */}
              <path d="M36 96 Q48 106 58 100" stroke={accent} strokeWidth="1.7" strokeDasharray="2 1.5" fill="none" />
              <circle cx="36" cy="96" r="2.2" fill={accent} />
              {/* 方颌脸庞与络腮鬓角 */}
              <rect x="51" y="68" width="18" height="15" rx="4" fill="#CFA68A" />
              <path d="M42 40 Q42 26 60 25 Q78 26 78 40 L79 58 Q77 72 60 74 Q43 72 41 58 Z" fill="#DAB397" />
              {/* 浓发与络腮 */}
              <path d="M40 46 Q41 22 60 22 Q79 22 80 46 Q73 33 60 33 Q47 33 40 46 Z" fill={hair} />
              <path d="M41 47 L43 63 L46 58 L45 45 Z M79 47 L77 63 L74 58 L75 45 Z" fill={hair} />
              {/* 浓眉与坚毅神情 */}
              <path d="M46 46 L55 48 M74 46 L65 48" stroke="#241914" strokeWidth="2.3" strokeLinecap="round" />
              <circle cx="51" cy="51.5" r="1.7" fill="#1C1512" />
              <circle cx="69" cy="51.5" r="1.7" fill="#1C1512" />
              <path d="M54 64 Q60 62 66 64" stroke="#6E4434" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            </g>
          )}

          {characterId === 'clara' && (
            <g>
              {/* 克拉拉：温婉齐肩微卷发、蕾丝高领立领、冬兰胸针 */}
              <path d="M20 120 Q26 86 46 81 L74 81 Q94 86 100 120 Z" fill="#2E3B2B" />
              {/* 蕾丝高领 */}
              <rect x="50" y="72" width="20" height="14" rx="3" fill="#EAE0CF" stroke="#C4B69D" strokeWidth="1" />
              <path d="M50 76 L70 76 M50 80 L70 80" stroke="#A99C85" strokeWidth="0.8" strokeDasharray="2 1" />
              <circle cx="60" cy="87" r="3.2" fill={accent} stroke="#F0F4EC" strokeWidth="1" />
              {/* 齐肩微卷发底层 */}
              <path d="M36 52 Q35 24 60 23 Q85 24 84 52 L87 77 Q78 82 72 74 L48 74 Q42 82 33 77 Z" fill={hair} />
              {/* 脸部 */}
              <ellipse cx="60" cy="52" rx="16" ry="19.5" fill="#ECD3C1" />
              {/* 空气斜刘海 */}
              <path d="M43 46 Q51 30 62 32 Q72 30 77 46 Q68 38 60 40 Q51 38 43 46 Z" fill={hair} />
              {/* 敏感微蹙眉眼 */}
              <path d="M48 47 Q52 45 55.5 47 M64.5 47 Q68 45 72 47" stroke="#3B251B" strokeWidth="1.3" fill="none" />
              <ellipse cx="52" cy="52" rx="2" ry="1.9" fill="#261B16" />
              <ellipse cx="68" cy="52" rx="2" ry="1.9" fill="#261B16" />
              <path d="M56.5 63 Q60 65 63.5 63" stroke="#9B5D58" strokeWidth="1.4" fill="none" strokeLinecap="round" />
            </g>
          )}

          {characterId === 'arthur' && (
            <g>
              {/* 老管家亚瑟：银白背头、八字白须、笔挺燕尾服与白领结 */}
              <path d="M18 120 Q23 84 44 80 L76 80 Q97 84 102 120 Z" fill="#1E1E24" />
              <path d="M49 80 L60 112 L71 80 Z" fill="#F2ECE1" />
              {/* 白领结 */}
              <path d="M53 82 L60 85 L53 88 Z M67 82 L60 85 L67 88 Z" fill="#DFD8CA" stroke="#8E897E" strokeWidth="0.6" />
              {/* 脸与颈 */}
              <rect x="52" y="69" width="16" height="14" rx="4" fill="#D8BAA4" />
              <ellipse cx="60" cy="51" rx="17" ry="21" fill="#E2C6B0" />
              {/* 银白整齐头发 */}
              <path d="M42 46 Q43 24 60 23 Q77 24 78 46 Q71 33 60 33 Q49 33 42 46 Z" fill={hair} />
              {/* 银白浓眉与八字胡须 */}
              <path d="M47 45 L55 46 M65 46 L73 45" stroke="#D8D4CC" strokeWidth="2.1" strokeLinecap="round" />
              <circle cx="51.5" cy="50.5" r="1.5" fill="#1F1D1B" />
              <circle cx="68.5" cy="50.5" r="1.5" fill="#1F1D1B" />
              <path d="M51 62 Q56 58 60 61 Q64 58 69 62 Q64 65 60 62 Q56 65 51 62 Z" fill="#D9D5CD" />
            </g>
          )}

          {/* 状态遮罩 1：已放逐（铁栅栏阴影 + 倾斜「已放逐」角章） */}
          {status === 'exiled' && (
            <g>
              <rect x="0" y="0" width="120" height="120" fill="#0B0C10" fillOpacity="0.45" />
              <g stroke="#2C303A" strokeWidth="4">
                <line x1="22" y1="0" x2="22" y2="120" />
                <line x1="47" y1="0" x2="47" y2="120" />
                <line x1="73" y1="0" x2="73" y2="120" />
                <line x1="98" y1="0" x2="98" y2="120" />
              </g>
              <g stroke="#5E6473" strokeWidth="1" opacity="0.6">
                <line x1="21" y1="0" x2="21" y2="120" />
                <line x1="46" y1="0" x2="46" y2="120" />
                <line x1="72" y1="0" x2="72" y2="120" />
                <line x1="97" y1="0" x2="97" y2="120" />
              </g>
              <g transform="rotate(-14 60 92)">
                <rect x="22" y="80" width="76" height="22" rx="3" fill="#781A1C" fillOpacity="0.92" stroke="#F2C97D" strokeWidth="1" />
                <text
                  x="60"
                  y="95"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  letterSpacing="2"
                  fill="#F8E7C9"
                >
                  已放逐
                </text>
              </g>
            </g>
          )}

          {/* 状态遮罩 2：已遇害（暗红裂纹 + 熄灭烛火） */}
          {status === 'murdered' && (
            <g>
              <rect x="0" y="0" width="120" height="120" fill="#1C0A0C" fillOpacity="0.52" />
              <path
                d="M16 14 L44 48 L36 68 L62 96 M98 18 L72 44 L86 70"
                stroke="#9E2A2B"
                strokeWidth="2.2"
                strokeOpacity="0.85"
                fill="none"
              />
              <g transform="rotate(-12 60 92)">
                <rect x="22" y="80" width="76" height="22" rx="3" fill="#4E1012" fillOpacity="0.94" stroke="#C96A6B" strokeWidth="1" />
                <text
                  x="60"
                  y="95"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  letterSpacing="2"
                  fill="#F5D5D5"
                >
                  已遇害
                </text>
              </g>
            </g>
          )}

          {/* 状态徽章：已核实非凶手 */}
          {status === 'cleared' && !isEliminated && (
            <g>
              <rect x="52" y="6" width="62" height="18" rx="4" fill="#1F1A14" fillOpacity="0.92" stroke="#D99B43" strokeWidth="1" />
              <text
                x="83"
                y="18.5"
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill="#F2C97D"
              >
                ✓ 已核实
              </text>
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}
