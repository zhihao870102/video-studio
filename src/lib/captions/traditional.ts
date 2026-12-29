let convert: ((s: string) => string) | null = null;
/** 辨識結果常是簡體，統一轉成台灣用字（含慣用詞） */
export async function toTraditional(text: string): Promise<string> {
	if (!convert) {
		const { Converter } = await import("opencc-js/cn2t");
		convert = Converter({ from: "cn", to: "twp" });
	}
	return convert(text);
}
