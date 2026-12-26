window.GameData = (() => {
  // КАСТОМНЫЕ SVG-ТЕКСТУРЫ ДЛЯ ВСЕХ КАТЕГОРИЙ (0 ЭМОДЗИ)
  function getItemSVG(category, opts = {}) {
    const dirty = opts.dirty || 0;
    const broken = opts.broken || false;
    const accent = opts.color || "#38bdf8";

    const dirtOverlay = dirty > 25 ? `
      <g opacity="${Math.min(0.75, dirty / 110)}">
        <circle cx="48" cy="78" r="14" fill="#78350f"/>
        <circle cx="135" cy="84" r="18" fill="#451a03"/>
        <circle cx="92" cy="92" r="11" fill="#78350f"/>
        <path d="M35 88 Q75 72 115 90 T165 82" stroke="#5c2d0c" stroke-width="6" fill="none" stroke-linecap="round"/>
      </g>` : "";

    const crackOverlay = broken ? `
      <g stroke="#f43f5e" stroke-width="2" fill="none" opacity="0.9">
        <polyline points="75,28 92,48 84,65 104,84"/>
        <polyline points="92,48 112,42"/>
        <polyline points="84,65 66,74"/>
      </g>` : "";

    if (category === "phone") {
      return `<svg viewBox="0 0 200 120" width="200" height="120">
        <rect x="66" y="8" width="68" height="104" rx="13" fill="#0f172a" stroke="#94a3b8" stroke-width="3"/>
        <rect x="71" y="14" width="58" height="92" rx="9" fill="#1e293b"/>
        <rect x="88" y="17" width="24" height="4" rx="2" fill="#090d16"/>
        <circle cx="100" cy="58" r="18" fill="${accent}" opacity="0.22"/>
        <path d="M84 74 L96 60 L106 67 L118 48" stroke="${accent}" stroke-width="3" fill="none" stroke-linecap="round"/>
        ${crackOverlay}${dirtOverlay}
      </svg>`;
    }

    if (category === "tablet") {
      return `<svg viewBox="0 0 200 120" width="200" height="120">
        <rect x="34" y="12" width="132" height="96" rx="11" fill="#0f172a" stroke="#94a3b8" stroke-width="3"/>
        <rect x="41" y="18" width="118" height="84" rx="7" fill="#1e293b"/>
        <circle cx="100" cy="15" r="2" fill="#64748b"/>
        <rect x="52" y="30" width="44" height="26" rx="4" fill="${accent}" opacity="0.25"/>
        <rect x="104" y="30" width="44" height="60" rx="4" fill="#334155" opacity="0.5"/>
        <rect x="52" y="64" width="44" height="26" rx="4" fill="#334155" opacity="0.5"/>
        ${crackOverlay}${dirtOverlay}
      </svg>`;
    }

    if (category === "scooter") {
      return `<svg viewBox="0 0 200 120" width="200" height="120">
        <line x1="138" y1="22" x2="152" y2="92" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/>
        <line x1="126" y1="22" x2="148" y2="22" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>
        <rect x="52" y="86" width="96" height="9" rx="4" fill="#334155" stroke="#94a3b8" stroke-width="2"/>
        <rect x="66" y="88" width="60" height="4" rx="2" fill="${accent}"/>
        <circle cx="48" cy="94" r="15" fill="#0f172a" stroke="#94a3b8" stroke-width="4"/>
        <circle cx="48" cy="94" r="5" fill="${accent}"/>
        <circle cx="154" cy="94" r="15" fill="#0f172a" stroke="#94a3b8" stroke-width="4"/>
        <circle cx="154" cy="94" r="5" fill="${accent}"/>
        ${crackOverlay}${dirtOverlay}
      </svg>`;
    }

    if (category === "console") {
      return `<svg viewBox="0 0 200 120" width="200" height="120">
        <polygon points="44,24 128,18 136,96 48,102" fill="#f8fafc" stroke="#64748b" stroke-width="2.5"/>
        <polygon points="56,28 118,24 124,92 58,96" fill="#0f172a"/>
        <line x1="63" y1="32" x2="67" y2="90" stroke="${accent}" stroke-width="3"/>
        <rect x="118" y="68" width="54" height="28" rx="12" fill="#1e293b" stroke="#94a3b8" stroke-width="2.5"/>
        <circle cx="133" cy="82" r="4" fill="${accent}"/>
        <circle cx="157" cy="82" r="4" fill="#34d399"/>
        ${crackOverlay}${dirtOverlay}
      </svg>`;
    }

    if (category === "moto") {
      return `<svg viewBox="0 0 200 120" width="200" height="120">
        <path d="M56 66 L86 48 L124 48 L148 34" stroke="${accent}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M74 54 L108 54 L118 72 L82 72 Z" fill="#334155" stroke="#94a3b8" stroke-width="2"/>
        <line x1="136" y1="30" x2="158" y2="88" stroke="#cbd5e1" stroke-width="5" stroke-linecap="round"/>
        <line x1="78" y1="68" x2="48" y2="88" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"/>
        <circle cx="46" cy="90" r="19" fill="#0f172a" stroke="#94a3b8" stroke-width="4" stroke-dasharray="6 3"/>
        <circle cx="46" cy="90" r="7" fill="${accent}"/>
        <circle cx="158" cy="90" r="19" fill="#0f172a" stroke="#94a3b8" stroke-width="4" stroke-dasharray="6 3"/>
        <circle cx="158" cy="90" r="7" fill="${accent}"/>
        ${crackOverlay}${dirtOverlay}
      </svg>`;
    }

    // CAR
    return `<svg viewBox="0 0 200 120" width="200" height="120">
      <path d="M22 76 C28 58, 44 54, 62 52 L84 32 C98 26, 128 26, 144 35 L166 52 C180 55, 188 62, 190 76 L190 88 L168 88 A18 18 0 0 0 132 88 L72 88 A18 18 0 0 0 36 88 L22 88 Z" fill="${accent}" stroke="#0f172a" stroke-width="2.5"/>
      <path d="M68 51 L86 36 C98 31, 124 31, 138 38 L156 51 Z" fill="#0f172a"/>
      <circle cx="54" cy="88" r="15" fill="#0f172a" stroke="#cbd5e1" stroke-width="3.5"/>
      <circle cx="54" cy="88" r="6" fill="#34d399"/>
      <circle cx="150" cy="88" r="15" fill="#0f172a" stroke="#cbd5e1" stroke-width="3.5"/>
      <circle cx="150" cy="88" r="6" fill="#34d399"/>
      ${crackOverlay}${dirtOverlay}
    </svg>`;
  }

  function getSellerAvatarSVG(seed) {
    const colors = ["#38bdf8", "#34d399", "#fbbf24", "#fb7185", "#a78bfa", "#f97316"];
    const c = colors[seed % colors.length];
    return `<svg viewBox="0 0 40 40" width="38" height="38">
      <circle cx="20" cy="20" r="20" fill="#0f172a"/>
      <circle cx="20" cy="15" r="7" fill="${c}"/>
      <path d="M8 35 C10 26, 30 26, 32 35" fill="${c}" opacity="0.85"/>
    </svg>`;
  }

  // КАТАЛОГ ТОВАРОВ (ОТ 3 500 ₽ ДО 1 800 000 ₽, 30 УРОВНЕЙ ПРОГРЕССИИ)
  const ITEMS = [
    // TIER 1 (Ур. 1+ — старт с 5 000 ₽)
    { id: "ip_x", name: "iPhone X 64GB", cat: "phone", tier: 1, minLvl: 1, marketPrice: 6800, color: "#38bdf8" },
    { id: "kugoo_s3", name: "Электросамокат Kugoo S3", cat: "scooter", tier: 1, minLvl: 1, marketPrice: 5900, color: "#fbbf24" },
    { id: "ps4_fat", name: "Sony PlayStation 4 Fat 500GB", cat: "console", tier: 1, minLvl: 1, marketPrice: 9500, color: "#60a5fa" },
    { id: "ipad_air2", name: "iPad Air 2 Wi-Fi 64GB", cat: "tablet", tier: 1, minLvl: 1, marketPrice: 6400, color: "#a78bfa" },
    { id: "ip_xr", name: "iPhone XR 128GB", cat: "phone", tier: 1, minLvl: 2, marketPrice: 9200, color: "#fb7185" },
    { id: "xiaomi_m365", name: "Электросамокат Xiaomi M365", cat: "scooter", tier: 1, minLvl: 2, marketPrice: 8800, color: "#34d399" },

    // TIER 2 (Ур. 4+ — техника посвежее и первые питбайки)
    { id: "switch_v2", name: "Nintendo Switch Rev.2", cat: "console", tier: 2, minLvl: 4, marketPrice: 14500, color: "#f43f5e" },
    { id: "ip_11", name: "iPhone 11 128GB", cat: "phone", tier: 2, minLvl: 4, marketPrice: 15800, color: "#38bdf8" },
    { id: "kugoo_m4", name: "Электросамокат Kugoo M4 Pro", cat: "scooter", tier: 2, minLvl: 5, marketPrice: 18500, color: "#f59e0b" },
    { id: "tab_s7", name: "Samsung Galaxy Tab S7", cat: "tablet", tier: 2, minLvl: 6, marketPrice: 19200, color: "#818cf8" },
    { id: "moped_alpha", name: "Мопед Alpha RX 110cc", cat: "moto", tier: 2, minLvl: 7, marketPrice: 24500, color: "#fb923c" },

    // TIER 3 (Ур. 9+ — серьёзные гаджеты, питбайки и жигули)
    { id: "ps5_disc", name: "Sony PlayStation 5 Disc", cat: "console", tier: 3, minLvl: 9, marketPrice: 34000, color: "#60a5fa" },
    { id: "ninebot_max", name: "Ninebot KickScooter Max G30", cat: "scooter", tier: 3, minLvl: 10, marketPrice: 29500, color: "#fbbf24" },
    { id: "pit_kayo125", name: "Питбайк Kayo Basic YX125", cat: "moto", tier: 3, minLvl: 11, marketPrice: 44000, color: "#f97316" },
    { id: "ip_13pro", name: "iPhone 13 Pro 256GB", cat: "phone", tier: 3, minLvl: 12, marketPrice: 41000, color: "#34d399" },
    { id: "vaz_2107", name: "ВАЗ-2107 Инжектор (Боевая классика)", cat: "car", tier: 3, minLvl: 13, marketPrice: 68000, color: "#e2e8f0" },

    // TIER 4 (Ур. 16+ — мощные питбайки, макбуки и русские авто)
    { id: "macbook_m1", name: "MacBook Air M1 8/256GB", cat: "tablet", tier: 4, minLvl: 16, marketPrice: 54000, color: "#94a3b8" },
    { id: "pit_bse140", name: "Питбайк BSE PH 140e", cat: "moto", tier: 4, minLvl: 17, marketPrice: 64000, color: "#ef4444" },
    { id: "dualtron", name: "Электросамокат Dualtron Raptor", cat: "scooter", tier: 4, minLvl: 18, marketPrice: 72000, color: "#f59e0b" },
    { id: "lada_priora", name: "Lada Priora Седан (Люкс)", cat: "car", tier: 4, minLvl: 19, marketPrice: 165000, color: "#cbd5e1" },

    // TIER 5 (Ур. 22+ — флагманы, иномарки и премиум)
    { id: "ip_15pm", name: "iPhone 15 Pro Max 512GB", cat: "phone", tier: 5, minLvl: 22, marketPrice: 89000, color: "#38bdf8" },
    { id: "kayo_k1", name: "Эндуро Kayo K1 250 MX", cat: "moto", tier: 5, minLvl: 24, marketPrice: 125000, color: "#fb923c" },
    { id: "ford_focus", name: "Ford Focus 2 Рестайлинг 2.0", cat: "car", tier: 5, minLvl: 26, marketPrice: 340000, color: "#60a5fa" },
    { id: "bmw_e90", name: "BMW 325i E90 (Задний привод)", cat: "car", tier: 5, minLvl: 28, marketPrice: 620000, color: "#34d399" },
    { id: "camry_55", name: "Toyota Camry XV55 2.5 AT", cat: "car", tier: 5, minLvl: 30, marketPrice: 1250000, color: "#f8fafc" }
  ];

  // СКРЫТЫЕ ДЕФЕКТЫ / БРАК ПО КАТЕГОРИЯМ
  const DEFECTS_BY_CAT = {
    phone: [
      { id: "bat_dead", name: "Вздутая / мёртвая АКБ (64%)", penalty: 0.22, repairCost: 1100, desc: "Выключается на морозе и быстро садится." },
      { id: "face_id", name: "Отвал Face ID / шлейфа", penalty: 0.28, repairCost: 1600, desc: "После падения перестал работать датчик." },
      { id: "copy_screen", name: "Дешёвый китайский дисплей", penalty: 0.25, repairCost: 1800, desc: "Тусклая матрица, срабатывает через раз." },
      { id: "water_dmg", name: "Следы залития на плате", penalty: 0.42, repairCost: 2700, desc: "Окислы после воды, греется при зарядке." }
    ],
    tablet: [
      { id: "port_loose", name: "Разбитый разъём зарядки", penalty: 0.2, repairCost: 1200, desc: "Заряжается только под определённым углом." },
      { id: "screen_spot", name: "Засветы и битые пиксели", penalty: 0.26, repairCost: 2200, desc: "На белом фоне видны жёлтые пятна." },
      { id: "ssd_wear", name: "Износ памяти и термопасты", penalty: 0.3, repairCost: 2500, desc: "Троттлит и зависает под нагрузкой." }
    ],
    scooter: [
      { id: "stem_play", name: "Сильный люфт рулевой колонки", penalty: 0.2, repairCost: 1300, desc: "Руль болтается на кочках, нужен узел сложения." },
      { id: "bms_err", name: "Просадка банок аккумулятора", penalty: 0.35, repairCost: 2800, desc: "Проезжает всего 4 км вместо 25 км." },
      { id: "ctrl_burn", name: "Подгоревший контроллер мотор-колеса", penalty: 0.38, repairCost: 3100, desc: "Дёргается при старте и выдаёт ошибку." }
    ],
    console: [
      { id: "hdmi_bad", name: "Расшатанный порт HDMI", penalty: 0.22, repairCost: 1500, desc: "Пропадает картинка на телевизоре." },
      { id: "dry_paste", name: "Высохшая термопаста (шумит как самолёт)", penalty: 0.25, repairCost: 1400, desc: "Перегревается и вырубается в играх." },
      { id: "stick_drift", name: "Дрифт стиков и убитый привод", penalty: 0.2, repairCost: 1700, desc: "Персонаж сам идёт влево, диски не читает." }
    ],
    moto: [
      { id: "carb_clog", name: "Забитый карбюратор и течь вилки", penalty: 0.24, repairCost: 2600, desc: "Глохнет на холостых, сальники сопливят." },
      { id: "chain_dead", name: "Растянутая цепь и лысая резина", penalty: 0.22, repairCost: 2400, desc: "Звёзды съедены, протектора почти нет." },
      { id: "piston_ring", name: "Дымит поршневая (масложор)", penalty: 0.4, repairCost: 5200, desc: "Нужна замена колец и притирка клапанов." }
    ],
    car: [
      { id: "rust_sills", name: "Гнилые пороги и арки (шпакля)", penalty: 0.26, repairCost: 6500, desc: "Под свежей краской скрывается ржавчина." },
      { id: "susp_knock", name: "Стук в подвеске и текущие стойки", penalty: 0.24, repairCost: 5800, desc: "Гремит на каждой яме, тянет вправо." },
      { id: "engine_knock", name: "Стук гидрокомпенсаторов и жор масла", penalty: 0.42, repairCost: 14500, desc: "Мотор троит на холодную, сизый дым." }
    ]
  };

  // ВЕТКА УЛУЧШЕНИЙ И НАВЫКОВ (Вкладка «Улучшения»)
  const UPGRADES = [
    {
      id: "scanner",
      name: "Диагностический сканер и толщиномер",
      desc: "Повышает шанс автоматически раскрыть скрытый брак при осмотре на +12% за уровень.",
      baseCost: 2200,
      costMult: 1.75,
      maxLevel: 8
    },
    {
      id: "eloquence",
      name: "Красноречие и хватка перекупа",
      desc: "Увеличивает запас терпения продавцов и покупателей в торге на +10% за уровень.",
      baseCost: 1800,
      costMult: 1.65,
      maxLevel: 8
    },
    {
      id: "workshop_tools",
      name: "Профессиональный инструмент и паяльная станция",
      desc: "Снижает стоимость ремонта и мойки в гараже на 8% за уровень.",
      baseCost: 2500,
      costMult: 1.8,
      maxLevel: 7
    },
    {
      id: "garage_slots",
      name: "Расширение гаража и стеллажей",
      desc: "Добавляет +1 слот хранения техники и авто в гараже (старт: 2 слота).",
      baseCost: 4500,
      costMult: 2.1,
      maxLevel: 6
    },
    {
      id: "avito_pro",
      name: "Аккаунт «Проверенный продавец»",
      desc: "Увеличивает итоговую цену продажи всех товаров на +4% за уровень.",
      baseCost: 3200,
      costMult: 1.85,
      maxLevel: 8
    },
    {
      id: "logistics",
      name: "Свой фургон и проездной",
      desc: "Снижает расходы на поездки к продавцам и доставку на 12% за уровень.",
      baseCost: 1500,
      costMult: 1.6,
      maxLevel: 6
    }
  ];

  // ЗАКРЫТЫЕ КОНТЕЙНЕРЫ И БОКСЫ
  const CONTAINERS = [
    {
      id: "box_pawn",
      name: "Коробка конфиската из ломбарда",
      desc: "Невыкупленные смартфоны, планшеты и приставки. Можно окупиться в 2 раза или поймать хлам.",
      cost: 4200,
      minLvl: 1,
      tiers: [1]
    },
    {
      id: "box_courier",
      name: "Списанный склад курьерской службы",
      desc: "Электросамокаты, гаджеты и рабочие лошадки после сезона доставки.",
      cost: 12500,
      minLvl: 4,
      tiers: [1, 2]
    },
    {
      id: "box_garage",
      name: "Заброшенный гаражный бокс",
      desc: "Питбайки, мопеды, мощные консоли и запчасти от старого владельца.",
      cost: 34000,
      minLvl: 10,
      tiers: [2, 3]
    },
    {
      id: "box_customs",
      name: "Таможенный арест-контейнер",
      desc: "Топовая электроника и автомобили с закрытых торгов.",
      cost: 110000,
      minLvl: 18,
      tiers: [3, 4, 5]
    }
  ];

  // БАНКОВСКИЕ КРЕДИТЫ И МИКРОЗАЙМЫ
  const LOANS = [
    { id: "micro_fast", name: "Микрозайм «До получки»", amount: 5000, repay: 6500, durationSec: 360, minScore: 300 },
    { id: "bank_start", name: "Кредит «Малый оборот»", amount: 20000, repay: 24500, durationSec: 480, minScore: 550 },
    { id: "bank_pro", name: "Бизнес-линия «Автодилер»", amount: 75000, repay: 89000, durationSec: 600, minScore: 700 }
  ];

  // СЕЗОНЫ СПРОСА (МЕНЯЮТСЯ ПО ХОДУ ИГРЫ)
  const SEASONS = [
    { id: "spring", name: "Весна (Спрос на самокаты и питбайки +25%)", bonusCat: ["scooter", "moto"], mult: 1.25 },
    { id: "summer", name: "Лето (Бум на авто и путешествия +20%)", bonusCat: ["car", "phone"], mult: 1.20 },
    { id: "autumn", name: "Осень (Учёба: планшеты и ноутбуки +25%)", bonusCat: ["tablet", "phone"], mult: 1.25 },
    { id: "winter", name: "Зима (Домашний гейминг и жигули +25%)", bonusCat: ["console", "car"], mult: 1.25 }
  ];

  const DISTRICTS = [
    { name: "Центральный район", tripCost: 150, dist: "2.4 км" },
    { name: "Заводской район", tripCost: 300, dist: "7.8 км" },
    { name: "Промзона / Гаражи", tripCost: 450, dist: "12.5 км" },
    { name: "Пригород / Посёлок", tripCost: 650, dist: "19.0 км" }
  ];

  const SELLER_NAMES = [
    "Алексей В.", "Дмитрий Авто", "Сергей К.", "Руслан", "Игорь Мастер",
    "Никита", "Артём Мото", "Максим С.", "Владислав", "Егор П."
  ];

  const SELLER_PHRASES = [
    "Продаю срочно, нужны деньги. Состояние сел и поехал, всё работает чётко.",
    "Пользовался аккуратно, не ронял, в сервис не носил. Любые проверки за ваш счёт.",
    "Достался по обмену, сам особо не разбираюсь. Вроде включается, внешне на фото.",
    "Торг минимальный у капота или при встрече. Перекупам просьба не беспокоить!",
    "Обслужен перед сезоном, вложений не требует. Отдам хорошему человеку."
  ];

  const ACHIEVEMENTS = [
    { id: "first_buy", title: "Первая сделка", desc: "Купи свой первый товар на маркетплейсе." },
    { id: "clean_master", title: "Король детейлинга", desc: "Вымой и отполируй 5 товаров в гараже." },
    { id: "hammer_pro", title: "Золотые руки", desc: "Отремонтируй 10 скрытых дефектов в мастерской." },
    { id: "rich_50k", title: "Первый полтинник", desc: "Накопи 50 000 ₽ на балансе." },
    { id: "rich_500k", title: "Акула рынка", desc: "Накопи 500 000 ₽ на балансе." },
    { id: "scam_survivor", title: "Непробиваемый", desc: "Переживи убыточную сделку и выйди в плюс." }
  ];

  const RANKS = [
    { minLvl: 1, title: "Новичок с Авито" },
    { minLvl: 4, title: "Уличный перекуп" },
    { minLvl: 8, title: "Гаражный мастер" },
    { minLvl: 13, title: "Охотник за скидками" },
    { minLvl: 18, title: "Владелец автобокса" },
    { minLvl: 24, title: "Акула авторынка" },
    { minLvl: 30, title: "Магнат перепродаж" }
  ];

  return {
    ITEMS,
    DEFECTS_BY_CAT,
    UPGRADES,
    CONTAINERS,
    LOANS,
    SEASONS,
    DISTRICTS,
    SELLER_NAMES,
    SELLER_PHRASES,
    ACHIEVEMENTS,
    RANKS,
    getItemSVG,
    getSellerAvatarSVG
  };
})();
