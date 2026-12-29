export function Slider({ value, min = 0, max = 100, step = 1, onValueChange, className, "aria-label": label }: {
	value: number[]; min?: number; max?: number; step?: number; onValueChange: (v: number[]) => void; className?: string; "aria-label"?: string;
}) {
	return (
		<div className={className}>
			<input className="rng" type="range" aria-label={label} min={min} max={max} step={step} value={value[0]}
				style={{ "--p": `${((value[0] - min) / (max - min)) * 100}%` } as React.CSSProperties}
				onChange={(e) => onValueChange([Number(e.target.value)])} />
		</div>
	);
}
