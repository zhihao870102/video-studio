import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { type Tab, useAssetsPanelStore } from "@/stores/assets-panel-store";

interface Step { target: string; tab?: Tab; title: string; text: string; phone?: string }
const STEPS: Step[] = [
	{ target: "import", tab: "media", title: "先把影片放進來", text: "按「匯入影片或照片」，可以一次選很多個，會自動依序排到下方時間軸。", phone: "點「素材」，再按「匯入影片或照片」。可以一次選很多個，會自動依序排好。" },
	{ target: "timeline", title: "時間軸就是影片的順序", text: "左到右是播放順序。拖曳片段可以換順序；點選後拉左右兩邊，可以修掉頭尾。直線是目前播放的位置。", phone: "左右滑動來移動播放位置。點一下選取片段，長按再拖可以換順序。" },
	{ target: "tools", title: "剪掉不要的部分", text: "把播放線移到要切的地方，按「分割」，點選不要的那段，再按「刪除」。後面會自動補上來，不會留下黑畫面。", phone: "滑到要切的地方，按「分割」，點選不要的那段，再按「刪除」，後面會自動補上來。" },
	{ target: "preview", title: "在畫面上直接調整", text: "點選片段或文字後，可以在畫面上拖曳位置、拉四個角放大縮小。空白鍵播放或暫停。", phone: "點選片段或文字後，可以在畫面上拖曳位置、拉四個角放大縮小。" },
	{ target: "tab-captions", tab: "captions", title: "字幕可以自動產生", text: "按「開始辨識」，會聽影片裡的說話聲寫成繁體字幕。辨識一定有錯字，記得在清單裡校對。" },
	{ target: "tab-audio", tab: "audio", title: "放音樂", text: "匯入自己的音樂後點選它，按「配合影片長度」就會剪到一樣長並淡出。有人說話時，音量建議調到 20%。" },
	{ target: "tab-filters", tab: "filters", title: "濾鏡和轉場", text: "沒有選取片段時，濾鏡會套用到整支影片。上面的「轉場」也一樣，一次加在所有接縫。", phone: "沒有選取片段時，濾鏡會套用到整支影片。旁邊的「轉場」也一樣，一次加在所有接縫。" },
	{ target: "export", title: "完成就匯出", text: "會存成 MP4，沒有浮水印，也不用付費。剪到一半可以直接關掉，下次打開還在。" },
];

export function Tour({ mobile, onClose }: { mobile: boolean; onClose: () => void }) {
	const [index, setIndex] = useState(0);
	const [box, setBox] = useState<DOMRect | null>(null);
	const [pos, setPos] = useState({ left: 16, top: 16 });
	const tip = useRef<HTMLDivElement>(null);
	const step = STEPS[index];

	const place = useCallback(() => {
		const name = mobile && step.target === "import" ? "tab-media" : step.target;
		const el = [...document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)].find((n) => n.offsetWidth > 0);
		let rect = el?.getBoundingClientRect() ?? null;
		// 電腦版介紹某個分頁時，連同右邊的內容一起框起來
		const panel = !mobile && name.startsWith("tab-") ? document.querySelector('[data-tour="panel"]')?.getBoundingClientRect() : null;
		if (rect && panel) rect = new DOMRect(rect.left, panel.top, panel.right - rect.left, panel.height);
		setBox(rect);
		const t = tip.current?.getBoundingClientRect();
		if (!t) return;
		const W = window.innerWidth;
		const H = window.innerHeight;
		if (!rect) { setPos({ left: (W - t.width) / 2, top: (H - t.height) / 2 }); return; }
		const gap = 16;
		const clampX = (x: number) => Math.max(16, Math.min(W - t.width - 16, x));
		const clampY = (y: number) => Math.max(16, Math.min(H - t.height - 16, y));
		if (rect.right + gap + t.width < W && rect.height < H * 0.7 && rect.width < W * 0.5) setPos({ left: rect.right + gap, top: clampY(rect.top) });
		else if (rect.top - gap - t.height > 0) setPos({ left: clampX(rect.left), top: rect.top - gap - t.height });
		else if (rect.bottom + gap + t.height < H) setPos({ left: clampX(rect.left), top: rect.bottom + gap });
		else setPos({ left: rect.left > W - rect.right ? clampX(rect.left - gap - t.width) : clampX(rect.right + gap), top: clampY(rect.top) });
	}, [mobile, step]);

	useEffect(() => {
		const store = useAssetsPanelStore.getState();
		store.setSheet(null);
		if (step.tab && !mobile) store.setActiveTab(step.tab);
	}, [step, mobile]);
	useLayoutEffect(() => {
		place();
		const id = setTimeout(place, 60);
		window.addEventListener("resize", place);
		return () => { clearTimeout(id); window.removeEventListener("resize", place); };
	}, [place]);
	useEffect(() => {
		const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
		window.addEventListener("keydown", key);
		tip.current?.querySelector<HTMLButtonElement>("[data-next]")?.focus();
		return () => window.removeEventListener("keydown", key);
	}, [onClose, index]);

	const last = index === STEPS.length - 1;
	return (
		<div id="spot" data-modal role="dialog" aria-modal="true" aria-label="操作導覽">
			{box ? <div className="hole" style={{ left: box.left, top: box.top, width: box.width, height: box.height }} /> : <div className="fixed inset-0 bg-black/60" />}
			<div className="tip" ref={tip} style={pos}>
				<p className="num dim text-sm">{index + 1}／{STEPS.length}</p>
				<h2 className="mb-2 text-base font-medium">{step.title}</h2>
				<p>{(mobile && step.phone) || step.text}</p>
				<div className="mt-4 flex items-center gap-2">
					<Button variant="link" className="dim" onClick={onClose}>{last ? "" : "結束導覽"}</Button>
					<span className="flex-1" />
					{index > 0 && <Button size="sm" variant="outline" onClick={() => setIndex(index - 1)}>上一步</Button>}
					<Button size="sm" data-next onClick={() => (last ? onClose() : setIndex(index + 1))}>{last ? "開始剪輯" : "下一步"}</Button>
				</div>
			</div>
		</div>
	);
}
