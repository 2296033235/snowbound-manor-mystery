import type {
  AiCharacterId,
  BriefingContent,
  CharacterId,
  CharacterProfile,
  ContradictionId,
  ContradictionItem,
  EndingInfo,
  EndingType,
  EvidenceId,
  EvidenceItem,
  MotiveOption,
  ProbeDialogue,
  RoomId,
  RoomInfo,
  RoundNumber,
  TimelineEntry,
} from '../types/game';

export const CASE_TITLE = '雪夜古堡：三夜疑云';
export const MANOR_NAME = '黑鸦崖 · 渡鸦堡（Ravenscrag Manor）';
export const VICTIM_NAME = '奥古斯特·冯·克莱恩男爵';

export const CHARACTERS: Record<CharacterId, CharacterProfile> = {
  player: {
    id: 'player',
    name: '林澈',
    shortName: '林澈',
    title: '遗产见证律师',
    role: 'investigator',
    roleLabel: '调查者（玩家）',
    personality: '冷静执着、敏锐',
    publicAlibi: '21:15–21:42 在一楼客房整理遗嘱封套',
    secretScandal:
      '三年前经手男爵海外灰色信托案被暂扣执业执照，受男爵以此要挟必须到场见证新遗嘱。',
    portraitPalette: {
      primary: '#2B3A4A',
      accent: '#D99B43',
      hair: '#1E1A18',
    },
  },
  irene: {
    id: 'irene',
    name: '艾琳·冯·克莱恩',
    shortName: '艾琳',
    title: '男爵继女 / 画廊策展人',
    role: 'mastermind',
    roleLabel: '主谋真凶',
    personality: '冷静伪装、精于算计',
    publicAlibi: '声称 21:30 停电前后一直在二楼画室整理画册，未曾出门',
    secretScandal:
      '盗卖古堡三幅天价油画并用高仿赝品顶包偿还巨额赌债，男爵已查明并定于次日当众移交警方。',
    portraitPalette: {
      primary: '#4A1D24',
      accent: '#E2B45E',
      hair: '#2B181A',
    },
  },
  sebastian: {
    id: 'sebastian',
    name: '塞巴斯蒂安·莫里斯',
    shortName: '莫里斯',
    title: '私人家庭医生',
    role: 'coverup',
    roleLabel: '知情遮掩者',
    personality: '理智克制、明哲保身',
    publicAlibi: '声称 21:20 诊察男爵后即回一楼大厅，停电时一直待在客厅',
    secretScandal:
      '两年前外科手术致人瘫痪并篡改病历，被艾琳握有原始病历副本，被迫配合隐瞒毒杀与死亡时间。',
    portraitPalette: {
      primary: '#23332D',
      accent: '#C4A87C',
      hair: '#4B4743',
    },
  },
  victor: {
    id: 'victor',
    name: '维克多·克劳斯',
    shortName: '维克多',
    title: '精密钟表厂副总',
    role: 'innocent',
    roleLabel: '无辜宾客',
    personality: '暴躁冲动、唯利是图',
    publicAlibi: '声称 21:25–21:45 一直在地下酒窖挑酒，磕伤膝盖并摔碎红酒',
    secretScandal:
      '21:25 曾偷上二楼试图用旧钥匙窥探遗嘱保险箱未遂，后匆忙回酒窖砸碎酒瓶伪造不在场证明。',
    portraitPalette: {
      primary: '#3B2C22',
      accent: '#B87A45',
      hair: '#3A2A20',
    },
  },
  clara: {
    id: 'clara',
    name: '克拉拉·贝尔',
    shortName: '克拉拉',
    title: '女秘书 / 植物顾问',
    role: 'innocent',
    roleLabel: '无辜宾客',
    personality: '敏感多疑、外柔内刚',
    publicAlibi: '声称 21:20–21:40 一直在温室照顾冬兰，惧黑才慢步回大厅',
    secretScandal:
      '系男爵挚友遗孤，曾写敲诈信逼男爵公开身世，21:35 摸黑潜回大厅壁炉烧信；下午发现温室乌头草被盗割。',
    portraitPalette: {
      primary: '#2E3B2B',
      accent: '#A9C29B',
      hair: '#4D3224',
    },
  },
  arthur: {
    id: 'arthur',
    name: '亚瑟·彭德尔顿',
    shortName: '亚瑟',
    title: '资深老管家',
    role: 'innocent',
    roleLabel: '无辜宾客',
    personality: '古板固执、护主心切',
    publicAlibi: '声称 21:30 停电因暴风雪震坏地下室发电机，忙于抢修至 21:42',
    secretScandal:
      '实为一楼总闸被人为拉下且勾有白色丝线，出于维护克莱恩家族颜面愚忠而隐瞒人为破坏。',
    portraitPalette: {
      primary: '#26252B',
      accent: '#B5A68E',
      hair: '#96938E',
    },
  },
};

export const CHARACTER_IDS: CharacterId[] = [
  'player',
  'irene',
  'sebastian',
  'victor',
  'clara',
  'arthur',
];

export const AI_CHARACTER_IDS: AiCharacterId[] = [
  'irene',
  'sebastian',
  'victor',
  'clara',
  'arthur',
];

export const INNOCENT_IDS: AiCharacterId[] = ['victor', 'clara', 'arthur'];

export const NIGHT_MURDER_PRIORITY: AiCharacterId[] = [
  'clara',
  'arthur',
  'victor',
  'sebastian',
];

export const ROOMS: Record<RoomId, RoomInfo> = {
  study: {
    id: 'study',
    name: '二楼东翼书房',
    floorLabel: '2F 东翼',
    description:
      '案发第一现场。厚重橡木门内侧装有黄铜门栓，南面是通往露台的落地玻璃窗，书桌散落着茶具与遗嘱文件。',
    atmosphereHint: '冷茶味尚未散尽，地毯边缘有轻微拖拽痕。',
  },
  corridor: {
    id: 'corridor',
    name: '二楼画廊走廊',
    floorLabel: '2F 中枢',
    description:
      '连接书房、艾琳画室与宾客卧室的长廊，通向旋转主楼梯。墙面挂满克莱恩家族历代油画，角落立着青花高瓷瓶。',
    atmosphereHint: '油画画框微斜，走廊地毯残留融化的雪水鞋印。',
  },
  hall: {
    id: 'hall',
    name: '一楼大厅与壁炉',
    floorLabel: '1F 中厅',
    description:
      '城堡待客中枢。中央高砌石质壁炉堆满冷灰余烬，侧廊尽头嵌着老式铸铁总配电箱拉闸盒，西门通往花园温室。',
    atmosphereHint: '总配电箱金属插销泛着寒光，壁炉灰堆深处似藏异物。',
  },
  cellar: {
    id: 'cellar',
    name: '地下酒窖与锅炉房',
    floorLabel: 'B1 地下',
    description:
      '经一楼石阶下行。存放年份红酒、柴油备用发电机及连带小备餐库房，潮湿阴冷，回声低沉。',
    atmosphereHint: '红酒香混着雪茄与柴油气味，废弃木箱旁有新近翻动痕迹。',
  },
  conservatory: {
    id: 'conservatory',
    name: '雪夜花园温室',
    floorLabel: '1F 西侧',
    description:
      '玻璃穹顶紧邻一楼西侧，内部供暖管道仍存余温。一侧培植名贵冬兰，角落花槽种有剧毒观赏植物欧洲乌头。',
    atmosphereHint: '泥土与花叶间残留一缕淡雅琥珀雪松香水气息。',
  },
};

export const ROOM_LIST: RoomInfo[] = [
  ROOMS.study,
  ROOMS.corridor,
  ROOMS.hall,
  ROOMS.cellar,
  ROOMS.conservatory,
];

export const EVIDENCES: Record<EvidenceId, EvidenceItem> = {
  ev_broken_clock: {
    id: 'ev_broken_clock',
    name: '停摆的黄铜座钟',
    isCore: true,
    primaryRoom: 'study',
    fallbackRoom: 'corridor',
    fallbackUnlockRound: 2,
    fallbackDescription: '在二楼书房外巡查登记册与门缝碎玻璃中，复核了座钟摔落时间。',
    relatedTime: '21:29',
    relatedCharacters: ['irene', 'sebastian'],
    iconType: 'clock',
    summary: '书桌旁摔碎的黄铜座钟，指针牢牢定格在 21:29，早于 21:30 停电。',
    detail:
      '精密黄铜发条因剧烈撞击脱齿，指针卡死在 21:29。若男爵真死于 21:40 停电受惊，座钟绝无可能在停电前一分钟摔停。',
  },
  ev_terrace_snow: {
    id: 'ev_terrace_snow',
    name: '露台平雪勘察记录',
    isCore: true,
    primaryRoom: 'study',
    fallbackRoom: 'conservatory',
    fallbackUnlockRound: 2,
    fallbackDescription: '从温室玻璃穹顶仰望二楼南露台，可见积雪覆盖得平平整整。',
    relatedTime: '20:30–22:00',
    relatedCharacters: ['player', 'irene'],
    iconType: 'snow',
    summary: '书房南侧露台积雪厚达半尺且完整无脚印，落地窗内栓完好。',
    detail:
      '20:30 暴风雪降雪以来，露台栏杆与窗台积雪呈连续光滑弧面，没有任何攀爬或踩踏痕迹，彻底排除“窗外窃贼潜入”的可能。',
  },
  ev_forged_paintings: {
    id: 'ev_forged_paintings',
    name: '拍卖行赝品鉴定密函',
    isCore: true,
    primaryRoom: 'study',
    fallbackRoom: 'corridor',
    fallbackUnlockRound: 2,
    fallbackDescription: '在艾琳画室旁画框夹层搜出苏富比密函回执与赌债催款单。',
    relatedTime: '案发前一日',
    relatedCharacters: ['irene'],
    iconType: 'painting',
    summary: '鉴定确认画廊三幅镇馆名画已被高仿赝品替换，矛头直指策展人艾琳。',
    detail:
      '男爵在文件眉批用红墨水写下：“艾琳私售藏品偿赌债，明早宣读遗嘱时剥夺其全部继承权并移交警方。”',
  },
  ev_will_draft: {
    id: 'ev_will_draft',
    name: '撕成两半的遗嘱草案',
    isCore: false,
    primaryRoom: 'study',
    fallbackRoom: null,
    fallbackUnlockRound: null,
    relatedTime: '21:15',
    relatedCharacters: ['player', 'irene', 'clara', 'victor'],
    iconType: 'document',
    summary: '男爵生前手书废稿，证实林澈仅受邀前来见证宣读，并无直接继承利益。',
    detail:
      '草案旁附有男爵与林澈的委任函件，明确林澈仅承担封存与宣读职责；同时显示男爵打算另留一笔补偿基金给故友之女。',
  },
  ev_charred_rag: {
    id: 'ev_charred_rag',
    name: '绣有 I.K. 的带毒丝巾',
    isCore: true,
    primaryRoom: 'hall',
    fallbackRoom: 'study',
    fallbackUnlockRound: 2,
    fallbackDescription: '在书房案头茶渍旁比对出一角同款白色真丝纤维与残留乌头碱结晶。',
    relatedTime: '21:55',
    relatedCharacters: ['irene', 'sebastian'],
    iconType: 'cloth',
    summary: '藏于壁炉冷灰深处的焦边白色真丝巾，绣有 I.K. 缩写且浸有薄荷毒茶液。',
    detail:
      '壁炉 21:55 已近熄灭，凶手或帮凶慌忙塞入冷灰未能烧毁。丝巾既沾有书房安神茶中的乌头碱残液，又带有艾琳姓名缩写 I.K.。',
  },
  ev_tampered_power: {
    id: 'ev_tampered_power',
    name: '总闸真丝线头与插销',
    isCore: true,
    primaryRoom: 'hall',
    fallbackRoom: 'cellar',
    fallbackUnlockRound: 2,
    fallbackDescription: '锅炉房供电回路日志显示 21:30 发电机运转正常，系一楼总闸被强行切断。',
    relatedTime: '21:30',
    relatedCharacters: ['arthur', 'irene'],
    iconType: 'switch',
    summary: '一楼配电箱闸刀缝隙勾着一缕白色真丝线，外侧卡着人为插入的铜插销。',
    detail:
      '21:30 的停电并非发电机故障，而是有人用白色丝巾裹手拉下总闸并卡住插销，刻意制造 12 分钟全堡黑暗窗口。',
  },
  ev_burned_letter: {
    id: 'ev_burned_letter',
    name: '沾花粉的半截敲诈草稿',
    isCore: false,
    primaryRoom: 'hall',
    fallbackRoom: 'conservatory',
    fallbackUnlockRound: 1,
    fallbackDescription: '在温室工作台压纸垫下找到笔迹与冬兰花粉完全吻合的复写纸底稿。',
    relatedTime: '21:35',
    relatedCharacters: ['clara'],
    iconType: 'letter',
    summary: '壁炉灰面上半烧焦信纸，沾有冬兰花粉，内容是要求男爵承认生父身份。',
    detail:
      '信纸写于停电当晚，21:35 才被余烬匆忙点燃，笔迹秀丽且带着温室冬兰特有的清香花粉，显然出自克拉拉之手。',
  },
  ev_pill_bottle: {
    id: 'ev_pill_bottle',
    name: '满瓶未开封急救药瓶',
    isCore: true,
    primaryRoom: 'cellar',
    fallbackRoom: 'study',
    fallbackUnlockRound: 2,
    fallbackDescription: '书房药柜批号核对记录证实桌面空瓶系半年前旧号，新瓶已神秘失踪。',
    relatedTime: '21:22 / 21:55',
    relatedCharacters: ['irene', 'sebastian'],
    iconType: 'bottle',
    summary: '藏在酒窖废弃木箱夹层里的崭新硝酸甘油药瓶，铝箔封口完好无损。',
    detail:
      '有人在 21:22 将男爵桌上的满瓶急救药调包为半年前的旧空瓶，使男爵毒发时无法抢救；莫里斯医生事后又将真药瓶偷偷藏进酒窖夹层。',
  },
  ev_silver_tray_log: {
    id: 'ev_silver_tray_log',
    name: '备餐库房刀具借用单',
    isCore: false,
    primaryRoom: 'cellar',
    fallbackRoom: null,
    fallbackUnlockRound: null,
    probeRewardFrom: ['arthur'],
    relatedTime: '16:30',
    relatedCharacters: ['arthur', 'irene'],
    iconType: 'ledger',
    summary: '记录 16:30 艾琳以“裁剪画册硬卡”为由借走锋利不锈钢裁纸刀。',
    detail:
      '库房借用单字迹工整，签名正是艾琳·冯·克莱恩，借用时间恰好吻合温室乌头草被斜口盗割的下午时段。',
  },
  ev_cellar_wine: {
    id: 'ev_cellar_wine',
    name: '碎裂红酒瓶与雪茄灰',
    isCore: false,
    primaryRoom: 'cellar',
    fallbackRoom: null,
    fallbackUnlockRound: null,
    relatedTime: '21:33',
    relatedCharacters: ['victor', 'sebastian'],
    iconType: 'wine',
    summary: '砸碎的 1982 年拉菲旁散落一小撮古巴雪茄灰，而维克多从不抽雪茄。',
    detail:
      '维克多摔碎酒瓶时间粗暴、飞溅凌乱，像是刻意制造动静；一旁的古巴雪茄灰则属于私人医生莫里斯的常抽品牌。',
  },
  ev_corridor_watch: {
    id: 'ev_corridor_watch',
    name: '走廊雪渍鞋印与 V.K. 袖扣',
    isCore: false,
    primaryRoom: 'corridor',
    fallbackRoom: null,
    fallbackUnlockRound: null,
    relatedTime: '21:25',
    relatedCharacters: ['victor'],
    iconType: 'cufflink',
    summary: '二楼走廊地毯发现 43 码雪渍鞋印，墙脚遗落一枚刻有 V.K. 的银质袖扣。',
    detail:
      '鞋印直通书房门外并在 21:26 左右折返主楼梯，证明维克多停电前不久曾上过二楼，而非他所说的“一直在地下酒窖”。',
  },
  ev_brass_key: {
    id: 'ev_brass_key',
    name: '瓷瓶内的旧黄铜钥匙',
    isCore: false,
    primaryRoom: 'corridor',
    fallbackRoom: null,
    fallbackUnlockRound: null,
    probeRewardFrom: ['victor'],
    relatedTime: '21:26',
    relatedCharacters: ['victor'],
    iconType: 'key',
    summary: '走廊青花瓷瓶内藏着一把旧款保险箱钥匙，齿口与书房新锁并不咬合。',
    detail:
      '维克多试图用这把多年前配的旧钥匙偷开书房外侧保险箱，因门已内锁且锁芯更换而失败，慌乱中塞入瓷瓶。',
  },
  ev_blackmail_record: {
    id: 'ev_blackmail_record',
    name: '篡改病历的焦角副本',
    isCore: true,
    primaryRoom: 'corridor',
    fallbackRoom: 'cellar',
    fallbackUnlockRound: 2,
    fallbackDescription: '在酒窖莫里斯医生私藏药箱底夹层搜出同份篡改病历原始副本。',
    relatedTime: '两年前 / 21:50',
    relatedCharacters: ['sebastian', 'irene'],
    iconType: 'medical',
    summary: '一份两年前医疗事故原始病历副本，附带艾琳笔迹的威胁便签。',
    detail:
      '莫里斯两年前手术失误致人瘫痪并伪造病历，艾琳一直握有此副本。便签冷冷写着：“只要医生今晚管住嘴，这份记录就永远沉睡。”',
  },
  ev_aconite_clipping: {
    id: 'ev_aconite_clipping',
    name: '斜口切下的乌头草茎',
    isCore: true,
    primaryRoom: 'conservatory',
    fallbackRoom: 'hall',
    fallbackUnlockRound: 2,
    fallbackDescription: '在大厅侧廊暗角捡到一截掉落的斜口乌头嫩枝，散发同款琥珀雪松香水味。',
    relatedTime: '16:30',
    relatedCharacters: ['clara', 'irene'],
    iconType: 'plant',
    summary: '欧洲乌头花槽有新近斜口利刃切割痕，旁侧残留浓淡相宜的琥珀雪松香水味。',
    detail:
      '乌头碱提取自根茎汁液，只需数滴即可导致心律失常与窒息麻痹。平素花匠修剪使用园艺平剪，此处的斜角切痕显系裁纸刀所为。',
  },
};

export const EVIDENCE_LIST: EvidenceItem[] = Object.values(EVIDENCES);

export const CORE_EVIDENCE_IDS: EvidenceId[] = EVIDENCE_LIST.filter(
  (e) => e.isCore,
).map((e) => e.id);

export const CONTRADICTIONS: Record<ContradictionId, ContradictionItem> = {
  c_sebastian_time: {
    id: 'c_sebastian_time',
    characterId: 'sebastian',
    minRound: 1,
    unlockOnEvidence: true,
    testimony: '男爵是在21:40停电受惊后诱发急性心衰突然离世的，之前绝无异常。',
    suspectSpan: '21:40停电受惊后诱发急性心衰突然离世',
    requiredEvidenceId: 'ev_broken_clock',
    severity: 'major',
    revealedTestimony:
      '（冷汗滑落）……我承认，我隐瞒了准确死亡时间。男爵在 21:30 停电之前就已经出事了。',
    effectSummary: '公信力 +12，莫里斯怀疑 +28，艾琳怀疑 +10，逼出死亡早于停电的承认',
    effect: {
      credibilityDelta: 12,
      targetSuspicionDelta: 28,
      targetTrustDelta: -6,
      extraSuspicionDeltas: { irene: 10 },
    },
  },
  c_sebastian_pills: {
    id: 'c_sebastian_pills',
    characterId: 'sebastian',
    minRound: 1,
    unlockOnEvidence: true,
    testimony: '男爵的救命药片早已在晚上吃空了，桌上空药瓶就是意外病发的铁证。',
    suspectSpan: '救命药片早已在晚上吃空了',
    requiredEvidenceId: 'ev_pill_bottle',
    severity: 'major',
    revealedTestimony:
      '（攥紧药箱）……那瓶新药确实被人换成了旧空瓶！我事后才发现，怕惹祸上身才藏进了酒窖……',
    effectSummary: '公信力 +12，莫里斯怀疑 +25，艾琳怀疑 +15，松动药瓶调包防线',
    effect: {
      credibilityDelta: 12,
      targetSuspicionDelta: 25,
      targetTrustDelta: -5,
      extraSuspicionDeltas: { irene: 15 },
    },
  },
  c_sebastian_blackmail: {
    id: 'c_sebastian_blackmail',
    characterId: 'sebastian',
    minRound: 2,
    unlockOnEvidence: true,
    testimony: '我与艾琳小姐只是普通医患与宾客关系，凭什么受她摆布掩盖死因？',
    suspectSpan: '普通医患与宾客关系，凭什么受她摆布',
    requiredEvidenceId: 'ev_blackmail_record',
    severity: 'fatal',
    revealedTestimony:
      '（彻底崩溃）够了！两年前那份病历在她手里……21:50 是艾琳逼我伪造死因的！她才是下毒调包的人！',
    effectSummary: '公信力 +15，莫里斯彻底倒戈指证艾琳，艾琳怀疑 +35，莫里斯信任 ≥70',
    effect: {
      credibilityDelta: 15,
      targetSuspicionDelta: -10,
      targetTrustDelta: 25,
      extraSuspicionDeltas: { irene: 35 },
      setsCoverupFlipped: true,
      setsSebastianMinTrust: 72,
    },
  },
  c_irene_window: {
    id: 'c_irene_window',
    characterId: 'irene',
    minRound: 1,
    unlockOnEvidence: true,
    testimony: '说不定是窗外暴风雪夜里混进来的窃贼顺着露台溜进来行凶，与我何干？',
    suspectSpan: '窗外暴风雪夜里混进来的窃贼顺着露台溜进来行凶',
    requiredEvidenceId: 'ev_terrace_snow',
    severity: 'major',
    revealedTestimony:
      '（神色微僵）……好吧，就算露台积雪无人踩过，那也只能说明凶手在 21:23 反锁之前就在屋里，未必是我！',
    effectSummary: '公信力 +12，艾琳怀疑 +25，锁死凶手必在 21:23 反锁前进入过书房',
    effect: {
      credibilityDelta: 12,
      targetSuspicionDelta: 25,
      targetTrustDelta: -10,
    },
  },
  c_irene_rag: {
    id: 'c_irene_rag',
    characterId: 'irene',
    minRound: 1,
    unlockOnEvidence: true,
    testimony: '壁炉里的破布不过是厨房抹布，既没有我的名字，也绝不可能沾着书房茶水！',
    suspectSpan: '既没有我的名字，也绝不可能沾着书房茶水',
    requiredEvidenceId: 'ev_charred_rag',
    severity: 'fatal',
    revealedTestimony:
      '（指尖发白）……I.K. 的丝巾我下午不小心弄丢了！谁知道是不是凶手故意捡去擦毒茶陷害我？',
    effectSummary: '公信力 +15，艾琳怀疑 +32，将毒茶残液与 I.K. 直接锁定至艾琳',
    effect: {
      credibilityDelta: 15,
      targetSuspicionDelta: 32,
      targetTrustDelta: -14,
    },
  },
  c_irene_knife: {
    id: 'c_irene_knife',
    characterId: 'irene',
    minRound: 2,
    unlockOnEvidence: true,
    testimony: '昨天一整天我只在画室拆画册，根本没进过温室，也没碰过任何带植物汁液的东西。',
    suspectSpan: '根本没进过温室，也没碰过任何带植物汁液的东西',
    requiredEvidenceId: 'ev_aconite_clipping',
    severity: 'fatal',
    revealedTestimony:
      '（呼吸急促）……我不过是去温室摘两支冬兰插花！谁会想到乌头草的汁液这么快就……',
    effectSummary: '公信力 +12，艾琳怀疑 +25，揭露裁纸刀斜切与琥珀雪松香水吻合',
    effect: {
      credibilityDelta: 12,
      targetSuspicionDelta: 25,
      targetTrustDelta: -12,
    },
  },
  c_irene_motive: {
    id: 'c_irene_motive',
    characterId: 'irene',
    minRound: 2,
    unlockOnEvidence: true,
    testimony: '画廊藏品一向由我悉心保管，我没有任何理由去害视若己出的父亲！',
    suspectSpan: '我没有任何理由去害视若己出的父亲',
    requiredEvidenceId: 'ev_forged_paintings',
    severity: 'fatal',
    revealedTestimony:
      '（强撑镇定）……三幅画只是暂时抵押周转！就算他打算明早报警，也不能单凭动机就认定我杀了人！',
    effectSummary: '公信力 +15，艾琳怀疑 +35，彻底坐实盗卖赝品败露的杀人动机',
    effect: {
      credibilityDelta: 15,
      targetSuspicionDelta: 35,
      targetTrustDelta: -15,
    },
  },
  c_victor_cellar: {
    id: 'c_victor_cellar',
    characterId: 'victor',
    minRound: 1,
    unlockOnEvidence: true,
    testimony: '我一直在地下酒窖挑酒，连二楼走廊的台阶都没踩上去过半步！',
    suspectSpan: '一直在地下酒窖挑酒，连二楼走廊的台阶都没踩上去过半步',
    requiredEvidenceId: 'ev_corridor_watch',
    severity: 'minor',
    revealedTestimony:
      '（烦躁拍腿）行了！21:25 我是偷偷上二楼想偷看遗嘱保险箱，可门反锁着，老钥匙又打不开！我真没进过书房！',
    effectSummary:
      '公信力 +10，维克多自证偷窥未遂加入「已核实非凶手」，怀疑 -12，信任 +10，并交出旧黄铜钥匙',
    effect: {
      credibilityDelta: 10,
      targetSuspicionDelta: -12,
      targetTrustDelta: 10,
      setsClearedInnocent: true,
      bonusEvidenceId: 'ev_brass_key',
    },
  },
  c_clara_greenhouse: {
    id: 'c_clara_greenhouse',
    characterId: 'clara',
    minRound: 1,
    unlockOnEvidence: true,
    testimony: '我一直待在温室，没有回过一楼大厅，也从没对男爵心怀过半点怨恨。',
    suspectSpan: '没有回过一楼大厅，也从没对男爵心怀过半点怨恨',
    requiredEvidenceId: 'ev_burned_letter',
    severity: 'minor',
    revealedTestimony:
      '（哽咽落泪）对不起……我是 21:35 溜回大厅壁炉烧了那封愚蠢的认亲信。但我绝没下毒，下午我还在温室发现乌头草被人斜刀割走了！',
    effectSummary:
      '公信力 +10，克拉拉自证加入「已核实非凶手」，怀疑 -12，信任 +20，并给出斜口乌头草茎线索',
    effect: {
      credibilityDelta: 10,
      targetSuspicionDelta: -12,
      targetTrustDelta: 20,
      setsClearedInnocent: true,
      bonusEvidenceId: 'ev_aconite_clipping',
    },
  },
  c_arthur_blackout: {
    id: 'c_arthur_blackout',
    characterId: 'arthur',
    minRound: 1,
    unlockOnEvidence: true,
    testimony: '今晚停电纯属暴风雪震坏了老式柴油发电机，电路绝对没有人为破坏！',
    suspectSpan: '纯属暴风雪震坏了老式柴油发电机，电路绝对没有人为破坏',
    requiredEvidenceId: 'ev_tampered_power',
    severity: 'major',
    revealedTestimony:
      '（老泪纵横）老朽糊涂！21:42 我拉闸复电时就看见那根白色真丝线头了……怕丑事传出去才隐瞒！下午艾琳小姐还曾去库房借走裁纸刀……',
    effectSummary:
      '公信力 +12，老管家忏悔加入「已核实非凶手」，怀疑 -10，信任 +18，艾琳怀疑 +18，并交出刀具借用单',
    effect: {
      credibilityDelta: 12,
      targetSuspicionDelta: -10,
      targetTrustDelta: 18,
      extraSuspicionDeltas: { irene: 18 },
      setsClearedInnocent: true,
      bonusEvidenceId: 'ev_silver_tray_log',
    },
  },
  c_victor_wine: {
    id: 'c_victor_wine',
    characterId: 'victor',
    minRound: 2,
    unlockOnEvidence: false,
    testimony: '我在酒窖磕伤膝盖摔碎红酒，那瓶酒碎的时候绝对没别人在场。',
    suspectSpan: '那瓶酒碎的时候绝对没别人在场',
    requiredEvidenceId: 'ev_cellar_wine',
    severity: 'minor',
    revealedTestimony:
      '（皱眉回忆）等等……你这么一说，那酒窖里确实有股古巴雪茄味！好像莫里斯医生之前偷偷溜进去藏过什么盒子在木箱夹层！',
    effectSummary: '公信力 +8，揭露莫里斯曾潜入酒窖（莫里斯怀疑 +14），提示木箱夹层暗藏药瓶物证',
    effect: {
      credibilityDelta: 8,
      targetSuspicionDelta: -4,
      targetTrustDelta: 6,
      extraSuspicionDeltas: { sebastian: 14 },
    },
  },
};

export const CONTRADICTION_LIST: ContradictionItem[] =
  Object.values(CONTRADICTIONS);

export const PROBE_DIALOGUES: Record<AiCharacterId, ProbeDialogue> = {
  irene: {
    characterId: 'irene',
    byRound: {
      1: '“林律师，爸爸平时脾气虽急，身体倒还算硬朗。今晚的暴风雪真叫人心慌——你也别太往我画室里瞎转悠。”',
      2: '“发电机彻底坏了，大家都成了睁眼瞎。林律师与其四处搜查旧画，不如想想怎么解释你当年替爸爸经手的海外信托。”',
      3: '“第三夜了，堡里气氛令人窒息。如果你还没有确凿物证，明天暴风雪散去后，恐怕也保不住你的律师名声。”',
    },
  },
  sebastian: {
    characterId: 'sebastian',
    byRound: {
      1: '“我是医生，只管按症状给出判断。21:20 我离开书房时男爵还在喝茶，后面发生了什么我真不清楚。”',
      2: '“（压低声音）林律师，你查得太深未必是好事。有些旧病历一旦翻出来，谁也讨不到便宜……我劝你适可而止。”',
      3: '“我的手在发抖，林澈……如果她真的要拉所有人垫背，也许只有把真相全盘托出才能保命了。”',
    },
  },
  victor: {
    characterId: 'victor',
    byRound: {
      1: '“哼，老头子生前答应我的钟表厂注资一直拖着！我告诉你，我只拿了酒窖的酒——顺便把走廊花瓶里那把没用的旧铜钥匙塞给你省得惹祸！”',
      2: '“这破城堡连电都没了！我昨晚真只是去翻两瓶酒壮胆，谁知道地下室木箱边上总晃悠着一股雪茄烟味！”',
      3: '“到了最后一夜，老子可不想当冤大头！谁手里有真凭实据我就投谁！”',
    },
    rewardEvidenceId: 'ev_brass_key',
    rewardNote: '维克多在急于撇清关系时，顺手说漏并交出了藏在瓷瓶里的「瓷瓶内的旧黄铜钥匙」。',
  },
  clara: {
    characterId: 'clara',
    byRound: {
      1: '“林律师……我总觉得这座古堡冷得可怕。下午我去温室照看冬兰时，总觉得泥土边散着一种陌生的女士香水味……”',
      2: '“壁炉和走廊都黑透了，我好害怕……请您千万别误会我，我虽然怨过男爵，但绝不可能害死他。”',
      3: '“只剩最后一晚了，请您一定要查出真凶，否则暴风雪封山结束，所有罪名都会扣在活下来的人头上。”',
    },
  },
  arthur: {
    characterId: 'arthur',
    byRound: {
      1: '“林先生，克莱恩家的体面大过天。不过老朽向来一丝不苟——这份备餐库房借用单给您核对，下午确有小姐借过裁纸刀。”',
      2: '“唉，锅炉排气管被暴雪封死，发电机彻底停摆了。老朽守了一辈子渡鸦堡，没想到主人的死竟牵出这么多暗流。”',
      3: '“老朽年迈，唯愿今夜之前能还男爵一个公道，让真正的恶徒去地下室忏悔。”',
    },
    rewardEvidenceId: 'ev_silver_tray_log',
    rewardNote: '老管家亚瑟按规矩核对备餐记录，提前交付了「备餐库房刀具借用单」。',
  },
};

export const BRIEFINGS: Record<RoundNumber, BriefingContent> = {
  1: {
    round: 1,
    headline: '第一夜 · 雪崖断路与书房死局',
    narration:
      '20:30 特大暴风雪压垮渡鸦堡山谷木桥并扯断高压线，城堡转由柴油备用发电机供电。21:45 众人撞开从内反锁的二楼书房，发现奥古斯特男爵已倒毙在书桌旁。明早遗嘱宣读前，你必须用 3 点行动点搜查现场并看穿圆桌谎言。',
    objective: '搜查古堡关键房间，识破宾客口供矛盾，阻止真凶误导第一夜放逐。',
  },
  2: {
    round: 2,
    headline: '第二夜 · 彻夜停电与双通道补证',
    narration:
      '暴风雪在深夜彻底堵死地下室发电机排气管，渡鸦堡陷入完全断电的烛影黑暗！更可怕的是，夜色中又有一位同伴倒下——真凶仍在我们之中。此前未曾踏足的房间已显露新的关联线索（全部核心物证双通道已激活）。',
    objective: '在烛光暗夜下补齐核心物证，击破遮掩者的防线，锁定主谋艾琳。',
  },
  3: {
    round: 3,
    headline: '第三夜 · 终局对决夜',
    narration:
      '这是黎明与救援抵达前的最后一夜。暴风雪将在清晨停歇，如果今晚仍未能将真正的凶手放逐锁入地下室，待山路畅通，谋杀真相将被永久掩埋。全员手腕紧绷，圆桌之上唯有证据与逻辑定生死。',
    objective: '集齐铁证并说服存活宾客，在最后一次公开唱票中放逐艾琳！',
  },
};

export const CORRECT_ACCUSATION_EVIDENCE_IDS: EvidenceId[] = [
  'ev_charred_rag',
  'ev_aconite_clipping',
  'ev_pill_bottle',
];

export const MOTIVE_OPTIONS: MotiveOption[] = [
  {
    id: 'motive_paintings',
    label: '盗卖古堡名画赝品即将败露，畏罪夺产',
    description:
      '艾琳私自变卖三幅镇馆名画并以高仿赝品顶包偿还赌债，男爵已获拍卖行鉴定密函并决定次日移交警方。',
    isCorrect: true,
  },
  {
    id: 'motive_will_revenge',
    label: '不满旧日信托丑闻被写入新遗嘱而报复',
    description:
      '声称艾琳因得知男爵海外灰色信托旧案未分给自己而动了杀机。',
    isCorrect: false,
  },
  {
    id: 'motive_medical_cover',
    label: '为掩盖两年前的医疗过失事故灭口',
    description:
      '认为是两年前手术致瘫案的当事人为防男爵追究责任而下手除口。',
    isCorrect: false,
  },
  {
    id: 'motive_identity_blackmail',
    label: '因私生女身份未获承认而心生怨恨',
    description:
      '认为凶手长期因血缘身份遭到男爵冷落与剥夺名分，愤而写信敲诈并投毒。',
    isCorrect: false,
  },
];

export const ENDINGS: Record<EndingType, EndingInfo> = {
  perfect_truth: {
    type: 'perfect_truth',
    title: '完美真相结局 · 雪夜清霜',
    subtitle: '铁证如山，真凶伏法，古堡疑云彻底廓清',
    badgeText: '雪夜清霜',
    epilogue:
      '黎明风雪初霁，地下室铁门在曙光中开启。你呈上的物证链与作案动机严丝合缝，彻底击碎了艾琳的最后心理防线。克莱恩男爵的遗嘱得以依法宣读，无辜者洗清污名，莫里斯医生亦愿意就两年前病历案出庭作证。',
  },
  pyrrhic_closure: {
    type: 'pyrrhic_closure',
    title: '惨胜 / 草率结案结局 · 疑云余烬',
    subtitle: '真凶虽落网，但线索残缺或无辜者已付代价',
    badgeText: '疑云余烬',
    epilogue:
      '艾琳虽被关入地下室，但因你的终局物证或动机指控有所偏颇，抑或已有过多无辜宾客惨遭误投或遇害，渡鸦堡的寒夜仍留存难以弥合的伤痕与法理争议。',
  },
  scapegoat: {
    type: 'scapegoat',
    title: '替罪羊结局 · 寒窖孤影',
    subtitle: '公信力崩盘，调查者沦为众矢之的',
    badgeText: '寒窖孤影',
    epilogue:
      '在真凶与遮掩者的暗中引导下，圆桌上的怀疑彻底转向了手握海外信托旧账的你。沉重的地下室铁门在身后合拢，真正的凶手正站在楼梯上方俯视微弱的烛光，直到风雪消散。',
  },
  three_nights_lost: {
    type: 'three_nights_lost',
    title: '三夜失守结局 · 暴风雪的胜利者',
    subtitle: '三夜耗尽，艾琳全身而退',
    badgeText: '风雪逃脱',
    epilogue:
      '第三夜的钟声敲响，另一名无辜者代罪入窖，艾琳始终优雅地置身事外。清晨铲雪车打通黑鸦崖山道，所有关键罪证已被巧妙销毁，男爵之死最终被记录为一场暴风雪夜的遗憾心脏猝死。',
  },
};

export const TRUTH_TIMELINE: TimelineEntry[] = [
  {
    time: '16:30',
    title: '温室盗割乌头草',
    description:
      '艾琳从备餐库房借出裁纸刀并签名登记，潜入雪夜花园温室斜口割下两株欧洲乌头嫩茎与根汁，泥旁留下琥珀雪松香水味。',
    roomId: 'conservatory',
    involvedIds: ['irene'],
  },
  {
    time: '20:30',
    title: '暴风雪断桥停电',
    description:
      '特大暴风雪压垮山谷木桥并扯断高压线，渡鸦堡切换为地下室柴油备用发电机供电，露台开始覆盖厚厚积雪。',
    roomId: 'cellar',
    involvedIds: ['arthur'],
  },
  {
    time: '21:10',
    title: '男爵回书房饮安神茶',
    description:
      '男爵因鉴定密函心烦意乱回到二楼东翼书房，老管家送上热安神薄荷茶并叮嘱勿扰。',
    roomId: 'study',
    involvedIds: ['arthur'],
  },
  {
    time: '21:18–21:23',
    title: '致命投毒、调包与亲手反锁',
    description:
      '莫里斯诊察离开后，艾琳借口归还画册清单进入书房，将浓缩乌头碱液滴入温茶，并把满瓶硝酸甘油急救药调包成半年前的旧空瓶。争执后艾琳退出，男爵怒极亲手从内部插上黄铜门栓。',
    roomId: 'study',
    involvedIds: ['irene', 'sebastian'],
    isKeyTurningPoint: true,
  },
  {
    time: '21:24–21:26',
    title: '维克多偷窥未遂',
    description:
      '维克多溜上二楼想用旧黄铜钥匙偷窥保险箱未遂，门又反锁，遂将钥匙塞入走廊瓷瓶，掉落刻有 V.K. 的袖扣并退回一楼。',
    roomId: 'corridor',
    involvedIds: ['victor'],
  },
  {
    time: '21:28–21:29',
    title: '毒发身亡与座钟定格',
    description:
      '男爵饮下毒茶后剧烈麻痹，摸向药瓶却抓到空瓶，倒地时手臂扫落黄铜座钟，指针牢牢定格在 21:29。',
    roomId: 'study',
    involvedIds: [],
    isKeyTurningPoint: true,
  },
  {
    time: '21:30–21:42',
    title: '总闸拉断与十二分钟盲区',
    description:
      '艾琳用白色真丝方巾裹手拉下一楼配电箱总闸并卡死铜插销，制造 12 分钟全堡黑暗。其间维克多在酒窖砸酒伪造不在场证明，克拉拉在壁炉余烬烧毁敲诈信。',
    roomId: 'hall',
    involvedIds: ['irene', 'victor', 'clara'],
    isKeyTurningPoint: true,
  },
  {
    time: '21:45–21:55',
    title: '破门发现与遮掩交易',
    description:
      '亚瑟重推总闸复电后众人撞开书房。莫里斯验尸察觉中毒，艾琳在暗角亮出两年前篡改病历副本逼其就范；莫里斯谎称 21:40 停电心衰，趁机将 I.K. 丝巾塞入壁炉冷灰并把真药瓶藏进酒窖夹层。',
    roomId: 'hall',
    involvedIds: ['sebastian', 'irene', 'arthur'],
    isKeyTurningPoint: true,
  },
];
