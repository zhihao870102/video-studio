const BUILT_IN = new Set(["Noto Sans TC", "Huninn"]);
const WEIGHTS: Record<string, string> = { "Noto Serif TC": ":wght@400;700", "LXGW WenKai TC": ":wght@400;700", "Chiron Hei HK": ":wght@400;700" };
const jobs = new Map<string, Promise<void>>();

/** 用到某個字型時才載入它的樣式表 */
export function loadFontCss(family: string): Promise<void> {
	if (BUILT_IN.has(family)) return Promise.resolve();
	let job = jobs.get(family);
	if (!job) {
		job = new Promise<void>((resolve) => {
			const link = document.createElement("link");
			link.rel = "stylesheet";
			link.crossOrigin = "anonymous";
			link.href = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}${WEIGHTS[family] ?? ""}&display=swap`;
			link.onload = () => resolve();
			link.onerror = () => { jobs.delete(family); link.remove(); resolve(); };
			document.head.append(link);
		});
		jobs.set(family, job);
	}
	return job;
}
