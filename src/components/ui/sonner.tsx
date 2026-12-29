import { Toaster as Sonner } from "sonner";
export const Toaster = () => (
	<Sonner theme="dark" position="top-center" offset={64} toastOptions={{ style: { background: "var(--side)", color: "var(--ink)", border: "1px solid var(--edge)", borderRadius: 0, boxShadow: "none", font: "400 15px/1.5 var(--font-body)" } }} />
);
