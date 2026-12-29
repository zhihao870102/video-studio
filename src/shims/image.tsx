import type { ImgHTMLAttributes } from "react";

export default function Image({
	fill, unoptimized: _u, priority: _p, style, alt = "", ...rest
}: ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean; unoptimized?: boolean; priority?: boolean }) {
	return (
		<img alt={alt} {...rest} style={fill ? { position: "absolute", inset: 0, width: "100%", height: "100%", ...style } : style} />
	);
}
