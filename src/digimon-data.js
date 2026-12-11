// Official Digimon Pendulum COLOR Version Zero: Virus Busters Roster (33 Digimon + Official Egg)
// Uses lossless packed sprite atlas (34 rows x 12 columns of 16x16 authentic LCD handheld animations!)
// Column indices: 0=Idle1, 1=Idle2, 2=Eat1, 3=Eat2, 4=Sleep1, 5=Sleep2, 6=Refuse, 7=Happy, 8=Angry, 9=Hurt1, 10=Hurt2, 11=Attack

const ATLAS_DATA_URL = '__VIRUS_BUSTERS_ATLAS_B64__';

const ANIM_COLS = {
  idle: [0, 1],
  eat: [2, 3],
  sleep: [4, 5],
  refuse: [6, 6],
  happy: [7, 1],
  angry: [8, 0],
  hurt: [9, 10],
  attack: [11, 8]
};

const DIGIMON_STAGES = {
  egg: { label: '數碼蛋', order: 0, scale: 2.5, drainRate: 0 },
  baby1: { label: '幼年期 I', order: 1, scale: 2.5, drainRate: 0.9 },
  baby2: { label: '幼年期 II', order: 2, scale: 2.6, drainRate: 1.0 },
  child: { label: '成長期', order: 3, scale: 2.9, drainRate: 1.15 },
  adult: { label: '成熟期', order: 4, scale: 3.1, drainRate: 1.3 },
  perfect: { label: '完全體', order: 5, scale: 3.3, drainRate: 1.45 },
  ultimate: { label: '究極體', order: 6, scale: 3.5, drainRate: 1.55 },
  superultimate: { label: '超究極體', order: 7, scale: 3.8, drainRate: 1.6 }
};

// All 33 Digimon from Pendulum Color 0 (Virus Busters) + Official Golden Digi-Egg (row 33)
const DIGIMON_SPECIES = {
  egg_vb: {
    id: 'egg_vb', row: 33, name: '病毒剋星數碼蛋', en: 'Virus Busters Egg', stage: 'egg', attr: '疫苗',
    attackName: '蛋殼撞擊', attackColor: '#ffd54f', favCrop: 'meat', helperBonus: '保暖孵化中',
    quotes: ['（金色數碼蛋輕輕搖緊…）', '（入面暖笠笠，就快孵出嚟！）'],
    evolvesTo: [{ id: 'yukimibotamon', reqAge: 12, reqTrain: 0, reqFeed: 0, desc: '保暖 12 秒即孵化成雪球獸' }]
  },
  yukimibotamon: {
    id: 'yukimibotamon', row: 0, name: '雪球獸', en: 'Yukimi Botamon', stage: 'baby1', attr: '無',
    attackName: '鑽石星塵', attackColor: '#e0f7fa', favCrop: 'berry', helperBonus: '令農場涼爽清新',
    quotes: ['軟綿綿似雪球咁～❄️', '好肚餓呀，我想食嘢！', '摸下我啦！'],
    evolvesTo: [{ id: 'nyaromon', reqAge: 18, reqTrain: 0, reqFeed: 1, desc: '餵食 ≥ 1 次，存活 18 秒' }]
  },
  nyaromon: {
    id: 'nyaromon', row: 1, name: '貓貓獸', en: 'Nyaromon', stage: 'baby2', attr: '無',
    attackName: '狐尾攻擊', attackColor: '#ffe082', favCrop: 'carrot', helperBonus: '條尾好靈敏，幫手搵金幣',
    quotes: ['喵～條尾搖下搖下！', '多做訓練可以進化成伽馬獸或亞古獸㗎！', '有冇紅蘿蔔或者肉肉呀？'],
    evolvesTo: [
      { id: 'gammamon', reqAge: 28, reqTrain: 3, reqFeed: 2, maxMistakes: 1, desc: '訓練 ≥ 3、餵食 ≥ 2、失誤 ≤ 1' },
      { id: 'plotmon', reqAge: 28, reqTrain: 1, reqFeed: 3, maxMistakes: 1, desc: '餵食 ≥ 3、訓練 ≥ 1、失誤 ≤ 1' },
      { id: 'agumon', reqAge: 28, reqTrain: 1, reqFeed: 1, maxMistakes: 2, desc: '訓練 ≥ 1、餵食 ≥ 1' },
      { id: 'gabumon', reqAge: 28, reqTrain: 0, reqFeed: 1, desc: '餵食 ≥ 1（或失誤 ≥ 2）' }
    ]
  },
  agumon: {
    id: 'agumon', row: 2, name: '亞古獸', en: 'Agumon', stage: 'child', attr: '疫苗',
    attackName: '小型火焰', attackColor: '#ff5722', favCrop: 'meat', helperBonus: '守護農田，加速數碼肉生長',
    quotes: ['小型火焰！🔥', '農場主，肚餓啦～想食數碼肉！', '練勁啲進化做暴龍獸！'],
    evolvesTo: [
      { id: 'greymon', reqAge: 55, reqTrain: 5, reqFeed: 4, maxMistakes: 1, desc: '訓練 ≥ 5、餵食 ≥ 4、失誤 ≤ 1' },
      { id: 'leomon', reqAge: 55, reqTrain: 3, reqFeed: 3, maxMistakes: 2, desc: '訓練 ≥ 3、餵食 ≥ 3、失誤 ≤ 2' },
      { id: 'igamon', reqAge: 55, reqTrain: 1, reqFeed: 2, desc: '訓練 ≥ 1、餵食 ≥ 2（或失誤 ≥ 3）' }
    ]
  },
  gabumon: {
    id: 'gabumon', row: 3, name: '加布獸', en: 'Gabumon', stage: 'child', attr: '資料',
    attackName: '爆炎火焰彈', attackColor: '#4fc3f7', favCrop: 'carrot', helperBonus: '貼心幫農田淋水',
    quotes: ['爆炎火焰彈！💙', '件毛皮好暖㗎，唔除得～', '我幫你睇住啲農作物啦！'],
    evolvesTo: [
      { id: 'garurumon', reqAge: 55, reqTrain: 5, reqFeed: 4, maxMistakes: 1, desc: '訓練 ≥ 5、餵食 ≥ 4、失誤 ≤ 1' },
      { id: 'leomon', reqAge: 55, reqTrain: 3, reqFeed: 3, maxMistakes: 2, desc: '訓練 ≥ 3、餵食 ≥ 3、失誤 ≤ 2' },
      { id: 'igamon', reqAge: 55, reqTrain: 1, reqFeed: 2, desc: '訓練 ≥ 1、餵食 ≥ 2（或失誤 ≥ 3）' }
    ]
  },
  plotmon: {
    id: 'plotmon', row: 4, name: '小狗獸', en: 'Plotmon', stage: 'child', attr: '疫苗',
    attackName: '小狗咆哮', attackColor: '#fff59d', favCrop: 'berry', helperBonus: '可愛治癒，提升全場心情',
    quotes: ['汪汪！能量士多啤梨好好味！🍓', '我想快啲進化做迪路獸或者天使獸！', '農場好舒服呀～'],
    evolvesTo: [
      { id: 'tailmon', reqAge: 55, reqTrain: 5, reqFeed: 4, maxMistakes: 1, desc: '訓練 ≥ 5、餵食 ≥ 4、失誤 ≤ 1' },
      { id: 'angemon', reqAge: 55, reqTrain: 3, reqFeed: 3, maxMistakes: 2, desc: '訓練 ≥ 3、餵食 ≥ 3、失誤 ≤ 2' },
      { id: 'igamon', reqAge: 55, reqTrain: 1, reqFeed: 2, desc: '訓練 ≥ 1、餵食 ≥ 2（或失誤 ≥ 3）' }
    ]
  },
  gammamon: {
    id: 'gammamon', row: 5, name: '伽馬獸', en: 'Gammamon', stage: 'child', attr: '疫苗',
    attackName: '破角衝擊', attackColor: '#ff7043', favCrop: 'melon', helperBonus: '訓練效率高，有 4 條獨特進化線！',
    quotes: ['我要食最甜嘅黃金瓜！（朱古力味～）🍈', '唔好俾我有太多失誤，唔係會暗黑進化㗎…', '一齊去搖擺訓練啦！'],
    evolvesTo: [
      { id: 'gulusgammamon', reqAge: 55, reqTrain: 0, reqFeed: 1, minMistakes: 3, desc: '育成失誤 ≥ 3（暗黑進化！）' },
      { id: 'betelgammamon', reqAge: 55, reqTrain: 6, reqFeed: 4, maxMistakes: 1, desc: '訓練 ≥ 6、餵食 ≥ 4、失誤 ≤ 1' },
      { id: 'kausgammamon', reqAge: 55, reqTrain: 4, reqFeed: 3, maxMistakes: 2, desc: '訓練 ≥ 4、餵食 ≥ 3、失誤 ≤ 2' },
      { id: 'wezengammamon', reqAge: 55, reqTrain: 2, reqFeed: 2, maxMistakes: 2, desc: '訓練 ≥ 2、餵食 ≥ 2、失誤 ≤ 2' }
    ]
  },
  greymon: {
    id: 'greymon', row: 6, name: '暴龍獸', en: 'Greymon', stage: 'adult', attr: '疫苗',
    attackName: '超級火焰', attackColor: '#ff3d00', favCrop: 'meat', helperBonus: '農場守護神，定時掘出金幣',
    quotes: ['超級火焰！！🔥', '呢個農場交俾我保護！', '目標：進化成機械暴龍獸！'],
    evolvesTo: [
      { id: 'metalgreymon', reqAge: 80, reqTrain: 9, reqFeed: 7, maxMistakes: 2, desc: '訓練 ≥ 9、餵食 ≥ 7、失誤 ≤ 2' },
      { id: 'asuramon', reqAge: 80, reqTrain: 6, reqFeed: 5, desc: '訓練 ≥ 6、餵食 ≥ 5' }
    ]
  },
  leomon: {
    id: 'leomon', row: 7, name: '獅子獸', en: 'Leomon', stage: 'adult', attr: '疫苗',
    attackName: '獸王拳', attackColor: '#ffb300', favCrop: 'meat', helperBonus: '正義百獸之王，鼓舞全場訓練',
    quotes: ['獸王拳！！🦁', '正義必勝！勤力鍛鍊就會變強！', '農場啲農作物生得好靚！'],
    evolvesTo: [
      { id: 'asuramon', reqAge: 80, reqTrain: 9, reqFeed: 7, maxMistakes: 2, desc: '訓練 ≥ 9、餵食 ≥ 7、失誤 ≤ 2' },
      { id: 'metalmamemon', reqAge: 80, reqTrain: 6, reqFeed: 5, desc: '訓練 ≥ 6、餵食 ≥ 5' }
    ]
  },
  garurumon: {
    id: 'garurumon', row: 8, name: '加魯魯獸', en: 'Garurumon', stage: 'adult', attr: '疫苗',
    attackName: '妖狐火焰', attackColor: '#40c4ff', favCrop: 'melon', helperBonus: '令農田成長速度提升 25%',
    quotes: ['妖狐火焰！❄️', '喺草地奔跑真係超爽！', '黃金瓜清甜又解渴！'],
    evolvesTo: [
      { id: 'weregarurumon', reqAge: 80, reqTrain: 9, reqFeed: 7, maxMistakes: 2, desc: '訓練 ≥ 9、餵食 ≥ 7、失誤 ≤ 2' },
      { id: 'metalmamemon', reqAge: 80, reqTrain: 6, reqFeed: 5, desc: '訓練 ≥ 6、餵食 ≥ 5' }
    ]
  },
  igamon: {
    id: 'igamon', row: 9, name: '伊賀獸', en: 'Igamon', stage: 'adult', attr: '資料',
    attackName: '伊賀流手裏劍', attackColor: '#ef5350', favCrop: 'carrot', helperBonus: '忍者飛快幫手澆水搵寶',
    quotes: ['忍者伊賀獸參上！🥷', '執便便都可以當忍術修行！', '睇我嘅飛鏢！'],
    evolvesTo: [
      { id: 'metalmamemon', reqAge: 80, reqTrain: 9, reqFeed: 7, maxMistakes: 2, desc: '訓練 ≥ 9、餵食 ≥ 7、失誤 ≤ 2' },
      { id: 'asuramon', reqAge: 80, reqTrain: 6, reqFeed: 5, desc: '訓練 ≥ 6、餵食 ≥ 5' }
    ]
  },
  angemon: {
    id: 'angemon', row: 10, name: '天使獸', en: 'Angemon', stage: 'adult', attr: '疫苗',
    attackName: '天堂之拳', attackColor: '#ffe082', favCrop: 'berry', helperBonus: '聖光祝福，減慢全場肚餓速度',
    quotes: ['天堂之拳！✨', '願希望之光照耀呢個農場。', '保持整潔，力量就會覺醒。'],
    evolvesTo: [
      { id: 'holyangemon', reqAge: 80, reqTrain: 9, reqFeed: 7, maxMistakes: 2, desc: '訓練 ≥ 9、餵食 ≥ 7、失誤 ≤ 2' },
      { id: 'asuramon', reqAge: 80, reqTrain: 6, reqFeed: 5, desc: '訓練 ≥ 6、餵食 ≥ 5' }
    ]
  },
  tailmon: {
    id: 'tailmon', row: 11, name: '迪路獸', en: 'Tailmon', stage: 'adult', attr: '疫苗',
    attackName: '貓貓拳', attackColor: '#f48fb1', favCrop: 'berry', helperBonus: '神聖尾環加持，收成金幣 +20%',
    quotes: ['唔好睇我細粒，我係成熟期㗎！🐾', '神聖環閃令令～', '能量士多啤梨係我最愛！'],
    evolvesTo: [
      { id: 'angewomon', reqAge: 80, reqTrain: 9, reqFeed: 7, maxMistakes: 2, desc: '訓練 ≥ 9、餵食 ≥ 7、失誤 ≤ 2' },
      { id: 'metalmamemon', reqAge: 80, reqTrain: 6, reqFeed: 5, desc: '訓練 ≥ 6、餵食 ≥ 5' }
    ]
  },
  betelgammamon: {
    id: 'betelgammamon', row: 12, name: '參宿四伽馬獸', en: 'Betel Gammamon', stage: 'adult', attr: '疫苗',
    attackName: '紅炎爆破', attackColor: '#ff5252', favCrop: 'meat', helperBonus: '赤炎力量，加速全場成長',
    quotes: ['赤紅之炎燃燒起來喇！🔥', '再努力訓練進化做軒轅白龍獸！', '農場啲肉肉好正！'],
    evolvesTo: [{ id: 'canoweissmon', reqAge: 80, reqTrain: 9, reqFeed: 7, desc: '訓練 ≥ 9、餵食 ≥ 7' }]
  },
  kausgammamon: {
    id: 'kausgammamon', row: 13, name: '箕宿三伽馬獸', en: 'Kaus Gammamon', stage: 'adult', attr: '資料',
    attackName: '蒼翼突刺', attackColor: '#29b6f6', favCrop: 'melon', helperBonus: '疾風滑翔，幫手照料農田',
    quotes: ['喺天空俯瞰我哋嘅農場好靚！💙', '蒼藍之翼準備起飛！', '黃金瓜好好味！'],
    evolvesTo: [{ id: 'canoweissmon', reqAge: 80, reqTrain: 9, reqFeed: 7, desc: '訓練 ≥ 9、餵食 ≥ 7' }]
  },
  wezengammamon: {
    id: 'wezengammamon', row: 14, name: '弧矢一伽馬獸', en: 'Wezen Gammamon', stage: 'adult', attr: '資料',
    attackName: '重砲角射', attackColor: '#66bb6a', favCrop: 'carrot', helperBonus: '重裝鐵甲守護農田收成',
    quotes: ['穩如泰山！冇人搞得亂呢個農場！💚', '重砲充能完畢！', '脆卜卜紅蘿蔔啱晒我！'],
    evolvesTo: [{ id: 'canoweissmon', reqAge: 80, reqTrain: 9, reqFeed: 7, desc: '訓練 ≥ 9、餵食 ≥ 7' }]
  },
  gulusgammamon: {
    id: 'gulusgammamon', row: 15, name: '軒轅十四伽馬獸', en: 'Gulus Gammamon', stage: 'adult', attr: '病毒',
    attackName: '黑炎滅絕', attackColor: '#ab47bc', favCrop: 'meat', helperBonus: '暗黑霸氣，執便便額外掉雙倍肥料！',
    quotes: ['哼…暗黑之力覺醒咗。🟣', '想駕馭我？就用最強訓練證明實力！', '其實呢度啲數碼肉幾好食…'],
    evolvesTo: [{ id: 'regulusmon', reqAge: 80, reqTrain: 9, reqFeed: 6, desc: '訓練 ≥ 9、餵食 ≥ 6' }]
  },
  metalgreymon: {
    id: 'metalgreymon', row: 16, name: '機械暴龍獸', en: 'Metal Greymon', stage: 'perfect', attr: '疫苗',
    attackName: '究極破壞砲', attackColor: '#ff6d00', favCrop: 'meat', helperBonus: '強大火力守護農場，賣菜加成',
    quotes: ['究極破壞砲！！🚀', '離戰鬥暴龍獸只差一步！', '多謝你一直細心照顧我！'],
    evolvesTo: [{ id: 'wargreymon', reqAge: 105, reqTrain: 14, reqFeed: 10, desc: '訓練 ≥ 14、餵食 ≥ 10' }]
  },
  asuramon: {
    id: 'asuramon', row: 17, name: '阿修羅獸', en: 'Asuramon', stage: 'perfect', attr: '疫苗',
    attackName: '阿修羅爆炎拳', attackColor: '#ff7043', favCrop: 'meat', helperBonus: '三頭六臂幫手照顧農場！',
    quotes: ['阿修羅爆炎拳！🔥', '六隻手一齊種田砌屋超快手！', '繼續訓練向究極體進發！'],
    evolvesTo: [
      { id: 'wargreymon', reqAge: 105, reqTrain: 14, reqFeed: 10, desc: '訓練 ≥ 14、餵食 ≥ 10' },
      { id: 'dominimon', reqAge: 105, reqTrain: 11, reqFeed: 9, desc: '訓練 ≥ 11、餵食 ≥ 9' }
    ]
  },
  weregarurumon: {
    id: 'weregarurumon', row: 18, name: '獸人加魯魯', en: 'Were Garurumon', stage: 'perfect', attr: '疫苗',
    attackName: '凱撒銳爪', attackColor: '#40c4ff', favCrop: 'melon', helperBonus: '疾風身手，令農田加速生長',
    quotes: ['凱撒銳爪！🐺', '完全體嘅力量感覺超正！', '下個目標：鋼鐵加魯魯！'],
    evolvesTo: [{ id: 'metalgarurumon', reqAge: 105, reqTrain: 14, reqFeed: 10, desc: '訓練 ≥ 14、餵食 ≥ 10' }]
  },
  metalmamemon: {
    id: 'metalmamemon', row: 19, name: '機械豆豆獸', en: 'Metal Mamemon', stage: 'perfect', attr: '資料',
    attackName: '能量砲', attackColor: '#b0bec5', favCrop: 'carrot', helperBonus: '精準雷達定時掘出大量金幣！',
    quotes: ['細細粒但係超合金鋼鐵身軀！⚙️', '能量砲發射！', '幫你掃描到農田有寶藏！'],
    evolvesTo: [
      { id: 'metalgarurumon', reqAge: 105, reqTrain: 14, reqFeed: 10, desc: '訓練 ≥ 14、餵食 ≥ 10' },
      { id: 'quantumon', reqAge: 105, reqTrain: 11, reqFeed: 9, desc: '訓練 ≥ 11、餵食 ≥ 9' }
    ]
  },
  holyangemon: {
    id: 'holyangemon', row: 20, name: '神聖天使獸', en: 'Holy Angemon', stage: 'perfect', attr: '疫苗',
    attackName: '天國之門', attackColor: '#fff59d', favCrop: 'berry', helperBonus: '神聖光環：全體心情常滿＋減慢肚餓',
    quotes: ['天國之門開啟！✨', '多謝你嘅愛心同陪伴。', '農場一片祥和～'],
    evolvesTo: [{ id: 'dominimon', reqAge: 105, reqTrain: 14, reqFeed: 10, desc: '訓練 ≥ 14、餵食 ≥ 10' }]
  },
  angewomon: {
    id: 'angewomon', row: 21, name: '天女獸', en: 'Angewomon', stage: 'perfect', attr: '疫苗',
    attackName: '神聖弓箭', attackColor: '#f8bbd0', favCrop: 'berry', helperBonus: '八翼祝福：收成價值大幅提升！',
    quotes: ['神聖弓箭！🏹✨', '願幸福降臨呢座數碼農場。', '一齊向究極體邁進啦～'],
    evolvesTo: [
      { id: 'quantumon', reqAge: 105, reqTrain: 14, reqFeed: 10, desc: '訓練 ≥ 14、餵食 ≥ 10' },
      { id: 'dominimon', reqAge: 105, reqTrain: 11, reqFeed: 9, desc: '訓練 ≥ 11、餵食 ≥ 9' }
    ]
  },
  canoweissmon: {
    id: 'canoweissmon', row: 22, name: '軒轅白龍獸', en: 'Canoweissmon', stage: 'perfect', attr: '疫苗',
    attackName: '流星新星', attackColor: '#ffca28', favCrop: 'melon', helperBonus: '星光龍翼，大幅提升訓練收益',
    quotes: ['閃耀星辰之龍登場！🌟', '向最強嘅天狼星獸進化！', '黃金瓜充滿星光能量！'],
    evolvesTo: [{ id: 'siriusmon', reqAge: 105, reqTrain: 14, reqFeed: 10, desc: '訓練 ≥ 14、餵食 ≥ 10' }]
  },
  regulusmon: {
    id: 'regulusmon', row: 23, name: '軒轅十四龍獸', en: 'Regulusmon', stage: 'perfect', attr: '病毒',
    attackName: '深紅爆裂', attackColor: '#e040fb', favCrop: 'meat', helperBonus: '暗紅魔龍，清潔便便獲得雙倍金幣與肥料',
    quotes: ['感受到深紅星辰嘅震動未？🔴', '只有最強農場主先馴服到我！', '繼續鍛鍊，進化成大角星獸！'],
    evolvesTo: [{ id: 'arcturusmon', reqAge: 105, reqTrain: 14, reqFeed: 10, desc: '訓練 ≥ 14、餵食 ≥ 10' }]
  },
  wargreymon: {
    id: 'wargreymon', row: 24, name: '戰鬥暴龍獸', en: 'War Greymon', stage: 'ultimate', attr: '疫苗',
    attackName: '蓋亞能量砲', attackColor: '#ff6d00', favCrop: 'meat', helperBonus: '究極勇氣戰士！可超究極進化為奧米加獸',
    quotes: ['蓋亞能量砲！！☀️🔥', '勇氣徽章嘅究極形態！', '仲可以更進一步…奧米加獸！'],
    evolvesTo: [{ id: 'omegamon', reqAge: 130, reqTrain: 20, reqFeed: 14, desc: '超究極進化：訓練 ≥ 20、餵食 ≥ 14' }]
  },
  metalgarurumon: {
    id: 'metalgarurumon', row: 25, name: '鋼鐵加魯魯', en: 'Metal Garurumon', stage: 'ultimate', attr: '資料',
    attackName: '絕對冷凍氣', attackColor: '#40c4ff', favCrop: 'melon', helperBonus: '究極友情戰狼！可超究極進化為奧米加獸',
    quotes: ['絕對冷凍氣！❄️🚀', '全武裝超合金機體狀態極佳！', '一齊邁向傳說嘅奧米加獸！'],
    evolvesTo: [{ id: 'omegamon', reqAge: 130, reqTrain: 20, reqFeed: 14, desc: '超究極進化：訓練 ≥ 20、餵食 ≥ 14' }]
  },
  dominimon: {
    id: 'dominimon', row: 26, name: '主天使獸', en: 'Dominimon', stage: 'ultimate', attr: '疫苗',
    attackName: '最終審判劍', attackColor: '#ffe082', favCrop: 'berry', helperBonus: '究極天使祝福！可超究極進化為莫斯提獸',
    quotes: ['神聖威光守護呢片大地！⚔️✨', '再鍛鍊就可以見證超究極進化！', '農場安寧祥和。'],
    evolvesTo: [{ id: 'mastemon', reqAge: 130, reqTrain: 20, reqFeed: 14, desc: '超究極進化：訓練 ≥ 20、餵食 ≥ 14' }]
  },
  quantumon: {
    id: 'quantumon', row: 27, name: '量子獸', en: 'Quantumon', stage: 'ultimate', attr: '資料',
    attackName: '量子躍遷', attackColor: '#80deea', favCrop: 'berry', helperBonus: '量子計算令農作物收成金幣大幅加成！',
    quotes: ['計算完成：呢個農場嘅幸福度係 100%！🔮', '透過量子數據幫你最佳化牧場產量！', '邁向莫斯提獸嘅奇蹟進化！'],
    evolvesTo: [{ id: 'mastemon', reqAge: 130, reqTrain: 20, reqFeed: 14, desc: '超究極進化：訓練 ≥ 20、餵食 ≥ 14' }]
  },
  siriusmon: {
    id: 'siriusmon', row: 28, name: '天狼星獸', en: 'Siriusmon', stage: 'ultimate', attr: '疫苗',
    attackName: '光子破滅砲', attackColor: '#ffd54f', favCrop: 'melon', helperBonus: '光之星辰龍！可超究極進化為比鄰星獸',
    quotes: ['光子劍出鞘！✨🐉', '我會用星辰之光守護全體夥伴！', '下一站：超究極體比鄰星獸！'],
    evolvesTo: [{ id: 'proximamon', reqAge: 130, reqTrain: 20, reqFeed: 14, desc: '超究極進化：訓練 ≥ 20、餵食 ≥ 14' }]
  },
  arcturusmon: {
    id: 'arcturusmon', row: 29, name: '大角星獸', en: 'Arcturusmon', stage: 'ultimate', attr: '病毒',
    attackName: '黑洞轟擊', attackColor: '#ce93d8', favCrop: 'meat', helperBonus: '闇之星辰龍！可超究極進化為比鄰星獸',
    quotes: ['深邃嘅星塵力量已經完全覺醒！🌌', '再進一步就係超越一切嘅比鄰星獸！', '農場啲肉肉越嚟越合我胃口。'],
    evolvesTo: [{ id: 'proximamon', reqAge: 130, reqTrain: 20, reqFeed: 14, desc: '超究極進化：訓練 ≥ 20、餵食 ≥ 14' }]
  },
  omegamon: {
    id: 'omegamon', row: 30, name: '奧米加獸', en: 'Omegamon', stage: 'superultimate', attr: '疫苗',
    attackName: '暴龍劍＆加魯魯砲', attackColor: '#ffeb3b', favCrop: 'meat', helperBonus: '👑 皇家騎士超究極守護神！全場產量與金幣大增',
    quotes: ['暴龍劍！加魯魯砲！⚔️❄️', '勇氣同友情合一嘅傳說形態！', '多謝你將呢個農場建立得咁出色！'],
    evolvesTo: []
  },
  mastemon: {
    id: 'mastemon', row: 31, name: '莫斯提獸', en: 'Mastemon', stage: 'superultimate', attr: '疫苗',
    attackName: '混沌降階', attackColor: '#f48fb1', favCrop: 'berry', helperBonus: '👑 光闇交織超究極體！全體數碼暴龍心情常滿',
    quotes: ['光與闇合而為一，奇蹟降臨！👼😈', '願呢座牧場永遠繁榮和平～', '超越時空嘅力量守護緊大家！'],
    evolvesTo: []
  },
  proximamon: {
    id: 'proximamon', row: 32, name: '比鄰星獸', en: 'Proximamon', stage: 'superultimate', attr: '病毒',
    attackName: '滅絕創世光', attackColor: '#80deea', favCrop: 'melon', helperBonus: '👑 創世星龍超究極體！全農場成長與收成雙倍祝福',
    quotes: ['毀滅同創造於一體嘅究極星辰！🌌✨', '恭喜你培育出 Virus Busters 最高峰嘅傳說！', '一齊喺農場享受悠閒時光啦～'],
    evolvesTo: []
  }
};

// Crop database (Harvest Moon + Digimon World Meat Farm!)
const CROPS = {
  meat: {
    id: 'meat', name: '數碼肉樹苗', icon: '🍖', seedCost: 20, sellPrice: 45,
    growSec: 22, hungerRestore: 42, moodRestore: 15, expGain: 12,
    desc: '經典數碼牧場肉樹！餵俾數碼暴龍最飽肚'
  },
  carrot: {
    id: 'carrot', name: '礦石鎮紅蘿蔔', icon: '🥕', seedCost: 15, sellPrice: 38,
    growSec: 18, hungerRestore: 30, moodRestore: 18, expGain: 10,
    desc: '爽甜脆口，生得最快嘅農作物'
  },
  melon: {
    id: 'melon', name: '黃金數碼瓜', icon: '🍈', seedCost: 40, sellPrice: 95,
    growSec: 34, hungerRestore: 60, moodRestore: 28, expGain: 22,
    desc: '高級水果，賣出去賺大錢又超補體力（伽馬獸最愛）'
  },
  berry: {
    id: 'berry', name: '能量士多啤梨', icon: '🍓', seedCost: 30, sellPrice: 70,
    growSec: 26, hungerRestore: 35, moodRestore: 45, expGain: 25,
    desc: '令數碼暴龍心情爆棚，天使系與迪路獸最愛'
  }
};

// Official Virus Busters Atlas Sprite Bank + Custom Spriters Resource Importer Overrides!
const DigimonSpriteBank = (() => {
  const STORAGE_KEY = 'digifarm_custom_sprites_vb_v1';
  let atlasImg = null;
  let atlasReady = false;
  const atlasCache = {}; // "id:col" -> 16x16 canvas
  const customCache = {}; // id -> [canvasFrame0, canvasFrame1]
  let customData = {}; // id -> [dataUrl0, dataUrl1]
  const onReadyCbs = [];

  function initAtlas() {
    atlasImg = new Image();
    atlasImg.onload = () => {
      atlasReady = true;
      onReadyCbs.forEach(fn => { try { fn(); } catch (e) {} });
      onReadyCbs.length = 0;
    };
    atlasImg.src = ATLAS_DATA_URL;
  }

  function loadCustomFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        customData = JSON.parse(raw);
        for (const [id, urls] of Object.entries(customData)) {
          if (Array.isArray(urls) && urls.length > 0) loadUrlsToCache(id, urls);
        }
      }
    } catch (e) {}
  }

  function loadUrlsToCache(id, urls) {
    const imgs = [];
    let loaded = 0;
    urls.forEach((u, idx) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const g = c.getContext('2d');
        g.imageSmoothingEnabled = false;
        g.drawImage(img, 0, 0);
        imgs[idx] = c;
        loaded++;
        if (loaded === urls.length) customCache[id] = imgs;
      };
      img.src = u;
    });
  }

  // Get authentic 16x16 frame for species + animation state ('idle'|'eat'|'sleep'|'refuse'|'happy'|'angry'|'hurt'|'attack')
  function getFrame(id, frameIdx = 0, anim = 'idle') {
    if (customCache[id] && customCache[id].length) {
      return customCache[id][frameIdx % customCache[id].length];
    }
    const sp = DIGIMON_SPECIES[id];
    if (!sp || !atlasReady || !atlasImg) return null;

    let col = 0;
    if (sp.stage === 'egg') {
      col = anim === 'happy' ? 7 : (frameIdx % 2);
    } else {
      const cols = ANIM_COLS[anim] || ANIM_COLS.idle;
      col = cols[frameIdx % cols.length];
    }

    const key = `${id}:${col}`;
    if (!atlasCache[key]) {
      const c = document.createElement('canvas');
      c.width = 16;
      c.height = 16;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(atlasImg, col * 16, sp.row * 16, 16, 16, 0, 0, 16, 16);
      atlasCache[key] = c;
    }
    return atlasCache[key];
  }

  function onReady(cb) {
    if (atlasReady) cb();
    else onReadyCbs.push(cb);
  }

  function setCustomSprites(id, canvases) {
    customCache[id] = canvases;
    customData[id] = canvases.map(c => c.toDataURL('image/png'));
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(customData)); } catch (e) {}
  }

  function resetCustomSprite(id) {
    delete customData[id];
    delete customCache[id];
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(customData)); } catch (e) {}
  }

  function hasCustom(id) {
    return Boolean(customData[id]);
  }

  initAtlas();
  loadCustomFromStorage();
  return { getFrame, onReady, setCustomSprites, resetCustomSprite, hasCustom };
})();
