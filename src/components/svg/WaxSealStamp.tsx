import { useId } from 'react';

interface WaxSealStampProps {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  animate?: boolean;
  className?: string;
}

export function WaxSealStamp({
  label = '异议拆穿',
  size = 'md',
  animate = true,
  className = '',
}: WaxSealStampProps) {
  const gradId = useId();
  const sizeClass =
    size === 'sm'
      ? 'w-16 h-16'
      : size === 'lg'
        ? 'w-28 h-28'
        : 'w-20 h-20';

  return (
    <svg
      viewBox="0 0 100 100"
      aria-label={label}
      className={`${sizeClass} ${animate ? 'animate-wax-stamp' : ''} select-none drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)] ${className}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id={gradId} cx="38%" cy="34%" r="65%">
          <stop offset="0%" stopColor="#D1494A" />
          <stop offset="55%" stopColor="#9E2A2B" />
          <stop offset="100%" stopColor="#5C1416" />
        </radialGradient>
      </defs>

      {/* 不规则熔蜡外缘 */}
      <path
        d="M50 5 C61 4 69 9 77 14 C85 20 93 29 94 40 C96 51 91 61 88 71 C84 81 74 91 63 94 C52 97 41 94 31 90 C21 86 11 78 7 67 C3 56 6 44 10 34 C14 23 22 13 33 8 C40 5 44 6 50 5 Z"
        fill={`url(#${gradId})`}
        stroke="#420C0E"
        strokeWidth="2"
      />
      {/* 内压凹环 */}
      <circle
        cx="50"
        cy="50"
        r="34"
        fill="none"
        stroke="#F2C97D"
        strokeOpacity="0.45"
        strokeWidth="1.4"
      />
      <circle
        cx="50"
        cy="50"
        r="29"
        fill="#7E1E20"
        fillOpacity="0.55"
        stroke="#470F11"
        strokeWidth="1.5"
      />
      {/* 印章星纹装饰 */}
      <path
        d="M50 24 L51.8 28 L50 29.5 L48.2 28 Z M50 76 L51.8 72 L50 70.5 L48.2 72 Z"
        fill="#F2C97D"
        fillOpacity="0.65"
      />
      {/* 中央印文 */}
      <text
        x="50"
        y="54"
        textAnchor="middle"
        fontSize={label.length > 4 ? '12.5' : '15'}
        fontFamily="'Noto Serif SC', 'Songti SC', Georgia, serif"
        fontWeight="700"
        letterSpacing="1.2"
        fill="#F8E7C9"
      >
        {label}
      </text>
    </svg>
  );
}
