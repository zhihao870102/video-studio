// 產生 public/licenses/：把所有隨網站散布的套件授權收成一頁
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "public/licenses");
const dirs = execSync("npm ls --omit=dev --all --parseable", { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim().split("\n").slice(1);
dirs.push(path.join(root, "node_modules/@mediabunny/aac-encoder"), path.join(root, "node_modules/tailwindcss"));
const seen = new Map();
for (const dir of dirs) {
	const file = path.join(dir, "package.json");
	if (!fs.existsSync(file)) continue;
	const pkg = JSON.parse(fs.readFileSync(file, "utf8"));
	// 只有 Node 用得到的套件不會進到網頁裡
	if (/^(onnxruntime-node|sharp|@img\/|@types\/|csstype|typescript)/.test(pkg.name)) continue;
	const texts = [];
	const collect = (d, depth) => {
		for (const f of fs.readdirSync(d, { withFileTypes: true })) {
			const p = path.join(d, f.name);
			if (f.isDirectory()) { if (/^licenses?$/i.test(f.name) || depth) collect(p, depth + 1); }
			else if (/licen[sc]e|notice|copying/i.test(f.name) || depth) texts.push(`[${path.relative(dir, p)}]\n${fs.readFileSync(p, "utf8").trim()}`);
		}
	};
	collect(dir, 0);
	const repo = typeof pkg.repository === "string" ? pkg.repository : pkg.repository?.url;
	seen.set(`${pkg.name}@${pkg.version}`, { name: pkg.name, version: pkg.version, license: pkg.license ?? "見內文", url: pkg.homepage ?? repo?.replace(/^git\+/, "") ?? `https://www.npmjs.com/package/${pkg.name}`, text: texts.join("\n\n") });
}
const list = [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
fs.writeFileSync(path.join(out, "third-party.txt"), list.map((p) => `${"=".repeat(72)}\n${p.name} ${p.version}\n授權：${p.license}\n來源：${p.url}\n\n${p.text || "（套件未附授權全文，請見來源）"}\n`).join("\n"));
fs.copyFileSync(path.join(root, "licenses/Cutia-MIT.txt"), path.join(out, "Cutia-MIT.txt"));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const link = (u, t) => `<a href="${esc(u)}">${esc(t)}</a>`;
const main = [
	["Cutia", "MIT", "https://github.com/msgbyte/cutia", "本站改作的原始專案。Cutia 又源自 OpenCut（MIT）。"],
	["Mediabunny", "MPL-2.0", "https://mediabunny.dev", "讀取與輸出影片。未修改原始碼。"],
	["@mediabunny/aac-encoder", "MPL-2.0，內含 FFmpeg（LGPL-2.1）", "https://github.com/Vanilagy/mediabunny", "瀏覽器不能輸出 AAC 聲音時的備用編碼器。未修改原始碼。"],
	["Transformers.js", "Apache-2.0", "https://github.com/huggingface/transformers.js", "在瀏覽器裡跑語音辨識。"],
	["ONNX Runtime Web", "MIT", "https://github.com/microsoft/onnxruntime", "語音辨識的運算核心。"],
	["Whisper", "Apache-2.0／MIT", "https://huggingface.co/onnx-community", "OpenAI 的語音辨識模型，用到時才從 Hugging Face 下載。"],
	["opencc-js", "MIT 與 Apache-2.0", "https://github.com/nk2028/opencc-js", "把辨識結果轉成台灣用字。"],
	["wavesurfer.js", "BSD-3-Clause", "https://wavesurfer.xyz", "聲音波形。"],
	["Hugeicons、Lucide", "MIT、ISC", "https://hugeicons.com", "圖示。"],
	["粉圓、思源黑體等字型", "OFL-1.1", "https://fonts.google.com", "由 Google Fonts 載入。"],
];
fs.writeFileSync(path.join(out, "index.html"), `<!doctype html>
<html lang="zh-Hant-TW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>授權與來源｜剪輯工作台</title>
<style>body{margin:0;background:#2A2A2A;color:#EDEBE6;font:16px/1.7 "Noto Sans TC",system-ui,sans-serif}main{max-width:800px;margin:0 auto;padding:40px 16px 64px}h1{font-weight:400;font-size:28px}a{color:#CDBB8F;text-underline-offset:4px}dl{margin:24px 0}dt{border-top:1px solid #45423E;padding-top:16px}dd{margin:0 0 16px;color:#C9C5BD}</style></head>
<body><main><p><a href="../">回到剪輯工作台</a></p><h1>授權與來源</h1>
<p>剪輯工作台改作自開源專案 Cutia，以 MIT 授權公開。範例影片和配樂是自行產生的。</p>
<dl>${main.map(([n, l, u, d]) => `<dt>${link(u, n)}（${esc(l)}）</dt><dd>${esc(d)}</dd>`).join("\n")}</dl>
<p>${link("Cutia-MIT.txt", "Cutia 授權全文")}　${link("third-party.txt", `全部 ${list.length} 個套件的授權全文`)}</p>
</main></body></html>\n`);
console.log(list.length, "個套件；沒有附全文：", list.filter((p) => !p.text).map((p) => p.name).join(" "));
