import { useId } from 'react';
import { ROOMS } from '../../data/caseData';
import type { RoomId } from '../../types/game';

interface ManorMapSvgProps {
  selectedRoomId: RoomId;
  availableCounts: Record<RoomId, number>;
  isPowerOutage: boolean;
  onSelectRoom: (roomId: RoomId) => void;
}

interface RoomGeometry {
  id: RoomId;
  x: number;
  y: number;
  w: number;
  h: number;
  badgeX: number;
  badgeY: number;
  titleX: number;
  titleY: number;
  subtitleY: number;
  candleX: number;
  candleY: number;
}

const ROOM_LAYOUT: RoomGeometry[] = [
  {
    id: 'corridor',
    x: 68,
    y: 92,
    w: 234,
    h: 102,
    badgeX: 224,
    badgeY: 104,
    titleX: 84,
    titleY: 122,
    subtitleY: 140,
    candleX: 112,
    candleY: 168,
  },
  {
    id: 'study',
    x: 314,
    y: 92,
    w: 256,
    h: 102,
    badgeX: 492,
    badgeY: 104,
    titleX: 330,
    titleY: 122,
    subtitleY: 140,
    candleX: 432,
    candleY: 168,
  },
  {
    id: 'conservatory',
    x: 42,
    y: 210,
    w: 184,
    h: 112,
    badgeX: 148,
    badgeY: 222,
    titleX: 56,
    titleY: 242,
    subtitleY: 260,
    candleX: 90,
    candleY: 294,
  },
  {
    id: 'hall',
    x: 238,
    y: 210,
    w: 332,
    h: 112,
    badgeX: 492,
    badgeY: 222,
    titleX: 254,
    titleY: 242,
    subtitleY: 260,
    candleX: 365,
    candleY: 292,
  },
  {
    id: 'cellar',
    x: 158,
    y: 338,
    w: 412,
    h: 88,
    badgeX: 492,
    badgeY: 350,
    titleX: 176,
    titleY: 368,
    subtitleY: 386,
    candleX: 292,
    candleY: 404,
  },
];

export function ManorMapSvg({
  selectedRoomId,
  availableCounts,
  isPowerOutage,
  onSelectRoom,
}: ManorMapSvgProps) {
  const uid = useId();
  const skyGrad = `sky_${uid}`;
  const candleGrad = `candle_${uid}`;
  const electricGrad = `elec_${uid}`;

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-candle/30 bg-[#0D1017] shadow-2xl">
      <svg
        viewBox="0 0 640 452"
        className="w-full h-auto block select-none"
        role="img"
        aria-label="黑鸦崖渡鸦堡交互式暴风雪剖面地图"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={skyGrad} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isPowerOutage ? '#07090F' : '#101624'} />
            <stop offset="100%" stopColor={isPowerOutage ? '#111520' : '#192130'} />
          </linearGradient>
          <radialGradient id={candleGrad} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#F2C97D" stopOpacity="0.45" />
            <stop offset="55%" stopColor="#D99B43" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#D99B43" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={electricGrad} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B2F23" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#211B18" stopOpacity="0.96" />
          </linearGradient>
        </defs>

        {/* 暴风雪夜空背景 */}
        <rect x="0" y="0" width="640" height="452" fill={`url(#${skyGrad})`} />

        {/* 远景黑鸦崖山脊与松林剪影 */}
        <path
          d="M0 320 L55 245 L110 295 L180 230 L260 290 L380 265 L490 235 L585 275 L640 245 L640 452 L0 452 Z"
          fill="#0B0D13"
        />
        <rect x="0" y="328" width="640" height="124" fill="#0B0C10" />

        {/* 暴风雪斜飘雪粒 */}
        <g fill="#DCE7F3" opacity="0.55">
          <circle cx="48" cy="36" r="1.4" />
          <circle cx="118" cy="62" r="1.1" />
          <circle cx="195" cy="28" r="1.6" />
          <circle cx="288" cy="48" r="1.2" />
          <circle cx="412" cy="30" r="1.5" />
          <circle cx="520" cy="54" r="1.3" />
          <circle cx="602" cy="42" r="1.6" />
          <circle cx="32" cy="148" r="1.3" />
          <circle cx="614" cy="156" r="1.4" />
          <circle cx="606" cy="264" r="1.2" />
          <circle cx="24" cy="272" r="1.5" />
        </g>

        {/* 古堡尖顶屋檐与烟囱 */}
        <polygon
          points="56,92 318,22 582,92"
          fill="#1B191C"
          stroke="#4A3D31"
          strokeWidth="2"
        />
        {/* 屋顶厚积雪层 */}
        <path
          d="M54 92 L318 20 L584 92 L572 95 L318 28 L66 95 Z"
          fill="#D4E0EB"
          fillOpacity="0.82"
        />
        {/* 石砌烟囱与微弱白烟 */}
        <rect x="436" y="28" width="24" height="36" fill="#231E1D" stroke="#4A3D31" strokeWidth="1.5" />
        <path
          d="M448 25 Q456 15 446 7"
          stroke="#9BA8B8"
          strokeOpacity="0.35"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />

        {/* 古堡外墙轮廓 */}
        <rect
          x="60"
          y="92"
          width="518"
          height="236"
          fill="#151315"
          stroke="#4A3D31"
          strokeWidth="2"
        />
        {/* 地下层岩壁 */}
        <rect
          x="148"
          y="330"
          width="430"
          height="104"
          fill="#111012"
          stroke="#3E352D"
          strokeWidth="2"
        />

        {/* 南侧二楼露台积雪平台（书房右侧外延） */}
        <rect x="570" y="178" width="38" height="10" fill="#2A2421" stroke="#5A4D3E" strokeWidth="1" />
        <path d="M570 176 Q589 171 608 176 L608 179 L570 179 Z" fill="#DDE7F2" />

        {/* 温室玻璃穹顶拱顶 */}
        <path
          d="M42 210 Q134 158 226 210 Z"
          fill={isPowerOutage ? '#16212E' : '#243442'}
          fillOpacity="0.65"
          stroke="#6A8399"
          strokeWidth="1.5"
        />
        <path
          d="M86 210 Q134 172 182 210 M134 184 L134 210"
          stroke="#89A4BC"
          strokeOpacity="0.45"
          strokeWidth="1"
          fill="none"
        />

        {/* 室内楼梯连接示意图（1F <-> 2F 旋转楼梯，1F <-> B1 石阶） */}
        <g stroke="#8B6A3E" strokeWidth="1.3" opacity="0.72">
          <path d="M298 194 L298 210 M308 194 L308 210" />
          <line x1="298" y1="199" x2="308" y2="199" />
          <line x1="298" y1="205" x2="308" y2="205" />
          <path d="M250 322 L250 338 M264 322 L264 338" />
          <line x1="250" y1="327" x2="264" y2="327" />
          <line x1="250" y1="333" x2="264" y2="333" />
        </g>

        {/* 顶部地图状态标牌 */}
        <g>
          <rect x="14" y="10" width="210" height="26" rx="6" fill="#171413" fillOpacity="0.9" stroke="#5A4D3E" strokeWidth="1" />
          <text x="26" y="27" fontSize="11" fontWeight="700" fill={isPowerOutage ? '#F2C97D' : '#E8DCC4'}>
            {isPowerOutage ? '🕯 全面断电 · 烛影暗夜模式' : '⚡ 备用柴油发电机供电中'}
          </text>
        </g>

        {/* 5 个交互房间 */}
        {ROOM_LAYOUT.map((geom) => {
          const room = ROOMS[geom.id];
          const count = availableCounts[geom.id] ?? 0;
          const isSelected = selectedRoomId === geom.id;
          const isCleared = count === 0;

          return (
            <g
              key={geom.id}
              role="button"
              tabIndex={0}
              aria-label={`${room.name}，${room.floorLabel}，${
                isCleared ? '当前已搜彻' : `有 ${count} 件未收集线索`
              }`}
              aria-pressed={isSelected}
              onClick={() => onSelectRoom(geom.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectRoom(geom.id);
                }
              }}
              className="cursor-pointer focus:outline-none group"
            >
              {/* 房间底板 */}
              <rect
                x={geom.x}
                y={geom.y}
                width={geom.w}
                height={geom.h}
                rx="6"
                fill={
                  isPowerOutage
                    ? isSelected
                      ? '#231D19'
                      : '#161417'
                    : `url(#${electricGrad})`
                }
                stroke={
                  isSelected
                    ? '#F2C97D'
                    : isCleared
                      ? '#4B443C'
                      : '#8B6A3E'
                }
                strokeWidth={isSelected ? 2.6 : 1.3}
                className="transition-colors group-focus-visible:stroke-[#F2C97D] group-focus-visible:stroke-[3]"
              />
              {/* 键盘焦点可见外环 */}
              <rect
                x={geom.x - 2.5}
                y={geom.y - 2.5}
                width={geom.w + 5}
                height={geom.h + 5}
                rx="8"
                fill="none"
                stroke="#F2C97D"
                strokeWidth="2"
                strokeDasharray="4 2"
                className="pointer-events-none opacity-0 group-focus-visible:opacity-100 transition-opacity"
              />

              {/* 停电后的摇曳烛光晕 vs 供电暖灯 */}
              {isPowerOutage ? (
                <g className="animate-candle-flicker pointer-events-none">
                  <circle cx={geom.candleX} cy={geom.candleY} r="36" fill={`url(#${candleGrad})`} />
                  <ellipse cx={geom.candleX} cy={geom.candleY - 3} rx="2.3" ry="4.2" fill="#F2C97D" />
                  <rect x={geom.candleX - 1.5} y={geom.candleY + 1} width="3" height="6" fill="#E8DCC4" />
                </g>
              ) : (
                <circle
                  cx={geom.x + geom.w * 0.5}
                  cy={geom.y + 8}
                  r="42"
                  fill={`url(#${candleGrad})`}
                  opacity="0.35"
                  className="pointer-events-none"
                />
              )}

              {/* 房间内部标志性家具线稿装饰 */}
              {geom.id === 'study' && (
                <g opacity="0.5" stroke="#D4C3A3" strokeWidth="1" fill="none" className="pointer-events-none">
                  {/* 书桌与座钟剪影 */}
                  <rect x="448" y="156" width="54" height="22" rx="2" fill="#3B2A1E" />
                  <circle cx="472" cy="151" r="4" stroke="#D99B43" />
                  {/* 落地窗框 */}
                  <rect x="546" y="106" width="14" height="64" stroke="#8FB0CC" />
                </g>
              )}

              {geom.id === 'corridor' && (
                <g opacity="0.58" stroke="#D4C3A3" strokeWidth="1" fill="none" className="pointer-events-none">
                  {/* 走廊挂画与瓷瓶（置于下半部空白区，避免与标题文字重叠） */}
                  <rect x="164" y="152" width="24" height="17" stroke="#D99B43" />
                  <rect x="196" y="152" width="24" height="17" stroke="#D99B43" />
                  <path d="M254 180 Q250 164 256 158 L262 158 Q268 164 264 180 Z" fill="#465D75" />
                </g>
              )}

              {geom.id === 'hall' && (
                <g opacity="0.6" fill="none" className="pointer-events-none">
                  {/* 壁炉与火焰 */}
                  <path d="M396 312 L396 276 Q418 264 440 276 L440 312 Z" fill="#2A201C" stroke="#8B6A3E" strokeWidth="1.2" />
                  <path d="M412 310 Q418 292 424 310 Z" fill={isPowerOutage ? '#9E2A2B' : '#D99B43'} />
                  {/* 配电箱 */}
                  <rect x="528" y="252" width="22" height="30" rx="2" fill="#22252A" stroke={isPowerOutage ? '#9E2A2B' : '#D99B43'} strokeWidth="1.2" />
                </g>
              )}

              {geom.id === 'conservatory' && (
                <g opacity="0.58" stroke="#89B482" strokeWidth="1.1" fill="none" className="pointer-events-none">
                  <path d="M138 308 Q144 282 155 276 M165 308 Q162 284 150 280" />
                  <circle cx="156" cy="274" r="3" fill="#7D62B3" stroke="none" />
                  <circle cx="176" cy="296" r="2.5" fill="#A9C29B" stroke="none" />
                </g>
              )}

              {geom.id === 'cellar' && (
                <g opacity="0.55" stroke="#8B6A3E" strokeWidth="1" fill="none" className="pointer-events-none">
                  {/* 酒桶与发电机 */}
                  <ellipse cx="364" cy="404" rx="14" ry="10" fill="#3B241A" />
                  <ellipse cx="396" cy="404" rx="14" ry="10" fill="#3B241A" />
                  <rect x="448" y="388" width="44" height="26" rx="2" fill="#23282E" stroke={isPowerOutage ? '#9E2A2B' : '#8BA47A'} />
                </g>
              )}

              {/* 房间名称与楼层标签 */}
              <text
                x={geom.titleX}
                y={geom.titleY}
                fontSize="13.5"
                fontWeight="700"
                fontFamily="'Noto Serif SC', Georgia, serif"
                fill={isSelected ? '#F2C97D' : '#E8DCC4'}
              >
                {room.name}
              </text>
              <text
                x={geom.titleX}
                y={geom.subtitleY}
                fontSize="10.5"
                fill="#A79B8C"
              >
                {room.floorLabel}
              </text>

              {/* 待搜线索数量角标 / 已搜彻徽章 */}
              {isCleared ? (
                <g>
                  <rect
                    x={geom.badgeX - 6}
                    y={geom.badgeY}
                    width="72"
                    height="20"
                    rx="10"
                    fill="#1D221D"
                    stroke="#61785B"
                    strokeWidth="1"
                  />
                  <text
                    x={geom.badgeX + 30}
                    y={geom.badgeY + 13.5}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="600"
                    fill="#A9C29B"
                  >
                    ✓ 已搜彻
                  </text>
                </g>
              ) : (
                <g>
                  <rect
                    x={geom.badgeX - 6}
                    y={geom.badgeY}
                    width="72"
                    height="20"
                    rx="10"
                    fill="#9E2A2B"
                    stroke="#F2C97D"
                    strokeWidth="1"
                  />
                  <text
                    x={geom.badgeX + 30}
                    y={geom.badgeY + 13.5}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill="#F8E7C9"
                  >
                    {count} 件线索
                  </text>
                </g>
              )}

              {/* 选中高亮角标 */}
              {isSelected && (
                <rect
                  x={geom.x + 3}
                  y={geom.y + 3}
                  width={geom.w - 6}
                  height={geom.h - 6}
                  rx="4"
                  fill="none"
                  stroke="#F2C97D"
                  strokeOpacity="0.45"
                  strokeWidth="1"
                  strokeDasharray="4 3"
                  className="pointer-events-none"
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
