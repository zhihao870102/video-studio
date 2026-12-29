import dict from "@/locales/zh-TW.json";

const table = dict as Record<string, string>;

/** 原始碼以英文當鍵值，介面一律顯示 locales/zh-TW.json 的繁體中文。 */
export function t(key: string, options?: Record<string, unknown>): string {
	const text = table[key] ?? key;
	if (!options) return text;
	return text.replace(/\{\{(\w+)\}\}/g, (_, name) => String(options[name] ?? ""));
}

export function useTranslation() {
	return { t };
}
