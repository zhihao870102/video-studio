import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

const p = (s: string) => fileURLToPath(new URL(s, import.meta.url));

export default defineConfig({
	base: "./",
	plugins: [
		react(),
		tailwindcss(),
		{
			// 執行檔已放在 public/ort，不要再打包一份 28 MB 的副本
			name: "drop-duplicate-ort",
			generateBundle(_o, bundle) {
				for (const name of Object.keys(bundle)) if (/ort-wasm.*\.wasm$/.test(name)) delete bundle[name];
			},
		},
	],
	define: { "process.env.NODE_ENV": JSON.stringify("production") },
	resolve: {
		alias: {
			"@i18next-toolkit/nextjs-approuter": p("./src/shims/i18n.ts"),
			"next/image": p("./src/shims/image.tsx"),
			"@": p("./src"),
		},
		dedupe: ["react", "react-dom"],
	},
	worker: { format: "es" },
	build: { target: "es2022", outDir: "dist", chunkSizeWarningLimit: 1500 },
});
