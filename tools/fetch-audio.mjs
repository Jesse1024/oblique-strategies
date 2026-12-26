// 可选脚本：为本地环境下载 5 首日本环境音乐（Kankyō Ongaku）试听音频至 audio/ 目录
// 用法：node tools/fetch-audio.mjs （或 npm run fetch:audio）
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const audioDir = join(root, "audio");

const TRACKS = [
  { id: "525241110",  file: "01-yoshimura-water-copy.mp3",     label: "吉村弘 - Water Copy (1982)" },
  { id: "1435412216", file: "02-yoshimura-green.mp3",          label: "吉村弘 - GREEN (1986)" },
  { id: "2071212000", file: "03-ashikawa-still-park.mp3",      label: "芦川聪 - Still Park - Ensemble (1982)" },
  { id: "1495060471", file: "04-hosono-talking.mp3",           label: "细野晴臣 - TALKING / 花に水 (1984)" },
  { id: "1368550160", file: "05-ojima-glass-chattering.mp3",   label: "尾岛由郎 - Glass Chattering (1988)" },
];

await mkdir(audioDir, { recursive: true });

for (const t of TRACKS) {
  const url = `https://music.163.com/song/media/outer/url?id=${t.id}.mp3`;
  process.stdout.write(`正在获取 ${t.label} ... `);
  try {
    const res = await fetch(url, { redirect: "follow" });
    const ct = res.headers.get("content-type") || "";
    if (!res.ok || !ct.includes("audio")) {
      console.log(`跳过 (${res.status} ${ct})`);
      continue;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    await writeFile(join(audioDir, t.file), buf);
    console.log(`完成 (${(buf.length / 1048576).toFixed(2)} MB)`);
  } catch (err) {
    console.log(`失败 (${err.message})`);
  }
}
console.log("提示：即便不下载本地 MP3，网页磁带机也会自动启用内置 WebAudio 生成式环境音乐。");
