import type { Look } from "@/types/timeline";

/** 每組濾鏡是一套調色參數，強度滑桿等比縮放。lo／hi 是陰影與亮部的染色。 */
export interface LookRecipe {
	ex: number; co: number; sa: number; wa: number; ti: number; fa: number; vi: number;
	lo: [number, number, number]; hi: [number, number, number];
}
const r = (p: Partial<LookRecipe>): LookRecipe => ({ ex: 0, co: 0, sa: 0, wa: 0, ti: 0, fa: 0, vi: 0, lo: [0, 0, 0], hi: [0, 0, 0], ...p });

export const LOOKS: { id: string; name: string; recipe: LookRecipe }[] = [
	{ id: "none", name: "原色", recipe: r({}) },
	{ id: "clear", name: "清透", recipe: r({ ex: 0.12, co: 0.06, sa: 0.08, wa: -0.05, hi: [0, 0.01, 0.02] }) },
	{ id: "vivid", name: "鮮明", recipe: r({ co: 0.16, sa: 0.32, ex: 0.03 }) },
	{ id: "film", name: "底片", recipe: r({ co: 0.08, sa: -0.12, wa: 0.08, fa: 0.09, lo: [0, 0.015, 0.03], hi: [0.03, 0.015, -0.02] }) },
	{ id: "fade", name: "褪色", recipe: r({ co: -0.12, sa: -0.25, fa: 0.16, ex: 0.05, hi: [0.02, 0.015, 0] }) },
	{ id: "dusk", name: "黃昏", recipe: r({ wa: 0.3, sa: 0.1, co: 0.06, lo: [0.03, 0, 0.02], hi: [0.05, 0.02, -0.04] }) },
	{ id: "harbor", name: "海港", recipe: r({ wa: -0.2, sa: -0.04, co: 0.1, lo: [-0.02, 0.01, 0.045], hi: [0.02, 0.015, 0] }) },
	{ id: "forest", name: "山林", recipe: r({ ti: -0.12, sa: -0.08, co: 0.07, wa: 0.04, fa: 0.04, lo: [-0.01, 0.02, 0.01] }) },
	{ id: "cafe", name: "咖啡館", recipe: r({ wa: 0.18, sa: -0.16, co: 0.1, ex: -0.03, vi: 0.25, lo: [0.03, 0.012, 0] }) },
	{ id: "night", name: "夜色", recipe: r({ co: 0.16, sa: 0.06, wa: -0.14, vi: 0.3, lo: [0, 0.01, 0.05], hi: [0.04, 0.01, -0.01] }) },
	{ id: "mono", name: "黑白", recipe: r({ sa: -1, co: 0.14 }) },
	{ id: "monoSoft", name: "淡黑白", recipe: r({ sa: -1, co: -0.06, fa: 0.12, hi: [0.015, 0.01, 0] }) },
];

export const LOOK_SLIDERS: { key: "brightness" | "contrast" | "saturation" | "warmth" | "fade" | "vignette"; label: string; min: number }[] = [
	{ key: "brightness", label: "亮度", min: -100 },
	{ key: "contrast", label: "對比", min: -100 },
	{ key: "saturation", label: "飽和", min: -100 },
	{ key: "warmth", label: "冷暖", min: -100 },
	{ key: "fade", label: "褪色", min: 0 },
	{ key: "vignette", label: "暗角", min: 0 },
];

export function resolveLook(look: Look | undefined): LookRecipe | null {
	if (!look) return null;
	const base = LOOKS.find((l) => l.id === look.preset)?.recipe ?? LOOKS[0].recipe;
	const k = look.amount / 100;
	const n = (v?: number) => (v ?? 0) / 100;
	const out: LookRecipe = {
		ex: base.ex * k + n(look.brightness) * 0.6,
		co: base.co * k + n(look.contrast) * 0.5,
		sa: Math.max(-1, base.sa * k + n(look.saturation)),
		wa: base.wa * k + n(look.warmth) * 0.5,
		ti: base.ti * k,
		fa: base.fa * k + n(look.fade) * 0.25,
		vi: base.vi * k + n(look.vignette) * 0.9,
		lo: base.lo.map((v) => v * k) as LookRecipe["lo"],
		hi: base.hi.map((v) => v * k) as LookRecipe["hi"],
	};
	const flat = [out.ex, out.co, out.sa, out.wa, out.ti, out.fa, out.vi, ...out.lo, ...out.hi];
	return flat.every((v) => Math.abs(v) < 0.001) ? null : out;
}
