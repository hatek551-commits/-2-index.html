window.Game = (() => {
  const SAVE_KEY = "perekup_pro_save_v1";

  const Sound = {
    ctx: null,
    enabled: true,

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume();
      }
    },

    playTone(freq, type = "sine", duration = 0.12, gainVal = 0.08, delay = 0) {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;

      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },

    click() {
      this.playTone(420, "triangle", 0.06, 0.05);
    },

    coin() {
      this.playTone(587.33, "sine", 0.14, 0.08, 0);
      this.playTone(880, "sine", 0.22, 0.09, 0.08);
    },

    error() {
      this.playTone(170, "triangle", 0.22, 0.09, 0);
      this.playTone(130, "sine", 0.28, 0.09, 0.11);
    },

    scan() {
      this.playTone(660, "sine", 0.09, 0.06, 0);
      this.playTone(990, "sine", 0.11, 0.06, 0.09);
      this.playTone(1320, "sine", 0.14, 0.06, 0.18);
    },

    hammer(category = "car") {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;

      const hits = category === "phone" || category === "tablet" ? [0, 0.16, 0.32] : [0, 0.22, 0.44, 0.66];
      hits.forEach((t, idx) => {
        const baseFreq = category === "phone" || category === "tablet" ? 310 : 145;
        this.playTone(baseFreq + idx * 12, "triangle", 0.11, 0.12, t);
        this.playTone(baseFreq * 2.4, "sine", 0.05, 0.05, t);
      });
    },

    wash() {
      if (!this.enabled) return;
      this.init();
      if (!this.ctx) return;

      for (let i = 0; i < 5; i++) {
        this.playTone(320 + i * 70, "sine", 0.14, 0.04, i * 0.08);
      }
    },

    levelUp() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.playTone(f, "triangle", 0.22, 0.08, i * 0.09);
      });
    }
  };

  let state = {
    balance: 5000,
    level: 1,
    xp: 0,
    reputation: 50,
    creditScore: 650,
    spareParts: 0,
    upgrades: {
      scanner: 0,
      eloquence: 0,
      workshop_tools: 0,
      garage_slots: 0,
      avito_pro: 0,
      logistics: 0
    },
    garage: [],
    collection: [],
    market: [],
    marketTimer: 300,
    rentTimer: 180,
    seasonIndex: 0,
    seasonTimer: 420,
    activeLoan: null,
    contract: null,
    auction: null,
    serviceOrders: [],
    achievements: [],
    stats: {
      bought: 0,
      sold: 0,
      cleaned: 0,
      repaired: 0,
      totalProfit: 0,
      losses: 0
    }
  };

  let mainLoopId = null;

  function xpForNextLevel(lvl) {
    return Math.round(280 * Math.pow(1.24, lvl - 1));
  }

  function getMaxGarageSlots() {
    return 2 + (state.upgrades.garage_slots || 0);
  }

  function getRentCost() {
    return 350 + (state.level - 1) * 85 + (state.upgrades.garage_slots || 0) * 150;
  }

  function getCurrentSeason() {
    return window.GameData.SEASONS[state.seasonIndex % window.GameData.SEASONS.length];
  }

  function formatMoney(num) {
    return Math.round(num).toLocaleString("ru-RU") + " ₽";
  }

  function addXP(amount) {
    state.xp += amount;
    let needed = xpForNextLevel(state.level);
    while (state.xp >= needed && state.level < 30) {
      state.xp -= needed;
      state.level += 1;
      needed = xpForNextLevel(state.level);
      Sound.levelUp();
      if (window.UI) window.UI.toast(`Новый уровень перекупа: ${state.level}! Открыты новые лоты.`, "ok");
    }
  }

  function unlockAchievement(id) {
    if (!state.achievements.includes(id)) {
      state.achievements.push(id);
      const ach = window.GameData.ACHIEVEMENTS.find(a => a.id === id);
      if (ach && window.UI) {
        window.UI.toast(`Достижение: ${ach.title}`, "ok");
      }
    }
  }

  function generateNewContract() {
    const unlockedItems = window.GameData.ITEMS.filter(i => i.minLvl <= state.level + 1);
    const target = unlockedItems[Math.floor(Math.random() * unlockedItems.length)];
    const reward = Math.round(target.marketPrice * 0.35 + 1200);
    state.contract = {
      itemId: target.id,
      itemName: target.name,
      reward,
      xp: 120 + state.level * 15
    };
  }

  function createListingFromTemplate(tpl, isHotDeal = false) {
    const D = window.GameData;
    const district = D.DISTRICTS[Math.floor(Math.random() * D.DISTRICTS.length)];
    const sellerName = D.SELLER_NAMES[Math.floor(Math.random() * D.SELLER_NAMES.length)];
    const sellerDesc = D.SELLER_PHRASES[Math.floor(Math.random() * D.SELLER_PHRASES.length)];

    const isScammer = Math.random() < 0.14;
    const rating = isScammer
      ? +(2.4 + Math.random() * 1.4).toFixed(1)
      : +(4.3 + Math.random() * 0.7).toFixed(1);
    const reviewsCount = isScammer ? Math.floor(Math.random() * 3) : Math.floor(4 + Math.random() * 48);

    const catDefects = D.DEFECTS_BY_CAT[tpl.cat] || [];
    const defects = [];
    const defectChance = isScammer ? 0.85 : 0.48;

    catDefects.forEach(def => {
      if (Math.random() < defectChance && defects.length < 2) {
        defects.push({ ...def, revealed: false });
      }
    });

    const dirt = Math.floor(15 + Math.random() * 75);
    const bodyCond = Math.max(35, Math.min(100, Math.round(95 - dirt * 0.35 - defects.length * 14)));

    const penaltySum = defects.reduce((acc, d) => acc + d.penalty, 0);
    const fairValue = Math.round(tpl.marketPrice * (1 - penaltySum * 0.75) * (1 - dirt * 0.0015));

    let priceFactor = isHotDeal ? 0.72 : (0.76 + Math.random() * 0.44);
    if (isScammer) priceFactor = 0.62 + Math.random() * 0.15;

    const askPrice = Math.max(1200, Math.round((fairValue * priceFactor) / 50) * 50);

    return {
      uid: "lot_" + Date.now() + "_" + Math.floor(Math.random() * 99999),
      templateId: tpl.id,
      name: tpl.name,
      cat: tpl.cat,
      tier: tpl.tier,
      minLvl: tpl.minLvl,
      color: tpl.color,
      baseMarketPrice: tpl.marketPrice,
      askPrice,
      currentOffer: askPrice,
      district,
      seller: {
        name: sellerName,
        rating,
        reviews: reviewsCount,
        seed: Math.floor(Math.random() * 10),
        isScammer,
        desc: sellerDesc,
        yearsOnSite: isScammer ? "На Авито 2 дня" : `На Авито ${1 + Math.floor(Math.random() * 6)} г.`
      },
      dirt,
      bodyCond,
      defects,
      inspected: false,
      patience: 100 + (state.upgrades.eloquence || 0) * 10,
      postedAgo: `${1 + Math.floor(Math.random() * 18)} мин. назад`
    };
  }

  function refreshMarket(isPaid = false) {
    if (isPaid) {
      if (state.balance < 250) {
        Sound.error();
        if (window.UI) window.UI.toast("Не хватает 250 ₽ на обновление ленты!", "error");
        return;
      }
      state.balance -= 250;
      Sound.click();
    }

    const D = window.GameData;
    const available = D.ITEMS.filter(i => i.minLvl <= state.level + 2);
    const nextTierPreview = D.ITEMS.filter(i => i.minLvl > state.level + 2).slice(0, 2);

    const listings = [];
    for (let i = 0; i < 8; i++) {
      const tpl = available[Math.floor(Math.random() * available.length)];
      listings.push(createListingFromTemplate(tpl, i === 0));
    }
    nextTierPreview.forEach(tpl => {
      listings.push(createListingFromTemplate(tpl, false));
    });

    state.market = listings;
    state.marketTimer = 300;
    generateServiceOrders();
    saveState();
    if (window.UI) window.UI.renderAll();
  }

  function generateServiceOrders() {
    const D = window.GameData;
    const pool = D.ITEMS.filter(i => i.minLvl <= state.level + 1);
    const orders = [];
    for (let i = 0; i < 3; i++) {
      const tpl = pool[Math.floor(Math.random() * pool.length)];
      const isWashOnly = i === 0;
      orders.push({
        id: "srv_" + Date.now() + "_" + i,
        itemName: tpl.name,
        cat: tpl.cat,
        task: isWashOnly ? "Комплексная мойка и полировка" : "Чистка и замена расходников",
        cost: isWashOnly ? 200 : 650,
        reward: isWashOnly ? 650 : 1650,
        xp: isWashOnly ? 35 : 75
      });
    }
    state.serviceOrders = orders;
  }

  function generateAuction() {
    const D = window.GameData;
    const pool = D.ITEMS.filter(i => i.minLvl <= state.level + 1);
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    const startBid = Math.round(tpl.marketPrice * 0.45);
    state.auction = {
      item: createListingFromTemplate(tpl, true),
      currentBid: startBid,
      step: Math.max(250, Math.round(tpl.marketPrice * 0.08)),
      leader: "Конкурент #42",
      timer: 90
    };
  }

  function inspectListing(uid) {
    const lot = state.market.find(l => l.uid === uid);
    if (!lot) return null;

    const discount = Math.min(0.65, (state.upgrades.logistics || 0) * 0.1);
    const tripCost = Math.round(lot.district.tripCost * (1 - discount));

    if (!lot.inspected) {
      state.balance -= tripCost;
      lot.inspected = true;

      const scanChance = Math.min(0.95, 0.45 + (state.upgrades.scanner || 0) * 0.11);
      lot.defects.forEach(d => {
        if (Math.random() < scanChance) {
          d.revealed = true;
        }
      });

      Sound.scan();
      saveState();
      if (window.UI) window.UI.renderAll();
    }
    return { lot, tripCost };
  }

  function buyListing(uid, finalPrice) {
    const idx = state.market.findIndex(l => l.uid === uid);
    if (idx === -1) return { ok: false, msg: "Лот уже забрали!" };

    if (state.garage.length >= getMaxGarageSlots()) {
      Sound.error();
      return { ok: false, msg: "В гараже нет свободных мест! Продай что-нибудь или расширь гараж." };
    }

    const lot = state.market[idx];
    if (state.balance < finalPrice) {
      Sound.error();
      return { ok: false, msg: "Недостаточно средств на балансе!" };
    }

    state.balance -= finalPrice;

    if (lot.seller.isScammer && !lot.inspected && Math.random() < 0.55) {
      state.market.splice(idx, 1);
      state.stats.losses += finalPrice;
      state.reputation = Math.max(0, state.reputation - 3);
      Sound.error();
      unlockAchievement("scam_survivor");
      saveState();
      if (window.UI) window.UI.renderAll();
      return {
        ok: false,
        scammed: true,
        msg: `Продавец оказался мошенником и пропал после получения ${formatMoney(finalPrice)}! Нужно было проверять профиль и ехать на осмотр.`
      };
    }

    lot.defects.forEach(d => { d.revealed = true; });
    lot.buyPrice = finalPrice;
    lot.boosted = false;
    lot.mileageTampered = false;

    state.garage.push(lot);
    state.market.splice(idx, 1);
    state.stats.bought += 1;
    addXP(45 + lot.tier * 25);
    unlockAchievement("first_buy");

    if (lot.defects.length > 0 && !lot.inspected) {
      Sound.error();
      if (window.UI) window.UI.toast(`Сюрприз! Внутри обнаружен скрытый брак (${lot.defects.length} шт.)`, "warn");
    } else {
      Sound.coin();
    }

    saveState();
    if (window.UI) window.UI.renderAll();
    return { ok: true, item: lot };
  }

  function washItem(uid) {
    const item = state.garage.find(g => g.uid === uid);
    if (!item || item.dirt <= 0) return;

    const toolDiscount = Math.min(0.5, (state.upgrades.workshop_tools || 0) * 0.07);
    const cost = Math.max(100, Math.round((200 + item.tier * 180) * (1 - toolDiscount)));

    if (state.balance < cost) {
      Sound.error();
      if (window.UI) window.UI.toast(`Нужно ${formatMoney(cost)} на мойку и полировку!`, "error");
      return;
    }

    state.balance -= cost;
    item.dirt = 0;
    item.bodyCond = Math.min(100, item.bodyCond + 12);
    state.stats.cleaned += 1;
    addXP(30 + item.tier * 10);
    Sound.wash();

    if (state.stats.cleaned >= 5) unlockAchievement("clean_master");
    saveState();
    if (window.UI) {
      window.UI.toast("Техника отмыта до блеска! Цена выросла.", "ok");
      window.UI.renderAll();
    }
  }

  function repairDefect(uid, defectIndex, useSparePart = false) {
    const item = state.garage.find(g => g.uid === uid);
    if (!item || !item.defects[defectIndex]) return;

    const def = item.defects[defectIndex];
    const toolDiscount = Math.min(0.5, (state.upgrades.workshop_tools || 0) * 0.07);
    const cost = useSparePart ? 0 : Math.round(def.repairCost * (1 - toolDiscount));

    if (useSparePart) {
      if (state.spareParts <= 0) {
        Sound.error();
        if (window.UI) window.UI.toast("Нет запчастей на складе! Разбери донора.", "error");
        return;
      }
      state.spareParts -= 1;
    } else {
      if (state.balance < cost) {
        Sound.error();
        if (window.UI) window.UI.toast(`Не хватает ${formatMoney(cost)} на ремонт!`, "error");
        return;
      }
      state.balance -= cost;
    }

    item.defects.splice(defectIndex, 1);
    item.bodyCond = Math.min(100, item.bodyCond + 8);
    state.stats.repaired += 1;
    addXP(55 + item.tier * 20);
    Sound.hammer(item.cat);

    if (state.stats.repaired >= 10) unlockAchievement("hammer_pro");
    saveState();
    if (window.UI) {
      window.UI.toast(`Устранено: ${def.name}`, "ok");
      window.UI.renderAll();
    }
  }

  function disassembleItem(uid) {
    const idx = state.garage.findIndex(g => g.uid === uid);
    if (idx === -1) return;

    const item = state.garage[idx];
    const partsGained = Math.max(1, 3 - item.defects.length);
    state.spareParts += partsGained;
    state.garage.splice(idx, 1);
    Sound.hammer(item.cat);

    saveState();
    if (window.UI) {
      window.UI.toast(`Разобрано на запчасти (+${partsGained} ед. на склад)`, "warn");
      window.UI.renderAll();
    }
  }

  function tamperItem(uid) {
    const item = state.garage.find(g => g.uid === uid);
    if (!item || item.mileageTampered) return;
    item.mileageTampered = true;
    Sound.click();
    saveState();
    if (window.UI) {
      window.UI.toast("Показатели скручены! Главное не попасться подборщику.", "warn");
      window.UI.renderAll();
    }
  }

  function moveToCollection(uid) {
    const idx = state.garage.findIndex(g => g.uid === uid);
    if (idx === -1) return;

    const item = state.garage[idx];
    if (item.defects.length > 0 || item.dirt > 10) {
      Sound.error();
      if (window.UI) window.UI.toast("В коллекцию можно поставить только чистый и полностью исправный лот!", "error");
      return;
    }

    state.garage.splice(idx, 1);
    state.collection.push(item);
    state.reputation = Math.min(100, state.reputation + 4);
    Sound.levelUp();
    saveState();
    if (window.UI) {
      window.UI.toast(`${item.name} добавлен в личную коллекцию!`, "ok");
      window.UI.renderAll();
    }
  }

  function calculateSellEstimate(item) {
    const season = getCurrentSeason();
    const seasonMult = season.bonusCat.includes(item.cat) ? season.mult : 1.0;
    const avitoBonus = 1 + (state.upgrades.avito_pro || 0) * 0.04;
    const repBonus = 1 + (state.reputation - 50) * 0.0025;
    const cleanBonus = item.dirt === 0 ? 1.14 : (1 - item.dirt * 0.002);
    const defectPenalty = item.defects.reduce((s, d) => s + d.penalty, 0);
    const tamperBonus = item.mileageTampered ? 1.15 : 1.0;
    const boostBonus = item.boosted ? 1.12 : 1.0;

    const raw = item.baseMarketPrice * seasonMult * avitoBonus * repBonus * cleanBonus * tamperBonus * boostBonus * (1 - defectPenalty);
    return Math.max(800, Math.round(raw / 50) * 50);
  }

  function sellItem(uid, sellPrice, mode = "client", tradeInItem = null) {
    const idx = state.garage.findIndex(g => g.uid === uid);
    if (idx === -1) return;

    const item = state.garage[idx];
    state.balance += sellPrice;
    const profit = sellPrice - (item.buyPrice || 0);

    if (profit >= 0) {
      state.stats.totalProfit += profit;
      state.reputation = Math.min(100, state.reputation + (item.defects.length === 0 ? 2 : -2));
      Sound.coin();
    } else {
      state.stats.losses += Math.abs(profit);
      Sound.error();
      unlockAchievement("scam_survivor");
    }

    if (state.contract && state.contract.itemId === item.templateId && item.defects.length === 0 && item.dirt === 0) {
      state.balance += state.contract.reward;
      addXP(state.contract.xp);
      if (window.UI) window.UI.toast(`Контракт выполнен! Бонус +${formatMoney(state.contract.reward)}`, "ok");
      generateNewContract();
    }

    state.garage.splice(idx, 1);
    if (tradeInItem) {
      state.garage.push(tradeInItem);
    }

    state.stats.sold += 1;
    addXP(60 + item.tier * 30);

    if (state.balance >= 50000) unlockAchievement("rich_50k");
    if (state.balance >= 500000) unlockAchievement("rich_500k");

    saveState();
    if (window.UI) window.UI.renderAll();
    return profit;
  }

  function buyUpgrade(upgradeId) {
    const upg = window.GameData.UPGRADES.find(u => u.id === upgradeId);
    if (!upg) return;

    const curLvl = state.upgrades[upgradeId] || 0;
    if (curLvl >= upg.maxLevel) return;

    const cost = Math.round(upg.baseCost * Math.pow(upg.costMult, curLvl));
    if (state.balance < cost) {
      Sound.error();
      if (window.UI) window.UI.toast(`Не хватает ${formatMoney(cost)}!`, "error");
      return;
    }

    state.balance -= cost;
    state.upgrades[upgradeId] = curLvl + 1;
    Sound.levelUp();
    saveState();
    if (window.UI) {
      window.UI.toast(`Улучшено: ${upg.name} (Ур. ${curLvl + 1})`, "ok");
      window.UI.renderAll();
    }
  }

  function openContainer(boxId) {
    const box = window.GameData.CONTAINERS.find(b => b.id === boxId);
    if (!box) return;

    if (state.garage.length >= getMaxGarageSlots()) {
      Sound.error();
      if (window.UI) window.UI.toast("Освободи хотя бы 1 место в гараже перед открытием бокса!", "error");
      return;
    }

    if (state.balance < box.cost) {
      Sound.error();
      if (window.UI) window.UI.toast(`Не хватает ${formatMoney(box.cost)}!`, "error");
      return;
    }

    state.balance -= box.cost;
    const pool = window.GameData.ITEMS.filter(i => box.tiers.includes(i.tier));
    const tpl = pool[Math.floor(Math.random() * pool.length)];
    const drop = createListingFromTemplate(tpl, Math.random() < 0.35);
    drop.defects.forEach(d => { d.revealed = true; });
    drop.buyPrice = box.cost;

    state.garage.push(drop);
    Sound.hammer(drop.cat);
    addXP(80 + drop.tier * 25);
    saveState();

    if (window.UI) {
      window.UI.toast(`Внутри бокса: ${drop.name}! Отправлено в гараж.`, "ok");
      window.UI.renderAll();
    }
  }

  function placeAuctionBid() {
    if (!state.auction) return;
    if (state.garage.length >= getMaxGarageSlots()) {
      Sound.error();
      if (window.UI) window.UI.toast("Нет места в гараже для лота с аукциона!", "error");
      return;
    }

    const nextBid = state.auction.currentBid + state.auction.step;
    if (state.balance < nextBid) {
      Sound.error();
      if (window.UI) window.UI.toast(`Нужно ${formatMoney(nextBid)} для перебития ставки!`, "error");
      return;
    }

    state.auction.currentBid = nextBid;
    state.auction.leader = "Вы";
    state.auction.timer = Math.max(state.auction.timer, 18);
    Sound.coin();
    saveState();
    if (window.UI) window.UI.renderAll();
  }

  function takeLoan(loanId) {
    if (state.activeLoan) {
      Sound.error();
      if (window.UI) window.UI.toast("Сначала погаси текущий кредит!", "error");
      return;
    }
    const offer = window.GameData.LOANS.find(l => l.id === loanId);
    if (!offer) return;

    state.balance += offer.amount;
    state.activeLoan = {
      ...offer,
      remainingSec: offer.durationSec
    };
    Sound.coin();
    saveState();
    if (window.UI) {
      window.UI.toast(`Займ ${formatMoney(offer.amount)} зачислен! Вернуть: ${formatMoney(offer.repay)}`, "warn");
      window.UI.renderAll();
    }
  }

  function repayLoan() {
    if (!state.activeLoan) return;
    if (state.balance < state.activeLoan.repay) {
      Sound.error();
      if (window.UI) window.UI.toast(`Не хватает ${formatMoney(state.activeLoan.repay)} для закрытия долга!`, "error");
      return;
    }

    state.balance -= state.activeLoan.repay;
    state.creditScore = Math.min(900, state.creditScore + 35);
    state.activeLoan = null;
    Sound.coin();
    saveState();
    if (window.UI) {
      window.UI.toast("Кредит успешно погашен! Кредитный рейтинг вырос.", "ok");
      window.UI.renderAll();
    }
  }

  function completeServiceOrder(orderId) {
    const idx = state.serviceOrders.findIndex(o => o.id === orderId);
    if (idx === -1) return;

    const ord = state.serviceOrders[idx];
    if (state.balance < ord.cost) {
      Sound.error();
      if (window.UI) window.UI.toast(`Нужно ${formatMoney(ord.cost)} на расходники!`, "error");
      return;
    }

    state.balance = state.balance - ord.cost + ord.reward;
    addXP(ord.xp);
    if (ord.cost <= 250) Sound.wash();
    else Sound.hammer(ord.cat);

    state.serviceOrders.splice(idx, 1);
    if (state.serviceOrders.length === 0) generateServiceOrders();
    saveState();
    if (window.UI) {
      window.UI.toast(`Заказ выполнен! Чистая прибыль: +${formatMoney(ord.reward - ord.cost)}`, "ok");
      window.UI.renderAll();
    }
  }

  function startTickLoop() {
    if (mainLoopId) clearInterval(mainLoopId);
    mainLoopId = setInterval(() => {
      state.marketTimer -= 1;
      if (state.marketTimer <= 0) {
        refreshMarket(false);
        if (window.UI) window.UI.toast("На Авито появились свежие объявления!", "ok");
      }

      state.rentTimer -= 1;
      if (state.rentTimer <= 0) {
        const rent = getRentCost();
        state.balance -= rent;
        state.rentTimer = 180;
        if (window.UI) window.UI.toast(`Списана аренда гаража и свет: -${formatMoney(rent)}`, "warn");
      }

      state.seasonTimer -= 1;
      if (state.seasonTimer <= 0) {
        state.seasonIndex = (state.seasonIndex + 1) % window.GameData.SEASONS.length;
        state.seasonTimer = 420;
        if (window.UI) window.UI.toast(`Смена сезона! ${getCurrentSeason().name}`, "ok");
      }

      if (state.activeLoan) {
        state.activeLoan.remainingSec -= 1;
        if (state.activeLoan.remainingSec <= 0) {
          const penalty = Math.round(state.activeLoan.repay * 1.35);
          state.balance -= penalty;
          state.creditScore = Math.max(200, state.creditScore - 90);
          state.activeLoan = null;
          Sound.error();
          if (window.UI) window.UI.toast(`Просрочка кредита! Принудительно списано ${formatMoney(penalty)}`, "error");
        }
      }

      if (state.auction) {
        state.auction.timer -= 1;
        if (state.auction.leader === "Вы" && state.auction.timer > 5 && Math.random() < 0.14) {
          if (state.auction.currentBid < state.auction.item.baseMarketPrice * 0.85) {
            state.auction.currentBid += state.auction.step;
            state.auction.leader = "Перекуп #" + (10 + Math.floor(Math.random() * 89));
          }
        }
        if (state.auction.timer <= 0) {
          if (state.auction.leader === "Вы" && state.balance >= state.auction.currentBid && state.garage.length < getMaxGarageSlots()) {
            state.balance -= state.auction.currentBid;
            const won = state.auction.item;
            won.defects.forEach(d => { d.revealed = true; });
            won.buyPrice = state.auction.currentBid;
            state.garage.push(won);
            Sound.coin();
            if (window.UI) window.UI.toast(`Вы выиграли аукцион: ${won.name}!`, "ok");
          }
          generateAuction();
        }
      }

      if (window.UI && typeof window.UI.updateTimersOnly === "function") {
        window.UI.updateTimersOnly();
      }
    }, 1000);
  }

  function saveState() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        state = { ...state, ...parsed };
      }
    } catch (e) {}
  }

  function resetSave() {
    localStorage.removeItem(SAVE_KEY);
    location.reload();
  }

  function init() {
    loadState();
    if (!state.market || state.market.length === 0) refreshMarket(false);
    if (!state.contract) generateNewContract();
    if (!state.auction) generateAuction();
    if (!state.serviceOrders || state.serviceOrders.length === 0) generateServiceOrders();

    startTickLoop();
    if (window.UI && typeof window.UI.init === "function") {
      window.UI.init();
    }
  }

  return {
    getState: () => state,
    Sound,
    formatMoney,
    xpForNextLevel,
    getMaxGarageSlots,
    getRentCost,
    getCurrentSeason,
    refreshMarket,
    inspectListing,
    buyListing,
    washItem,
    repairDefect,
    disassembleItem,
    tamperItem,
    moveToCollection,
    calculateSellEstimate,
    sellItem,
    buyUpgrade,
    openContainer,
    placeAuctionBid,
    takeLoan,
    repayLoan,
    completeServiceOrder,
    saveState,
    resetSave,
    init
  };
})();
