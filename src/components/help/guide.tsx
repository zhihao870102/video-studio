import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAssetsPanelStore } from "@/stores/assets-panel-store";

const TOPICS: { title: string; steps: string[] }[] = [
	{ title: "從頭做一支旅遊 Reels", steps: [
		"在影片列表選「9:16 直式」，匯入這趟的影片和照片。",
		"每段點一下，拉左右兩邊只留最好看的 2 到 4 秒。Reels 節奏要快，寧可短。",
		"第一段放最吸引人的畫面，並加一個「大標題」。",
		"橫著拍的片段，點選後按「填滿畫面」；人會被切掉的話，改回「完整顯示」，後面會墊模糊畫面。",
		"在「配樂」放音樂，按「配合影片長度」，再把原音關小。",
		"在「濾鏡」套一種到整支影片，色調才會一致。",
		"匯出 1080p，傳到手機後上傳。" ] },
	{ title: "把中間一段剪掉", steps: ["播放線移到要剪掉的開頭，按 S 分割。", "移到要剪掉的結尾，再按 S 分割。", "點選中間那段，按 Delete。後面會自動往前補，字幕也會跟著移。", "只是要去頭或去尾，用「刪左邊」「刪右邊」更快。"] },
	{ title: "自動上字幕", steps: ["開「字幕」，選影片裡說的語言，按「開始辨識」。第一次要下載模型，請用 Wi-Fi。", "辨識完在清單裡逐句校對，按 Enter 跳到下一句。人名、地名最容易錯。", "在「字幕樣式」改一次，全部字幕一起變。", "要給別的軟體用，按「下載 SRT」。"] },
	{ title: "人聲和配樂一起放", steps: ["音樂音量調到 20% 左右，用耳機聽一次，確認聽得清楚說話。", "音樂太長就按「配合影片長度」，會自動剪齊並淡出。", "某一段原音太吵，點選那段影片，把「原本的聲音」調到 0。"] },
	{ title: "兩個畫面疊在一起", steps: ["把素材直接拖到時間軸主軌的上方，會多出一軌。", "點選它，在畫面上拉角落縮小，再拖到想放的位置。", "上面的軌會蓋住下面的軌。"] },
	{ title: "加快或放慢", steps: ["點選片段，在右邊「速度」選倍數。", "走路、坐車的空景用 2× 到 4×；想強調的瞬間用 0.5×。", "放慢要拍攝時就用 60 fps 才會順。"] },
];
/** 手機沒有鍵盤，時間軸也不能拉片段兩邊或把素材拖上去，步驟要換成手機做得到的 */
const PHONE_STEPS: Record<string, string[]> = {
	"從頭做一支旅遊 Reels": TOPICS[0].steps.map((s, i) => (i === 1 ? "每段只留最好看的 2 到 4 秒：滑到想留的開頭按「刪左邊」，滑到想留的結尾按「刪右邊」。Reels 節奏要快，寧可短。" : i === 3 ? "橫著拍的片段，點選後按「調整」，再按「填滿畫面」；人會被切掉的話，改回「完整顯示」，後面會墊模糊畫面。" : i === 6 ? "匯出 1080p，再上傳到 IG。" : s)),
	"把中間一段剪掉": ["滑到要剪掉的開頭，按「分割」。", "滑到要剪掉的結尾，再按「分割」。", "點選中間那段，按「刪除」。後面會自動往前補，字幕也會跟著移。", "只是要去頭或去尾，用「刪左邊」「刪右邊」更快。"],
	"兩個畫面疊在一起": ["手機版不能把素材疊到上面一軌，請改用電腦做。"],
	"加快或放慢": TOPICS[5].steps.map((s, i) => (i === 0 ? "點選片段，按「調整」，在「速度」選倍數。" : s)),
};
const FAQ: [string, string][] = [
	["剪到一半會不見嗎？", "不會，會自動存在這台裝置的這個瀏覽器裡。但換裝置、換瀏覽器或清除瀏覽資料就看不到，重要的影片請盡早匯出，原始檔也不要刪。"],
	["影片會被上傳嗎？", "不會。剪輯、辨識字幕、匯出都在你的裝置上進行。只有字型和辨識模型會從網路下載。"],
	["iPhone 的影片讀不進來", "多半是 HEVC 編碼。請用最新版 Chrome 或 Edge；還是不行，就到 iPhone「設定 → 相機 → 格式」選「最相容」再拍。"],
	["預覽會卡", "4K 素材或濾鏡加轉場時，預覽可能不順，匯出的成品不受影響。關掉其他分頁會好一些。"],
	["適合剪多長的影片？", "10 分鐘以內。更長或大量 4K 素材會很吃記憶體，建議改用電腦軟體，例如免費的 DaVinci Resolve。"],
];
const KEYS: [string, string][] = [["空白鍵", "播放或暫停"], ["S", "分割"], ["Q／W", "刪左邊／刪右邊"], ["Delete", "刪除選取的片段"], ["←／→", "前後移動一格"], ["Shift＋←／→", "前後移動 5 秒"], ["Ctrl＋Z", "復原"], ["Ctrl＋Shift＋Z", "重做"], ["Ctrl＋D", "複製一份"], ["Ctrl＋滾輪", "縮放時間軸"]];

export function Guide({ open, onClose, showTour = true }: { open: boolean; onClose: () => void; showTour?: boolean }) {
	const setHelp = useAssetsPanelStore((s) => s.setHelp);
	const mobile = useIsMobile();
	return (
		<Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
			<DialogContent className="max-w-[680px]">
				<DialogHeader className="border-0"><DialogTitle>使用教學</DialogTitle><DialogDescription>點開想做的事，照著步驟做。</DialogDescription></DialogHeader>
				<DialogBody className="gap-6">
					{showTour && <Button className="self-start" onClick={() => setHelp("tour")}>帶我看一遍介面</Button>}
					<div className="border-t">
						{TOPICS.map((t) => (
							<details key={t.title} className="border-b">
								<summary className="flex min-h-12 cursor-pointer items-center py-2 font-medium">{t.title}</summary>
								<ol className="m-0 flex list-decimal flex-col gap-2 pb-4 pl-6">{((mobile && PHONE_STEPS[t.title]) || t.steps).map((s) => <li key={s}>{s}</li>)}</ol>
							</details>
						))}
					</div>
					<section><h3 className="mb-2 font-medium">常見問題</h3><div className="border-t">{FAQ.map(([q, a]) => <details key={q} className="border-b"><summary className="flex min-h-12 cursor-pointer items-center py-2">{q}</summary><p className="dim pb-4">{a}</p></details>)}</div></section>
					<section className="max-md:hidden"><h3 className="mb-2 font-medium">快速鍵</h3><dl className="m-0 grid grid-cols-2 gap-x-6 border-t">{KEYS.map(([k, v]) => <div key={k} className="flex justify-between border-b py-2 text-sm"><dt>{k}</dt><dd className="dim m-0">{v}</dd></div>)}</dl></section>
				</DialogBody>
			</DialogContent>
		</Dialog>
	);
}
