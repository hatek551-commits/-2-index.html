window.UI = (() => {
  let activeTab = "market";
  let currentCategory = "all";
  let searchQuery = "";
  let sortMode = "new";
  let activeListingUid = null;
  let typingInterval = null;
  let lockInterval = null;

  function $(id) {
    return document.getElementById(id);
  }

  function formatSec(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = String(Math.floor(s / 60)).padStart(2, "0");
    const r = String(s % 60).padStart(2, "0");
    return `${m}:${r}`;
  }

  function toast(text, type = "ok") {
    const box = $("toastContainer");
    if (!box) return;
    const el = document.createElement("div");
    el.className = `toast ${type === "error" ? "error" : type === "warn" ? "warn" : ""}`;
    el.textContent = text;
    box.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(-6px)";
      setTimeout(() => el.remove(), 220);
    }, 3200);
  }

  function switchTab(tabName) {
    activeTab = tabName;
    document.querySelectorAll(".tab-view").forEach(v => v.classList.remove("active"));
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));

    const targetView = $(`tab-${tabName}`);
    if (targetView) targetView.classList.add("active");
    const targetBtn = document.querySelector(`.nav-btn[data-tab="${tabName}"]`);
    if (targetBtn) targetBtn.classList.add("active");

    window.Game.Sound.click();
    renderAll();
  }

  function updateTimersOnly() {
    const st = window.Game.getState();
    if ($("marketTimerValue")) $("marketTimerValue").textContent = formatSec(st.marketTimer);
    if ($("rentTimerValue")) $("rentTimerValue").textContent = formatSec(st.rentTimer);
    if ($("rentCostLabel")) $("rentCostLabel").textContent = `(${window.Game.formatMoney(window.Game.getRentCost())})`;
    if ($("auctionTimerBadge") && st.auction) {
      $("auctionTimerBadge").textContent = formatSec(st.auction.timer);
    }
    if (st.activeLoan && $("loanTimerSpan")) {
      $("loanTimerSpan").textContent = formatSec(st.activeLoan.remainingSec);
    }
  }

  function renderHeader() {
    const st = window.Game.getState();
    const balEl = $("balanceValue");
    const chipEl = $("balanceChip");
    if (balEl) balEl.textContent = window.Game.formatMoney(st.balance);
    if (chipEl) {
      if (st.balance < 0) chipEl.classList.add("negative");
      else chipEl.classList.remove("negative");
    }

    if ($("levelValue")) $("levelValue").textContent = st.level;
    if ($("repValue")) $("repValue").textContent = st.reputation;

    const needed = window.Game.xpForNextLevel(st.level);
    const pct = Math.min(100, Math.round((st.xp / needed) * 100));
    if ($("xpBarFill")) $("xpBarFill").style.width = `${pct}%`;

    const season = window.Game.getCurrentSeason();
    if ($("seasonBadge")) $("seasonBadge").textContent = `Сезон: ${season.name}`;

    if (st.contract && $("contractText")) {
      $("contractText").textContent = `Найди и подготовь: ${st.contract.itemName} (+${window.Game.formatMoney(st.contract.reward)})`;
    }

    const badge = $("garageNavBadge");
    if (badge) {
      if (st.garage.length > 0) {
        badge.textContent = st.garage.length;
        badge.classList.remove("hidden");
      } else {
        badge.classList.add("hidden");
      }
    }

    updateTimersOnly();
  }

  // ОТРИСОВКА ЛЕНТЫ ОБЪЯВЛЕНИЙ В СТИЛЕ АВИТО
  function renderMarket() {
    const grid = $("marketListingsGrid");
    if (!grid) return;
    const st = window.Game.getState();
    const D = window.GameData;

    let list = [...st.market];
    if (currentCategory !== "all") {
      list = list.filter(i => i.cat === currentCategory);
    }
    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      list = list.filter(i => i.name.toLowerCase().includes(q) || i.district.name.toLowerCase().includes(q));
    }

    if (sortMode === "cheap") list.sort((a, b) => a.askPrice - b.askPrice);
    else if (sortMode === "expensive") list.sort((a, b) => b.askPrice - a.askPrice);
    else if (sortMode === "benefit") {
      list.sort((a, b) => (a.askPrice / a.baseMarketPrice) - (b.askPrice / b.baseMarketPrice));
    }

    if (list.length === 0) {
      grid.innerHTML = `<div class="card-panel"><p class="muted-text">По твоему запросу объявлений пока нет. Попробуй сбросить фильтры или дождись завоза.</p></div>`;
      return;
    }

    grid.innerHTML = list.map(lot => {
      const locked = lot.minLvl > st.level;
      const ratio = lot.askPrice / lot.baseMarketPrice;
      let badgeClass = "fair";
      let badgeText = "Рыночная цена";
      if (ratio <= 0.78) {
        badgeClass = "good";
        badgeText = "Ниже рынка";
      } else if (ratio >= 1.05) {
        badgeClass = "high";
        badgeText = "Выше рынка";
      }

      const svg = D.getItemSVG(lot.cat, {
        dirty: lot.dirt,
        broken: lot.bodyCond < 65,
        color: lot.color
      });

      return `
        <article class="listing-card ${locked ? "locked-tier" : ""}" data-uid="${lot.uid}">
          <div class="listing-thumb">
            <span class="price-badge ${badgeClass}">${badgeText}</span>
            <span class="tier-tag">${locked ? `С ${lot.minLvl} ур.` : `Тир ${lot.tier}`}</span>
            ${svg}
          </div>
          <div class="listing-body">
            <div class="listing-title">${lot.name}</div>
            <div class="listing-price">${window.Game.formatMoney(lot.askPrice)}</div>
            <div class="muted-text">${lot.district.name} (${lot.district.dist})</div>
            <div class="listing-meta">
              <span>${lot.seller.name}</span>
              <span class="seller-rating">★ ${lot.seller.rating} (${lot.seller.reviews})</span>
            </div>
          </div>
        </article>
      `;
    }).join("");

    grid.querySelectorAll(".listing-card").forEach(card => {
      card.addEventListener("click", () => {
        const uid = card.getAttribute("data-uid");
        openListingDetail(uid);
      });
    });
  }

  // ОТКРЫТИЕ КАРТОЧКИ ТОВАРА КАК НА АВИТО
  function openListingDetail(uid) {
    const st = window.Game.getState();
    const lot = st.market.find(l => l.uid === uid);
    if (!lot) return;

    if (lot.minLvl > st.level) {
      window.Game.Sound.error();
      toast(`Этот лот доступен с ${lot.minLvl} уровня перекупа!`, "warn");
      return;
    }

    activeListingUid = uid;
    window.Game.Sound.click();

    const D = window.GameData;
    const discount = Math.min(0.65, (st.upgrades.logistics || 0) * 0.1);
    const tripCost = Math.round(lot.district.tripCost * (1 - discount));

    const ratio = lot.askPrice / lot.baseMarketPrice;
    let marketTag = `<span class="badge badge-info">Рыночная цена (~${window.Game.formatMoney(lot.baseMarketPrice)})</span>`;
    if (ratio <= 0.78) marketTag = `<span class="badge badge-emerald">Цена ниже рыночной (рынок ~${window.Game.formatMoney(lot.baseMarketPrice)})</span>`;
    else if (ratio >= 1.05) marketTag = `<span class="badge badge-rose">Цена завышена (рынок ~${window.Game.formatMoney(lot.baseMarketPrice)})</span>`;

    const revealedDefects = lot.defects.filter(d => d.revealed);
    const inspectionBlock = lot.inspected
      ? `<div class="card-panel">
          <strong>Результаты осмотра на месте:</strong>
          <p class="muted-text">Внешний вид / кузов: ${lot.bodyCond}% • Загрязнение: ${lot.dirt}%</p>
          ${revealedDefects.length > 0
            ? revealedDefects.map(d => `<div class="badge badge-rose mt-16">Дефект: ${d.name} (-${Math.round(d.penalty * 100)}%)</div>`).join(" ")
            : `<p class="badge badge-emerald mt-16">Явных критических поломок сканер не выявил</p>`}
        </div>`
      : `<div class="card-panel">
          <div class="panel-head">
            <span>Состояние не проверено</span>
            <button id="inspectOnSiteBtn" class="btn btn-amber btn-sm" type="button">
              Съездить на осмотр (${window.Game.formatMoney(tripCost)})
            </button>
          </div>
          <p class="muted-text">Без выезда на место есть риск купить скрытый брак или попасть на мошенника.</p>
        </div>`;

    $("listingTimeBadge").textContent = `Опубликовано ${lot.postedAgo}`;
    $("listingModalBody").innerHTML = `
      <div class="detail-hero">
        ${D.getItemSVG(lot.cat, { dirty: lot.dirt, broken: lot.bodyCond < 65, color: lot.color })}
      </div>
      <div>
        <h2>${lot.name}</h2>
        <div class="listing-price" style="font-size:22px; margin:4px 0;">${window.Game.formatMoney(lot.askPrice)}</div>
        ${marketTag}
      </div>
      <div class="card-panel">
        <strong>Местоположение и доставка</strong>
        <p class="muted-text">${lot.district.name} • Расстояние: ${lot.district.dist} • Дорога: ${window.Game.formatMoney(tripCost)}</p>
      </div>
      <div class="seller-box">
        <div style="display:flex; align-items:center; gap:10px;">
          <div class="avatar-circle">${D.getSellerAvatarSVG(lot.seller.seed)}</div>
          <div>
            <strong>${lot.seller.name}</strong>
            <div class="muted-text">${lot.seller.yearsOnSite} • Отзывов: ${lot.seller.reviews}</div>
          </div>
        </div>
        <div class="seller-rating" style="font-size:15px;">★ ${lot.seller.rating} / 5.0</div>
      </div>
      <div>
        <strong>Описание от продавца</strong>
        <p class="muted-text" style="margin-top:4px; font-size:13px; color:#cbd5e1;">${lot.seller.desc}</p>
      </div>
      ${inspectionBlock}
    `;

    $("listingModal").classList.remove("hidden");

    const inspBtn = $("inspectOnSiteBtn");
    if (inspBtn) {
      inspBtn.addEventListener("click", () => {
        window.Game.inspectListing(lot.uid);
        openListingDetail(lot.uid);
      });
    }
  }

  // НЕСКИПАЕМЫЙ ДИАЛОГ С ПЕЧАТАЮЩИМСЯ ТЕКСТОМ И ТАЙМЕРОМ БЛОКИРОВКИ
  function startDialogue(config) {
    if (typingInterval) clearInterval(typingInterval);
    if (lockInterval) clearInterval(lockInterval);

    $("dialoguePersonName").textContent = config.name;
    $("dialoguePersonSub").textContent = config.sub;
    $("dialogueAvatar").innerHTML = config.avatarSVG;

    const chatLog = $("dialogueChatLog");
    chatLog.innerHTML = "";
    $("dialogueModal").classList.remove("hidden");

    function updatePatience(val) {
      const pct = Math.max(0, Math.min(100, val));
      const fill = $("patienceFill");
      if (fill) {
        fill.style.width = `${pct}%`;
        fill.style.background = pct > 50 ? "var(--emerald)" : pct > 25 ? "var(--amber)" : "var(--rose)";
      }
    }
    updatePatience(config.patience || 100);

    function appendMessage(role, text, choices = []) {
      const bubble = document.createElement("div");
      bubble.className = `chat-bubble ${role}`;
      chatLog.appendChild(bubble);

      const choicesBox = $("dialogueChoices");
      choicesBox.innerHTML = "";

      if (role !== "npc") {
        bubble.textContent = text;
        chatLog.scrollTop = chatLog.scrollHeight;
        renderChoices(choices, false);
        return;
      }

      // Посимвольная печать текста реплики собеседника + блокировка ответа на 2.4 сек
      let charIdx = 0;
      const lockDuration = 2.4;
      let remaining = lockDuration;

      $("dialogueTypingStatus").classList.remove("hidden");
      $("dialogueLockTimer").textContent = `${remaining.toFixed(1)}с`;
      renderChoices(choices, true);

      typingInterval = setInterval(() => {
        charIdx += 2;
        bubble.textContent = text.slice(0, charIdx);
        chatLog.scrollTop = chatLog.scrollHeight;
        if (charIdx >= text.length) {
          clearInterval(typingInterval);
        }
      }, 24);

      lockInterval = setInterval(() => {
        remaining -= 0.1;
        if (remaining <= 0) {
          clearInterval(lockInterval);
          $("dialogueTypingStatus").classList.add("hidden");
          renderChoices(choices, false);
        } else {
          $("dialogueLockTimer").textContent = `${remaining.toFixed(1)}с`;
        }
      }, 100);
    }

    function renderChoices(choices, disabled) {
      const choicesBox = $("dialogueChoices");
      choicesBox.innerHTML = "";
      choices.forEach(ch => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-btn";
        btn.disabled = disabled;
        btn.innerHTML = `<span>${ch.label}</span>`;
        btn.addEventListener("click", () => {
          if (btn.disabled) return;
          window.Game.Sound.click();
          if (ch.playerText) {
            const pBub = document.createElement("div");
            pBub.className = "chat-bubble player";
            pBub.textContent = ch.playerText;
            chatLog.appendChild(pBub);
            chatLog.scrollTop = chatLog.scrollHeight;
          }
          ch.action({ appendMessage, updatePatience, closeDialogue });
        });
        choicesBox.appendChild(btn);
      });
    }

    function closeDialogue() {
      if (typingInterval) clearInterval(typingInterval);
      if (lockInterval) clearInterval(lockInterval);
      $("dialogueModal").classList.add("hidden");
    }

    config.onStart({ appendMessage, updatePatience, closeDialogue });
  }

  // ДИАЛОГ ПОКУПКИ / ТОРГА НА АВИТО
  function openBuyDialogue(mode = "write") {
    const st = window.Game.getState();
    const lot = st.market.find(l => l.uid === activeListingUid);
    if (!lot) return;

    $("listingModal").classList.add("hidden");
    let offerPrice = lot.askPrice;
    let patience = lot.patience;

    startDialogue({
      name: lot.seller.name,
      sub: `${mode === "call" ? "Голосовой звонок" : "Чат Авито"} • Рейтинг ★ ${lot.seller.rating}`,
      avatarSVG: window.GameData.getSellerAvatarSVG(lot.seller.seed),
      patience,
      onStart({ appendMessage, updatePatience, closeDialogue }) {
        const intro = mode === "call"
          ? `Алло, слушаю! Да, ${lot.name} ещё в продаже. Отдаю за ${window.Game.formatMoney(offerPrice)}, приезжай забирай.`
          : `Привет! По поводу «${lot.name}» пишешь? Цена ${window.Game.formatMoney(offerPrice)}, состояние описал в объявлении.`;

        function getBuyChoices() {
          const discountStep = Math.max(250, Math.round(lot.baseMarketPrice * 0.07));
          const lowerPrice = Math.max(1000, offerPrice - discountStep);

          return [
            {
              label: `Забрать сейчас за ${window.Game.formatMoney(offerPrice)}`,
              playerText: `Договорились, забираю за ${window.Game.formatMoney(offerPrice)}.`,
              action({ appendMessage, closeDialogue }) {
                const res = window.Game.buyListing(lot.uid, offerPrice);
                if (res.ok) {
                  appendMessage("system", `Сделка закрыта! ${lot.name} доставлен в твой гараж.`, [
                    { label: "Перейти в гараж", action: () => { closeDialogue(); switchTab("garage"); } },
                    { label: "Вернуться в ленту", action: () => closeDialogue() }
                  ]);
                } else {
                  appendMessage("system", res.msg, [
                    { label: "Понятно", action: () => closeDialogue() }
                  ]);
                }
              }
            },
            {
              label: `Поторговаться: предложить ${window.Game.formatMoney(lowerPrice)}`,
              playerText: `Брат, вижу нюансы по состоянию. Давай за ${window.Game.formatMoney(lowerPrice)} прямо сейчас заберу?`,
              action({ appendMessage, updatePatience, closeDialogue }) {
                patience -= (26 + Math.floor(Math.random() * 18));
                updatePatience(patience);

                if (patience <= 0) {
                  window.Game.Sound.error();
                  appendMessage("npc", "Всё, разговор окончен! За копейки не отдам, ищи в другом месте.", [
                    { label: "Завершить диалог", action: () => closeDialogue() }
                  ]);
                  return;
                }

                if (Math.random() < 0.72) {
                  offerPrice = lowerPrice;
                  window.Game.Sound.coin();
                  appendMessage("npc", `Ладно, уговорил, скину немного. Забирай за ${window.Game.formatMoney(offerPrice)}, но это край!`, getBuyChoices());
                } else {
                  appendMessage("npc", `Не, за ${window.Game.formatMoney(lowerPrice)} слишком дёшево, у меня уже двое едут смотреть. Бери за ${window.Game.formatMoney(offerPrice)}.`, getBuyChoices());
                }
              }
            },
            {
              label: "Спросить прямо про скрытые косяки",
              playerText: "Скажи честно, внутри ничего не гремит, не паялось, без подводных камней?",
              action({ appendMessage }) {
                const reply = lot.defects.length > 0 && !lot.seller.isScammer
                  ? `Ну по-честному, есть момент: ${lot.defects[0].name.toLowerCase()}. В остальном порядок.`
                  : "Всё в идеале, мамой клянусь, ничего не вскрывалось и работает как часы!";
                appendMessage("npc", reply, getBuyChoices());
              }
            },
            {
              label: "Отказаться и закрыть чат",
              action({ closeDialogue }) {
                closeDialogue();
              }
            }
          ];
        }

        appendMessage("npc", intro, getBuyChoices());
      }
    });
  }

  // ОТРИСОВКА ГАРАЖА И МАСТЕРСКОЙ
  function renderGarage() {
    const grid = $("garageItemsGrid");
    if (!grid) return;
    const st = window.Game.getState();
    const D = window.GameData;

    $("garageSlotsCount").textContent = `${st.garage.length} / ${window.Game.getMaxGarageSlots()}`;
    $("sparePartsCount").textContent = st.spareParts;

    // Заказы сервиса
    const ordersList = $("serviceOrdersList");
    if (ordersList) {
      ordersList.innerHTML = st.serviceOrders.map(ord => `
        <div class="service-order-card">
          <strong>${ord.itemName}</strong>
          <span class="muted-text">${ord.task}</span>
          <div>Расходники: <strong>${window.Game.formatMoney(ord.cost)}</strong> • Оплата: <strong style="color:var(--emerald-bright)">${window.Game.formatMoney(ord.reward)}</strong></div>
          <button class="btn btn-emerald btn-sm" data-srv="${ord.id}" type="button">Выполнить заказ</button>
        </div>
      `).join("");

      ordersList.querySelectorAll("[data-srv]").forEach(btn => {
        btn.addEventListener("click", () => {
          window.Game.completeServiceOrder(btn.getAttribute("data-srv"));
        });
      });
    }

    if (st.garage.length === 0) {
      grid.innerHTML = `<div class="card-panel"><p class="muted-text">В гараже пока пусто. Купи выгодный лот на Авито или открой закрытый контейнер!</p></div>`;
      return;
    }

    grid.innerHTML = st.garage.map(item => {
      const estSell = window.Game.calculateSellEstimate(item);
      const estProfit = estSell - (item.buyPrice || 0);
      const profitColor = estProfit >= 0 ? "var(--emerald-bright)" : "var(--rose-bright)";

      return `
        <div class="garage-card">
          <div class="listing-thumb" style="height:125px; border-radius:10px;">
            <span class="tier-tag">Куплено: ${window.Game.formatMoney(item.buyPrice || 0)}</span>
            ${D.getItemSVG(item.cat, { dirty: item.dirt, broken: item.defects.length > 0, color: item.color })}
          </div>
          <div>
            <strong>${item.name}</strong>
            <div class="muted-text">Оценка продажи: <strong style="color:${profitColor}">${window.Game.formatMoney(estSell)} (${estProfit >= 0 ? "+" : ""}${window.Game.formatMoney(estProfit)})</strong></div>
          </div>

          <div class="condition-bars">
            <div class="bar-row">
              <span>Чистота</span>
              <div class="progress-track"><div class="progress-fill fill-blue" style="width:${100 - item.dirt}%"></div></div>
              <span>${100 - item.dirt}%</span>
            </div>
            <div class="bar-row">
              <span>Состояние</span>
              <div class="progress-track"><div class="progress-fill ${item.defects.length === 0 ? "fill-emerald" : "fill-amber"}" style="width:${item.bodyCond}%"></div></div>
              <span>${item.bodyCond}%</span>
            </div>
          </div>

          ${item.defects.length > 0
            ? `<div class="badge badge-rose">Дефектов: ${item.defects.length} шт. (нужен ремонт)</div>`
            : `<div class="badge badge-emerald">Технически исправен</div>`}

          <div class="card-actions-grid">
            <button class="btn btn-secondary btn-sm" data-workshop="${item.uid}" type="button">Мойка и Ремонт</button>
            <button class="btn btn-emerald btn-sm" data-sell="${item.uid}" type="button">Продать лот</button>
          </div>
        </div>
      `;
    }).join("");

    grid.querySelectorAll("[data-workshop]").forEach(btn => {
      btn.addEventListener("click", () => openWorkshopModal(btn.getAttribute("data-workshop")));
    });

    grid.querySelectorAll("[data-sell]").forEach(btn => {
      btn.addEventListener("click", () => openSellDialogue(btn.getAttribute("data-sell")));
    });
  }

  // МОДАЛКА МАСТЕРСКОЙ (МОЙКА, МОЛОТОК, ДОНОР, СКРУТКА, КОЛЛЕКЦИЯ)
  function openWorkshopModal(uid) {
    const st = window.Game.getState();
    const item = st.garage.find(g => g.uid === uid);
    if (!item) return;

    const toolDiscount = Math.min(0.5, (st.upgrades.workshop_tools || 0) * 0.07);
    const washCost = Math.max(100, Math.round((200 + item.tier * 180) * (1 - toolDiscount)));

    $("workshopTitle").textContent = `Мастерская: ${item.name}`;
    $("workshopBody").innerHTML = `
      <div class="detail-hero">
        ${window.GameData.getItemSVG(item.cat, { dirty: item.dirt, broken: item.defects.length > 0, color: item.color })}
      </div>

      <div class="card-panel">
        <div class="panel-head">
          <strong>1. Мойка и Детейлинг</strong>
          <span class="badge badge-info">Загрязнение: ${item.dirt}%</span>
        </div>
        <p class="muted-text">Отмой грязь и отполируй корпус перед съёмкой объявления (+14% к цене).</p>
        <button id="wsWashBtn" class="btn btn-primary btn-sm mt-16" type="button" ${item.dirt === 0 ? "disabled" : ""}>
          ${item.dirt === 0 ? "Уже сияет чистотой" : `Помыть и отполировать (${window.Game.formatMoney(washCost)})`}
        </button>
      </div>

      <div class="card-panel">
        <div class="panel-head">
          <strong>2. Устранение дефектов (Склад запчастей: ${st.spareParts} ед.)</strong>
        </div>
        ${item.defects.length === 0
          ? `<p class="muted-text">Все узлы исправны, ремонт не требуется.</p>`
          : item.defects.map((d, idx) => {
              const rCost = Math.round(d.repairCost * (1 - toolDiscount));
              return `
                <div style="padding:10px 0; border-bottom:1px solid var(--border-subtle);">
                  <strong>${d.name}</strong>
                  <p class="muted-text">${d.desc}</p>
                  <div style="display:flex; gap:8px; margin-top:6px; flex-wrap:wrap;">
                    <button class="btn btn-amber btn-sm" data-rep-money="${idx}" type="button">Починить (${window.Game.formatMoney(rCost)})</button>
                    <button class="btn btn-secondary btn-sm" data-rep-part="${idx}" type="button" ${st.spareParts <= 0 ? "disabled" : ""}>Поставить запчасть (Бесплатно)</button>
                  </div>
                </div>
              `;
            }).join("")}
      </div>

      <div class="card-panel">
        <strong>3. Особые действия перекупа</strong>
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:10px;">
          <button id="wsTamperBtn" class="btn btn-outline btn-sm" type="button" ${item.mileageTampered ? "disabled" : ""}>
            ${item.mileageTampered ? "Показатели скручены" : "Скрутить пробег / Маскировка (+15% цена, риск)"}
          </button>
          <button id="wsCollectBtn" class="btn btn-emerald btn-sm" type="button">
            Оставить себе в коллекцию (+4 репутации)
          </button>
          <button id="wsScrapBtn" class="btn btn-danger btn-sm" type="button">
            Разобрать на запчасти (Донор)
          </button>
        </div>
      </div>
    `;

    $("workshopModal").classList.remove("hidden");

    const washBtn = $("wsWashBtn");
    if (washBtn) {
      washBtn.addEventListener("click", () => {
        window.Game.washItem(uid);
        openWorkshopModal(uid);
      });
    }

    $("workshopBody").querySelectorAll("[data-rep-money]").forEach(btn => {
      btn.addEventListener("click", () => {
        window.Game.repairDefect(uid, Number(btn.getAttribute("data-rep-money")), false);
        openWorkshopModal(uid);
      });
    });

    $("workshopBody").querySelectorAll("[data-rep-part]").forEach(btn => {
      btn.addEventListener("click", () => {
        window.Game.repairDefect(uid, Number(btn.getAttribute("data-rep-part")), true);
        openWorkshopModal(uid);
      });
    });

    $("wsTamperBtn").addEventListener("click", () => {
      window.Game.tamperItem(uid);
      openWorkshopModal(uid);
    });

    $("wsCollectBtn").addEventListener("click", () => {
      window.Game.moveToCollection(uid);
      $("workshopModal").classList.add("hidden");
    });

    $("wsScrapBtn").addEventListener("click", () => {
      window.Game.disassembleItem(uid);
      $("workshopModal").classList.add("hidden");
    });
  }

  // ДИАЛОГ ПРОДАЖИ КЛИЕНТУ / ПОДБОРЩИКУ / ТРЕЙД-ИН / ЛОМБАРД
  function openSellDialogue(uid) {
    const st = window.Game.getState();
    const item = st.garage.find(g => g.uid === uid);
    if (!item) return;

    const baseEstimate = window.Game.calculateSellEstimate(item);
    const pawnPrice = Math.round(baseEstimate * 0.62);
    const hasInspector = Math.random() < 0.35;
    let clientOffer = Math.round(baseEstimate * (0.9 + Math.random() * 0.16));
    let patience = 100 + (st.upgrades.eloquence || 0) * 10;

    startDialogue({
      name: hasInspector ? "Покупатель с автоподборщиком" : "Покупатель с Авито",
      sub: hasInspector ? "Тщательная проверка перед покупкой" : "Готов приехать на встречу",
      avatarSVG: window.GameData.getSellerAvatarSVG(Math.floor(Math.random() * 10)),
      patience,
      onStart({ appendMessage, updatePatience, closeDialogue }) {
        let introText = `Здравствуйте! Смотрю ваш «${item.name}». Готов забрать сегодня за ${window.Game.formatMoney(clientOffer)}. Что скажете?`;

        if (hasInspector && (item.defects.length > 0 || item.mileageTampered)) {
          clientOffer = Math.round(clientOffer * 0.68);
          introText = `Мы приехали со специалистом и прибором. Видим скрытые косяки${item.mileageTampered ? " и скрученные показатели" : ""}! Больше ${window.Game.formatMoney(clientOffer)} не дадим.`;
        }

        function getSellChoices() {
          const higherPrice = Math.round(clientOffer * 1.09);

          return [
            {
              label: `Продать покупателю за ${window.Game.formatMoney(clientOffer)}`,
              playerText: `По рукам! Оформляем за ${window.Game.formatMoney(clientOffer)}.`,
              action({ appendMessage, closeDialogue }) {
                const profit = window.Game.sellItem(uid, clientOffer, "client");
                appendMessage("system", `Продано! Чистый результат сделки: ${profit >= 0 ? "+" : ""}${window.Game.formatMoney(profit)}`, [
                  { label: "Отлично", action: () => closeDialogue() }
                ]);
              }
            },
            {
              label: `Настоять на своей цене: ${window.Game.formatMoney(higherPrice)}`,
              playerText: `За такой аппарат это дёшево, вложено много сил. Забирай за ${window.Game.formatMoney(higherPrice)}.`,
              action({ appendMessage, updatePatience, closeDialogue }) {
                patience -= 34;
                updatePatience(patience);
                if (patience <= 0) {
                  window.Game.Sound.error();
                  appendMessage("npc", "Нет, спасибо, за эти деньги я лучше другой вариант посмотрю. Всего доброго!", [
                    { label: "Закрыть", action: () => closeDialogue() }
                  ]);
                  return;
                }
                if (Math.random() < 0.6) {
                  clientOffer = higherPrice;
                  window.Game.Sound.coin();
                  appendMessage("npc", `Ну хорошо, видно что ухаживали. Беру за ${window.Game.formatMoney(clientOffer)}!`, getSellChoices());
                } else {
                  appendMessage("npc", `Бюджет строго ограничен, максимум дам ${window.Game.formatMoney(clientOffer)}. Решайтесь!`, getSellChoices());
                }
              }
            },
            {
              label: `Сдать срочно в Ломбард за ${window.Game.formatMoney(pawnPrice)} (Без торга)`,
              playerText: "Времени ждать нет, сдаю скупщику в ломбард.",
              action({ appendMessage, closeDialogue }) {
                const profit = window.Game.sellItem(uid, pawnPrice, "pawn");
                appendMessage("system", `Сдано в ломбард. Итог сделки: ${profit >= 0 ? "+" : ""}${window.Game.formatMoney(profit)}`, [
                  { label: "Закрыть", action: () => closeDialogue() }
                ]);
              }
            },
            {
              label: "Отменить продажу",
              action({ closeDialogue }) {
                closeDialogue();
              }
            }
          ];
        }

        appendMessage("npc", introText, getSellChoices());
      }
    });
  }

  // ОТРИСОВКА ВКЛАДКИ «УЛУЧШЕНИЯ»
  function renderUpgrades() {
    const grid = $("upgradesGrid");
    if (!grid) return;
    const st = window.Game.getState();

    grid.innerHTML = window.GameData.UPGRADES.map(upg => {
      const lvl = st.upgrades[upg.id] || 0;
      const isMax = lvl >= upg.maxLevel;
      const cost = Math.round(upg.baseCost * Math.pow(upg.costMult, lvl));

      return `
        <div class="upgrade-card">
          <div class="panel-head">
            <strong>${upg.name}</strong>
            <span class="badge badge-amber">Ур. ${lvl} / ${upg.maxLevel}</span>
          </div>
          <p class="muted-text">${upg.desc}</p>
          <div class="progress-track">
            <div class="progress-fill fill-emerald" style="width:${(lvl / upg.maxLevel) * 100}%"></div>
          </div>
          <button class="btn ${isMax ? "btn-secondary" : "btn-emerald"} btn-sm" data-upg="${upg.id}" type="button" ${isMax ? "disabled" : ""}>
            ${isMax ? "Максимальный уровень" : `Улучшить за ${window.Game.formatMoney(cost)}`}
          </button>
        </div>
      `;
    }).join("");

    grid.querySelectorAll("[data-upg]").forEach(btn => {
      btn.addEventListener("click", () => {
        window.Game.buyUpgrade(btn.getAttribute("data-upg"));
      });
    });
  }

  // ОТРИСОВКА КОНТЕЙНЕРОВ И АУКЦИОНА КОНФИСКАТА
  function renderContainers() {
    const grid = $("containersGrid");
    const aucBox = $("auctionBox");
    const st = window.Game.getState();

    if (grid) {
      grid.innerHTML = window.GameData.CONTAINERS.map(box => {
        const locked = st.level < box.minLvl;
        return `
          <div class="container-card">
            <div class="panel-head">
              <strong>${box.name}</strong>
              <span class="badge ${locked ? "badge-rose" : "badge-info"}">${locked ? `С ${box.minLvl} ур.` : "Доступен"}</span>
            </div>
            <p class="muted-text">${box.desc}</p>
            <button class="btn btn-amber btn-sm" data-box="${box.id}" type="button" ${locked ? "disabled" : ""}>
              Вскрыть бокс (${window.Game.formatMoney(box.cost)})
            </button>
          </div>
        `;
      }).join("");

      grid.querySelectorAll("[data-box]").forEach(btn => {
        btn.addEventListener("click", () => window.Game.openContainer(btn.getAttribute("data-box")));
      });
    }

    if (aucBox && st.auction) {
      const a = st.auction;
      const nextBid = a.currentBid + a.step;
      aucBox.innerHTML = `
        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px;">
          <div>
            <span class="badge badge-amber">Лот аукциона (Тир ${a.item.tier})</span>
            <h3 style="margin-top:6px;">${a.item.name}</h3>
            <p class="muted-text">Текущая ставка: <strong style="color:#fff">${window.Game.formatMoney(a.currentBid)}</strong> • Лидер: <strong>${a.leader}</strong></p>
          </div>
          <button id="placeBidBtn" class="btn btn-emerald" type="button">
            Перебить (${window.Game.formatMoney(nextBid)})
          </button>
        </div>
      `;
      $("placeBidBtn").addEventListener("click", () => window.Game.placeAuctionBid());
    }
  }

  // ОТРИСОВКА БАНКА, КОЛЛЕКЦИИ И ПРОФИЛЯ
  function renderProfile() {
    const st = window.Game.getState();
    const D = window.GameData;

    if ($("creditScoreValue")) $("creditScoreValue").textContent = st.creditScore;

    const activeLoanBox = $("activeLoanBox");
    if (activeLoanBox) {
      if (st.activeLoan) {
        activeLoanBox.classList.remove("hidden");
        activeLoanBox.innerHTML = `
          <div>
            <strong>Активный долг: ${st.activeLoan.name}</strong>
            <div class="muted-text">К возврату: <strong>${window.Game.formatMoney(st.activeLoan.repay)}</strong> • Осталось: <strong id="loanTimerSpan">${formatSec(st.activeLoan.remainingSec)}</strong></div>
          </div>
          <button id="repayLoanBtn" class="btn btn-emerald btn-sm" type="button">Погасить долг</button>
        `;
        $("repayLoanBtn").addEventListener("click", () => window.Game.repayLoan());
      } else {
        activeLoanBox.classList.add("hidden");
      }
    }

    const loanList = $("loanOffersList");
    if (loanList) {
      loanList.innerHTML = D.LOANS.map(l => {
        const locked = st.creditScore < l.minScore || Boolean(st.activeLoan);
        return `
          <div class="loan-card">
            <strong>${l.name}</strong>
            <span class="muted-text">Сумма: ${window.Game.formatMoney(l.amount)} • Возврат: ${window.Game.formatMoney(l.repay)}</span>
            <span class="muted-text">Мин. рейтинг: ${l.minScore}</span>
            <button class="btn btn-primary btn-sm" data-loan="${l.id}" type="button" ${locked ? "disabled" : ""}>Оформить займ</button>
          </div>
        `;
      }).join("");

      loanList.querySelectorAll("[data-loan]").forEach(btn => {
        btn.addEventListener("click", () => window.Game.takeLoan(btn.getAttribute("data-loan")));
      });
    }

    // Личная коллекция
    if ($("collectionRepBonus")) $("collectionRepBonus").textContent = st.collection.length * 4;
    const colGrid = $("personalCollectionGrid");
    if (colGrid) {
      colGrid.innerHTML = st.collection.length === 0
        ? `<p class="muted-text">Пока пусто. Идеально отремонтированную технику можно оставить себе из мастерской.</p>`
        : st.collection.map(c => `
            <div class="stat-box">
              <strong>${c.name}</strong>
              <span>В коллекции • +4 репутации</span>
            </div>
          `).join("");
    }

    // Звание и статистика
    let rankTitle = D.RANKS[0].title;
    D.RANKS.forEach(r => { if (st.level >= r.minLvl) rankTitle = r.title; });
    if ($("playerRankTitle")) $("playerRankTitle").textContent = rankTitle;

    if ($("statsSummaryGrid")) {
      $("statsSummaryGrid").innerHTML = `
        <div class="stat-box"><span>Куплено лотов</span><strong>${st.stats.bought}</strong></div>
        <div class="stat-box"><span>Продано лотов</span><strong>${st.stats.sold}</strong></div>
        <div class="stat-box"><span>Отмыто техники</span><strong>${st.stats.cleaned}</strong></div>
        <div class="stat-box"><span>Починено узлов</span><strong>${st.stats.repaired}</strong></div>
        <div class="stat-box"><span>Общая прибыль</span><strong>${window.Game.formatMoney(st.stats.totalProfit)}</strong></div>
        <div class="stat-box"><span>Потери и штрафы</span><strong>${window.Game.formatMoney(st.stats.losses)}</strong></div>
      `;
    }

    if ($("achievementsList")) {
      $("achievementsList").innerHTML = D.ACHIEVEMENTS.map(a => {
        const ok = st.achievements.includes(a.id);
        return `
          <div class="ach-item ${ok ? "unlocked" : ""}">
            <strong>${a.title}</strong>
            <div class="muted-text">${a.desc}</div>
          </div>
        `;
      }).join("");
    }
  }

  function renderAll() {
    renderHeader();
    if (activeTab === "market") renderMarket();
    else if (activeTab === "garage") renderGarage();
    else if (activeTab === "upgrades") renderUpgrades();
    else if (activeTab === "containers") renderContainers();
    else if (activeTab === "profile") renderProfile();
  }

  function init() {
    // Навигация по 5 вкладкам
    document.querySelectorAll(".nav-btn").forEach(btn => {
      btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab")));
    });

    // Фильтры Авито
    document.querySelectorAll("#marketCategoryChips .chip").forEach(chip => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("#marketCategoryChips .chip").forEach(c => c.classList.remove("active"));
        chip.classList.add("active");
        currentCategory = chip.getAttribute("data-cat");
        window.Game.Sound.click();
        renderMarket();
      });
    });

    $("marketSearchInput").addEventListener("input", e => {
      searchQuery = e.target.value;
      renderMarket();
    });

    $("marketSortSelect").addEventListener("change", e => {
      sortMode = e.target.value;
      renderMarket();
    });

    $("forceRefreshMarketBtn").addEventListener("click", () => {
      window.Game.refreshMarket(true);
    });

    // Кнопки карточки товара Авито
    $("closeListingModalBtn").addEventListener("click", () => {
      $("listingModal").classList.add("hidden");
    });

    $("listingWriteBtn").addEventListener("click", () => openBuyDialogue("write"));
    $("listingCallBtn").addEventListener("click", () => openBuyDialogue("call"));

    // Кнопки гаража и мастерской
    $("closeWorkshopModalBtn").addEventListener("click", () => {
      $("workshopModal").classList.add("hidden");
    });

    $("openServiceOrdersBtn").addEventListener("click", () => {
      $("serviceOrdersPanel").classList.remove("hidden");
    });

    $("closeServiceOrdersBtn").addEventListener("click", () => {
      $("serviceOrdersPanel").classList.add("hidden");
    });

    // Кнопка звука
    $("soundToggleBtn").addEventListener("click", () => {
      window.Game.Sound.enabled = !window.Game.Sound.enabled;
      $("soundIconOn").classList.toggle("hidden", !window.Game.Sound.enabled);
      $("soundIconOff").classList.toggle("hidden", window.Game.Sound.enabled);
      if (window.Game.Sound.enabled) window.Game.Sound.click();
    });

    // Сброс сохранения
    $("resetSaveBtn").addEventListener("click", () => {
      if (confirm("Точно сбросить весь прогресс и начать заново с 5 000 ₽?")) {
        window.Game.resetSave();
      }
    });

    renderAll();
  }

  return {
    init,
    renderAll,
    updateTimersOnly,
    toast
  };
})();
