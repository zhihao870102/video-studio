import { useMemo, useSyncExternalStore } from "react";

/** 用網址的 # 切換畫面，GitHub Pages 不需要伺服器設定。 */
const read = () => location.hash.replace(/^#/, "") || "/";
const subscribe = (fn: () => void) => {
	window.addEventListener("hashchange", fn);
	return () => window.removeEventListener("hashchange", fn);
};

export const usePathname = () => useSyncExternalStore(subscribe, read);

export function useRouter() {
	return useMemo(
		() => ({
			push: (path: string) => { location.hash = path; },
			replace: (path: string) => {
				history.replaceState(null, "", `#${path}`);
				window.dispatchEvent(new HashChangeEvent("hashchange"));
			},
		}),
		[],
	);
}
