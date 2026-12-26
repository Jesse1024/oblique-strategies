/* Oblique Strategies · 斜向策略 深夜聆听室牌桌
 * 零外网依赖 · 纯 GPU 丝滑抽卡演出 · 内置日本环境音乐（Kankyō Ongaku）磁带机
 */
(() => {
  "use strict";

  const DATA = window.OS_DATA;
  const ZH = window.OS_ZH || {};
  const $ = (s, el = document) => el.querySelector(s);

  /* ---------------- 基础工具 ---------------- */
  function hash(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmtTime = (sec) => {
    if (!isFinite(sec) || sec < 0) return "--:--";
    const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  /* ---------------- 七大花色 ---------------- */
  const SUITS = {
    chance: { en: "CHANCE", zh: "偶然", glyph: "偶", palette: ["#e05a52", "#f4a958", "#ffe6b5", "#5a1614", "#fbf2e2"] },
    sound:  { en: "SOUND",  zh: "声响", glyph: "声", palette: ["#4fc0b5", "#aceee5", "#195c58", "#f3e9cb", "#294969"] },
    time:   { en: "TIME",   zh: "时间", glyph: "时", palette: ["#6d82e8", "#cfd7ff", "#f6d479", "#22275c", "#eee9ff"] },
    form:   { en: "FORM",   zh: "结构", glyph: "形", palette: ["#de9f3c", "#f6e3b8", "#b5422e", "#27476d", "#241e17"] },
    self:   { en: "SELF",   zh: "身心", glyph: "我", palette: ["#76ba5b", "#daf3bd", "#eba9a2", "#264d2c", "#f8f1dc"] },
    mind:   { en: "MIND",   zh: "心智", glyph: "意", palette: ["#aa70e8", "#e8d6ff", "#f4c86e", "#351a5c", "#82d8ed"] },
    void:   { en: "BLANK",  zh: "留白", glyph: "空", palette: ["#ffffff", "#f4f0e6", "#e6dfd0", "#c9bea8", "#ffffff"] },
  };
  const SUIT_RULES = [
    ["chance", /\b(error|mistake|accident|flaw|dirty|destroy|destructive|reverse|upside|unpredictable|impulse|wrong|clich|disorder|random|chance|embarrass|idiot|unacceptable|worst|faults?|ugly|broken|short circuit|opposite|unqualified|faking|steal)/i],
    ["sound",  /\b(instrument|sound|melod|rhythm|tuning|intonation|voices?|sing|frequenc|tape|fad|notes?\b|beat|silence|quiet|radio|echo|filter|mute|mix|loud|bass|listen|music|track|words|bell|noise|earplugs|channel|spectrum)/i],
    ["time",   /\b(time|slow|speed|steps|retrace|repetition|carry on|continue|finished|break\b|wait|old|evenings?|now\b|last time|as long as|gradation|order in which|progress|first|consistency|change|always|once|moment|evolution|when is it)/i],
    ["self",   /\b(gardening|body|breathe|courage|friend|people|person|parents|desire|feeling|ashamed|talents|engineer|work|humanise|emotion|tidy|water|self|you|your|yourself|heroic|nobility|humility|glee|extravagant|indulgence|trust|advice|neck|washing|mouth|sensual)/i],
    ["form",   /\b(section|structure|frame|line|wall|brick|element|part|whole|group|cluster|area|axiom|holes|edge|shape|dot|connection|bridges|cascades|subtraction|transition|list|colou?r|space|room|outside|inside|symmetr|order|decorate|machinery|caterpillar|denominator|territory|anchor|landscape|architecture)/i],
  ];
  function suitOf(card) {
    if (card.special) return "void";
    for (const [k, re] of SUIT_RULES) if (re.test(card.text)) return k;
    return "mind";
  }

  /* ---------------- 稀有度 ---------------- */
  const RARITY = {
    legendary: { zh: "传说", en: "Legendary", color: "#ff9b2f" },
    epic:      { zh: "史诗", en: "Epic",      color: "#b85eff" },
    rare:      { zh: "稀有", en: "Rare",      color: "#3fa0ff" },
    common:    { zh: "普通", en: "Common",    color: "#f2d28b" },
  };
  function rarityOf(card) {
    const officialCount = card.editions.filter((id) => id <= 5).length;
    if (officialCount <= 1) return "legendary";
    if (officialCount === 2) return "epic";
    if (officialCount <= 4) return "rare";
    return "common";
  }
  function zhOf(card) {
    if (card.special === "blank") return ZH.__blank__ || "";
    if (card.special === "metacard") return ZH.__metacard__ || "";
    return ZH[card.text] || "";
  }

  const CARDS = DATA.cards.map((c, i) => {
    const card = { ...c, no: i + 1 };
    card.suit = suitOf(card);
    card.rarity = rarityOf(card);
    card.zh = zhOf(card);
    card.seed = hash(card.text || card.special || "blank");
    return card;
  });

  /* ================================================================
     30 类秘法寓言矢量插画（纯 GPU 几何与渐变，不含耗时的 feTurbulence 滤镜）
     ================================================================ */
  let artUid = 0;
  const W = 300, H = 200;

  function catmull(points) {
    const n = points.length; let d = "";
    for (let i = 0; i < n; i++) {
      const p0 = points[(i - 1 + n) % n], p1 = points[i], p2 = points[(i + 1) % n], p3 = points[(i + 2) % n];
      if (i === 0) d += `M${p1[0].toFixed(1)},${p1[1].toFixed(1)}`;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d + "Z";
  }

  function starRays(cx, cy, count, r1, r2, color, op = 0.16) {
    let s = "";
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const rr = i % 2 === 0 ? r2 : r2 * 0.65;
      s += `<line x1="${(cx + Math.cos(a) * r1).toFixed(1)}" y1="${(cy + Math.sin(a) * r1).toFixed(1)}" x2="${(cx + Math.cos(a) * rr).toFixed(1)}" y2="${(cy + Math.sin(a) * rr).toFixed(1)}" stroke="${color}" stroke-width="${i % 2 === 0 ? 1.2 : 0.7}" opacity="${op}"/>`;
    }
    return s;
  }

  function artSVG(card) {
    const R = rng(card.seed);
    const P = SUITS[card.suit].palette;
    const pick = () => P[Math.floor(R() * P.length)];
    const id = "a" + (++artUid);
    let s = "";

    if (card.special === "blank") {
      return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs><radialGradient id="${id}b" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#fffdf8"/><stop offset="1" stop-color="#e5decb"/></radialGradient></defs>
        <rect width="${W}" height="${H}" fill="url(#${id}b)"/>
        <rect x="22" y="20" width="${W - 44}" height="${H - 40}" rx="12" fill="none" stroke="#c8b37a" stroke-width="1.4" stroke-dasharray="4 4" opacity=".75"/>
        <circle cx="${W / 2}" cy="${H / 2 + 4}" r="38" fill="none" stroke="#cbb57b" stroke-width="1.2" opacity=".6"/>
        <circle cx="${W / 2}" cy="${H / 2 + 4}" r="4" fill="#cbb57b" opacity=".7"/>
      </svg>`;
    }
    if (card.special === "metacard") {
      let m = `<rect width="${W}" height="${H}" fill="#17131d"/>`;
      const cols = ["#f4a958", "#e05a52", "#4fc0b5", "#aa70e8", "#f6e3b8"];
      for (let i = 0; i < 16; i++) {
        const x = (i % 4) * 75 + 37.5, y = Math.floor(i / 4) * 50 + 25;
        m += `<polygon points="${x},${y - 19} ${x + 23},${y} ${x},${y + 19} ${x - 23},${y}" fill="${cols[i % cols.length]}" opacity=".78"/>`;
      }
      return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${m}</svg>`;
    }

    const sx = 65 + R() * 170, sy = 40 + R() * 80;
    s += `<defs>
      <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${P[3]}"/><stop offset=".72" stop-color="#120e0b"/><stop offset="1" stop-color="#090705"/>
      </linearGradient>
      <radialGradient id="${id}r" cx="${(sx / W).toFixed(2)}" cy="${(sy / H).toFixed(2)}" r=".68">
        <stop offset="0" stop-color="${P[1]}" stop-opacity=".82"/><stop offset=".55" stop-color="${P[0]}" stop-opacity=".28"/><stop offset="1" stop-color="${P[0]}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#${id}g)"/>
    <rect width="${W}" height="${H}" fill="url(#${id}r)"/>`;

    for (let i = 0; i < 22; i++) {
      s += `<circle cx="${(R() * W).toFixed(1)}" cy="${(R() * H * 0.82).toFixed(1)}" r="${(0.6 + R() * 1.3).toFixed(2)}" fill="#fff5d6" opacity="${(0.2 + R() * 0.55).toFixed(2)}"/>`;
    }
    s += starRays(sx, sy, 20, 18, 125, P[1], 0.16);

    const motif = Math.floor(R() * 5);

    switch (card.suit) {
      case "sound": {
        const cx = 88 + R() * 124, cy = 80 + R() * 48;
        const waves = 2 + Math.floor(R() * 3);
        for (let w = 0; w < waves; w++) {
          const y0 = 48 + w * 34 + R() * 14, amp = 8 + R() * 20, fr = 0.024 + R() * 0.04, ph = R() * 6.28;
          let d = `M0,${y0.toFixed(1)}`;
          for (let x = 0; x <= W; x += 6) d += ` L${x},${(y0 + Math.sin(x * fr + ph) * amp * Math.sin((x / W) * Math.PI)).toFixed(1)}`;
          s += `<path d="${d}" fill="none" stroke="${pick()}" stroke-width="${(1.1 + R() * 1.6).toFixed(1)}" opacity=".65" stroke-linecap="round"/>`;
        }
        if (motif === 0) {
          for (let i = 6; i > 0; i--) s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(i * 11.5).toFixed(1)}" fill="none" stroke="${i % 2 ? P[1] : P[0]}" stroke-width="1.2" opacity="${(0.2 + (1 - i / 6) * 0.55).toFixed(2)}"/>`;
          s += `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${(R() * 32 - 16).toFixed(1)})" stroke="#fff2c6" stroke-width="2.6" fill="none" stroke-linecap="round">
            <path d="M-14,-32 L-14,-4 Q-14,12 0,12 Q14,12 14,-4 L14,-32"/><line x1="0" y1="12" x2="0" y2="42"/>
            <circle cx="-14" cy="-34" r="3" fill="#fff2c6"/><circle cx="14" cy="-34" r="3" fill="#fff2c6"/>
          </g>`;
        } else if (motif === 1) {
          for (let k = -4; k <= 4; k++) {
            const x = cx + k * 12;
            s += `<line x1="${x.toFixed(1)}" y1="20" x2="${x.toFixed(1)}" y2="${H - 20}" stroke="#fff1c2" stroke-width="${k === 0 ? 2.2 : 1}" opacity="${k === 0 ? 0.9 : 0.45}"/>`;
            s += `<circle cx="${x.toFixed(1)}" cy="${(62 + Math.sin(k * 0.9 + R() * 2) * 30).toFixed(1)}" r="${k === 0 ? 5.5 : 3.2}" fill="${k % 2 ? "#fff2c6" : P[1]}"/>`;
          }
        } else if (motif === 2) {
          const r1 = 25 + R() * 5, x1 = 98, x2 = 202, yy = 98;
          s += `<path d="M${x1},${yy - r1} L${x2},${yy - r1} M${x1},${yy + r1} L${x2},${yy + r1}" stroke="#fff2c6" stroke-width="1.8" opacity=".85"/>`;
          for (const xx of [x1, x2]) {
            s += `<circle cx="${xx}" cy="${yy}" r="${r1.toFixed(1)}" fill="rgba(12,22,22,.72)" stroke="#fff2c6" stroke-width="2.2"/>`;
            s += `<circle cx="${xx}" cy="${yy}" r="7" fill="${P[1]}"/>`;
            for (let a = 0; a < 3; a++) {
              const ang = a * 2.094 + R();
              s += `<line x1="${xx}" y1="${yy}" x2="${(xx + Math.cos(ang) * r1 * 0.82).toFixed(1)}" y2="${(yy + Math.sin(ang) * r1 * 0.82).toFixed(1)}" stroke="#fff2c6" stroke-width="2"/>`;
            }
          }
        } else if (motif === 3) {
          s += `<line x1="${cx.toFixed(1)}" y1="16" x2="${cx.toFixed(1)}" y2="50" stroke="#fff2c6" stroke-width="2"/>`;
          s += `<path d="M${(cx - 25).toFixed(1)},116 Q${(cx - 21).toFixed(1)},50 ${cx.toFixed(1)},50 Q${(cx + 21).toFixed(1)},50 ${(cx + 25).toFixed(1)},116 L${(cx + 33).toFixed(1)},126 L${(cx - 33).toFixed(1)},126 Z" fill="${P[2]}" stroke="#fff2c6" stroke-width="2.2"/>`;
          s += `<circle cx="${cx.toFixed(1)}" cy="134" r="6" fill="#fff2c6"/>`;
          for (let i = 1; i <= 3; i++) {
            s += `<path d="M${(cx - 40 - i * 13).toFixed(1)},${96 - i * 6} Q${(cx - 50 - i * 15).toFixed(1)},112 ${(cx - 40 - i * 13).toFixed(1)},${128 + i * 6}" fill="none" stroke="${P[1]}" stroke-width="1.5" opacity="${0.8 - i * 0.18}"/>`;
            s += `<path d="M${(cx + 40 + i * 13).toFixed(1)},${96 - i * 6} Q${(cx + 50 + i * 15).toFixed(1)},112 ${(cx + 40 + i * 13).toFixed(1)},${128 + i * 6}" fill="none" stroke="${P[1]}" stroke-width="1.5" opacity="${0.8 - i * 0.18}"/>`;
          }
        } else {
          const bars = 15, bw = 11, startX = (W - bars * bw) / 2;
          s += `<circle cx="${W / 2}" cy="98" r="60" fill="none" stroke="${P[1]}" stroke-width="1.2" stroke-dasharray="3 5" opacity=".6"/>`;
          for (let i = 0; i < bars; i++) {
            const bh = 20 + Math.sin((i / (bars - 1)) * Math.PI) * (52 + R() * 40);
            const bx = startX + i * bw + 2;
            s += `<rect x="${bx.toFixed(1)}" y="${(106 - bh / 2).toFixed(1)}" width="7" height="${bh.toFixed(1)}" rx="3.5" fill="${i === 7 ? "#fff2c6" : i % 2 ? P[1] : P[0]}" opacity=".88"/>`;
          }
        }
        break;
      }
      case "time": {
        const cx = 100 + R() * 100, cy = 82 + R() * 38;
        if (motif === 0) {
          s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(23 + R() * 13).toFixed(1)}" fill="${P[2]}" opacity=".9"/>`;
          s += `<circle cx="${(cx + 10 + R() * 10).toFixed(1)}" cy="${(cy - 4).toFixed(1)}" r="${(18 + R() * 9).toFixed(1)}" fill="${P[3]}" opacity=".86"/>`;
          const rot = R() * 54 - 27;
          for (let i = 1; i <= 3; i++) {
            const rx = 38 + i * 21, ry = rx * 0.36;
            s += `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx}" ry="${ry.toFixed(1)}" fill="none" stroke="${i % 2 ? "#f6d479" : P[1]}" stroke-width="1.2" opacity=".65" transform="rotate(${rot.toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)})"/>`;
          }
        } else if (motif === 1) {
          s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="62" fill="none" stroke="#f6d479" stroke-width="1.1" stroke-dasharray="2 7" opacity=".7"/>`;
          s += `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)})">
            <rect x="-28" y="-44" width="56" height="5" rx="2" fill="#f6d479"/>
            <rect x="-28" y="39" width="56" height="5" rx="2" fill="#f6d479"/>
            <path d="M-19,-39 C-19,-13 -3,-4 0,0 C3,-4 19,-13 19,-39 Z" fill="rgba(246,212,121,.22)" stroke="#fff2c6" stroke-width="1.8"/>
            <path d="M-19,39 C-19,13 -3,4 0,0 C3,4 19,13 19,39 Z" fill="rgba(246,212,121,.45)" stroke="#fff2c6" stroke-width="1.8"/>
            <line x1="0" y1="0" x2="0" y2="36" stroke="#fff2c6" stroke-width="1.6" stroke-dasharray="2 3"/>
          </g>`;
        } else if (motif === 2) {
          for (const rr of [64, 49, 20]) s += `<circle cx="${W / 2}" cy="98" r="${rr}" fill="none" stroke="#f6d479" stroke-width="${rr === 49 ? 1.8 : 1}" opacity=".75"/>`;
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            s += `<line x1="${(W / 2 + Math.cos(a) * 49).toFixed(1)}" y1="${(98 + Math.sin(a) * 49).toFixed(1)}" x2="${(W / 2 + Math.cos(a) * 61).toFixed(1)}" y2="${(98 + Math.sin(a) * 61).toFixed(1)}" stroke="#fff2c6" stroke-width="${i % 3 === 0 ? 2.4 : 1.2}"/>`;
          }
          const ang = R() * Math.PI * 2;
          s += `<polygon points="${W / 2},98 ${(W / 2 + Math.cos(ang) * 53).toFixed(1)},${(98 + Math.sin(ang) * 53).toFixed(1)} ${(W / 2 + Math.cos(ang + 1.57) * 7).toFixed(1)},${(98 + Math.sin(ang + 1.57) * 7).toFixed(1)}" fill="#fff2c6"/>`;
          s += `<circle cx="${W / 2}" cy="98" r="6" fill="${P[0]}" stroke="#fff2c6" stroke-width="2"/>`;
        } else if (motif === 3) {
          s += `<path d="M24,140 Q${W / 2},50 ${W - 24},140" fill="none" stroke="#f6d479" stroke-width="1.2" stroke-dasharray="4 4" opacity=".7"/>`;
          for (let i = 0; i < 5; i++) {
            const t = i / 4, mx = 46 + t * (W - 92), my = 128 - Math.sin(t * Math.PI) * 50, mr = i === 2 ? 19 : 12.5;
            s += `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="${mr}" fill="#fff2c6" opacity=".92"/>`;
            if (i !== 2) {
              const shift = (i < 2 ? 1 : -1) * (i === 0 || i === 4 ? 7 : 11);
              s += `<circle cx="${(mx + shift).toFixed(1)}" cy="${my.toFixed(1)}" r="${mr - 1}" fill="${P[3]}"/>`;
            }
          }
        } else {
          const px = W / 2, py = 14, len = 120, a0 = -0.45 + R() * 0.25;
          for (let k = -2; k <= 2; k++) {
            const a = a0 + k * 0.2, bx = px + Math.sin(a) * len, by = py + Math.cos(a) * len;
            const op = k === 2 ? 0.95 : 0.2 + (k + 2) * 0.14;
            s += `<line x1="${px}" y1="${py}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="#fff2c6" stroke-width="${k === 2 ? 2.2 : 1}" opacity="${op.toFixed(2)}"/>`;
            s += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="${k === 2 ? 14 : 9.5}" fill="${k === 2 ? P[2] : "none"}" stroke="#fff2c6" stroke-width="1.6" opacity="${op.toFixed(2)}"/>`;
          }
        }
        break;
      }
      case "form": {
        if (motif === 0) {
          const cols = 5, rows = 3, cw = W / cols, ch = H / rows;
          for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
            if (R() < 0.45) continue;
            s += `<rect x="${(c * cw + 4).toFixed(1)}" y="${(r * ch + 4).toFixed(1)}" width="${(cw - 8).toFixed(1)}" height="${(ch - 8).toFixed(1)}" rx="3" fill="${pick()}" opacity="${(0.22 + R() * 0.48).toFixed(2)}"/>`;
          }
          const ax = W / 2 + (R() - 0.5) * 38, aw = 34;
          s += `<path d="M${ax - aw},${H} L${ax - aw},84 A${aw},${aw} 0 0 1 ${ax + aw},84 L${ax + aw},${H} Z" fill="#0d0a07" opacity=".84" stroke="#f6e3b8" stroke-width="2.2"/>`;
          for (let st = 0; st < 4; st++) { const w2 = aw * (0.88 - st * 0.16); s += `<rect x="${(ax - w2).toFixed(1)}" y="${H - 10 - st * 10}" width="${(w2 * 2).toFixed(1)}" height="6" fill="#f6e3b8" opacity="${0.38 + st * 0.15}"/>`; }
          s += `<circle cx="${ax.toFixed(1)}" cy="78" r="12" fill="${P[0]}" stroke="#fff3cf" stroke-width="1.8"/>`;
        } else if (motif === 1) {
          s += `<rect x="46" y="28" width="208" height="128" fill="none" stroke="#f6e3b8" stroke-width="2" opacity=".85"/>`;
          s += `<line x1="175" y1="28" x2="175" y2="156" stroke="#f6e3b8" stroke-width="1.4" opacity=".7"/>`;
          s += `<line x1="175" y1="107" x2="254" y2="107" stroke="#f6e3b8" stroke-width="1.4" opacity=".7"/>`;
          s += `<path d="M46,156 A128,128 0 0 1 175,28 A79,79 0 0 1 254,107 A49,49 0 0 1 205,156 A30,30 0 0 1 175,126" fill="none" stroke="#fff2c6" stroke-width="2.6" stroke-linecap="round"/>`;
          s += `<circle cx="192" cy="126" r="9" fill="${P[0]}" stroke="#fff2c6" stroke-width="1.6"/>`;
        } else if (motif === 2) {
          s += `<rect y="140" width="${W}" height="60" fill="${P[3]}" opacity=".75"/>`;
          for (const tx of [78, 222]) {
            s += `<rect x="${tx - 8}" y="42" width="16" height="106" fill="#17120c" stroke="#f6e3b8" stroke-width="2"/>`;
            s += `<polygon points="${tx - 11},42 ${tx},24 ${tx + 11},42" fill="${P[0]}" stroke="#fff2c6" stroke-width="1.4"/>`;
          }
          s += `<path d="M12,86 Q45,114 78,48 Q150,130 222,48 Q255,114 288,86" fill="none" stroke="#fff2c6" stroke-width="2.2"/>`;
          s += `<line x1="12" y1="120" x2="288" y2="120" stroke="#f6e3b8" stroke-width="3"/>`;
          for (let x = 96; x <= 204; x += 18) s += `<line x1="${x}" y1="120" x2="${x}" y2="90" stroke="#f6e3b8" stroke-width="1" opacity=".7"/>`;
        } else if (motif === 3) {
          const cx = W / 2, cy = 98, r = 53;
          const hex = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
          s += `<polygon points="${hex[0]} ${hex[1]} ${hex[2]} ${cx},${cy}" fill="${P[0]}" opacity=".82"/>`;
          s += `<polygon points="${hex[2]} ${hex[3]} ${hex[4]} ${cx},${cy}" fill="${P[3]}" opacity=".88"/>`;
          s += `<polygon points="${hex[4]} ${hex[5]} ${hex[0]} ${cx},${cy}" fill="${P[2]}" opacity=".78"/>`;
          s += `<polygon points="${hex.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ")}" fill="none" stroke="#fff2c6" stroke-width="2.2"/>`;
          for (let i = 0; i < 6; i += 2) s += `<line x1="${cx}" y1="${cy}" x2="${hex[i][0].toFixed(1)}" y2="${hex[i][1].toFixed(1)}" stroke="#fff2c6" stroke-width="1.8"/>`;
        } else {
          for (let i = 0; i < 4; i++) {
            const pad = 26 + i * 17;
            s += `<rect x="${pad}" y="${pad * 0.68}" width="${W - pad * 2}" height="${H - pad * 1.36}" rx="3" fill="${i === 3 ? P[1] : "none"}" fill-opacity=".22" stroke="${i % 2 ? "#fff2c6" : P[0]}" stroke-width="${2.2 - i * 0.3}" transform="rotate(${((i - 1.5) * (R() * 4)).toFixed(1)} ${W / 2} ${H / 2})"/>`;
          }
          s += `<circle cx="${W / 2}" cy="${H / 2}" r="13" fill="${P[2]}" stroke="#fff2c6" stroke-width="2"/>`;
        }
        break;
      }
      case "chance": {
        for (let i = 0; i < 13; i++) {
          s += `<circle cx="${(30 + R() * 240).toFixed(1)}" cy="${(22 + R() * 145).toFixed(1)}" r="${(2 + Math.pow(R(), 2.4) * 16).toFixed(1)}" fill="${pick()}" opacity="${(0.24 + R() * 0.42).toFixed(2)}"/>`;
        }
        if (motif === 0) {
          let lx = 55 + R() * 55, ly = 12, ld = `M${lx.toFixed(1)},${ly}`;
          for (let i = 0; i < 6; i++) { lx += (R() - 0.35) * 44; ly += 26; ld += ` L${lx.toFixed(1)},${ly.toFixed(1)}`; }
          s += `<path d="${ld}" fill="none" stroke="#fff2c6" stroke-width="2.6" stroke-linejoin="round"/>`;
          const dx = 175, dy = 98, ds = 38, rot = R() * 50 - 25, face = 1 + Math.floor(R() * 6);
          const pipsMap = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
          s += `<g transform="translate(${dx} ${dy}) rotate(${rot.toFixed(1)})"><rect x="${-ds / 2}" y="${-ds / 2}" width="${ds}" height="${ds}" rx="7" fill="#fbf2e2" stroke="#5a1614" stroke-width="2"/>`;
          for (const [px, py] of pipsMap[face]) s += `<circle cx="${(px * ds * 0.26).toFixed(1)}" cy="${(py * ds * 0.26).toFixed(1)}" r="3.3" fill="${face === 1 || face === 4 ? "#c93832" : "#2c1110"}"/>`;
          s += `</g>`;
        } else if (motif === 1) {
          const cx = W / 2, cy = 96;
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * Math.PI * 2 + R() * 0.4, d = 14 + R() * 34;
            const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, sz = 15 + R() * 19;
            s += `<polygon points="${x.toFixed(1)},${(y - sz).toFixed(1)} ${(x + sz * 0.8).toFixed(1)},${(y + sz * 0.6).toFixed(1)} ${(x - sz * 0.7).toFixed(1)},${(y + sz * 0.4).toFixed(1)}" fill="${pick()}" fill-opacity=".72" stroke="#fff2c6" stroke-width="1.4" transform="rotate(${(R() * 180).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
          }
        } else if (motif === 2) {
          const cx = W / 2, cy = 98, r = 52;
          s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="rgba(28,10,10,.65)" stroke="#fff2c6" stroke-width="2.5"/>`;
          s += `<circle cx="${cx}" cy="${cy}" r="35" fill="none" stroke="${P[1]}" stroke-width="1.3"/>`;
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2 + R() * 0.3;
            s += `<line x1="${cx}" y1="${cy}" x2="${(cx + Math.cos(a) * r).toFixed(1)}" y2="${(cy + Math.sin(a) * r).toFixed(1)}" stroke="#fff2c6" stroke-width="1.5"/>`;
          }
          s += `<circle cx="${cx}" cy="${cy}" r="9.5" fill="${P[0]}" stroke="#fff2c6" stroke-width="2"/>`;
        } else if (motif === 3) {
          const tilt = (R() > 0.5 ? 1 : -1) * (16 + R() * 10);
          s += `<line x1="${W / 2}" y1="30" x2="${W / 2}" y2="158" stroke="#fff2c6" stroke-width="2.4"/>`;
          s += `<polygon points="${W / 2 - 22},158 ${W / 2 + 22},158 ${W / 2},146" fill="#fff2c6"/>`;
          s += `<g transform="translate(${W / 2} 52) rotate(${tilt.toFixed(1)})">
            <line x1="-65" y1="0" x2="65" y2="0" stroke="#fff2c6" stroke-width="2.4"/>
            <path d="M-80,38 Q-62,54 -44,38 Z" fill="${P[1]}" stroke="#fff2c6" stroke-width="1.5"/>
            <path d="M44,38 Q62,54 80,38 Z" fill="${P[0]}" stroke="#fff2c6" stroke-width="1.5"/>
          </g>`;
        } else {
          const cx = W / 2, cy = 98;
          for (let arm = 0; arm < 4; arm++) {
            let d = `M${cx},${cy}`;
            for (let t = 0; t < 25; t++) {
              const a = arm * 1.57 + t * 0.24, r = t * 2.55;
              d += ` L${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r * 0.85).toFixed(1)}`;
            }
            s += `<path d="${d}" fill="none" stroke="${arm % 2 ? "#fff2c6" : P[1]}" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>`;
          }
          s += `<circle cx="${cx}" cy="${cy}" r="10.5" fill="#fff2c6"/>`;
        }
        break;
      }
      case "self": {
        for (let b = 0; b < 3; b++) {
          const cx = 60 + R() * 180, cy = 48 + R() * 100, r = 24 + R() * 38, n = 7;
          const pts = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, rr = r * (0.7 + R() * 0.42); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.86]; });
          s += `<path d="${catmull(pts)}" fill="${pick()}" opacity=".34"/>`;
        }
        if (motif === 0) {
          const vx = W / 2 + (R() - 0.5) * 28;
          s += `<path d="M${vx.toFixed(1)},${H - 12} C${(vx - 32).toFixed(1)},132 ${(vx + 32).toFixed(1)},86 ${vx.toFixed(1)},38" fill="none" stroke="#fff2c6" stroke-width="2.3" stroke-linecap="round"/>`;
          for (let lf = 0; lf < 5; lf++) {
            const ly = 56 + lf * 22, dir = lf % 2 ? 1 : -1, lx = vx + dir * 3;
            s += `<path d="M${lx.toFixed(1)},${ly} Q${(lx + dir * 25).toFixed(1)},${ly - 14} ${(lx + dir * 30).toFixed(1)},${ly - 2} Q${(lx + dir * 15).toFixed(1)},${ly + 8} ${lx.toFixed(1)},${ly}Z" fill="${lf % 2 ? P[1] : P[2]}" stroke="#fff2c6" stroke-width="1" opacity=".9"/>`;
          }
          s += `<circle cx="${vx.toFixed(1)}" cy="34" r="7.5" fill="#fff2c6"/>`;
        } else if (motif === 1) {
          s += `<circle cx="${(110 + R() * 80).toFixed(1)}" cy="58" r="21" fill="#fff4cf" opacity=".92"/>`;
          s += `<path d="M0,124 Q75,72 150,112 T300,104 L300,${H} L0,${H} Z" fill="${P[3]}" opacity=".82"/>`;
          s += `<path d="M0,146 Q95,106 185,136 T300,128 L300,${H} L0,${H} Z" fill="#102214" opacity=".92"/>`;
          for (let i = 0; i < 4; i++) s += `<line x1="${95 + i * 10}" y1="${154 + i * 8}" x2="${195 - i * 10}" y2="${154 + i * 8}" stroke="#fff2c6" stroke-width="1.3" opacity=".55"/>`;
        } else if (motif === 2) {
          const cx = W / 2, cy = 108;
          for (let k = -3; k <= 3; k++) {
            s += `<path d="M${cx},${cy + 20} Q${cx - 19},${cy - 26} ${cx},${cy - 52} Q${cx + 19},${cy - 26} ${cx},${cy + 20}Z" fill="${Math.abs(k) % 2 ? P[1] : P[2]}" fill-opacity="${(0.85 - Math.abs(k) * 0.14).toFixed(2)}" stroke="#fff2c6" stroke-width="1.2" transform="rotate(${k * 17} ${cx} ${cy + 20})"/>`;
          }
          s += `<ellipse cx="${cx}" cy="${cy + 26}" rx="64" ry="9" fill="none" stroke="#fff2c6" stroke-width="1.3" opacity=".65"/>`;
        } else if (motif === 3) {
          const cx = W / 2, cy = 98;
          s += `<circle cx="${cx}" cy="${cy}" r="48" fill="${P[1]}" opacity=".18"/>`;
          s += `<path d="M${cx - 17},${cy - 30} L${cx + 17},${cy - 30} L${cx + 23},${cy + 26} L${cx - 23},${cy + 26} Z" fill="rgba(20,38,24,.75)" stroke="#fff2c6" stroke-width="2"/>`;
          s += `<polygon points="${cx - 21},${cy - 30} ${cx},${cy - 47} ${cx + 21},${cy - 30}" fill="${P[3]}" stroke="#fff2c6" stroke-width="1.8"/>`;
          s += `<rect x="${cx - 26}" y="${cy + 26}" width="52" height="6" rx="2" fill="#fff2c6"/>`;
          s += `<path d="M${cx},${cy - 13} Q${cx + 10},${cy + 4} ${cx},${cy + 15} Q${cx - 10},${cy + 4} ${cx},${cy - 13}Z" fill="#fff2c6"/>`;
        } else {
          const cx = W / 2;
          s += `<circle cx="${cx}" cy="74" r="42" fill="${P[0]}" opacity=".42" stroke="#fff2c6" stroke-width="1.5" stroke-dasharray="3 4"/>`;
          s += `<path d="M${cx},154 L${cx},84 M${cx},106 L${cx - 25},74 M${cx},98 L${cx + 25},68 M${cx},88 L${cx - 13},52 M${cx},88 L${cx + 15},50" stroke="#fff2c6" stroke-width="2.4" stroke-linecap="round"/>`;
          for (const [bx, by, br] of [[cx, 47, 8.5], [cx - 27, 70, 7.5], [cx + 27, 64, 7.5]]) {
            s += `<circle cx="${bx}" cy="${by}" r="${br}" fill="${P[1]}" stroke="#fff2c6" stroke-width="1.2"/>`;
          }
        }
        break;
      }
      case "mind":
      default: {
        const cx = W / 2 + (R() - 0.5) * 26, cy = 94 + (R() - 0.5) * 14;
        if (motif === 0) {
          const sides = 4 + Math.floor(R() * 3);
          for (let l = 4; l > 0; l--) {
            const r = l * 14, off = l * 0.22;
            let d = "";
            for (let i = 0; i < sides; i++) { const a = off + (i / sides) * Math.PI * 2 - Math.PI / 2; d += `${i ? "L" : "M"}${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`; }
            s += `<path d="${d}Z" fill="none" stroke="${l % 2 ? P[1] : "#f4c86e"}" stroke-width="1.3" opacity=".65"/>`;
          }
          s += `<path d="M${(cx - 46).toFixed(1)},${cy.toFixed(1)} Q${cx.toFixed(1)},${(cy - 30).toFixed(1)} ${(cx + 46).toFixed(1)},${cy.toFixed(1)} Q${cx.toFixed(1)},${(cy + 30).toFixed(1)} ${(cx - 46).toFixed(1)},${cy.toFixed(1)}Z" fill="rgba(18,10,30,.65)" stroke="#fff2c6" stroke-width="2"/>`;
          s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="11" fill="none" stroke="${P[2]}" stroke-width="1.6"/>`;
          s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4.8" fill="#fff2c6"/>`;
        } else if (motif === 1) {
          for (let i = 1; i <= 4; i++) {
            const r = i * 13.5 + 5, gap = R() * 5;
            s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="none" stroke="#fff2c6" stroke-width="2" stroke-dasharray="${(r * 4.8).toFixed(0)} ${(r * 1.4).toFixed(0)}" transform="rotate(${(gap * 60).toFixed(0)} ${cx.toFixed(1)} ${cy.toFixed(1)})" opacity=".85"/>`;
          }
          s += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="7.5" fill="${P[2]}" stroke="#fff2c6" stroke-width="1.8"/>`;
        } else if (motif === 2) {
          const px = W / 2;
          s += `<line x1="12" y1="110" x2="${px - 22}" y2="96" stroke="#fffdf5" stroke-width="3"/>`;
          ["#ff6b6b", "#f4a958", "#f6e388", "#76ba5b", "#4fc0b5", "#aa70e8"].forEach((col, i) => {
            s += `<line x1="${px + 20}" y1="${90 + i * 2.5}" x2="290" y2="${58 + i * 17}" stroke="${col}" stroke-width="2.6" opacity=".88"/>`;
          });
          s += `<polygon points="${px},50 ${px + 42},126 ${px - 42},126" fill="rgba(232,214,255,.22)" stroke="#fff2c6" stroke-width="2.4"/>`;
        } else if (motif === 3) {
          s += `<circle cx="${W / 2}" cy="96" r="58" fill="none" stroke="${P[1]}" stroke-width="1.1" opacity=".5"/>`;
          const pts = Array.from({ length: 7 }, (_, i) => [72 + i * 26 + (R() - 0.5) * 14, 52 + R() * 86]);
          for (let i = 0; i < pts.length - 1; i++) {
            s += `<line x1="${pts[i][0].toFixed(1)}" y1="${pts[i][1].toFixed(1)}" x2="${pts[i + 1][0].toFixed(1)}" y2="${pts[i + 1][1].toFixed(1)}" stroke="#fff2c6" stroke-width="1.5" opacity=".85"/>`;
          }
          for (const [x, y] of pts) s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(3 + R() * 3).toFixed(1)}" fill="#fff2c6"/>`;
        } else {
          s += `<circle cx="${W / 2 - 23}" cy="96" r="41" fill="rgba(170,112,232,.18)" stroke="${P[1]}" stroke-width="1.8"/>`;
          s += `<circle cx="${W / 2 + 23}" cy="96" r="41" fill="rgba(130,216,237,.16)" stroke="${P[2]}" stroke-width="1.8"/>`;
          s += `<circle cx="${W / 2}" cy="72" r="11" fill="none" stroke="#fff2c6" stroke-width="2.4"/>`;
          s += `<line x1="${W / 2}" y1="83" x2="${W / 2}" y2="130" stroke="#fff2c6" stroke-width="2.4" stroke-linecap="round"/>`;
          s += `<line x1="${W / 2}" y1="118" x2="${W / 2 + 10}" y2="118" stroke="#fff2c6" stroke-width="2.4"/><line x1="${W / 2}" y1="127" x2="${W / 2 + 13}" y2="127" stroke="#fff2c6" stroke-width="2.4"/>`;
        }
        break;
      }
    }

    s += `<rect y="${H * 0.78}" width="${W}" height="${H * 0.22}" fill="#090705" opacity=".26"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
  }

  /* ---------------- 大字号清晰排版计算 ---------------- */
  function fontSizeFor(text) {
    const n = text.length;
    if (n <= 14) return ["2.25em", "1.38em"];
    if (n <= 28) return ["1.95em", "1.28em"];
    if (n <= 48) return ["1.68em", "1.2em"];
    if (n <= 75) return ["1.44em", "1.12em"];
    if (n <= 115) return ["1.24em", "1.02em"];
    return ["1.08em", ".94em"];
  }
  function yearsOf(card) {
    const ys = card.editions.map((e) => DATA.editions.find((x) => x.id === e)?.year).filter(Boolean);
    const uniq = [...new Set(ys)];
    return uniq.length > 1 ? `${uniq[0]}–${uniq[uniq.length - 1]}` : (uniq[0] || "1975");
  }
  const specialName = (c) => (c.special === "metacard" ? "[ Pae White 图形元卡 ]" : "[ 空白白卡 · Blank Card ]");
  const getSuitColor = (s) => ({ sound: "#4fc0b5", time: "#6d82e8", form: "#de9f3c", chance: "#e05a52", self: "#76ba5b", mind: "#aa70e8", void: "#e9e4d8" }[s]);

  function cardHTML(card, { back = true } = {}) {
    const S = SUITS[card.suit];
    const pips = DATA.editions.map((e) => `<span class="pip ${card.editions.includes(e.id) ? "on" : ""}" title="${e.name}（${e.year}）">${e.roman}</span>`).join("");
    const text = card.text ? esc(card.text) : card.special === "metacard" ? "◇ ◆ ◇" : "";
    const [fs, fsZh] = fontSizeFor(text || "blank");
    const zhBlock = card.zh ? `<span class="zh-divider"></span><p class="zh-line" style="--fs-zh:${fsZh}">${esc(card.zh)}</p>` : "";
    return `
      <div class="card-inner">
        <div class="card-face card-front">
          <div class="frame">
            <div class="art">${artSVG(card)}</div>
            <div class="ribbon">${S.en}<span class="zh">${S.zh}</span></div>
            <div class="textbox">
              ${text ? `<p class="en-line" style="--fs:${fs}">${text}</p>` : ""}
              ${zhBlock}
            </div>
            <div class="card-foot"><div class="pips">${pips}</div><span>${yearsOf(card)}</span></div>
          </div>
          <div class="gem-num">${card.no}</div>
          <div class="suit-badge"><span>${S.glyph}</span></div>
          <div class="rarity-gem" title="${RARITY[card.rarity].zh} · ${RARITY[card.rarity].en}"></div>
          <div class="sheen"></div>
        </div>
        ${back ? `<div class="card-face card-back card-back-art"></div>` : ""}
      </div>`;
  }

  function makeCard(card, opts = {}) {
    const el = document.createElement("div");
    el.className = `card s-${card.suit} r-${card.rarity}`;
    el.dataset.id = card.id;
    el.innerHTML = cardHTML(card, opts);
    return el;
  }

  function enableTilt(el) {
    const max = 11;
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty("--ry", `${(x - 0.5) * max * 2}deg`);
      el.style.setProperty("--rx", `${(0.5 - y) * max * 2}deg`);
      el.style.setProperty("--mx", `${x * 100}%`);
      el.style.setProperty("--my", `${y * 100}%`);
      el.classList.add("tilting");
    });
    el.addEventListener("pointerleave", () => {
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
      el.classList.remove("tilting");
    });
  }

  /* ================================================================
     抽卡音效合成器（默认开启，首次点击时惰性唤醒 AudioContext）
     ================================================================ */
  const SFX = {
    ctx: null, on: true, out: null,
    ensure() {
      if (!this.on) return false;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        const ctx = (this.ctx = new AC());
        const master = ctx.createGain(); master.gain.value = 0.42;
        const delay = ctx.createDelay(1.5); delay.delayTime.value = 0.34;
        const fb = ctx.createGain(); fb.gain.value = 0.28;
        const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2400;
        delay.connect(lp); lp.connect(fb); fb.connect(delay);
        this.out = ctx.createGain();
        this.out.connect(master); this.out.connect(delay); lp.connect(master);
        master.connect(ctx.destination);
      }
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return true;
    },
    toggle() {
      this.on = !this.on;
      if (this.on) this.ensure();
      return this.on;
    },
    whoosh() {
      if (!this.ensure()) return;
      const ctx = this.ctx, t = ctx.currentTime;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.42), ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 1.5);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 1.4;
      bp.frequency.setValueAtTime(320, t); bp.frequency.exponentialRampToValueAtTime(1900, t + 0.38);
      const g = ctx.createGain(); g.gain.value = 0.14;
      src.connect(bp); bp.connect(g); g.connect(this.out); src.start(t);
    },
    reveal(seed, rarity) {
      if (!this.ensure()) return;
      const ctx = this.ctx, R = rng(seed), t = ctx.currentTime + 0.02;
      // 落桌低频共鸣重音
      const sub = ctx.createOscillator(), sg = ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(135, t);
      sub.frequency.exponentialRampToValueAtTime(46, t + 0.32);
      sg.gain.setValueAtTime(0.28, t);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      sub.connect(sg); sg.connect(this.out); sub.start(t); sub.stop(t + 0.38);

      // 五声音阶泛音风铃
      const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19];
      const base = 261.63 * Math.pow(2, Math.floor(R() * 3) / 12);
      const n = { common: 3, rare: 4, epic: 5, legendary: 7 }[rarity] || 4;
      for (let i = 0; i < n; i++) {
        const semi = scale[Math.floor(R() * scale.length)] + (i === n - 1 && rarity === "legendary" ? 12 : 0);
        const freq = base * Math.pow(2, semi / 12), st = t + i * 0.075;
        [1, 2.005].forEach((m, k) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = k ? "sine" : "triangle"; o.frequency.value = freq * m;
          const v = (0.14 / (k * 2 + 1));
          g.gain.setValueAtTime(0, st);
          g.gain.linearRampToValueAtTime(v, st + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, st + 2.4 / (k + 1));
          o.connect(g); g.connect(this.out); o.start(st); o.stop(st + 2.5);
        });
      }
    },
  };

  /* ================================================================
     日本环境音乐（Kankyō Ongaku）本地卡带机
     5 首曲目均保存在本地 audio/ 目录，零缓冲、零转圈报错
     ================================================================ */
  const PLAYLIST = [
    {
      title: "Water Copy",
      artist: "吉村弘 · Hiroshi Yoshimura",
      album: "Music for Nine Post Cards (1982 · 原美术馆)",
      src: "audio/01-yoshimura-water-copy.mp3",
    },
    {
      title: "GREEN",
      artist: "吉村弘 · Hiroshi Yoshimura",
      album: "GREEN (1986)",
      src: "audio/02-yoshimura-green.mp3",
    },
    {
      title: "Still Park - Ensemble",
      artist: "芦川聪 · Satoshi Ashikawa",
      album: "Still Way / Wave Notation 2 (1982)",
      src: "audio/03-ashikawa-still-park.mp3",
    },
    {
      title: "TALKING（花に水）",
      artist: "细野晴臣 · Haruomi Hosono",
      album: "Watering a Flower (1984 · MUJI 店头环境乐)",
      src: "audio/04-hosono-talking.mp3",
    },
    {
      title: "Glass Chattering",
      artist: "尾岛由郎 · Yoshio Ojima",
      album: "Music for Spiral (1988 · 青山螺旋大厦)",
      src: "audio/05-ojima-glass-chattering.mp3",
    },
  ];

  const Tape = {
    idx: 0,
    audio: null,
    deckEl: null,
    seeking: false,
    synthMode: false,
    synthTimer: null,
    synthPad: null,
    init() {
      this.audio = $("#bgmAudio");
      this.deckEl = $(".tape-deck");
      const sel = $("#trackSelect");
      this.rebuildSelect();

      this.audio.volume = 0.65;
      this.load(0, false);

      $("#playTrackBtn").addEventListener("click", () => this.toggle());
      $("#prevTrackBtn").addEventListener("click", () => this.load((this.idx - 1 + PLAYLIST.length) % PLAYLIST.length, this.isPlaying()));
      $("#nextTrackBtn").addEventListener("click", () => this.load((this.idx + 1) % PLAYLIST.length, this.isPlaying()));
      sel.addEventListener("change", () => this.load(+sel.value, this.isPlaying()));

      $("#volBar").addEventListener("input", (e) => {
        const v = +e.target.value / 100;
        this.audio.volume = v;
        if (this.synthPad) this.synthPad.master.gain.value = v * 0.36;
      });

      const seek = $("#seekBar");
      seek.addEventListener("pointerdown", () => { this.seeking = true; });
      seek.addEventListener("input", () => {
        if (!this.synthMode && isFinite(this.audio.duration)) $("#timeCur").textContent = fmtTime((+seek.value / 1000) * this.audio.duration);
      });
      seek.addEventListener("change", () => {
        if (!this.synthMode && isFinite(this.audio.duration)) this.audio.currentTime = (+seek.value / 1000) * this.audio.duration;
        this.seeking = false;
      });

      this.audio.addEventListener("loadedmetadata", () => {
        this.synthMode = false;
        $("#timeDur").textContent = fmtTime(this.audio.duration);
      });
      this.audio.addEventListener("timeupdate", () => {
        if (this.seeking || this.synthMode) return;
        $("#timeCur").textContent = fmtTime(this.audio.currentTime);
        if (isFinite(this.audio.duration) && this.audio.duration > 0) {
          $("#seekBar").value = Math.round((this.audio.currentTime / this.audio.duration) * 1000);
          $("#timeDur").textContent = fmtTime(this.audio.duration);
        }
      });
      this.audio.addEventListener("play", () => this.syncUI(true));
      this.audio.addEventListener("pause", () => { if (!this.synthMode) this.syncUI(false); });
      this.audio.addEventListener("ended", () => this.load((this.idx + 1) % PLAYLIST.length, true));
      this.audio.addEventListener("error", () => {
        // 若部署在 GitHub Pages（未上传本地 MP3），自动无缝切换至同风格 WebAudio 生成式环境音乐
        const wasPlaying = this.deckEl.classList.contains("playing");
        this.synthMode = true;
        $("#timeDur").textContent = "∞";
        if (wasPlaying) this.startSynth();
      });

      $("#localAudioInput").addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        this.stopSynth();
        const url = URL.createObjectURL(file);
        PLAYLIST.push({
          title: file.name.replace(/\.[^.]+$/, ""),
          artist: "本地导入曲目",
          album: "Local Ambient Audio",
          src: url,
        });
        this.rebuildSelect();
        this.load(PLAYLIST.length - 1, true);
        toast(`已载入本地氛围音乐：${file.name}`);
      });
    },
    isPlaying() {
      return this.synthMode ? !!this.synthTimer : !this.audio.paused;
    },
    rebuildSelect() {
      $("#trackSelect").innerHTML = PLAYLIST.map((t, i) => `<option value="${i}">${i + 1}. ${esc(t.artist.split("·")[0].trim())} — ${esc(t.title)}</option>`).join("");
    },
    load(index, autoplay) {
      this.stopSynth();
      this.synthMode = false;
      this.idx = index;
      const t = PLAYLIST[index];
      $("#trackSelect").value = String(index);
      $("#trackArtist").textContent = t.artist;
      $("#trackTitle").textContent = t.title;
      $("#trackAlbum").textContent = t.album;
      $("#timeCur").textContent = "0:00";
      $("#timeDur").textContent = "--:--";
      $("#seekBar").value = 0;
      this.audio.src = t.src;
      this.audio.load();
      if (autoplay) this.play();
    },
    play() {
      if (this.synthMode) { this.startSynth(); return; }
      this.audio.play().then(() => this.syncUI(true)).catch(() => {
        // 本地 MP3 不存在时自动启用生成式环境音乐（适配 GitHub Pages 在线体验）
        this.synthMode = true;
        $("#timeDur").textContent = "∞";
        this.startSynth();
      });
    },
    startSynth() {
      this.stopSynth();
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = (+$("#volBar").value / 100) * 0.36;
      const delay = ctx.createDelay(2.0); delay.delayTime.value = 0.56;
      const fb = ctx.createGain(); fb.gain.value = 0.42;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1800;
      delay.connect(lp); lp.connect(fb); fb.connect(delay);
      const bus = ctx.createGain();
      bus.connect(master); bus.connect(delay); lp.connect(master);
      master.connect(ctx.destination);

      // 5 套致敬吉村弘/芦川聪/细野晴臣/尾岛由郎的温暖电钢琴与泛音音阶
      const modes = [
        { root: 174.61, notes: [0, 4, 7, 11, 14, 16, 19, 23], wave: "sine" },     // Water Copy (Fmaj9)
        { root: 146.83, notes: [0, 2, 7, 9, 11, 14, 19, 21], wave: "triangle" },  // GREEN (D6/9)
        { root: 196.00, notes: [0, 2, 4, 7, 9, 12, 16, 21], wave: "sine" },       // Still Park (G pentatonic)
        { root: 164.81, notes: [0, 4, 7, 9, 12, 16, 19, 21], wave: "triangle" },  // TALKING
        { root: 220.00, notes: [0, 5, 7, 12, 14, 17, 19, 24], wave: "sine" },     // Glass Chattering
      ];
      const cfg = modes[this.idx % modes.length];
      // 柔和温暖底垫
      const padG = ctx.createGain(); padG.gain.setValueAtTime(0, ctx.currentTime);
      padG.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 2.5);
      const padOscs = [1, 1.5, 2].map((m) => {
        const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = cfg.root * m;
        o.connect(padG); o.start(); return o;
      });
      padG.connect(bus);
      this.synthPad = { ctx, master, padOscs };

      let sec = 0;
      const step = () => {
        const t = ctx.currentTime + 0.03;
        const semi = cfg.notes[Math.floor(Math.random() * cfg.notes.length)];
        const freq = cfg.root * 2 * Math.pow(2, semi / 12);
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = cfg.wave; o.frequency.value = freq;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.18, t + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 4.2);
        o.connect(g); g.connect(bus); o.start(t); o.stop(t + 4.3);
        sec += 2;
        $("#timeCur").textContent = fmtTime(sec);
      };
      step();
      this.synthTimer = setInterval(step, 2100);
      this.syncUI(true);
    },
    stopSynth() {
      if (this.synthTimer) { clearInterval(this.synthTimer); this.synthTimer = null; }
      if (this.synthPad) {
        try { this.synthPad.ctx.close(); } catch {}
        this.synthPad = null;
      }
    },
    toggle() {
      if (this.isPlaying()) {
        if (this.synthMode) { this.stopSynth(); this.syncUI(false); } else this.audio.pause();
      } else {
        this.play();
      }
    },
    syncUI(playing) {
      this.deckEl.classList.toggle("playing", playing);
      $("#playTrackBtn").textContent = playing ? "⏸ 暂停氛围乐" : "▶ 播放氛围乐";
    },
  };

  /* ================================================================
     高燃丝滑抽卡演出 & 三卡抉择（发现）
     ================================================================ */
  const state = { edition: "all", bilingual: true, deck: [], pool: [], history: [], busy: false };

  function poolFor(ed) {
    if (ed === "all") return CARDS;
    if (ed === "official") return CARDS.filter((c) => c.editions.some((x) => x <= 5));
    return CARDS.filter((c) => c.editions.includes(+ed));
  }
  function resetDeck() {
    state.pool = poolFor(state.edition);
    state.deck = shuffle(state.pool);
    updateDeckInfo();
  }
  function updateDeckInfo() {
    $("#deckCount").textContent = `卡盒剩余 ${state.deck.length} / ${state.pool.length} 张`;
    $("#deck").classList.toggle("empty", state.deck.length === 0);
  }

  function triggerImpactFX(stage, anchorEl, rarity) {
    const color = RARITY[rarity].color;
    // 1. 高光闪耀光柱
    const flash = document.createElement("div");
    flash.className = "impact-flash";
    flash.style.setProperty("--c", color);
    anchorEl.appendChild(flash);

    // 2. 冲击波光环（稀有以上双层/三层）
    const waves = rarity === "legendary" ? 3 : rarity === "epic" ? 2 : 1;
    for (let w = 0; w < waves; w++) {
      const ring = document.createElement("div");
      ring.className = "shockwave";
      ring.style.setProperty("--c", color);
      ring.style.animationDelay = `${w * 0.13}s`;
      anchorEl.appendChild(ring);
      setTimeout(() => ring.remove(), 1200);
    }

    // 3. 飞散金芒粒子（纯 GPU transform）
    const count = { common: 22, rare: 30, epic: 38, legendary: 52 }[rarity] || 26;
    const b = document.createElement("div");
    b.className = "burst";
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const dist = 150 + Math.random() * (rarity === "legendary" ? 320 : 230);
      const sz = 5 + Math.random() * (rarity === "legendary" ? 8 : 5);
      const p = document.createElement("i");
      p.style.setProperty("--dx", `${(Math.cos(a) * dist).toFixed(0)}px`);
      p.style.setProperty("--dy", `${(Math.sin(a) * dist).toFixed(0)}px`);
      p.style.setProperty("--sz", `${sz.toFixed(1)}px`);
      p.style.setProperty("--dur", `${(0.75 + Math.random() * 0.45).toFixed(2)}s`);
      p.style.setProperty("--c", i % 3 === 0 ? "#fff3c4" : color);
      b.appendChild(p);
    }
    anchorEl.appendChild(b);

    // 4. 史诗/传说落桌微震感
    if (rarity === "epic" || rarity === "legendary") {
      stage.classList.remove("shake");
      void stage.offsetWidth;
      stage.classList.add("shake");
    }

    setTimeout(() => { flash.remove(); b.remove(); }, 1300);
  }

  function clearStage() {
    const stage = $("#stage");
    stage.classList.add("has-card");
    stage.querySelectorAll(".stage-card-wrap, .discover-wrap").forEach((n) => n.remove());
    return stage;
  }

  /* 手机端：抽牌后把舞台滚到视野中央；桌面端（宽 > 720）完全不动 */
  const isPhoneViewport = () => window.matchMedia("(max-width: 720px), (pointer: coarse) and (orientation: landscape) and (max-height: 560px)").matches;
  function focusStageOnPhone(stage) {
    if (isPhoneViewport() && stage) stage.scrollIntoView({ block: "center" });
  }

  function copyCardText(card) {
    const line = card.text ? `${card.text}${card.zh ? `\n${card.zh}` : ""}\n— Oblique Strategies` : `${specialName(card)}\n— Oblique Strategies`;
    const ok = () => toast("已复制策略词条到剪贴板");
    const legacy = () => {
      try {
        const ta = document.createElement("textarea");
        ta.value = line;
        ta.setAttribute("readonly", "");
        ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, line.length);
        const done = document.execCommand("copy");
        ta.remove();
        done ? ok() : toast("复制失败");
      } catch (e) { toast("复制失败"); }
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(line).then(ok).catch(legacy);
    else legacy();
  }

  function presentSingleCard(card, { instant = false, recordHistory = true } = {}) {
    const stage = clearStage();
    const color = RARITY[card.rarity].color;
    stage.style.setProperty("--burst-c", color);

    const wrap = document.createElement("div"); wrap.className = "stage-card-wrap";
    const fly = document.createElement("div"); fly.className = "fly";
    const el = makeCard(card);
    el.title = "点击放大查看历代版本考据";
    el.addEventListener("click", () => { if (!state.busy) openView(card); });
    fly.appendChild(el);
    wrap.appendChild(fly);

    const tip = document.createElement("div");
    tip.className = "card-tip";
    tip.textContent = `${RARITY[card.rarity].zh}品质 · 点击卡面查看历代原文对照`;
    wrap.appendChild(tip);

    const actions = document.createElement("div"); actions.className = "stage-actions";
    actions.innerHTML = `
      <button class="btn primary" data-act="again">✦ 再抽一张</button>
      <button class="btn accent" data-act="discover">❖ 三卡抉择</button>
      <button class="btn" data-act="copy">复制词条</button>
      <button class="btn ghost" data-act="detail">历代考据</button>`;
    wrap.appendChild(actions);
    stage.appendChild(wrap);
    if (!instant) focusStageOnPhone(stage);

    actions.addEventListener("click", (e) => {
      const act = e.target.closest("[data-act]")?.dataset.act;
      if (act === "again") draw();
      if (act === "discover") discover();
      if (act === "copy") copyCardText(card);
      if (act === "detail") openView(card);
    });

    if (instant) {
      enableTilt(el);
      actions.classList.add("show");
      state.busy = false;
    } else {
      stage.classList.add("summoning");
      const srcR = $("#deck").getBoundingClientRect();
      const cardR = fly.getBoundingClientRect();
      const dx = srcR.left + srcR.width / 2 - (cardR.left + cardR.width / 2);
      const dy = srcR.top + srcR.height / 2 - (cardR.top + cardR.height / 2);
      const sc = Math.max(0.32, srcR.width / cardR.width);
      const inner = el.querySelector(".card-inner");

      SFX.whoosh();

      // 阶段 1 → 2 → 3：从实体卡盒腾空跃起、放大至 1.2 倍高光悬停翻转、再稳稳落桌！
      const moveAnim = fly.animate([
        { transform: `translate3d(${dx.toFixed(0)}px, ${dy.toFixed(0)}px, 0) scale(${sc.toFixed(2)}) rotate(-8deg)`, offset: 0 },
        { transform: "translate3d(0, -26px, 0) scale(1.2) rotate(2deg)", offset: 0.48 },
        { transform: "translate3d(0, 5px, 0) scale(0.97) rotate(-0.5deg)", offset: 0.8 },
        { transform: "translate3d(0, 0, 0) scale(1) rotate(0deg)", offset: 1 },
      ], { duration: 860, easing: "cubic-bezier(.2,.82,.24,1)" });

      const flipAnim = inner.animate([
        { transform: "rotateY(180deg)", offset: 0 },
        { transform: "rotateY(180deg)", offset: 0.34 },
        { transform: "rotateY(-14deg)", offset: 0.72 },
        { transform: "rotateY(4deg)", offset: 0.88 },
        { transform: "rotateY(0deg)", offset: 1 },
      ], { duration: 860, easing: "cubic-bezier(.22,.75,.25,1)" });

      setTimeout(() => {
        triggerImpactFX(stage, fly, card.rarity);
        SFX.reveal(card.seed, card.rarity);
      }, 430);

      const done = () => {
        if (!state.busy) return;
        stage.classList.remove("summoning");
        enableTilt(el);
        actions.classList.add("show");
        state.busy = false;
      };
      flipAnim.onfinish = done;
      moveAnim.onfinish = done;
      setTimeout(done, 920); // 安全兜底，绝不卡死状态
    }

    if (recordHistory) addHistory(card);
  }

  function draw({ instant = false } = {}) {
    if (state.busy) return;
    if (state.deck.length === 0) { resetDeck(); toast("牌盒已抽空，已为你重新洗牌"); }
    const card = state.deck.pop();
    state.busy = true;
    updateDeckInfo();
    presentSingleCard(card, { instant });
  }

  /* 炉石式「三卡抉择（发现）」 */
  function discover({ instant = false } = {}) {
    if (state.busy) return;
    if (state.deck.length < 3) { resetDeck(); toast("剩余不足 3 张，已重新洗牌"); }
    state.busy = true;

    const picks = [state.deck.pop(), state.deck.pop(), state.deck.pop()];
    updateDeckInfo();

    const stage = clearStage();
    stage.style.setProperty("--burst-c", "#6bc4a6");
    if (!instant) stage.classList.add("summoning");

    const wrap = document.createElement("div"); wrap.className = "discover-wrap";
    wrap.innerHTML = `<p class="discover-title">❖ 三卡抉择 · 凭直觉挑出最触动你的一张策略 ❖</p><div class="discover-row"></div>`;
    const row = wrap.querySelector(".discover-row");
    stage.appendChild(wrap);

    const deckR = $("#deck").getBoundingClientRect();
    let settled = 0;
    const finishAll = () => { stage.classList.remove("summoning"); state.busy = false; };

    picks.forEach((card, idx) => {
      const slot = document.createElement("div"); slot.className = "discover-slot";
      const el = makeCard(card);
      const btn = document.createElement("span"); btn.className = "discover-pick"; btn.textContent = "✦ 选定此卡";
      slot.appendChild(el); slot.appendChild(btn);
      row.appendChild(slot);

      if (instant) {
        enableTilt(el);
        if (++settled === 3) finishAll();
      } else {
        const slotR = el.getBoundingClientRect();
        const dx = deckR.left + deckR.width / 2 - (slotR.left + slotR.width / 2);
        const dy = deckR.top + deckR.height / 2 - (slotR.top + slotR.height / 2);
        const sc = Math.max(0.35, deckR.width / slotR.width);
        const inner = el.querySelector(".card-inner");
        inner.style.transform = "rotateY(180deg)";

        setTimeout(() => {
          SFX.whoosh();
          el.animate([
            { transform: `translate3d(${dx.toFixed(0)}px, ${dy.toFixed(0)}px, 0) scale(${sc.toFixed(2)})`, opacity: 0.45 },
            { transform: "translate3d(0, -16px, 0) scale(1.06)", opacity: 1, offset: 0.65 },
            { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1 },
          ], { duration: 640, easing: "cubic-bezier(.2,.78,.22,1)" });

          const flip = inner.animate([
            { transform: "rotateY(180deg)", offset: 0 },
            { transform: "rotateY(180deg)", offset: 0.38 },
            { transform: "rotateY(-10deg)", offset: 0.8 },
            { transform: "rotateY(0deg)", offset: 1 },
          ], { duration: 680, easing: "ease-in-out" });

          setTimeout(() => { SFX.reveal(card.seed, card.rarity); }, 360);
          flip.onfinish = () => {
            inner.style.transform = "";
            enableTilt(el);
            if (++settled === 3) finishAll();
          };
        }, idx * 140);
      }

      slot.addEventListener("click", () => {
        if (state.busy) return;
        picks.forEach((other) => { if (other.id !== card.id) state.deck.unshift(other); });
        state.deck = shuffle(state.deck);
        updateDeckInfo();
        presentSingleCard(card, { instant: true, recordHistory: true });
        const flyEl = $("#stage .fly");
        if (flyEl) triggerImpactFX(stage, flyEl, card.rarity);
        SFX.reveal(card.seed, card.rarity);
      });
    });

    if (!instant) { focusStageOnPhone(stage); setTimeout(finishAll, 1150); }
  }

  function addHistory(card) {
    state.history.unshift(card.id);
    $("#historyCount").textContent = state.history.length;
    const empty = $("#historyEmpty");
    if (empty) empty.remove();

    const S = SUITS[card.suit];
    const b = document.createElement("button");
    b.className = "history-item";
    b.style.setProperty("--suit", getSuitColor(card.suit));
    b.innerHTML = `
      <span class="hi-icon">${S.glyph}</span>
      <span class="hi-body">
        <span class="hi-en">${card.text ? esc(card.text) : specialName(card)}</span>
        ${card.zh ? `<span class="hi-zh">${esc(card.zh)}</span>` : ""}
      </span>`;
    b.onclick = () => openView(card);
    $("#historyList").prepend(b);
  }

  let toastTimer;
  function toast(msg) {
    let t = $("#toast");
    if (!t) {
      t = document.createElement("div"); t.id = "toast";
      Object.assign(t.style, {
        position: "fixed", left: "50%", bottom: "26px", transform: "translateX(-50%)",
        padding: "10px 20px", background: "rgba(22,16,10,.95)", border: "1px solid rgba(223,184,96,.55)",
        borderRadius: "9px", zIndex: 200, fontFamily: "var(--zh)", fontSize: "14px",
        color: "var(--gold-hi)", boxShadow: "0 12px 32px rgba(0,0,0,.7)", transition: "opacity .25s", pointerEvents: "none",
      });
      document.body.appendChild(t);
    }
    t.textContent = msg; t.style.opacity = 1;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.style.opacity = 0), 2100);
  }

  /* ---------------- 弹窗与单卡放大检视 ---------------- */
  function openModal(id) { $(id).hidden = false; }
  function closeModals() { document.querySelectorAll(".modal").forEach((m) => (m.hidden = true)); }
  document.addEventListener("click", (e) => {
    if (e.target.matches("[data-close]") || e.target.classList.contains("modal")) closeModals();
  });

  function openView(card) {
    const holder = $("#viewCard"); holder.innerHTML = "";
    const el = makeCard(card, { back: false });
    el.style.setProperty("--cw", "min(390px, 72vh / 1.42)");
    holder.appendChild(el); enableTilt(el);
    const S = SUITS[card.suit], Rr = RARITY[card.rarity];
    const eds = card.editions.map((e) => DATA.editions.find((x) => x.id === e)).filter(Boolean).map((e) => `${e.name}（${e.year}）`).join("、");
    const variants = Object.entries(card.variants || {}).filter(([, t]) => t !== card.text && !card.special);
    $("#viewInfo").innerHTML = `
      <h3>${card.text ? esc(card.text) : specialName(card)}</h3>
      ${card.zh ? `<p class="view-zh">${esc(card.zh)}</p>` : ""}
      <div>
        <span class="tag" style="color:${getSuitColor(card.suit)}">${S.glyph} ${S.zh} · ${S.en}</span>
        <span class="tag" style="color:${Rr.color}">◆ ${Rr.zh} · ${Rr.en}</span>
      </div>
      <p>典藏编号：<b>#${String(card.no).padStart(3, "0")}</b><br/>收录版本：${eds}</p>
      ${variants.length ? `<div class="variants">历代版本原文措辞差异：<ul>${variants.map(([ed, t]) => {
        const edObj = DATA.editions.find((x) => x.id === +ed);
        return `<li>${edObj ? edObj.name : "第" + ed + "版"}：${esc(t)}</li>`;
      }).join("")}</ul></div>` : ""}
      ${card.special === "blank" ? `<p class="variants">官方实体盒装中确实附有空白白卡，邀使用者亲手写下属于自己的破局策略。</p>` : ""}
      ${card.special === "metacard" ? `<p class="variants">1996 年第 4 版中由艺术家 Pae White 设计的“非空白图形元卡”，以纯视觉符号代替语言指令。</p>` : ""}
      <div class="view-btns">
        <button class="btn primary" id="viewCopyBtn">复制中英词条</button>
      </div>`;
    $("#viewCopyBtn").onclick = () => copyCardText(card);
    openModal("#viewModal");
  }

  /* ---------------- 全卡图鉴 ---------------- */
  let galleryBuilt = false;
  function buildGalleryFilters() {
    $("#suitFilter").innerHTML = `<option value="">全部花色（7 类）</option>` + Object.entries(SUITS).map(([k, s]) => `<option value="${k}">${s.glyph} ${s.zh} · ${s.en}</option>`).join("");
    $("#rarityFilter").innerHTML = `<option value="">全部稀有度</option>` + Object.entries(RARITY).map(([k, r]) => `<option value="${k}">◆ ${r.zh}（${r.en}）</option>`).join("");
    ["#suitFilter", "#rarityFilter"].forEach((s) => $(s).addEventListener("change", renderGallery));
    $("#searchInput").addEventListener("input", renderGallery);
    galleryBuilt = true;
  }
  function renderGallery() {
    if (!galleryBuilt) buildGalleryFilters();
    const q = $("#searchInput").value.trim().toLowerCase(), suit = $("#suitFilter").value, rar = $("#rarityFilter").value;
    const list = poolFor(state.edition).filter((c) =>
      (!suit || c.suit === suit) &&
      (!rar || c.rarity === rar) &&
      (!q || (c.text + " " + c.zh + " " + Object.values(c.variants).join(" ")).toLowerCase().includes(q))
    );
    const grid = $("#galleryGrid"); grid.innerHTML = "";
    const frag = document.createDocumentFragment();
    list.forEach((c) => { const el = makeCard(c, { back: false }); el.onclick = () => openView(c); frag.appendChild(el); });
    grid.appendChild(frag);
    const sel = $("#editionSelect");
    const edName = sel.options[sel.selectedIndex]?.text || "全部版本";
    const counts = Object.keys(RARITY).map((k) => `${RARITY[k].zh} ${list.filter((c) => c.rarity === k).length}`).join(" · ");
    $("#galleryMeta").textContent = `${edName} · 当前匹配 ${list.length} 张 · ${counts}（点击任意卡牌可放大检视）`;
  }

  /* ---------------- 权威档案考据与音乐说明 ---------------- */
  function renderAbout() {
    const rows = DATA.editions.map((e) => `<tr><td><b>${e.roman}</b> · ${e.name}</td><td>${e.year}</td><td>${e.count} 张</td><td>${esc(e.source)}</td></tr>`).join("");
    const musicRows = PLAYLIST.slice(0, 5).map((t, i) => `<tr><td>0${i + 1}</td><td><b>${esc(t.title)}</b></td><td>${esc(t.artist)}</td><td>${esc(t.album)}</td></tr>`).join("");
    $("#aboutBody").innerHTML = `
      <p><b>《斜向策略》（Oblique Strategies: Over One Hundred Worthwhile Dilemmas）</b>由英国氛围音乐之父 <b>Brian Eno</b> 与画家 <b>Peter Schmidt</b> 于 1975 年创作。我们将它置于一间<b>深夜胡桃木聆听室牌桌</b>上：左侧是 1975 黑金卡盒与黄铜台灯，中央是内嵌墨绿丝绒牌垫，右侧是一台播放 1980 年代日本环境音乐（Kankyō Ongaku）的复古磁带机与灵感手札。</p>
      <h3>一、全版本权威文字存档（共 ${CARDS.length} 张独立策略卡）</h3>
      <table><tr><th>版本</th><th>年份</th><th>原始张数</th><th>考据来源</th></tr>${rows}</table>
      <h3>二、桌面磁带机内置日本环境音乐（Kankyō Ongaku）曲单</h3>
      <p>呼应 Brian Eno 对 1980 年代日本环境音乐浪潮的启发，右侧卡带机已<b>本地内置</b>四位代表音乐家的 5 首经典曲目（音频文件保存在本地 <code>audio/</code> 目录，零网络延迟即点即播）：</p>
      <table><tr><th>#</th><th>曲名</th><th>音乐家</th><th>出处专辑</th></tr>${musicRows}</table>
      <h3>三、稀有度设计</h3>
      <p><span class="legend-gem" style="background:${RARITY.common.color}"></span><b>普通（67 张）</b>：五代官方盒装全勤经典 ·
      <span class="legend-gem" style="background:${RARITY.rare.color}"></span><b>稀有（52 张）</b>：跨越 3–4 代官方盒装 ·
      <span class="legend-gem" style="background:${RARITY.epic.color}"></span><b>史诗（24 张）</b>：仅见于 2 代盒装 ·
      <span class="legend-gem" style="background:${RARITY.legendary.color}"></span><b>传说（27 张）</b>：单代孤本或 Eno 日记未刊拾遗</p>`;
  }

  /* ---------------- 桌面暖光浮尘（轻量 Canvas） ---------------- */
  function ambientDust() {
    const c = $("#ambient"), ctx = c.getContext("2d");
    let w, h; const dots = [];
    const resize = () => { w = c.width = innerWidth; h = c.height = innerHeight; };
    resize(); addEventListener("resize", resize);
    for (let i = 0; i < 42; i++) dots.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + 0.4, v: Math.random() * 0.00016 + 0.00005, p: Math.random() * 6 });
    (function frame(t) {
      ctx.clearRect(0, 0, w, h);
      dots.forEach((d) => {
        d.y -= d.v; if (d.y < -0.02) { d.y = 1.02; d.x = Math.random(); }
        const a = 0.16 + Math.sin(t / 1600 + d.p) * 0.12;
        ctx.beginPath(); ctx.arc(d.x * w, d.y * h, d.r, 0, 6.283);
        ctx.fillStyle = `rgba(255,232,170,${a})`; ctx.fill();
      });
      requestAnimationFrame(frame);
    })(0);
  }

  /* ---------------- 初始化 ---------------- */
  function init() {
    const sel = $("#editionSelect");
    const officialCount = poolFor("official").length;
    sel.innerHTML =
      `<option value="all">全典藏合集 · 含日记拾遗（${CARDS.length} 张）</option>` +
      `<option value="official">五代官方盒装合集（${officialCount} 张）</option>` +
      DATA.editions.map((e) => `<option value="${e.id}">${e.name} · ${e.year}（${poolFor(e.id).length} 张）</option>`).join("");
    sel.addEventListener("change", () => {
      state.edition = sel.value; resetDeck(); toast(`已切换牌组：${sel.options[sel.selectedIndex].text}`);
      if (!$("#galleryModal").hidden) renderGallery();
    });

    $("#deck").addEventListener("click", () => draw());
    $("#drawOneBtn").addEventListener("click", () => draw());
    $("#discoverBtn").addEventListener("click", () => discover());
    $("#shuffleBtn").addEventListener("click", () => { resetDeck(); toast("卡盒已重新洗匀"); });

    const toggleLamp = () => {
      const on = document.body.classList.toggle("lamp-on");
      $("#lampBtn").textContent = on ? "台灯：暖亮" : "台灯：微暗";
      $("#lampBtn").setAttribute("aria-pressed", on);
    };
    $("#lampBtn").addEventListener("click", toggleLamp);
    $("#lampProp").addEventListener("click", toggleLamp);

    $("#langBtn").addEventListener("click", (e) => {
      state.bilingual = !state.bilingual;
      document.body.classList.toggle("lang-en", !state.bilingual);
      e.currentTarget.textContent = state.bilingual ? "卡面：中英" : "卡面：纯英";
      e.currentTarget.setAttribute("aria-pressed", state.bilingual);
    });

    $("#soundBtn").addEventListener("click", (e) => {
      const on = SFX.toggle();
      e.currentTarget.textContent = on ? "抽卡音效：开" : "抽卡音效：关";
      e.currentTarget.setAttribute("aria-pressed", on);
    });

    $("#galleryBtn").addEventListener("click", () => { renderGallery(); openModal("#galleryModal"); });
    $("#aboutBtn").addEventListener("click", () => { renderAbout(); openModal("#aboutModal"); });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") return closeModals();
      if ((e.code === "Space" || e.key === "Enter") && document.querySelectorAll(".modal:not([hidden])").length === 0 && !["INPUT", "SELECT", "BUTTON"].includes(e.target.tagName)) {
        e.preventDefault(); draw();
      }
    });

    resetDeck();
    Tape.init();
    ambientDust();

    const params = new URLSearchParams(location.search);
    if (params.get("card")) {
      const idx = Math.max(1, Math.min(CARDS.length, +params.get("card"))) - 1;
      presentSingleCard(CARDS[idx], { instant: true });
    } else if (params.get("discover")) {
      discover({ instant: true });
    } else if (params.get("gallery")) {
      renderGallery(); openModal("#galleryModal");
    }
  }

  init();
})();
