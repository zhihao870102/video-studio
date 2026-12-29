import type { LookRecipe } from "@/constants/look-constants";

/** 用 WebGL 調色。不用 canvas 的 filter 屬性，因為 Safari 不支援。 */
const VS = `attribute vec2 p; varying vec2 v; void main(){ v = p*0.5+0.5; gl_Position = vec4(p,0.,1.); }`;
const FS = `precision highp float;
varying vec2 v; uniform sampler2D t;
uniform float ex, co, sa, wa, ti, fa, vi; uniform vec3 lo, hi;
void main(){
  vec4 s = texture2D(t, vec2(v.x, 1.0-v.y));
  vec3 c = s.a > 0.0 ? s.rgb / s.a : s.rgb;
  c *= exp2(ex);
  c.r *= 1.0 + wa*0.28; c.b *= 1.0 - wa*0.28; c.g *= 1.0 - ti*0.22;
  c = c / (1.0 + max(max(c.r, max(c.g, c.b)) - 1.0, 0.0));
  c = mix(c, c*c*(3.0-2.0*c), clamp(co*1.4, 0.0, 1.0)) ;
  if (co < 0.0) c = mix(vec3(0.46), c, 1.0 + co*0.8);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 1.0 + sa);
  c += lo * (1.0 - smoothstep(0.0, 0.6, l)) + hi * smoothstep(0.4, 1.0, l);
  c = c * (1.0 - fa) + fa * 0.62 * (1.0 - l*0.35);
  float d = length((v - 0.5) * vec2(1.15, 1.15));
  c *= 1.0 - vi * smoothstep(0.32, 0.86, d);
  gl_FragColor = vec4(clamp(c, 0.0, 1.0) * s.a, s.a);
}`;

type GL = WebGLRenderingContext;
let state: { gl: GL; canvas: HTMLCanvasElement; u: Record<string, WebGLUniformLocation | null>; max: number } | null = null;
let broken = false;

function init() {
	const canvas = document.createElement("canvas");
	const gl = canvas.getContext("webgl", { premultipliedAlpha: true, preserveDrawingBuffer: true, alpha: true, antialias: false });
	if (!gl) return null;
	const sh = (type: number, src: string) => {
		const s = gl.createShader(type)!;
		gl.shaderSource(s, src);
		gl.compileShader(s);
		if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
		return s;
	};
	const prog = gl.createProgram()!;
	gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
	gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
	gl.linkProgram(prog);
	gl.useProgram(prog);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	const loc = gl.getAttribLocation(prog, "p");
	gl.enableVertexAttribArray(loc);
	gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
	gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
	for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]])
		gl.texParameteri(gl.TEXTURE_2D, k, val);
	gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
	const u: Record<string, WebGLUniformLocation | null> = {};
	for (const n of ["ex", "co", "sa", "wa", "ti", "fa", "vi", "lo", "hi"]) u[n] = gl.getUniformLocation(prog, n);
	canvas.addEventListener("webglcontextlost", () => { state = null; });
	return { gl, canvas, u, max: gl.getParameter(gl.MAX_TEXTURE_SIZE) as number };
}

/** 回傳調過色的畫布。內容在下一次呼叫前有效，請立刻畫出去。 */
export function gradeImage({ source, width, height, look }: { source: CanvasImageSource; width: number; height: number; look: LookRecipe }): CanvasImageSource {
	if (broken) return source;
	try {
		state ??= init();
		if (!state) { broken = true; return source; }
		const { gl, canvas, u, max } = state;
		const k = Math.min(1, max / Math.max(width, height));
		const w = Math.max(1, Math.round(width * k));
		const h = Math.max(1, Math.round(height * k));
		if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
		gl.viewport(0, 0, w, h);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source as TexImageSource);
		for (const n of ["ex", "co", "sa", "wa", "ti", "fa", "vi"] as const) gl.uniform1f(u[n], look[n]);
		gl.uniform3fv(u.lo, look.lo);
		gl.uniform3fv(u.hi, look.hi);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
		return canvas;
	} catch (error) {
		console.warn("調色無法使用，改用原色", error);
		state = null;
		broken = true;
		return source;
	}
}
