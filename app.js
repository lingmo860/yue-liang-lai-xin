/* 月亮来信 PWA · 应用逻辑（纯前端，数据存 localStorage） */
(function () {
  "use strict";
  const CARDS = window.TAROT_CARDS || [];
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- 牌背 SVG：双金边角花、弯月抱八角星、星轨、五月相、山峦湖面 ---------- */
  function cardBackSVG() {
    const phases = [-52, -26, 0, 26, 52].map((x, i) => {
      const fills = ["none", "url(#halfL)", "full", "url(#halfR)", "none"];
      const cx = 100 + x;
      if (fills[i] === "full") return `<circle cx="${cx}" cy="34" r="7" fill="#e8c97a"/>`;
      if (fills[i] === "none") return `<circle cx="${cx}" cy="34" r="7" fill="none" stroke="#e8c97a" stroke-width="1.2"/>`;
      const dir = i === 1 ? 1 : -1;
      return `<circle cx="${cx}" cy="34" r="7" fill="none" stroke="#e8c97a" stroke-width="1.2"/><path d="M${cx} 27 a7 7 0 0 ${dir > 0 ? 1 : 0} 0 14 z" fill="#e8c97a"/>`;
    }).join("");
    const corner = (x, y, sx, sy) =>
      `<g transform="translate(${x} ${y}) scale(${sx} ${sy})" fill="none" stroke="#e8c97a" stroke-width="1.4">
         <path d="M0 26 Q0 0 26 0"/><path d="M0 36 Q0 6 36 6" opacity=".55"/>
         <circle cx="10" cy="10" r="2.4" fill="#e8c97a" stroke="none"/>
         <path d="M20 4 l1.6 3.6 L25 9 l-3.4 1.4 L20 14 l-1.6-3.6 L15 9 l3.4-1.4z" fill="#e8c97a" stroke="none"/>
       </g>`;
    return `<svg viewBox="0 0 200 336" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="backBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#1a2764"/><stop offset=".55" stop-color="#101a45"/><stop offset="1" stop-color="#0a0f2a"/>
        </linearGradient>
        <radialGradient id="backGlow" cx=".5" cy=".42" r=".55">
          <stop offset="0" stop-color="#e8c97a" stop-opacity=".28"/><stop offset="1" stop-color="#e8c97a" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="200" height="336" fill="url(#backBg)"/>
      <rect width="200" height="336" fill="url(#backGlow)"/>
      <g fill="#fff">
        <circle cx="34" cy="70" r="1.5"/><circle cx="166" cy="58" r="1.2"/><circle cx="150" cy="110" r="1.6"/>
        <circle cx="48" cy="128" r="1.1"/><circle cx="172" cy="196" r="1.4"/><circle cx="28" cy="212" r="1.2"/>
        <circle cx="62" cy="52" r="1"/><circle cx="138" cy="240" r="1.1"/>
      </g>
      <rect x="7" y="7" width="186" height="322" rx="12" fill="none" stroke="#e8c97a" stroke-width="1.8"/>
      <rect x="13" y="13" width="174" height="310" rx="9" fill="none" stroke="#e8c97a" stroke-width=".8" opacity=".65"/>
      ${corner(16, 16, 1, 1)}${corner(184, 16, -1, 1)}${corner(16, 320, 1, -1)}${corner(184, 320, -1, -1)}
      ${phases}
      <ellipse cx="100" cy="152" rx="72" ry="26" fill="none" stroke="#e8c97a" stroke-width=".9" opacity=".55" transform="rotate(-16 100 152)"/>
      <ellipse cx="100" cy="152" rx="72" ry="26" fill="none" stroke="#e8c97a" stroke-width=".7" opacity=".3" transform="rotate(14 100 152)"/>
      <circle cx="164" cy="128" r="3" fill="#e8c97a"/>
      <path d="M126 96a52 52 0 1 0 26 84A41 41 0 0 1 126 96z" fill="none" stroke="#e8c97a" stroke-width="2.6"/>
      <path d="M122 118l4.6 12.4L139 135l-12.4 4.6L122 152l-4.6-12.4L105 135l12.4-4.6z" fill="#e8c97a"/>
      <path d="M122 126l2 5.4 5.4 2-5.4 2-2 5.4-2-5.4-5.4-2 5.4-2z" fill="#0b1026" opacity=".35"/>
      <path d="M14 292 L52 258 L82 284 L112 252 L146 286 L172 264 L186 280 L186 322 L14 322 Z" fill="#0d1538" opacity=".92"/>
      <path d="M14 292 L52 258 L82 284 L112 252 L146 286 L172 264 L186 280" fill="none" stroke="#e8c97a" stroke-width="1.1" opacity=".8"/>
      <g stroke="#e8c97a" stroke-width="1" opacity=".5">
        <path d="M52 304h34M96 310h44M66 316h26"/>
      </g>
      <path d="M100 300a10 10 0 1 0 4 16A8 8 0 0 1 100 300z" fill="#e8c97a" opacity=".75"/>
    </svg>`;
  }

  /* ---------- 牌面（1909 韦特原版图，加载失败有牌名占位） ---------- */
  function cardFrontHTML(card, reversed) {
    return `<div class="card-img-wrap${reversed ? " reversed" : ""}">
        <img class="card-img" src="assets/cards/${card.id}.jpg" alt="${esc(card.name)}牌面" loading="lazy"
             onerror="this.classList.add('img-failed');this.nextElementSibling.hidden=false">
        <div class="card-fallback" hidden>
          <div class="glyph">${card.arcana === "major" ? esc(card.symbol) : "✦"}</div>
          <div class="fb-name">${esc(card.name)}</div>
          <div class="fb-en">${esc(card.en)}</div>
          <div class="fb-tip">牌面图片加载中，稍后再看</div>
        </div>
      </div>
      <span class="card-orient${reversed ? " rev" : ""}">${reversed ? "逆位" : "正位"}</span>`;
  }

  function makeCardEl(card, reversed, small) {
    const el = document.createElement("div");
    el.className = "tarot" + (small ? " small" : "");
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", "点击翻牌");
    el.innerHTML = `<div class="tarot-inner">
        <div class="tarot-face tarot-back">${cardBackSVG()}</div>
        <div class="tarot-face tarot-front">${cardFrontHTML(card, reversed)}</div>
      </div>`;
    return el;
  }

  /* ---------- 工具 ---------- */
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function drawCards(n) {
    return shuffle(CARDS).slice(0, n).map((card) => ({ card, reversed: Math.random() < 0.32 }));
  }
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function todayKey() {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  /* ---------- 历史记录 ---------- */
  const HKEY = "yueliang-history-v1";
  function loadHistory() {
    try { return JSON.parse(localStorage.getItem(HKEY)) || []; } catch (e) { return []; }
  }
  function saveHistory(type, picks, question) {
    const list = loadHistory();
    list.unshift({
      t: Date.now(), type, question: question || "",
      cards: picks.map((p) => ({ name: p.card.name, reversed: p.reversed, pos: p.pos || "" }))
    });
    localStorage.setItem(HKEY, JSON.stringify(list.slice(0, 100)));
  }
  function renderHistory() {
    const list = loadHistory();
    const box = $("#history-list");
    if (!list.length) {
      box.innerHTML = `<div class="empty">还没有抽牌记录。<br>今晚抽一张，月亮会替你记着。</div>`;
      return;
    }
    box.innerHTML = list.map((h) => {
      const d = new Date(h.t);
      const time = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
      const cards = h.cards.map((c) => `${c.pos ? esc(c.pos) + "·" : ""}${esc(c.name)}（${c.reversed ? "逆位" : "正位"}）`).join("　");
      return `<div class="history-item glass">
        <div class="h-time">${time}</div>
        <div class="h-type">${esc(h.type)}</div>
        <div class="h-cards">${cards}</div>
        ${h.question ? `<div class="h-q">问题：${esc(h.question)}</div>` : ""}
      </div>`;
    }).join("");
  }

  /* ---------- 结果渲染 ---------- */
  let lastShare = null; // {card, reversed, line}
  function resultHTML(pick, extra) {
    const { card, reversed } = pick;
    const text = reversed ? card.rev : card.up;
    return `<div class="result glass">
      ${extra || ""}
      <h3>${esc(card.name)} · ${reversed ? "逆位" : "正位"}</h3>
      <div class="kw">${card.keywords.map(esc).join(" · ")}</div>
      <p>${esc(text)}</p>
      <p class="advice">今晚的提醒：${esc(card.advice)}</p>
    </div>`;
  }
  function actionsHTML() {
    return `<div class="result-actions">
      <button class="primary-btn" data-act="share">生成分享图</button>
      <button class="ghost-btn" data-act="again">再抽一次</button>
    </div>`;
  }
  function bindActions(container, onAgain) {
    const shareBtn = container.querySelector('[data-act="share"]');
    const againBtn = container.querySelector('[data-act="again"]');
    if (shareBtn) shareBtn.addEventListener("click", makeShareImage);
    if (againBtn) againBtn.addEventListener("click", onAgain);
  }

  /* ---------- 视图切换 ---------- */
  function go(name) {
    $$(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + name));
    window.scrollTo({ top: 0 });
    if (name === "daily") initDaily();
    if (name === "spread") initSpread();
    if (name === "history") renderHistory();
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-go]");
    if (t) go(t.getAttribute("data-go"));
  });

  /* ---------- 今日一牌（日期种子固定） ---------- */
  let dailyDoneFor = "";
  function initDaily() {
    const key = todayKey();
    $("#daily-date").textContent = key.slice(5).replace("-", "月") + "日";
    if (dailyDoneFor === key && $("#daily-result").innerHTML) return;
    const h = hashStr("yueliang-" + key);
    const card = CARDS[h % CARDS.length];
    const reversed = ((h >> 8) % 100) < 32;
    const stage = $("#daily-stage");
    const result = $("#daily-result");
    result.innerHTML = "";
    stage.innerHTML = "";
    const el = makeCardEl(card, reversed, false);
    stage.appendChild(el);
    const tip = document.createElement("div");
    tip.className = "flip-tip";
    tip.textContent = "轻点牌面，翻开今天的来信";
    stage.appendChild(tip);
    el.addEventListener("click", () => {
      if (el.classList.contains("flipped")) return;
      el.classList.add("flipped");
      tip.remove();
      dailyDoneFor = key;
      setTimeout(() => {
        result.innerHTML = resultHTML({ card, reversed }) + actionsHTML();
        bindActions(result, () => go("home"));
        lastShare = { card, reversed, line: card.advice };
        if (!loadHistory().some((x) => x.type === "今日一牌" && todayKey() === new Date(x.t).toISOString().slice(0, 10))) {
          saveHistory("今日一牌", [{ card, reversed }]);
        }
        maybeShowInstallToast();
      }, 650);
    });
  }

  /* ---------- 三张牌阵 ---------- */
  const POS3 = ["过去", "现在", "未来"];
  function initSpread() {
    const fan = $("#spread-fan"), stage = $("#spread-stage"), result = $("#spread-result");
    fan.innerHTML = ""; stage.innerHTML = ""; result.innerHTML = "";
    $("#spread-hint").textContent = "静下心，凭感觉选三张牌。第一张是过去，第二张是现在，第三张是未来。";
    const picks = drawCards(3).map((p, i) => ({ ...p, pos: POS3[i] }));
    const chosen = [];
    for (let i = 0; i < 12; i++) {
      const c = document.createElement("div");
      c.className = "fan-card";
      c.innerHTML = cardBackSVG();
      c.addEventListener("click", () => {
        const idx = chosen.indexOf(c);
        if (idx >= 0) {
          chosen.splice(idx, 1);
          c.classList.remove("selected");
          const b = c.querySelector(".pick-badge"); if (b) b.remove();
          chosen.forEach((el, k) => { el.querySelector(".pick-badge").textContent = k + 1; });
          return;
        }
        if (chosen.length >= 3) return;
        chosen.push(c);
        c.classList.add("selected");
        const badge = document.createElement("span");
        badge.className = "pick-badge";
        badge.textContent = chosen.length;
        c.appendChild(badge);
        if (chosen.length === 3) setTimeout(() => revealSpread(picks), 420);
      });
      fan.appendChild(c);
    }
    function revealSpread(picks) {
      fan.innerHTML = "";
      $("#spread-hint").textContent = "依次轻点，翻开你的三张牌。";
      let flipped = 0;
      picks.forEach((p) => {
        const slot = document.createElement("div");
        slot.className = "card-slot";
        slot.innerHTML = `<div class="pos-label">${p.pos}</div>`;
        const el = makeCardEl(p.card, p.reversed, true);
        slot.appendChild(el);
        stage.appendChild(slot);
        el.addEventListener("click", () => {
          if (el.classList.contains("flipped")) return;
          el.classList.add("flipped");
          flipped++;
          if (flipped === 3) setTimeout(showSpreadResult, 650);
        });
      });
      function showSpreadResult() {
        const summary = `<div class="result glass">
            <h3>月亮的汇总</h3>
            <p>过去的「${esc(picks[0].card.name)}」塑造了现在的你，现在的「${esc(picks[1].card.name)}」是眼下最真实的课题，而「${esc(picks[2].card.name)}」指向的未来，正从你今天的选择里慢慢长出来。</p>
            <p class="advice">今晚的提醒：${esc(picks[1].card.advice)}</p>
          </div>`;
        result.innerHTML = picks.map((p) =>
          resultHTML(p, `<div class="kw" style="margin-bottom:2px">${p.pos}</div>`)).join("") + summary + actionsHTML();
        bindActions(result, initSpread);
        lastShare = { card: picks[1].card, reversed: picks[1].reversed, line: picks[1].card.advice };
        saveHistory("三张牌阵", picks);
        maybeShowInstallToast();
      }
    }
  }

  /* ---------- 带着问题抽 ---------- */
  let qCat = "感情", qCount = 1;
  $("#q-cats").addEventListener("click", (e) => {
    const b = e.target.closest(".chip"); if (!b) return;
    $$("#q-cats .chip").forEach((c) => c.classList.toggle("selected", c === b));
    qCat = b.getAttribute("data-cat");
  });
  $("#q-count").addEventListener("click", (e) => {
    const b = e.target.closest(".chip"); if (!b) return;
    $$("#q-count .chip").forEach((c) => c.classList.toggle("selected", c === b));
    qCount = Number(b.getAttribute("data-count"));
  });
  const QPOS = ["现状", "关键", "走向"];
  const CAT_LINE = {
    "感情": "放在感情里看，这张牌说的是你在这段连接中的真实位置。",
    "事业": "放在事业里看，这张牌指向你眼下最该用力的地方。",
    "情绪": "放在情绪里看，这张牌照见的是你心里还没说出口的那部分。",
    "选择": "放在选择里看，这张牌提醒你先分清想要和害怕。"
  };
  $("#btn-ask").addEventListener("click", () => {
    const q = $("#q-text").value.trim();
    if (!q) { $("#q-text").focus(); $("#q-text").placeholder = "先写下你的问题，月亮才好回信…"; return; }
    const stage = $("#question-stage"), result = $("#question-result");
    stage.innerHTML = ""; result.innerHTML = "";
    $("#question-form").style.display = "none";
    const picks = drawCards(qCount).map((p, i) => ({ ...p, pos: qCount === 3 ? QPOS[i] : "" }));
    let flipped = 0;
    picks.forEach((p) => {
      const slot = document.createElement("div");
      slot.className = "card-slot";
      if (p.pos) slot.innerHTML = `<div class="pos-label">${p.pos}</div>`;
      const el = makeCardEl(p.card, p.reversed, qCount === 3);
      slot.appendChild(el);
      stage.appendChild(slot);
      const tip = document.createElement("div");
      tip.className = "flip-tip"; tip.textContent = "轻点翻牌";
      slot.appendChild(tip);
      el.addEventListener("click", () => {
        if (el.classList.contains("flipped")) return;
        el.classList.add("flipped"); tip.remove();
        flipped++;
        if (flipped === picks.length) setTimeout(showQResult, 650);
      });
    });
    function showQResult() {
      const echo = `<div class="q-echo">你问的是「${esc(q)}」<br>${esc(CAT_LINE[qCat] || "")}</div>`;
      result.innerHTML = picks.map((p, i) =>
        resultHTML(p, (i === 0 ? echo : "") + (p.pos ? `<div class="kw" style="margin-bottom:2px">${p.pos}</div>` : ""))).join("") + actionsHTML();
      bindActions(result, () => {
        $("#question-form").style.display = "";
        stage.innerHTML = ""; result.innerHTML = "";
      });
      lastShare = { card: picks[0].card, reversed: picks[0].reversed, line: picks[0].card.advice };
      saveHistory("带着问题抽 · " + qCat, picks, q);
      maybeShowInstallToast();
    }
  });

  /* ---------- 历史清空 ---------- */
  $("#btn-clear-history").addEventListener("click", () => {
    if (!loadHistory().length) return;
    if (confirm("清空全部抽牌记录？")) {
      localStorage.removeItem(HKEY);
      renderHistory();
    }
  });

  /* ---------- 分享图 1080×1440 ---------- */
  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const chars = String(text).split("");
    let line = "", yy = y;
    for (const ch of chars) {
      if (ctx.measureText(line + ch).width > maxWidth && line) {
        ctx.fillText(line, x, yy); line = ch; yy += lineHeight;
      } else line += ch;
    }
    if (line) ctx.fillText(line, x, yy);
    return yy;
  }
  function makeShareImage() {
    if (!lastShare) return;
    const { card, reversed, line } = lastShare;
    const W = 1080, H = 1440;
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#1d2a5e"); grad.addColorStop(.5, "#121a3d"); grad.addColorStop(1, "#0b1026");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    // 星星（固定种子，保证每次一致）
    let seed = 42;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = `rgba(255,246,220,${0.25 + rnd() * 0.75})`;
      ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, rnd() * 2.2 + .6, 0, 7); ctx.fill();
    }
    // 弯月
    ctx.strokeStyle = "#e8c97a"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(880, 170, 74, Math.PI * .32, Math.PI * 1.68); ctx.stroke();
    ctx.beginPath(); ctx.arc(912, 170, 60, Math.PI * 1.62, Math.PI * .38, true); ctx.stroke();
    ctx.fillStyle = "#e8c97a";
    ctx.save(); ctx.translate(952, 108); ctx.rotate(.4);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 7 : 20, a = i * Math.PI / 4;
      ctx[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();

    const finish = () => {
      ctx.textAlign = "center";
      ctx.fillStyle = "#f4efe3";
      ctx.font = "600 64px 'Noto Serif SC','Songti SC',serif";
      ctx.fillText(card.name + (reversed ? " · 逆位" : " · 正位"), W / 2, 1010);
      ctx.fillStyle = "#e8c97a";
      ctx.font = "34px 'Noto Serif SC','Songti SC',serif";
      ctx.fillText(card.keywords.join(" · "), W / 2, 1072);
      ctx.fillStyle = "#dfe3f5";
      ctx.font = "300 38px 'Noto Serif SC','Songti SC',serif";
      wrapText(ctx, line, W / 2, 1160, 860, 58);
      ctx.strokeStyle = "rgba(232,201,122,.5)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(340, 1306); ctx.lineTo(740, 1306); ctx.stroke();
      ctx.fillStyle = "#e8c97a";
      ctx.font = "40px 'Noto Serif SC','Songti SC',serif";
      ctx.fillText("月 亮 来 信", W / 2, 1372);
      ctx.fillStyle = "#8b91b5"; ctx.font = "26px sans-serif";
      ctx.fillText("月亮与潜意识 · 深夜塔罗", W / 2, 1416);
      const url = cv.toDataURL("image/png");
      $("#share-img").src = url;
      $("#share-download").href = url;
      $("#share-modal").hidden = false;
    };
    const img = new Image();
    img.onload = () => {
      const cw = 430, ch = Math.round(cw * img.height / img.width);
      const x = (W - cw) / 2, y = 120;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 44; ctx.shadowOffsetY = 18;
      ctx.fillStyle = "#0d1330"; ctx.fillRect(x, y, cw, ch);
      ctx.restore();
      ctx.save();
      if (reversed) { ctx.translate(W / 2, y + ch / 2); ctx.rotate(Math.PI); ctx.translate(-W / 2, -(y + ch / 2)); }
      ctx.drawImage(img, x, y, cw, ch);
      ctx.restore();
      ctx.strokeStyle = "rgba(232,201,122,.65)"; ctx.lineWidth = 2.5;
      ctx.strokeRect(x, y, cw, ch);
      finish();
    };
    img.onerror = () => {
      // 牌面加载失败时的占位绘制
      ctx.strokeStyle = "rgba(232,201,122,.65)"; ctx.lineWidth = 2.5;
      ctx.strokeRect(325, 120, 430, 720);
      ctx.textAlign = "center"; ctx.fillStyle = "#e8c97a";
      ctx.font = "120px serif"; ctx.fillText(card.arcana === "major" ? card.symbol : "✦", W / 2, 520);
      finish();
    };
    img.src = "assets/cards/" + card.id + ".jpg";
  }
  $("#btn-share-close").addEventListener("click", () => { $("#share-modal").hidden = true; });
  $("#share-modal").addEventListener("click", (e) => { if (e.target.id === "share-modal") e.target.hidden = true; });

  /* ---------- PWA 安装 ---------- */
  let deferredPrompt = null;
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  const ua = navigator.userAgent;
  const isWeChat = /MicroMessenger/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    $("#install-toast").hidden = true;
    localStorage.setItem("yueliang-installed", "1");
  });

  function guideHTML() {
    if (isStandalone) return `<p class="warn">你已经在桌面版里啦，月亮已经住进你的手机了。</p>`;
    if (isWeChat) return `<p class="warn">你正在微信里打开，微信内装不了桌面图标。</p>
      <ol><li>点右上角「···」</li><li>选「在浏览器打开」（苹果选「用 Safari 打开」）</li>
      <li>回到本页，再点「装到桌面」按引导添加</li></ol>`;
    if (isIOS) return `<ol>
      <li>用 Safari 打开本页（如果不是 Safari，先复制链接去 Safari 打开）</li>
      <li>点底部中间的分享按钮（方框加向上箭头）</li>
      <li>往下滑，点「添加到主屏幕」</li>
      <li>点右上角「添加」，桌面上就有月亮来信了</li></ol>`;
    return `<ol>
      <li>点浏览器右上角菜单「⋮」</li>
      <li>选「安装应用」或「添加到主屏幕」</li>
      <li>确认后，桌面上就有月亮来信的图标</li></ol>
      <p class="warn">如果菜单里没有这一项，换 Chrome 浏览器打开本页再试。</p>`;
  }
  async function promptInstall() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice.catch(() => null);
      if (choice && choice.outcome === "accepted") deferredPrompt = null;
      return;
    }
    $("#install-guide").innerHTML = guideHTML();
    $("#install-modal").hidden = false;
  }
  $("#btn-install-home").addEventListener("click", promptInstall);
  $("#btn-install-toast").addEventListener("click", () => { $("#install-toast").hidden = true; promptInstall(); });
  $("#btn-toast-close").addEventListener("click", () => {
    $("#install-toast").hidden = true;
    localStorage.setItem("yueliang-install-dismissed", String(Date.now()));
  });
  $("#btn-modal-close").addEventListener("click", () => { $("#install-modal").hidden = true; });
  $("#install-modal").addEventListener("click", (e) => { if (e.target.id === "install-modal") e.target.hidden = true; });

  // 抽完牌看到结果后才温和提示；已安装/三天内关过则不再打扰
  function maybeShowInstallToast() {
    if (isStandalone || localStorage.getItem("yueliang-installed")) return;
    const dismissed = Number(localStorage.getItem("yueliang-install-dismissed") || 0);
    if (Date.now() - dismissed < 3 * 24 * 3600 * 1000) return;
    setTimeout(() => { $("#install-toast").hidden = false; }, 1600);
  }

  /* ---------- Service Worker ---------- */
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => { /* 离线能力不可用时静默降级 */ });
    });
  }
})();
