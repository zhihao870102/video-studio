import { createRoot } from "react-dom/client";
import "@/styles/app.css";
import { EditorCore } from "@/core";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { usePathname } from "@/lib/navigation";
import { EditorPage } from "@/pages/Editor";
import { HomePage } from "@/pages/Home";

function App() {
	const id = usePathname().match(/^\/edit\/([\w-]+)/)?.[1];
	return <TooltipProvider><Toaster />{id ? <EditorPage id={id} /> : <HomePage />}</TooltipProvider>;
}
// 除錯用：在主控台輸入 studio 可以看到目前的編輯狀態
(window as unknown as { studio: EditorCore }).studio = EditorCore.getInstance();
const root = document.getElementById("root") as HTMLElement;
// 影片編解碼需要 WebCodecs；沒有的話先講清楚，不要讓人匯入後才發現不能用
if (!("VideoDecoder" in window) || !("VideoEncoder" in window)) {
	root.innerHTML = '<main style="max-width:36em;margin:15vh auto;padding:0 24px"><h1 class="t-page">這個瀏覽器還不能剪影片</h1><p>請用最新版的 Chrome 或 Edge 開啟。iPhone、iPad 請先更新系統，再用 Safari 開啟。</p></main>';
} else createRoot(root).render(<App />);
if ("serviceWorker" in navigator && location.protocol === "https:") {
	navigator.serviceWorker.register("sw.js").catch(() => undefined);
	// 第一次開啟時標頭還沒生效；人還停在首頁就先重新載入一次，字幕辨識才能用多執行緒
	navigator.serviceWorker.addEventListener("controllerchange", () => {
		if (crossOriginIsolated || !/^#?\/?$/.test(location.hash) || document.querySelector("[role=dialog]")) return;
		try {
			if (sessionStorage.getItem("isolated")) return;
			sessionStorage.setItem("isolated", "1");
			location.reload();
		} catch { /* 不能用 sessionStorage 就不重新載入，避免一直重來 */ }
	});
}
