// 从 sources/ 中的权威原始存档构建 data/strategies.js
// 用法：node tools/build-data.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = (f) => readFileSync(join(root, "sources", f), "utf8");

const decode = (s) =>
  s.replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#39;|&rsquo;|&lsquo;/g, "'").replace(/&nbsp;/g, " ")
   .replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

// ---------- 1. rtqe.net（Gregory Taylor）第 1–4 版逐字档案 ----------
function parseRtqe(file) {
  const html = src(file);
  const out = [];
  for (const m of html.matchAll(/<P>([\s\S]*?)<\/P>/gi)) {
    const t = decode(m[1]);
    if (!t || /^back$/i.test(t) || /^Note:/i.test(t) || /Oblique Strategies ©|This web page/i.test(t)) continue;
    out.push(t);
  }
  return out;
}

// ---------- 2. 第 5 版（2001 实体盒装数字化：hobgoblina/oblique-strategies） ----------
// 注：该仓库 card0..card107 为 2001 第 5 版实体卡（其中 card6/card7 为早期版署名卡，card108..121 为早期版精选增补，
// 另据该仓库 commit 67bb88b 记录，实体盒内含 1 张空白白卡 [blank white card]）。
function parseEd5() {
  const yaml = src("hobgoblina_en.yaml");
  const map = new Map();
  for (const line of yaml.split(/\r?\n/)) {
    const m = line.match(/^(card\d+(?:Option\d+|Contributor)?):\s*(.+)$/);
    if (!m) continue;
    let val = m[2].trim();
    if ((val.startsWith("'") && val.endsWith("'")) || (val.startsWith('"') && val.endsWith('"'))) {
      val = val.slice(1, -1).replace(/''/g, "'");
    }
    val = val.replace(/\\n/g, " / ").replace(/\s+/g, " ").trim();
    map.set(m[1], val);
  }
  const out = [];
  for (let i = 0; i <= 107; i++) {
    if (i === 6 || i === 7) continue; // Ritva Saarikko & Arto Lindsay 属于第 1–2 版早期增补
    const base = map.get(`card${i}`);
    if (!base) continue;
    const opts = [];
    for (let o = 0; map.has(`card${i}Option${o}`); o++) opts.push(map.get(`card${i}Option${o}`));
    const contrib = map.get(`card${i}Contributor`);
    if (opts.length) {
      const head = base.replace(/:$/, "");
      out.push(`${head} ${opts.map((x) => `-${x}`).join(" ")}`);
    } else if (contrib) {
      out.push(`${base} (given by ${contrib})`);
    } else {
      out.push(base);
    }
  }
  out.push("[blank white card]");
  return out;
}

// ---------- 3. Eno 手稿与日记拾遗（rtqe.net EditionOther.html 记录的 1978 采访手稿 + 1995 日记条目） ----------
function parseDiary() {
  if (!existsSync(join(root, "sources", "rtqe_EditionOther.html"))) return [];
  const html = src("rtqe_EditionOther.html");
  const out = [];
  // 1978 Creem 采访中 Eno 朗读笔记本中未收入正式盒装的一条
  if (/Put it where it will be found/i.test(html)) {
    out.push("Put it where it will be found");
  }
  const diaryIdx = html.indexOf('<A NAME="diary">');
  const wholeIdx = html.indexOf('<A NAME="wholearth">');
  if (diaryIdx !== -1 && wholeIdx !== -1) {
    const seg = html.slice(diaryIdx, wholeIdx);
    const bq = seg.match(/<BLOCKQUOTE>([\s\S]*?)<\/BLOCKQUOTE>/i);
    if (bq) {
      for (const m of bq[1].matchAll(/<P>([\s\S]*?)(?=<\/P>|<P>|$)/gi)) {
        let t = decode(m[1]).replace(/\s*\(\d+\s+[A-Za-z]+\)\s*$/, "").trim();
        t = t.replace(/\s*-\s*from Stewart Brand$/i, " (from Stewart Brand)");
        if (t) out.push(t);
      }
    }
  }
  return out;
}

const editions = [
  { id: 1, roman: "I",   official: true,  name: "第 1 版", year: "1975", source: "rtqe.net · Gregory Taylor 权威档案（初版签名编号 500 套）", items: parseRtqe("rtqe_Ed1.html") },
  { id: 2, roman: "II",  official: true,  name: "第 2 版", year: "1978", source: "rtqe.net · Gregory Taylor 权威档案", items: parseRtqe("rtqe_Ed2.html") },
  { id: 3, roman: "III", official: true,  name: "第 3 版", year: "1979", source: "rtqe.net · Gregory Taylor 权威档案", items: parseRtqe("rtqe_Ed3.html") },
  { id: 4, roman: "IV",  official: true,  name: "第 4 版", year: "1996", source: "rtqe.net · Gregory Taylor 权威档案（Peter Norton 限量多语种版英文条目）", items: parseRtqe("rtqe_Ed4.html") },
  { id: 5, roman: "V",   official: true,  name: "第 5 版", year: "2001", source: "2001 第 5 版实体盒装逐卡数字化（Fifth, again slightly revised edition）", items: parseEd5() },
  { id: 6, roman: "拾",  official: false, name: "Eno 日记拾遗", year: "1996", source: "rtqe.net · Eno《A Year With Swollen Appendices》日记与 1978 笔记本未刊条目", items: parseDiary() },
];

// ---------- 4. 合并：同一条策略在不同版本中措辞略异 → 合并为一张卡，保留全部版本原文 ----------
const SPECIAL = {
  "[blank white card]": { special: "blank" },
  "pae white's non-blank graphic metacard": { special: "metacard" },
};
const norm = (s) =>
  s.toLowerCase()
   .replace(/\s*\((given by|from) [^)]*\)\s*$/i, "")
   .replace(/honour/g, "honor").replace(/judgement/g, "judgment").replace(/colour/g, "color")
   .replace(/ise\b/g, "ize").replace(/ising\b/g, "izing").replace(/isation/g, "ization")
   .replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

// 同一条策略在历代（尤其第 4 版精简改写与第 5 版微调）中的不同措辞 → 归并
const ALIAS_RAW = [
  ["Abandon normal instructions", "Abandon normal instruments"],
  ["Abandon desire", "Disconnect from desire"],
  ["Adding on", "Accretion"],
  ["Allow an easement (an easement is the abandonment of structure)", "Allow an easement (an easement is the abandonment of a stricture)"],
  ["Always the first steps", "Always first steps"],
  ["Be less critical", "Be less critical more often"],
  ["Change ambiguities to specifics", "Remove ambiguities and convert to specifics"],
  ["Change specifics to ambiguities", "Remove specifics and convert to ambiguities"],
  ["Change nothing and continue consistently", "Change nothing and continue with immaculate consistency"],
  ["Children - speaking - singing", "Children's voices -speaking -singing"],
  ["Children -speaking -singing", "Children's voices -speaking -singing"],
  ["Consider transitions", "Are there sections? Consider transitions"],
  ["Destroy nothing; Destroy the most important thing", "Destroy -nothing -the most important thing"],
  ["Discover your formulas and abandon them", "Discover the recipes you are using and abandon them"],
  ["Display your talent", "Don't be frightened to display your talents"],
  ["Distort time", "Distorting time"],
  ["Do something sudden, destructive and unpredictable", "Make a sudden, destructive unpredictable action; incorporate"],
  ["Don't avoid what is easy", "Don't be afraid of things because they're easy to do"],
  ["Faced with a choice do both", "Faced with a choice, do both"],
  ["Find a safe part and use it as an anchor", "Define an area as 'safe' and use it as an anchor"],
  ["Go to an extreme, come part way back", "Go to an extreme, move back to a more comfortable place"],
  ["Feedback recordings into an acoustic situation", "Feed the recording back out of the medium"],
  ["Intentions - nobility of - humility of - credibility of", "Intentions -credibility of -nobility of -humility of"],
  ["Intentions -nobility of -humility of -credibility of", "Intentions -credibility of -nobility of -humility of"],
  ["Is the tuning intonation correct?", "Is the tuning appropriate?"],
  ["Is the intonation correct?", "Is the tuning appropriate?"],
  ["Look at a very small object, look at its centre", "A very small object - Its centre"],
  ["It is simply a matter or work", "Simply a matter of work"],
  ["Magnify the most difficult details", "Look closely at the most embarrassing details and amplify them"],
  ["Make what's perfect more human", "Humanise something free of error"],
  ["Move towards the unimportant", "Towards the insignificant"],
  ["Once the search has begun, something will be found", "Once the search is in progress, something will be found"],
  ["Openly resist change", "Overtly resist change"],
  ["Question the heroic", "Question the heroic approach"],
  ["Remember quiet evenings", "Remember .those quiet evenings"],
  ["Slow preparation..Fast execution", "Slow preparation, fast execution"],
  ["State the problem as clearly as possible", "State the problem in words as clearly as possible"],
  ["Take away the important parts", "Take away the elements in order of apparent non-importance"],
  ["The most easily forgotten thing is the most important", "The most important thing is the thing most easily forgotten"],
  ["Think -Inside the work -Outside the work", "Think - inside the work -outside the work"],
  ["Try faking it!", "Try faking it"],
  ["Try faking it.", "Try faking it"],
  ["Use cliches", "Don't be frightened of cliches"],
  ["Use your own ideas", "You don't have to be ashamed of using your own ideas"],
  ["Voice nagging suspicions", "Voice your suspicions"],
  ["Where's the edge? / Where does the frame start?", "Where is the edge?"],
  ["Which elements can be grouped?", "Which parts can be grouped?"],
  ["Which frame would make this look right?", "What context would look right?"],
  ["Who should be doing this job? / How would they do it?", "How would someone else do it?"],
  ["When is it for? Who is it for?", "When is it for?"],
  ["Your mistake was a hidden intention", "Honor thy error as a hidden intention"],
  ["Imagine the music as a moving chain or caterpillar", "What are the sections sections of? Imagine a caterpillar moving"],
  ["What are you really thinking about just now? Incorporate", "What are you really thinking about just now?"],
  ["What are you really thinking about just now? incorporate", "What are you really thinking about just now?"],
  ["What were you really thinking about just now?", "What are you really thinking about just now?"],
  ["Shut the door and listen from outside", "Go outside. Shut the door."],
  ["Lowest common denominator check -single beat -single note -single riff", "Lowest common denominator"],
  ["Is something missing?", "Is there something missing?"],
  ["Would anyone want it?", "Would anybody want it?"],
];
const ALIAS = new Map(ALIAS_RAW.map(([a, b]) => [norm(a), norm(b)]));
const canon = (raw) => { const k = norm(raw); return ALIAS.get(k) || k; };

function lev(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j), cur = new Array(n + 1);
  for (let i = 1; i <= m; i++) {
    cur[0] = i;
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    [prev, cur] = [cur, prev];
  }
  return prev[n];
}
const similar = (a, b) => a === b || (Math.min(a.length, b.length) >= 10 && 1 - lev(a, b) / Math.max(a.length, b.length) >= 0.86);

const cards = [];
for (const ed of editions) {
  for (const raw of ed.items) {
    const sp = SPECIAL[raw.toLowerCase()];
    const key = sp ? sp.special : canon(raw);
    const match = (c) => (sp ? c.special === sp.special : !c.special && c.keys.some((k) => similar(k, key)));
    if (cards.some((c) => c.editions.includes(ed.id) && match(c))) continue;
    let card = cards.find((c) => !c.editions.includes(ed.id) && match(c));
    if (!card) { card = { keys: [], editions: [], variants: {}, ...(sp || {}) }; cards.push(card); }
    card.keys.push(key);
    card.editions.push(ed.id);
    card.variants[ed.id] = raw;
  }
}

// 展示措辞优先级：第 5 版 / 第 3 版 / 第 2 版 / 第 1 版 / 第 4 版 / 日记拾遗
// （注：对 Allow an easement 保留 rtqe 校对过的 stricture 拼写）
const PREF = [3, 2, 1, 5, 4, 6];
for (const c of cards) {
  const ed = PREF.find((e) => c.variants[e]);
  c.text = c.special ? "" : c.variants[ed];
  c.editions.sort((a, b) => a - b);
}
cards.sort((a, b) => (a.special ? 1 : 0) - (b.special ? 1 : 0) || norm(a.text).localeCompare(norm(b.text)));
cards.forEach((c, i) => { c.id = "os" + String(i + 1).padStart(3, "0"); delete c.keys; });

const out = {
  generated: new Date().toISOString(),
  editions: editions.map(({ items, ...e }) => ({ ...e, count: items.length })),
  cards: cards.map(({ id, text, editions, variants, special }) => ({ id, text, editions, variants, ...(special ? { special } : {}) })),
};
writeFileSync(join(root, "data", "strategies.js"),
  "// 自动生成：node tools/build-data.mjs —— 卡牌文字 © Brian Eno / Peter Schmidt\nwindow.OS_DATA = " + JSON.stringify(out, null, 1) + ";\n");

console.log(editions.map((e) => `${e.name} (${e.year}): ${e.items.length}`).join("\n"));
console.log("合并后卡牌总数:", cards.length);
const byCount = [1, 2, 3, 4, 5, 6].map((n) => `${n}版:${cards.filter((c) => c.editions.length === n).length}`).join("  ");
console.log("按出现版本数:", byCount);
