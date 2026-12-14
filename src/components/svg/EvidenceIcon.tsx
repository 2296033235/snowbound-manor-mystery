import type { EvidenceIconType } from '../../types/game';

interface EvidenceIconProps {
  iconType: EvidenceIconType;
  className?: string;
}

export function EvidenceIcon({
  iconType,
  className = 'w-8 h-8',
}: EvidenceIconProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* 复古边框底衬 */}
      <rect
        x="2"
        y="2"
        width="36"
        height="36"
        rx="6"
        fill="#241E1A"
        stroke="#8B6A3E"
        strokeWidth="1.2"
      />
      <rect
        x="4.5"
        y="4.5"
        width="31"
        height="31"
        rx="4"
        stroke="#D99B43"
        strokeOpacity="0.28"
        strokeWidth="0.75"
        strokeDasharray="2 2"
      />

      {iconType === 'clock' && (
        <g stroke="#E8DCC4" strokeWidth="1.5" strokeLinecap="round">
          <circle cx="20" cy="21" r="10.5" fill="#2E251E" stroke="#D99B43" />
          <circle cx="20" cy="21" r="8" stroke="#8B6A3E" strokeWidth="0.8" />
          {/* 顶部铃耳 */}
          <path d="M16 10.5 L16 8.5 M24 10.5 L24 8.5 M14 8.5 L26 8.5" stroke="#D99B43" />
          {/* 定格在 21:29 的指针 */}
          <path d="M20 21 L15.5 17" stroke="#F2C97D" strokeWidth="1.8" />
          <path d="M20 21 L20.5 29" stroke="#E8DCC4" strokeWidth="1.3" />
          {/* 表盘裂纹 */}
          <path d="M24 14 L21 19 L25 22" stroke="#9E2A2B" strokeWidth="1.2" />
          <circle cx="20" cy="21" r="1.2" fill="#D99B43" />
        </g>
      )}

      {iconType === 'snow' && (
        <g stroke="#CFE2F2" strokeWidth="1.5" strokeLinecap="round">
          {/* 窗框与平整雪坡 */}
          <path d="M10 27 Q20 23 30 27 L30 31 L10 31 Z" fill="#DDE8F0" fillOpacity="0.22" stroke="#CFE2F2" />
          <path d="M20 9 L20 23 M14 12.5 L26 19.5 M26 12.5 L14 19.5" stroke="#F2C97D" strokeOpacity="0.85" />
          <path d="M18.2 10.5 L20 12 L21.8 10.5 M18.2 21.5 L20 20 L21.8 21.5" stroke="#CFE2F2" strokeWidth="1.1" />
        </g>
      )}

      {iconType === 'painting' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="9" y="10" width="22" height="20" rx="1.5" fill="#32261F" stroke="#D99B43" strokeWidth="1.6" />
          <rect x="12" y="13" width="16" height="14" fill="#1E1A18" stroke="#8B6A3E" strokeWidth="0.9" />
          {/* 山峰与弯月剪影 */}
          <path d="M13 26 L18 19 L22 23 L25 18 L28 26 Z" fill="#5A4D3E" />
          <circle cx="24" cy="16" r="1.6" fill="#F2C97D" />
          {/* 鉴定红印斜批 */}
          <path d="M22 21 L29 28 M29 21 L22 28" stroke="#9E2A2B" strokeWidth="1.8" />
        </g>
      )}

      {iconType === 'document' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          {/* 左半页 */}
          <path d="M10 9 L19 9 L18 15 L20 20 L18.5 26 L19.5 31 L10 31 Z" fill="#E8DCC4" fillOpacity="0.9" stroke="#8B6A3E" strokeWidth="1.2" />
          {/* 右半页微错位撕裂 */}
          <path d="M21.5 9.5 L30 9.5 L30 31.5 L21.5 31.5 L20.5 26 L22 20 L20 15 Z" fill="#D4C3A3" fillOpacity="0.9" stroke="#8B6A3E" strokeWidth="1.2" />
          <path d="M12.5 14 L16.5 14 M12.5 18 L17 18 M12.5 22 L16 22 M23 14.5 L27.5 14.5 M23 18.5 L27.5 18.5" stroke="#1E1915" strokeWidth="1.1" />
          <circle cx="25.5" cy="25.5" r="2.2" fill="#9E2A2B" />
        </g>
      )}

      {iconType === 'cloth' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          {/* 褶皱真丝方巾 */}
          <path
            d="M11 13 Q20 10 29 14 L27 28 Q20 31 12 27 Z"
            fill="#E8DCC4"
            fillOpacity="0.92"
            stroke="#C4A87C"
            strokeWidth="1.3"
          />
          {/* 焦边 */}
          <path d="M25 26 Q28 24 28 28 Q25 30 22 29" fill="#2A1D18" stroke="#9E2A2B" strokeWidth="1.1" />
          {/* 绣字 I.K. */}
          <text
            x="19.5"
            y="22.5"
            textAnchor="middle"
            fontSize="7.5"
            fontFamily="Georgia, serif"
            fontWeight="bold"
            fill="#9E2A2B"
          >
            I.K.
          </text>
        </g>
      )}

      {iconType === 'switch' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="11" y="9" width="18" height="22" rx="2" fill="#2B2C30" stroke="#8B8D94" strokeWidth="1.4" />
          <rect x="15" y="13" width="10" height="14" fill="#151619" stroke="#5A5D64" strokeWidth="1" />
          {/* 拉下闸刀与铜插销 */}
          <path d="M20 16 L20 26" stroke="#D99B43" strokeWidth="2.4" />
          <rect x="16.5" y="24" width="7" height="3" rx="1" fill="#D99B43" />
          {/* 白色丝线头 */}
          <path d="M23.5 24 Q28 21 29 16" stroke="#F4EFE6" strokeWidth="1.2" strokeDasharray="1.5 1" />
        </g>
      )}

      {iconType === 'letter' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M9 12 L31 12 L31 25 L26 29 L19 26 L13 29 L9 26 Z"
            fill="#E8DCC4"
            stroke="#8B6A3E"
            strokeWidth="1.3"
          />
          <path d="M9.5 12.5 L20 21 L30.5 12.5" stroke="#5A4D3E" strokeWidth="1.2" />
          {/* 焦黑角与冬兰花粉点 */}
          <path d="M11 27 Q14 24 18 27 L13 29 Z" fill="#2B211C" />
          <circle cx="26" cy="18" r="1.4" fill="#A9C29B" />
          <circle cx="28.5" cy="21" r="1.1" fill="#F2C97D" />
        </g>
      )}

      {iconType === 'bottle' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          {/* 药瓶瓶颈与铝箔封口 */}
          <rect x="16" y="8.5" width="8" height="4" rx="1" fill="#D99B43" stroke="#F2C97D" strokeWidth="1" />
          <path d="M16 12.5 L13.5 16 L13.5 30 Q13.5 31.5 15 31.5 L25 31.5 Q26.5 31.5 26.5 30 L26.5 16 L24 12.5 Z" fill="#3B2922" stroke="#D99B43" strokeWidth="1.4" />
          {/* 标签 */}
          <rect x="15" y="18.5" width="10" height="8" rx="1" fill="#E8DCC4" />
          <path d="M20 20.5 L20 24.5 M18 22.5 L22 22.5" stroke="#9E2A2B" strokeWidth="1.5" />
        </g>
      )}

      {iconType === 'ledger' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <rect x="11" y="8.5" width="18" height="23" rx="1.5" fill="#4A2F22" stroke="#D99B43" strokeWidth="1.3" />
          <line x1="14" y1="9" x2="14" y2="31" stroke="#D99B43" strokeWidth="1.2" />
          <rect x="17" y="13" width="9" height="4" rx="0.8" fill="#E8DCC4" />
          <path d="M17 21 L26 21 M17 24.5 L24 24.5 M17 28 L25 28" stroke="#D4C3A3" strokeWidth="1.1" />
        </g>
      )}

      {iconType === 'wine' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          {/* 倾斜碎裂酒瓶 */}
          <path d="M14 11 L17 11 L17 16 L21 19 L21 29 L11 29 L11 19 L14 16 Z" fill="#4A1D24" stroke="#C4A87C" strokeWidth="1.2" />
          {/* 碎玻璃与酒渍 */}
          <path d="M22 29 L26 26 L29 30 Z" fill="#6E2630" stroke="#CFE2F2" strokeWidth="0.9" />
          {/* 雪茄灰 */}
          <rect x="23" y="19" width="7" height="2.4" rx="1" transform="rotate(-18 26 20)" fill="#8B6A3E" />
          <circle cx="29.5" cy="18" r="1.2" fill="#9E2A2B" />
        </g>
      )}

      {iconType === 'cufflink' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          {/* 金属袖扣八角 */}
          <polygon
            points="20,10 27,14 27,22 20,26 13,22 13,14"
            fill="#C7CCD4"
            fillOpacity="0.22"
            stroke="#DDE3EC"
            strokeWidth="1.6"
          />
          <text
            x="20"
            y="20.5"
            textAnchor="middle"
            fontSize="7"
            fontFamily="Georgia, serif"
            fontWeight="bold"
            fill="#F2C97D"
          >
            V.K.
          </text>
          {/* 鞋印点缀 */}
          <ellipse cx="26" cy="29.5" rx="4.5" ry="2" fill="#8B9BB0" fillOpacity="0.45" />
        </g>
      )}

      {iconType === 'key' && (
        <g stroke="#D99B43" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="15" cy="16" r="5" fill="#2E2318" />
          <circle cx="15" cy="16" r="2" fill="#1B1817" stroke="none" />
          <path d="M19 19.5 L29 29.5 M25 25.5 L28 22.5 M27.5 28 L30.5 25" stroke="#F2C97D" />
        </g>
      )}

      {iconType === 'medical' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 9 L28 9 L28 29 L24 31 L11 31 Z" fill="#E8DCC4" stroke="#8B6A3E" strokeWidth="1.2" />
          {/* 医疗红十字 */}
          <path d="M20 13.5 L20 19.5 M17 16.5 L23 16.5" stroke="#9E2A2B" strokeWidth="2.2" />
          {/* 篡改涂黑横线与焦角 */}
          <path d="M14 23 L25 23 M14 26.5 L22 26.5" stroke="#1E1915" strokeWidth="1.4" />
          <path d="M24 31 L28 27 L28 31 Z" fill="#241B17" />
        </g>
      )}

      {iconType === 'plant' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          {/* 乌头茎斜切口 */}
          <path d="M19 31 L22 14" stroke="#84A97C" strokeWidth="2.4" />
          <path d="M17.5 31 L20.5 29" stroke="#F2C97D" strokeWidth="1.6" />
          {/* 乌头紫花瓣 */}
          <path d="M22 14 Q17 10 15 14 Q18 17 22 14 Z" fill="#6F5B9E" stroke="#C6B5EA" strokeWidth="0.9" />
          <path d="M22 14 Q27 9 29 13 Q26 17 22 14 Z" fill="#5B4886" stroke="#C6B5EA" strokeWidth="0.9" />
          <path d="M22 11 Q22 7 25 8 Q25 12 22 11 Z" fill="#826DB5" stroke="#C6B5EA" strokeWidth="0.9" />
        </g>
      )}
    </svg>
  );
}
