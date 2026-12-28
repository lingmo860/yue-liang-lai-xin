/* 月亮来信 PWA · 应用逻辑（纯前端，数据存 localStorage，用户问题不上传） */
(function () {
  "use strict";
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const CARDS = window.TAROT_CARDS || [];
  const WEEK_CN = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
  const WEEK_EN = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  const MONTH_EN = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];

  const state = {
    mode: "daily",            // daily | spread | ask
    category: "感情",
    spreadType: "time",       // time: 过去·现在·未来 / knot: 现状·卡点·转机
    question: "",
    picks: [],                // [{card, reversed, pos}]
    dailyRevealed: false,
    shareDataUrl: null,
    shareKey: ""
  };

  /* ================= 星空 ================= */
  function buildSky() {
    const field = $("#starfield");
    const desktop = window.innerWidth >= 768;
    const count = desktop ? 110 : 64;
    let html = "";
    for (let i = 0; i < count; i++) {
      const gold = Math.random() < 0.22;
      const size = (0.6 + Math.random() * 2.1).toFixed(1);
      html += `<span class="star${gold ? " gold" : ""}" style="left:${(Math.random() * 100).toFixed(2)}%;top:${(Math.random() * 100).toFixed(2)}%;width:${size}px;height:${size}px;animation-duration:${(2 + Math.random() * 4.5).toFixed(2)}s;animation-delay:${(-Math.random() * 5).toFixed(2)}s"></span>`;
    }
    for (let i = 0; i < (desktop ? 14 : 9); i++) {
      const size = (6 + Math.random() * 9).toFixed(0);
      html += `<span class="spark" style="left:${(Math.random() * 98).toFixed(2)}%;top:${(Math.random() * 96).toFixed(2)}%;font-size:${size}px;animation-duration:${(2.4 + Math.random() * 3.6).toFixed(2)}s;animation-delay:${(-Math.random() * 4).toFixed(2)}s">✦</span>`;
    }
    field.innerHTML = html;
    scheduleMeteor();
  }
  function scheduleMeteor() {
    const delay = 7000 + Math.random() * 9000;
    setTimeout(() => {
      const box = $("#meteors");
      const m = document.createElement("div");
      m.className = "meteor";
      m.style.left = (45 + Math.random() * 50) + "%";
      m.style.top = (4 + Math.random() * 26) + "%";
      box.appendChild(m);
      setTimeout(() => m.remove(), 1400);
      scheduleMeteor();
    }, delay);
  }

  /* ================= 牌背 SVG（300×520） ================= */
  let backUid = 0;
  function star8(cx, cy, rLong, rShort, rInner) {
    let pts = "";
    for (let i = 0; i < 16; i++) {
      const ang = (Math.PI / 8) * i - Math.PI / 2;
      const r = i % 4 === 0 ? rLong : (i % 2 === 0 ? rShort : rInner);
      pts += (cx + r * Math.cos(ang)).toFixed(1) + "," + (cy + r * Math.sin(ang)).toFixed(1) + " ";
    }
    return pts.trim();
  }
  function cornerOrnament(x, y, sx, sy, w) {
    return `<g transform="translate(${x} ${y}) scale(${sx} ${sy})" fill="none" stroke="#d9b878" stroke-width="${w}">
      <path d="M0 34 Q0 0 34 0" opacity=".9"/>
      <path d="M7 34 Q7 7 34 7" opacity=".55"/>
      <path d="M0 20 L20 0" opacity=".7"/>
      <path d="M13 13 l5 5 -5 5 -5 -5z" fill="#dcbc7f" stroke="none"/>
      <circle cx="26" cy="26" r="1.8" fill="#dcbc7f" stroke="none"/>
    </g>`;
  }
  function moonPhase(x, y, kind, w) {
    const r = 11;
    let inner = "";
    if (kind === "left-crescent") inner = `<path d="M${x + 4} ${y - r} A${r} ${r} 0 1 0 ${x + 4} ${y + r} A${r * 0.72} ${r} 0 1 1 ${x + 4} ${y - r}z" fill="#dcbc7f"/>`;
    else if (kind === "right-crescent") inner = `<path d="M${x - 4} ${y - r} A${r} ${r} 0 1 1 ${x - 4} ${y + r} A${r * 0.72} ${r} 0 1 0 ${x - 4} ${y - r}z" fill="#dcbc7f"/>`;
    else if (kind === "left-half") inner = `<path d="M${x} ${y - r} A${r} ${r} 0 0 0 ${x} ${y + r}z" fill="#dcbc7f"/>`;
    else if (kind === "right-half") inner = `<path d="M${x} ${y - r} A${r} ${r} 0 0 1 ${x} ${y + r}z" fill="#dcbc7f"/>`;
    else inner = `<circle cx="${x}" cy="${y}" r="${r - 2.5}" fill="#dcbc7f" opacity=".92"/>`;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#d9b878" stroke-width="${w}"/>${inner}`;
  }
  function cardBackSVG(mini) {
    const uid = "cb" + (++backUid);
    const w = mini ? 1.5 : 1;
    let stars = "";
    let seed = 42;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    for (let i = 0; i < 25; i++) {
      const x = (26 + rnd() * 248).toFixed(0), y = (26 + rnd() * 468).toFixed(0);
      const r = (0.8 + rnd() * 1.1).toFixed(1);
      stars += `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffe9bb" opacity="${(0.35 + rnd() * 0.55).toFixed(2)}"/>`;
    }
    return `<svg viewBox="0 0 300 520" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="${uid}bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0a102e"/><stop offset=".55" stop-color="#05081f"/><stop offset="1" stop-color="#02030c"/>
      </linearGradient>
      <radialGradient id="${uid}glow" cx=".5" cy=".41" r=".55">
        <stop offset="0" stop-color="rgba(238,217,164,.20)"/><stop offset="1" stop-color="rgba(238,217,164,0)"/>
      </radialGradient>
    </defs>
    <rect x="0" y="0" width="300" height="520" rx="16" fill="url(#${uid}bg)"/>
    <rect x="0" y="0" width="300" height="520" rx="16" fill="url(#${uid}glow)"/>
    ${stars}
    <rect x="6" y="6" width="288" height="508" rx="13" fill="none" stroke="#f0dcab" stroke-width="${1.4 * w}"/>
    <rect x="13" y="13" width="274" height="494" rx="10" fill="none" stroke="#d9b878" stroke-width="${0.9 * w}"/>
    ${cornerOrnament(20, 20, 1, 1, 1.1 * w)}
    ${cornerOrnament(280, 20, -1, 1, 1.1 * w)}
    ${cornerOrnament(20, 500, 1, -1, 1.1 * w)}
    ${cornerOrnament(280, 500, -1, -1, 1.1 * w)}
    <g fill="none" stroke="#d9b878">
      <circle cx="150" cy="212" r="103" stroke-width="${0.8 * w}" opacity=".55"/>
      <circle cx="150" cy="212" r="92" stroke-width="${0.9 * w}" stroke-dasharray="1.5 5" opacity=".7"/>
      <circle cx="150" cy="212" r="80" stroke-width="${0.7 * w}" opacity=".45"/>
      <path d="M150 104v216M42 212h216" stroke-width="${0.6 * w}" opacity=".35"/>
    </g>
    <polygon points="${star8(150, 82, 13, 9, 3.4)}" fill="none" stroke="#f0dcab" stroke-width="${1 * w}"/>
    <circle cx="150" cy="82" r="2.2" fill="#dcbc7f"/>
    <path d="M172 152 C122 162 94 184 94 212 C94 240 122 262 172 272 C138 254 122 235 122 212 C122 189 138 170 172 152z"
      fill="none" stroke="#f0dcab" stroke-width="${1.7 * w}"/>
    <path d="M166 161 C126 170 103 188 103 212 C103 236 126 254 166 263 C138 248 129 232 129 212 C129 192 138 176 166 161z"
      fill="none" stroke="#d9b878" stroke-width="${0.9 * w}" opacity=".8"/>
    <polygon points="${star8(166, 212, 42, 34, 11)}" fill="none" stroke="#f0dcab" stroke-width="${1.3 * w}"/>
    <g stroke="#d9b878" stroke-width="${0.7 * w}" opacity=".65">
      <path d="M166 176v72M130 212h72M141 187l50 50M191 187l-50 50"/>
    </g>
    <path d="M166 202 l7 10 -7 10 -7 -10z" fill="#dcbc7f"/>
    <g>
      <circle cx="224" cy="144" r="7" fill="none" stroke="#f0dcab" stroke-width="${1.1 * w}"/>
      <ellipse cx="224" cy="144" rx="16" ry="4.6" fill="none" stroke="#d9b878" stroke-width="${0.9 * w}" transform="rotate(-18 224 144)"/>
      <circle cx="228" cy="276" r="4.6" fill="none" stroke="#f0dcab" stroke-width="${1 * w}"/>
      <circle cx="58" cy="176" r="3.6" fill="#dcbc7f" opacity=".9"/>
    </g>
    ${moonPhase(84, 360, "left-crescent", 1 * w)}
    ${moonPhase(117, 360, "left-half", 1 * w)}
    ${moonPhase(150, 360, "full", 1 * w)}
    ${moonPhase(183, 360, "right-half", 1 * w)}
    ${moonPhase(216, 360, "right-crescent", 1 * w)}
    <path d="M28 444 L74 408 L104 430 L138 402 L172 432 L206 410 L238 434 L272 414 L272 444"
      fill="none" stroke="#d9b878" stroke-width="${1.2 * w}" stroke-linejoin="round"/>
    <path d="M28 444 L74 420 L104 438 L138 416 L172 440 L206 422 L238 442 L272 426"
      fill="none" stroke="#d9b878" stroke-width="${0.7 * w}" opacity=".5"/>
    <g fill="none" stroke="#d9b878" stroke-width="${0.9 * w}" opacity=".75">
      <path d="M52 455 q14 -6 28 0 t28 0 t28 0 t28 0 t28 0 t28 0"/>
      <path d="M72 466 q14 -6 28 0 t28 0 t28 0 t28 0 t28 0" opacity=".8"/>
      <path d="M94 477 q14 -6 28 0 t28 0 t28 0 t28 0" opacity=".6"/>
      <path d="M116 487 q14 -6 28 0 t28 0 t28 0" opacity=".45"/>
    </g>
    <path d="M150 494 l6 7 -6 7 -6 -7z" fill="#dcbc7f"/>
  </svg>`;
  }
  function cardBackHTML(mini) {
    return `<span class="cardback" aria-hidden="true"><img src="assets/cards/card-back.jpg" alt="" draggable="false"></span>`;
  }

  /* ================= 牌面（含占位兜底，绝不空白） ================= */
  function faceHTML(card, reversed) {
    return `<span class="face-wrap${reversed ? " reversed" : ""}">
      <img src="assets/cards/${card.id}.jpg" alt="${card.name}" loading="lazy"
        onerror="if(!this.dataset.retry){this.dataset.retry=1;var s=this.src;this.src='';setTimeout(function(){this.src=s}.bind(this),600)}else{this.style.display='none';this.nextElementSibling.hidden=false}">
      <span class="face-fallback" hidden>
        <svg class="fb-moon" viewBox="0 0 48 48"><path d="M31 5a19 19 0 1 0 12 31A15.5 15.5 0 0 1 31 5z" fill="none" stroke="#eed9a4" stroke-width="1.8"/><path d="M35 13l1.7 4.2L41 19l-4.3 1.7L35 25l-1.7-4.3L29 19l4.3-1.8z" fill="#eed9a4"/></svg>
        <span class="fb-name">${card.name}</span>
        <span class="fb-orient">${reversed ? "逆位" : "正位"}</span>
      </span>
    </span>`;
  }

  /* ================= 星尘与涟漪 ================= */
  function stardust(x, y, n) {
    for (let i = 0; i < (n || 20); i++) {
      const s = document.createElement("span");
      s.className = "stardust";
      s.textContent = Math.random() < 0.4 ? "✦" : "·";
      const ang = Math.random() * Math.PI * 2;
      const dist = 46 + Math.random() * 96;
      s.style.left = x + "px"; s.style.top = y + "px";
      s.style.fontSize = (8 + Math.random() * 12) + "px";
      s.style.setProperty("--dx", Math.cos(ang) * dist + "px");
      s.style.setProperty("--dy", Math.sin(ang) * dist - 26 + "px");
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 950);
    }
  }
  function dustAt(el, n) {
    const r = el.getBoundingClientRect();
    stardust(r.left + r.width / 2, r.top + r.height / 2, n);
  }
  document.addEventListener("pointerdown", (e) => {
    const btn = e.target.closest(".btn,.mode-card,.chip,.example,.entry,.round-btn,.back-btn");
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const rip = document.createElement("span");
    rip.className = "ripple";
    const size = Math.max(r.width, r.height) * 1.6;
    rip.style.width = rip.style.height = size + "px";
    rip.style.left = (e.clientX - r.left) + "px";
    rip.style.top = (e.clientY - r.top) + "px";
    if (getComputedStyle(btn).position === "static") btn.style.position = "relative";
    btn.style.overflow = "hidden";
    btn.appendChild(rip);
    setTimeout(() => rip.remove(), 700);
  });

  /* ================= 页面切换 ================= */
  function show(view) {
    $$(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + view));
    window.scrollTo(0, 0);
  }
  document.addEventListener("click", (e) => {
    const go = e.target.closest("[data-go]");
    if (go) { show(go.dataset.go); if (go.dataset.go === "history") renderHistory(); return; }
    const closer = e.target.closest("[data-close]");
    if (closer) { document.getElementById(closer.dataset.close).hidden = true; return; }
    const modeBtn = e.target.closest("[data-mode]");
    if (modeBtn) startMode(modeBtn.dataset.mode);
  });
  $$(".modal-mask").forEach(mask => {
    mask.addEventListener("click", (e) => { if (e.target === mask) mask.hidden = true; });
  });

  let toastTimer = null;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2400);
  }

  /* ================= 日期与今日牌 ================= */
  function todayKey(d) {
    d = d || new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function dateCN(d) {
    d = d || new Date();
    return (d.getMonth() + 1) + "月" + d.getDate() + "日 · " + WEEK_CN[d.getDay()];
  }
  function seededRand(seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h = Math.imul(h ^ (h >>> 15), 2246822519);
      h ^= h >>> 13;
      return ((h >>> 0) % 100000) / 100000;
    };
  }
  function dailyPick() {
    const rnd = seededRand("yueliang-" + todayKey());
    const card = CARDS[Math.floor(rnd() * CARDS.length)];
    const reversed = rnd() < 0.3;
    return { card, reversed, pos: "今日指引" };
  }
  function drawRandom(n) {
    const pool = CARDS.slice();
    const out = [];
    for (let i = 0; i < n; i++) {
      const idx = Math.floor(Math.random() * pool.length);
      out.push({ card: pool.splice(idx, 1)[0], reversed: Math.random() < 0.3, pos: "" });
    }
    return out;
  }

  /* ================= 历史记录 ================= */
  const HKEY = "yueliang-history-v1";
  function loadHistory() {
    try { return JSON.parse(localStorage.getItem(HKEY)) || []; } catch (e) { return []; }
  }
  function saveHistory(type, picks, question) {
    const list = loadHistory();
    list.unshift({
      t: Date.now(), type, question: question || "",
      cards: picks.map(p => ({ name: p.card.name, reversed: p.reversed, pos: p.pos || "" }))
    });
    try { localStorage.setItem(HKEY, JSON.stringify(list.slice(0, 100))); } catch (e) {}
  }
  function renderHistory() {
    const list = loadHistory();
    const box = $("#history-list");
    if (!list.length) {
      box.innerHTML = `<div class="history-empty">
        <svg viewBox="0 0 48 48"><path d="M31 5a19 19 0 1 0 12 31A15.5 15.5 0 0 1 31 5z" fill="none" stroke="#eed9a4" stroke-width="1.8"/><path d="M35 13l1.7 4.2L41 19l-4.3 1.7L35 25l-1.7-4.3L29 19l4.3-1.8z" fill="#eed9a4"/></svg>
        <div>还没有抽牌记录。<br>今晚抽一张，月亮会替你记着。</div></div>`;
      return;
    }
    const typeName = { daily: "今日一牌", spread: "三张牌阵", ask: "带着问题抽" };
    box.innerHTML = list.map(h => {
      const d = new Date(h.t);
      const time = d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日 " +
        String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
      const cards = h.cards.map(c => (c.pos ? c.pos + " · " : "") + c.name + (c.reversed ? "（逆位）" : "（正位）")).join("　");
      return `<div class="history-item">
        <div class="history-time">${time} · ${typeName[h.type] || ""}</div>
        ${h.question ? `<div class="history-q">「${escapeHTML(h.question)}」</div>` : ""}
        <div class="history-cards">${cards}</div>
      </div>`;
    }).join("");
  }
  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  /* ================= 模式与提问页 ================= */
  const CATEGORIES = ["感情", "事业", "情绪", "其他"];
  const PLACEHOLDERS = {
    "感情": "比如：他最近对我忽冷忽热，我该主动找他聊聊吗？",
    "事业": "比如：现在的工作越做越没劲，我该不该换个方向？",
    "情绪": "比如：最近总是莫名低落，我该怎么把自己哄好一点？",
    "其他": "比如：这件事我纠结很久了，到底该怎么选？"
  };
  const EXAMPLES = {
    "感情": ["他对我到底是什么感觉？", "这段关系，我还要不要继续等下去？", "我该主动找他把话说开吗？"],
    "事业": ["现在这份工作，还值得我坚持吗？", "我想转行做自己喜欢的事，时机对吗？", "最近项目总卡住，问题出在哪里？"],
    "情绪": ["我最近为什么总是提不起劲？", "夜里总睡不着，心里到底在怕什么？", "我该怎么放下那件一直介意的事？"],
    "其他": ["两个选择摆在面前，我该选哪一个？", "这件事拖了很久，现在动手还来得及吗？", "我接下来最该把力气放在哪里？"]
  };
  const SPREADS = {
    time: { label: "过去 · 现在 · 未来", positions: ["过去的回声", "此刻的你", "正在靠近的"] },
    knot: { label: "现状 · 卡点 · 转机", positions: ["现状", "卡点", "转机"] }
  };

  function startMode(mode) {
    state.mode = mode;
    state.question = "";
    state.picks = [];
    if (mode === "daily") { setupDaily(); show("draw"); }
    else { setupAsk(); show("ask"); }
  }

  function setupAsk() {
    const isSpread = state.mode === "spread";
    $("#ask-title").textContent = isSpread ? "三张牌，看一条小路" : "把问题写给月亮";
    $("#ask-sub").textContent = isSpread
      ? "选一种牌阵，再把心里的问题写下来（也可以不写）。"
      : "写得越具体，牌的回应越贴近你。";
    $("#ask-en").textContent = isSpread ? "THREE CARDS, ONE PATH" : "WRITE TO THE MOON";
    $("#ask-examples").hidden = isSpread;
    const chipsBox = $("#ask-chips");
    if (isSpread) {
      chipsBox.innerHTML = Object.keys(SPREADS).map(k =>
        `<button class="chip${state.spreadType === k ? " selected" : ""}" data-spread="${k}">${SPREADS[k].label}</button>`).join("");
    } else {
      chipsBox.innerHTML = CATEGORIES.map(c =>
        `<button class="chip${state.category === c ? " selected" : ""}" data-cat="${c}">${c}</button>`).join("");
    }
    const ta = $("#ask-text");
    ta.value = "";
    ta.placeholder = isSpread ? "比如：我和他的关系，接下来会怎么走？" : PLACEHOLDERS[state.category];
    updateCount();
    renderExamples();
  }
  function renderExamples() {
    if (state.mode === "spread") return;
    $("#example-list").innerHTML = EXAMPLES[state.category]
      .map(t => `<button class="example">「${t}」</button>`).join("");
    $$("#example-list .example").forEach((btn, i) => {
      btn.addEventListener("click", () => {
        $("#ask-text").value = EXAMPLES[state.category][i];
        updateCount();
        $("#ask-text").focus();
      });
    });
  }
  function updateCount() {
    $("#ask-count").textContent = $("#ask-text").value.length + " / 120";
  }
  $("#ask-text").addEventListener("input", updateCount);
  $("#ask-chips").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    $$("#ask-chips .chip").forEach(c => c.classList.toggle("selected", c === chip));
    if (chip.dataset.cat) {
      state.category = chip.dataset.cat;
      $("#ask-text").placeholder = PLACEHOLDERS[state.category];
      renderExamples();
    }
    if (chip.dataset.spread) state.spreadType = chip.dataset.spread;
  });
  $("#btn-shuffle").addEventListener("click", () => {
    state.question = $("#ask-text").value.trim();
    setupFan();
    show("draw");
  });
  $("#btn-silent").addEventListener("click", () => {
    state.question = "";
    setupFan();
    show("draw");
  });

  /* ================= 今日一牌 ================= */
  function setupDaily() {
    state.dailyRevealed = false;
    const pick = dailyPick();
    state.picks = [pick];
    $("#draw-title").textContent = "今日的牌，已为你留好";
    $("#draw-sub").textContent = dateCN();
    $("#draw-area").innerHTML = `
      <button class="daily-card" id="daily-card" aria-label="轻点牌面，翻开今天的信">${cardBackHTML(false)}</button>
      <p class="draw-caption" id="daily-caption">${pick.card.name} · ${pick.reversed ? "逆位" : "正位"}</p>`;
    $("#draw-hint").textContent = "轻点牌面，翻开今天的信。";
    $("#draw-actions").innerHTML = "";
    attachTilt($("#daily-card"));
    $("#daily-card").addEventListener("click", function () {
      if (state.dailyRevealed) return;
      state.dailyRevealed = true;
      this.innerHTML = faceHTML(pick.card, pick.reversed);
      this.classList.add("revealed");
      setTimeout(() => dustAt(this, 20), 380);
      setTimeout(() => $("#daily-caption").classList.add("show"), 420);
      $("#draw-hint").textContent = "同一天里，月亮只写一封信。明天再来，会有新的。";
      $("#draw-actions").innerHTML = `<button class="btn btn-gold btn-draw" id="btn-open-letter">拆开这封信 ✦ →</button>`;
      $("#btn-open-letter").addEventListener("click", () => openLetter());
      saveHistory("daily", state.picks, "");
    });
  }

  /* ================= 扇面选牌（三张 / 问题） ================= */
  function setupFan() {
    const isSpread = state.mode === "spread";
    const need = isSpread ? 3 : 1;
    const positions = isSpread ? SPREADS[state.spreadType].positions : ["回应你的牌"];
    const deck = drawRandom(need);
    deck.forEach((p, i) => { p.pos = positions[i]; });
    state.picks = [];
    let chosen = 0;
    let flipping = false;

    $("#draw-title").textContent = isSpread ? "依次选出 3 张牌" : "静下心，凭直觉选一张";
    $("#draw-sub").innerHTML = state.question
      ? `心里默念：「${escapeHTML(state.question)}」`
      : "深呼吸，把问题放在心里。";
    $("#draw-actions").innerHTML = "";

    const slotsHTML = positions.map((pos, i) => `
      <div class="slot">
        <div class="slot-box empty" id="slot-${i}">
          <svg viewBox="0 0 48 48"><path d="M31 5a19 19 0 1 0 12 31A15.5 15.5 0 0 1 31 5z" fill="none" stroke="#d9b878" stroke-width="1.8"/><path d="M35 13l1.7 4.2L41 19l-4.3 1.7L35 25l-1.7-4.3L29 19l4.3-1.8z" fill="#d9b878"/></svg>
        </div>
        <div class="slot-pos">${pos}</div>
        <div class="slot-name" id="slot-name-${i}"></div>
      </div>`).join("");

    let fanHTML = "";
    for (let i = 0; i < 13; i++) {
      const angle = -46 + (92 / 12) * i;
      const off = Math.abs(angle) * 0.32;
      fanHTML += `<button class="fan-card" data-i="${i}" aria-label="选这张牌"
        style="--a:${angle.toFixed(1)}deg;--off:${off.toFixed(1)}px;z-index:${i + 1};
        transform:rotate(${angle.toFixed(1)}deg) translateY(${off.toFixed(1)}px);
        animation-delay:${120 + i * 46}ms">${cardBackHTML(true)}</button>`;
    }
    $("#draw-area").innerHTML = `<div class="slots">${slotsHTML}</div><div class="fan" id="fan">${fanHTML}</div>`;
    updateFanHint();

    function updateFanHint() {
      const left = need - chosen;
      $("#draw-hint").textContent = flipping
        ? "牌已经选好了，正在为你翻开…"
        : `还差 ${left} 张，第一眼停留的那张，就是它。`;
    }

    $$("#fan .fan-card").forEach(el => {
      el.addEventListener("click", () => {
        if (flipping || chosen >= need || el.classList.contains("picked")) return;
        const pick = deck[chosen];
        state.picks.push(pick);
        el.classList.add("picked");
        const slot = $("#slot-" + chosen);
        chosen++;
        setTimeout(() => {
          slot.classList.remove("empty");
          slot.classList.add("landed");
          slot.innerHTML = cardBackHTML(true);
        }, 300);
        updateFanHint();
        if (chosen >= need) {
          flipping = true;
          updateFanHint();
          $$("#fan .fan-card:not(.picked)").forEach(c => c.classList.add("gone"));
          setTimeout(flipAll, 520);
        }
      });
    });

    function flipAll() {
      state.picks.forEach((pick, i) => {
        setTimeout(() => {
          const slot = $("#slot-" + i);
          slot.innerHTML = faceHTML(pick.card, pick.reversed);
          slot.classList.remove("landed");
          slot.classList.add("flipping");
          dustAt(slot, 16);
          $("#slot-name-" + i).textContent = pick.card.name + (pick.reversed ? " · 逆位" : " · 正位");
          if (i === state.picks.length - 1) {
            $("#draw-hint").textContent = "牌面已经翻开，信也写好了。";
            $("#draw-actions").innerHTML = `<button class="btn btn-gold btn-draw" id="btn-open-letter">拆开这封信 ✦ →</button>`;
            $("#btn-open-letter").addEventListener("click", () => openLetter());
            saveHistory(state.mode, state.picks, state.question);
          }
        }, i * 640);
      });
    }
  }

  /* ================= 信（结果页） ================= */
  function readingText(pick) {
    return pick.reversed ? pick.card.rev : pick.card.up;
  }
  function letterParagraphs() {
    const picks = state.picks;
    if (picks.length === 1) {
      const p = picks[0];
      const kw = p.card.keywords.join("、");
      const first = state.mode === "daily"
        ? `今天陪你的，是「${p.card.name}」${p.reversed ? "（逆位）" : "（正位）"}，它带着${kw}的气息来到你身边。${readingText(p)}`
        : `回应你的，是「${p.card.name}」${p.reversed ? "（逆位）" : "（正位）"}，它带着${kw}的气息。${readingText(p)}`;
      const second = `月亮想轻轻提醒你：${p.card.advice}不用一下子做到满分，先对自己温柔一点，答案会在行动里慢慢清楚起来。`;
      return [first, second];
    }
    const [a, b, c] = picks;
    const first = `先看「${a.pos}」——「${a.card.name}」${a.reversed ? "（逆位）" : "（正位）"}。${readingText(a)}`;
    const second = `再看「${b.pos}」——「${b.card.name}」${b.reversed ? "（逆位）" : "（正位）"}。${readingText(b)}而「${c.pos}」的「${c.card.name}」${c.reversed ? "（逆位）" : "（正位）"}说：${readingText(c)}`;
    const third = `把三张连起来看，这条小路并不难走：${b.card.advice}一步一步来，月亮会在路上陪着你。`;
    return [first, second, third];
  }
  function warmClosing() {
    const p = state.picks[state.picks.length - 1];
    return `今晚先把心放回身体里，好好睡一觉。${p.card.advice}剩下的，交给明天的你和明天的月亮。`;
  }
  function letterPlainText() {
    const lines = ["亲爱的你："];
    if (state.question) lines.push(`你写给月亮的话：「${state.question}」`);
    state.picks.forEach(p => lines.push(`${p.pos} · ${p.card.name}（${p.reversed ? "逆位" : "正位"}）`));
    lines.push(...letterParagraphs());
    lines.push(warmClosing());
    lines.push("—— 月亮与潜意识 · " + dateCN());
    return lines.join("\n\n");
  }

  function openLetter() {
    const isDaily = state.mode === "daily";
    $("#letter-eyebrow").textContent = isDaily ? "— 今日的回信 —" : "— 月亮的回信 —";
    const multi = state.picks.length > 1;
    const cardsHTML = state.picks.map(p => `
      <div class="letter-card">
        <div class="lc-img${p.reversed ? " reversed" : ""}">
          <img src="assets/cards/${p.card.id}.jpg" alt="${p.card.name}"
            onerror="if(!this.dataset.retry){this.dataset.retry=1;var s=this.src;this.src='';setTimeout(function(){this.src=s}.bind(this),600)}else{this.style.display='none'}">
        </div>
        <div class="lc-pos">${p.pos}</div>
        <div class="lc-name">${p.card.name}</div>
        <div class="lc-orient">${p.reversed ? "逆 位" : "正 位"}</div>
      </div>`).join("");
    const questionLine = state.question
      ? `你写给月亮的话：「${escapeHTML(state.question)}」`
      : (isDaily ? `这是 ${dateCN()}，月亮为你留的一封信。` : "你把问题放在了心里，月亮都听见了。");
    $("#letter").innerHTML = `
      <div class="wax-seal"><svg viewBox="0 0 48 48"><path d="M31 5a19 19 0 1 0 12 31A15.5 15.5 0 0 1 31 5z" fill="#fdf6dd"/><path d="M35 13l1.7 4.2L41 19l-4.3 1.7L35 25l-1.7-4.3L29 19l4.3-1.8z" fill="#fdf6dd"/></svg></div>
      <div class="letter-dear">亲爱的你：</div>
      <p class="letter-question">${questionLine}</p>
      <div class="letter-cards${multi ? " multi" : ""}">${cardsHTML}</div>
      <div class="letter-body">${letterParagraphs().map(t => `<p>${escapeHTML(t)}</p>`).join("")}</div>
      <div class="letter-warm">${escapeHTML(warmClosing())}</div>
      <div class="letter-divider">愿你在牌里，看见自己心里已有的答案。</div>
      <div class="letter-sign">
        <div class="sign-name">月亮与潜意识</div>
        <div class="sign-date">${dateCN()}</div>
      </div>`;
    show("result");
    state.shareDataUrl = null;
    state.shareKey = state.mode + "|" + state.picks.map(p => p.card.id + (p.reversed ? "r" : "u")).join(",") + "|" + state.question;
    preGenerateShare();
    maybeShowInstallToast();
  }

  $("#btn-again").addEventListener("click", () => startMode(state.mode));
  $("#btn-copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(letterPlainText());
      toast("文案已复制，去分享给想分享的人吧");
    } catch (e) {
      toast("复制没成功，长按文字也可以复制");
    }
  });

  /* ================= 分享图 Canvas 1080×1440 ================= */
  function loadImg(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }
  function wrapText(ctx, text, maxWidth, maxLines) {
    const lines = [];
    let line = "";
    for (const ch of text) {
      if (ctx.measureText(line + ch).width > maxWidth && line) {
        lines.push(line); line = ch;
        if (lines.length >= maxLines) break;
      } else line += ch;
    }
    if (line && lines.length < maxLines) lines.push(line);
    if (lines.length === maxLines && line && lines[maxLines - 1] !== line) {
      lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + "…";
    }
    return lines;
  }
  function drawSpark(ctx, x, y, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI / 4) * i - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.28;
      const px = x + rad * Math.cos(ang), py = y + rad * Math.sin(ang);
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  async function makeShareImage() {
    const W = 1080, H = 1440;
    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d");
    const SERIF = '"Noto Serif SC","Songti SC","STSong","SimSun",serif';

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#16205c"); bg.addColorStop(0.55, "#0b1236"); bg.addColorStop(1, "#04061a");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    [[880, 120, 420, "rgba(96,80,200,.40)"], [120, 420, 380, "rgba(52,76,190,.38)"],
     [940, 1080, 400, "rgba(120,84,200,.30)"], [140, 1300, 380, "rgba(64,60,180,.36)"]].forEach(([x, y, r, c]) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, c); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    });
    let seed = 7;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    for (let i = 0; i < 320; i++) {
      ctx.globalAlpha = 0.25 + rnd() * 0.7;
      ctx.fillStyle = rnd() < 0.22 ? "#ffe9bb" : "#ffffff";
      ctx.beginPath();
      ctx.arc(rnd() * W, rnd() * H, 0.8 + rnd() * 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 22; i++) {
      drawSpark(ctx, 60 + rnd() * (W - 120), 50 + rnd() * (H - 100), 6 + rnd() * 9, "rgba(255,233,187,.9)");
    }
    // 双金框 + 角饰
    ctx.strokeStyle = "rgba(238,217,164,.85)"; ctx.lineWidth = 2;
    ctx.strokeRect(34, 34, W - 68, H - 68);
    ctx.strokeStyle = "rgba(217,178,106,.45)"; ctx.lineWidth = 1.2;
    ctx.strokeRect(48, 48, W - 96, H - 96);
    [[34, 34, 1, 1], [W - 34, 34, -1, 1], [34, H - 34, 1, -1], [W - 34, H - 34, -1, -1]].forEach(([x, y, sx, sy]) => {
      ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
      ctx.strokeStyle = "#d9b878"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, 44); ctx.quadraticCurveTo(0, 0, 44, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, 44); ctx.quadraticCurveTo(10, 10, 44, 10); ctx.stroke();
      ctx.fillStyle = "#dcbc7f";
      ctx.save(); ctx.translate(17, 17); ctx.rotate(Math.PI / 4); ctx.fillRect(-5, -5, 10, 10); ctx.restore();
      ctx.restore();
    });
    // 弯月
    const moonGlow = ctx.createRadialGradient(540, 138, 0, 540, 138, 130);
    moonGlow.addColorStop(0, "rgba(238,217,164,.45)"); moonGlow.addColorStop(1, "rgba(238,217,164,0)");
    ctx.fillStyle = moonGlow; ctx.fillRect(410, 8, 260, 260);
    const moonGrad = ctx.createLinearGradient(478, 76, 602, 200);
    moonGrad.addColorStop(0, "#fdf3d0"); moonGrad.addColorStop(0.5, "#eed9a4"); moonGrad.addColorStop(1, "#b98c44");
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(540, 138, 62, Math.PI * 0.32, Math.PI * 1.68, false);
    ctx.arc(572, 138, 50, Math.PI * 1.62, Math.PI * 0.38, true);
    ctx.closePath(); ctx.fill();
    drawSpark(ctx, 592, 108, 17, "#eed9a4");
    // 标题
    ctx.textAlign = "center";
    ctx.fillStyle = "#f6f1e3";
    ctx.font = "500 56px " + SERIF;
    ctx.fillText("月 亮 来 信", 540, 272);
    ctx.fillStyle = "#d9b26a";
    ctx.font = "300 23px " + SERIF;
    ctx.fillText("M O O N   L E T T E R", 540, 316);
    // 分隔
    const lineGrad = ctx.createLinearGradient(340, 0, 740, 0);
    lineGrad.addColorStop(0, "rgba(217,178,106,0)");
    lineGrad.addColorStop(0.5, "rgba(217,178,106,.9)");
    lineGrad.addColorStop(1, "rgba(217,178,106,0)");
    ctx.fillStyle = lineGrad; ctx.fillRect(340, 351, 400, 1.6);
    drawSpark(ctx, 540, 352, 10, "#eed9a4");
    // 副题
    const subtitle = state.question
      ? "「" + state.question + "」"
      : (state.mode === "daily" ? dateCN() + " · 今日指引" : "深夜里，月亮为你拆的信");
    ctx.fillStyle = "#cfc8f2";
    ctx.font = "300 34px " + SERIF;
    const subLines = wrapText(ctx, subtitle, 860, 2);
    subLines.forEach((ln, i) => ctx.fillText(ln, 540, 404 + i * 50));
    const cardsTop = 404 + subLines.length * 50 + 34;
    // 牌面
    const picks = state.picks;
    const cardW = picks.length > 1 ? 240 : 304;
    const cardH = cardW * 520 / 300;
    const gap = 36;
    const totalW = cardW * picks.length + gap * (picks.length - 1);
    const startX = (W - totalW) / 2;
    // 星盘环 + 光晕
    ctx.save();
    ctx.strokeStyle = "rgba(217,178,106,.30)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(540, cardsTop + cardH / 2, cardH * 0.62, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([2, 9]);
    ctx.strokeStyle = "rgba(207,200,242,.32)";
    ctx.beginPath(); ctx.arc(540, cardsTop + cardH / 2, cardH * 0.72, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    const halo = ctx.createRadialGradient(540, cardsTop + cardH / 2, 0, 540, cardsTop + cardH / 2, cardH * 0.75);
    halo.addColorStop(0, "rgba(238,217,164,.30)"); halo.addColorStop(1, "rgba(238,217,164,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(540 - cardH * 0.75, cardsTop - cardH * 0.25, cardH * 1.5, cardH * 1.5);

    for (let i = 0; i < picks.length; i++) {
      const p = picks[i];
      const x = startX + i * (cardW + gap);
      const y = cardsTop;
      const img = await loadImg("assets/cards/" + p.card.id + ".jpg");
      ctx.save();
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, cardW, cardH, 18); else ctx.rect(x, y, cardW, cardH);
      ctx.clip();
      if (img) {
        if (p.reversed) {
          ctx.translate(x + cardW / 2, y + cardH / 2);
          ctx.rotate(Math.PI);
          ctx.drawImage(img, -cardW / 2, -cardH / 2, cardW, cardH);
        } else {
          ctx.drawImage(img, x, y, cardW, cardH);
        }
      } else {
        ctx.fillStyle = "#141b42"; ctx.fillRect(x, y, cardW, cardH);
        ctx.fillStyle = "#eed9a4"; ctx.font = "500 40px " + SERIF;
        ctx.fillText(p.card.name, x + cardW / 2, y + cardH / 2);
      }
      ctx.restore();
      ctx.strokeStyle = "rgba(238,217,164,.8)"; ctx.lineWidth = 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, cardW, cardH, 18); else ctx.rect(x, y, cardW, cardH);
      ctx.stroke();
      ctx.fillStyle = "#f6f1e3";
      ctx.font = "500 40px " + SERIF;
      ctx.fillText(p.card.name, x + cardW / 2, y + cardH + 50);
      ctx.fillStyle = "#d9b26a";
      ctx.font = "300 30px " + SERIF;
      ctx.fillText(p.pos + " · " + (p.reversed ? "逆位" : "正位"), x + cardW / 2, y + cardH + 90);
    }
    // 摘句
    const excerpt = picks.length === 1
      ? readingText(picks[0])
      : picks.map(p => p.pos + "「" + p.card.name + "」").join("，") + "。" + picks[1].card.advice;
    ctx.fillStyle = "#e9e4f5";
    ctx.font = "300 36px " + SERIF;
    const exLines = wrapText(ctx, excerpt, 880, 4);
    const exTop = cardsTop + cardH + 90 + 58;
    exLines.forEach((ln, i) => ctx.fillText(ln, 540, exTop + i * 60));
    // 页脚
    ctx.fillStyle = lineGrad; ctx.fillRect(340, H - 150, 400, 1.4);
    ctx.fillStyle = "#eed9a4";
    ctx.font = "300 32px " + SERIF;
    ctx.fillText("月亮与潜意识 · 深夜塔罗", 540, H - 104);

    return canvas.toDataURL("image/png");
  }
  async function preGenerateShare() {
    const key = state.shareKey;
    try {
      const url = await makeShareImage();
      if (state.shareKey === key) state.shareDataUrl = url;
    } catch (e) { /* 生成失败时打开弹窗再重试 */ }
  }
  $("#btn-share").addEventListener("click", async () => {
    const modal = $("#share-modal");
    const img = $("#share-img");
    const loading = $("#share-loading");
    const badge = $("#save-badge");
    modal.hidden = false;
    if (state.shareDataUrl) {
      img.src = state.shareDataUrl;
      $("#share-download").href = state.shareDataUrl;
      img.hidden = false; badge.hidden = false; loading.hidden = true;
      return;
    }
    img.hidden = true; badge.hidden = true; loading.hidden = false;
    try {
      const url = await makeShareImage();
      state.shareDataUrl = url;
      img.src = url;
      $("#share-download").href = url;
      img.hidden = false; badge.hidden = false; loading.hidden = true;
    } catch (e) {
      loading.innerHTML = "<span>装裱没成功，关掉再试一次</span>";
    }
  });

  /* ================= 安装引导（PWA） ================= */
  let deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
  });
  window.addEventListener("appinstalled", () => {
    try { localStorage.setItem("yueliang-installed", "1"); } catch (e) {}
    $("#install-toast").hidden = true;
    toast("装好了，以后在桌面就能打开月亮来信");
  });
  function isStandalone() {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  }
  function platform() {
    const ua = navigator.userAgent;
    if (/MicroMessenger/i.test(ua)) return "wechat";
    if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ios";
    return "other";
  }
  function installGuideHTML() {
    const p = platform();
    if (p === "wechat") {
      return `<p class="warn">你现在是在微信里打开的，微信里没法把应用装到桌面。</p>
        <ol><li>点右上角「···」</li><li>选「在浏览器打开」（苹果选 Safari，安卓选自带浏览器）</li><li>在浏览器里打开后，再点「装到桌面」按提示操作</li></ol>`;
    }
    if (p === "ios") {
      return `<ol><li>确认你用的是 Safari 浏览器打开这个页面</li>
        <li>点屏幕下方的分享按钮（方框带向上箭头）</li>
        <li>往下滑，选「添加到主屏幕」</li>
        <li>点右上角「添加」，桌面上就会出现月亮来信的图标</li></ol>
        <p>装好后打开就是全屏的样子，没网也能抽牌。</p>`;
    }
    return `<ol><li>点浏览器右上角菜单（三个点）</li>
      <li>选「安装应用」或「添加到主屏幕」</li>
      <li>确认后，桌面上就会出现月亮来信的图标</li></ol>
      <p>装好后打开就是全屏的样子，没网也能抽牌。</p>`;
  }
  async function promptInstall() {
    if (isStandalone()) { toast("已经装在桌面啦"); return; }
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice.catch(() => null);
      if (choice && choice.outcome === "accepted") {
        try { localStorage.setItem("yueliang-installed", "1"); } catch (e) {}
      }
      deferredPrompt = null;
      return;
    }
    $("#install-guide").innerHTML = installGuideHTML();
    $("#install-modal").hidden = false;
  }
  function maybeShowInstallToast() {
    if (isStandalone()) return;
    try {
      if (localStorage.getItem("yueliang-installed")) return;
      const dismissed = Number(localStorage.getItem("yueliang-install-dismissed") || 0);
      if (Date.now() - dismissed < 3 * 24 * 3600 * 1000) return;
    } catch (e) {}
    setTimeout(() => { $("#install-toast").hidden = false; }, 1600);
  }
  $("#btn-install-home").addEventListener("click", promptInstall);
  $("#btn-install-toast").addEventListener("click", () => {
    $("#install-toast").hidden = true;
    promptInstall();
  });
  $("#btn-toast-close").addEventListener("click", () => {
    $("#install-toast").hidden = true;
    try { localStorage.setItem("yueliang-install-dismissed", String(Date.now())); } catch (e) {}
  });


  /* ================= 牌面 3D 倾斜（跟随手指/鼠标） ================= */
  function attachTilt(el) {
    if (!el || el._tilt) return; el._tilt = true;
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var raf = 0, lastE = null;
    el.addEventListener("pointermove", function (e) {
      lastE = e;
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = 0; var e = lastE; if (!e) return;
      var r = el.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.classList.add("tilting");
      el.style.transform = "perspective(900px) rotateY(" + ((px - .5) * 16).toFixed(2) + "deg) rotateX(" + ((.5 - py) * 13).toFixed(2) + "deg) translateY(-4px) scale(1.02)";
      el.style.setProperty("--mx", (px * 100) + "%");
      el.style.setProperty("--my", (py * 100) + "%");
      });
    });
    function reset() { el.classList.remove("tilting"); el.style.transform = ""; }
    el.addEventListener("pointerleave", reset);
    el.addEventListener("pointerup", reset);
    el.addEventListener("pointercancel", reset);
  }

  /* ================= 首页与初始化 ================= */
  $("#btn-about").addEventListener("click", () => { $("#about-modal").hidden = false; });
  $("#btn-home-daily").addEventListener("click", () => startMode("daily"));
  $("#btn-start").addEventListener("click", () => show("modes"));
  $("#home-big-card").innerHTML = cardBackHTML(false);
  attachTilt($("#home-big-card"));
  $("#home-big-card").addEventListener("click", function () {
    dustAt(this, 24);
    setTimeout(() => startMode("daily"), 320);
  });
  $("#btn-clear-history").addEventListener("click", () => {
    try { localStorage.removeItem(HKEY); } catch (e) {}
    renderHistory();
    toast("往日的信已经收好了");
  });

  document.addEventListener("visibilitychange", function () {
    document.body.classList.toggle("paused", document.hidden);
  });
  (function init() {
    buildSky();
    const now = new Date();
    $("#home-date").textContent = dateCN(now);
    $("#home-date-en").textContent = WEEK_EN[now.getDay()] + " · " + MONTH_EN[now.getMonth()] + " " + now.getDate();
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("sw.js").catch(() => {});
      });
    }
  })();
})();
