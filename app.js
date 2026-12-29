(() => {
  const tg = window.Telegram?.WebApp;
  const pages = ["home", "subscription", "support", "profile"];
  const state = { page: "home", selectedPlan: "month", toastTimer: null };
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  function haptic(type = "light") {
    try { tg?.HapticFeedback?.impactOccurred(type); } catch { /* Browser preview has no Telegram bridge. */ }
  }

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => toast.classList.remove("visible"), 2300);
  }

  function setPage(page, push = true) {
    if (!pages.includes(page)) return;
    state.page = page;
    const activeNavPage = page === "subscription" ? "home" : page;
    pages.forEach((name) => {
      $(`#page-${name}`).classList.toggle("active", name === page);
      const nav = $(`.nav-item[data-page="${name}"]`);
      nav?.classList.toggle("active", name === activeNavPage);
      nav?.setAttribute("aria-current", name === activeNavPage ? "page" : "false");
    });
    if (push) history.replaceState({ page }, "", `#${page}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
    syncTelegramBackButton();
  }

  function syncTelegramBackButton() {
    if (!tg?.BackButton) return;
    if (state.page === "home") tg.BackButton.hide();
    else tg.BackButton.show();
  }

  function setUser() {
    const user = tg?.initDataUnsafe?.user;
    const firstName = user?.first_name?.trim();
    const initials = (firstName || "SHARK").slice(0, 1).toUpperCase();
    const greeting = $("#user-name");
    if (greeting) greeting.textContent = firstName || "друг";
    $("#avatar-mini").textContent = initials;
    $("#profile-avatar").textContent = initials;
    $("#profile-name").textContent = user ? [user.first_name, user.last_name].filter(Boolean).join(" ") : "Пользователь SHARK";
    $("#profile-username").textContent = user?.username ? `@${user.username}` : "Telegram аккаунт";
    $("#home-account-caption").textContent = user ? "Управляй подпиской через свой Telegram" : "Открой Mini App через Telegram для входа";
  }

  function initTelegram() {
    if (!tg) return;
    tg.ready();
    tg.expand();
    try {
      tg.setHeaderColor?.("#071820");
      tg.setBackgroundColor?.("#071820");
    } catch { /* Older Telegram WebApp versions may not support these methods. */ }
    tg.BackButton?.onClick(() => order.open ? order.close() : setPage("home"));
    setUser();
  }

  document.addEventListener("click", (event) => {
    const pageButton = event.target.closest("[data-page], [data-page-link]");
    if (pageButton) {
      event.preventDefault();
      haptic("light");
      setPage(pageButton.dataset.page || pageButton.dataset.pageLink);
      return;
    }
    const actionButton = event.target.closest("[data-action]");
    if (actionButton) {
      haptic("light");
      const messages = {
        support: "Чат поддержки скоро появится",
        devices: "Управление устройствами скоро появится",
        setup: "Инструкции по установке добавим позже",
        account: "Профиль Mini App работает через Telegram",
        "new-ticket": "Форма обращения появится после подключения поддержки",
        faq: "Ответы на вопросы добавим позже",
        "install-guide": "Инструкции по установке добавим позже",
        news: "Новости SHARK VPN появятся здесь",
        promo: "Промокоды появятся после подключения оплаты",
        "buy-friend": "Покупка подписки в подарок скоро появится",
        gifts: "Подарки будут отображаться здесь",
        "server-status": "Статус серверов появится после подключения API",
        privacy: "Политика конфиденциальности скоро появится",
        terms: "Пользовательское соглашение скоро появится",
        login: "Вход в Mini App выполняется через Telegram",
        notifications: "Настройки уведомлений скоро появятся",
        theme: "Тема приложения — как в системе",
        "add-home": "Добавить приложение можно через меню Telegram"
      };
      showToast(messages[actionButton.dataset.action] || "Скоро появится");
    }
  });

  $$("[data-ticket-tab]").forEach((tab) => tab.addEventListener("click", () => {
    const historyTab = tab.dataset.ticketTab === "history";
    $$("[data-ticket-tab]").forEach((item) => {
      const selected = item === tab;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-selected", selected ? "true" : "false");
    });
    $("#ticket-empty-title").textContent = historyTab ? "История обращений пуста" : "Нет открытых обращений";
    haptic("selection");
  }));

  const params = new URLSearchParams(location.search);
  const renew = params.get("page") === "renew";
  const range = $("#devices"), order = $("#order");
  const money = n => new Intl.NumberFormat("ru-RU").format(n)+" ₽";
  const line = (k,v) => '<div class="line"><span>'+k+'</span><b>'+v+'</b></div>';
  let months = tariffs.plans.find(p=>p.months===Number(params.get("months")))?.months || 1;
  range.value = Number(params.get("devices")) || 1;
  if (renew) {
    $("#subscription-title").textContent="Продлить подписку";
    $("#renew-note").textContent="Выберите срок и количество устройств";
  }
  const cards = tariffs.plans.map(p=>{
    const button=document.createElement("button");
    button.onclick=()=>{ months=p.months; haptic(); render(); };
    $("#offers").append(button);
    return button;
  });
  for (let i=1;i<=10;i++) {
    const tick=document.createElement("button");
    tick.textContent=i;
    tick.onclick=()=>{range.value=i; render()};
    $("#ticks").append(tick);
  }
  function render(){
    const n=Number(range.value);
    $("#quantity").textContent=n;
    range.style.setProperty("--fill",100*(n-1)/9+"%");
    $$("#ticks button").forEach((b,i)=>b.classList.toggle("on",i+1===n));
    tariffs.plans.forEach((p,i)=>{
      const q=tariffs.quote(p.months,n);
      const avg=q.total/q.months;
      cards[i].setAttribute("aria-pressed",months===p.months);
      cards[i].innerHTML='<span>'+p.title+'</span><strong>'+money(q.total)+'</strong><small>'+
        (Number.isInteger(avg)?"":"≈ ")+money(Math.round(avg))+' / мес.</small><em>'+
        (q.saving?"Экономия "+money(q.saving):"Базовый")+'</em>';
    });
    const q=tariffs.quote(months,n);
    const rows=line("Тариф · "+q.title,money(q.price))+line(n===1?"Доп. устройства":(n-1)+" × 50 ₽ × "+months+" мес.",money(q.extra));
    $("#summary").innerHTML=rows+line("Итого",money(q.total));
    $("#receipt").innerHTML=line("Подписка","SHARK VPN")+line("Устройств",n)+rows+line("К оплате",money(q.total));
    $("#checkout").textContent="Оплатить "+money(q.total);
  }
  range.oninput=render;
  $("#checkout").onclick=()=>{ $("#unavailable").hidden=true; order.showModal(); };
  $("#pay").onclick=()=>{ $("#unavailable").hidden=false; };
  $("#return").onclick=()=>order.close();
  render();
  const initialPage = renew || params.get("page")==="subscription" ? "subscription" : location.hash.slice(1);
  if (pages.includes(initialPage)) setPage(initialPage,false);
  setUser();
  initTelegram();
})();
