export type UniformValue = number | readonly number[];

export interface ShaderCanvasOptions {
    /** Fragment shader body in GLSL ES 3.00. Receives `uv`, and the built-in uniforms `uTime`, `uResolution`, `uPointer`. */
    fragment: string;
    /** Upper bound for the device pixel ratio. Lower is cheaper. Default 2. */
    maxPixelRatio?: number;
    /** Render scale applied on top of the pixel ratio (0.25 to 1). Default 1. */
    scale?: number;
    /** Transparent canvas (premultiplied alpha). Default true. */
    alpha?: boolean;
    /** Stop the loop when off screen or the tab is hidden. Default true. */
    autoPause?: boolean;
    /** Draw a single frame and never animate. Defaults to the user's `prefers-reduced-motion`. */
    freeze?: boolean;
}

const VERTEX = `#version 300 es
precision highp float;
out vec2 uv;
void main(){
    vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    uv = p;
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const HEADER = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 outColor;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uPointer;
`;

/**
 * Minimal WebGL2 runtime that draws one full-screen triangle with a fragment shader.
 * No scene graph, no dependencies. One draw call per frame.
 *
 * The fragment source is the body of the shader: declare your own uniforms and
 * write `outColor` in `main()`. The header (version, precision, `uv`, `outColor`,
 * `uTime`, `uResolution`, `uPointer`) is added for you.
 */
export class ShaderCanvas {
    readonly canvas: HTMLCanvasElement;
    private gl: WebGL2RenderingContext | null = null;
    private program: WebGLProgram | null = null;
    private readonly locations = new Map<string, WebGLUniformLocation | null>();
    private readonly values = new Map<string, UniformValue>();
    private raf = 0;
    private start = 0;
    private elapsed = 0;
    private last = 0;
    private visible = true;
    private running = false;
    private disposed = false;
    private width = 0;
    private height = 0;
    readonly pointer: [number, number] = [0.5, 0.5];
    private readonly observers: Array<() => void> = [];
    private readonly opts: Required<ShaderCanvasOptions>;
    private speed = 1;
    private readonly reduced: boolean;
    private tex?: { width: number; height: number; data: Uint8Array };
    private texture: WebGLTexture | null = null;

    constructor(canvas: HTMLCanvasElement, options: ShaderCanvasOptions) {
        this.canvas = canvas;
        this.reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.opts = { maxPixelRatio: 2, scale: 1, alpha: true, autoPause: true, freeze: this.reduced, ...options };
        this.init();
        this.observe();
    }

    /** True when a WebGL2 context was created and the shader compiled. */
    get ready(): boolean {
        return !!this.gl && !!this.program;
    }

    private init(): void {
        const gl = this.canvas.getContext('webgl2', { alpha: this.opts.alpha, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'low-power' });
        if (!gl) return;
        const program = gl.createProgram();
        const vs = this.compile(gl, gl.VERTEX_SHADER, VERTEX);
        const fs = this.compile(gl, gl.FRAGMENT_SHADER, HEADER + this.opts.fragment);
        if (!program || !vs || !fs) return;
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.error('[optimus-ui effects]', gl.getProgramInfoLog(program));
            return;
        }
        this.gl = gl;
        this.program = program;
        this.locations.clear();
        gl.useProgram(program);
        gl.clearColor(0, 0, 0, 0);
        gl.bindVertexArray(gl.createVertexArray());
        this.texture = null;
        this.uploadTexture();
    }

    /** One single-channel (R8) data texture on unit 0, read in GLSL as `uniform sampler2D uData`. */
    setTexture(width: number, height: number, data: Uint8Array): void {
        this.tex = { width, height, data };
        this.uploadTexture();
        if (!this.running) this.draw(this.elapsed);
    }

    private uploadTexture(): void {
        const gl = this.gl;
        const t = this.tex;
        if (!gl || !t) return;
        this.texture ??= gl.createTexture();
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.texture);
        gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, t.width, t.height, 0, gl.RED, gl.UNSIGNED_BYTE, t.data);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    private compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error('[optimus-ui effects]', gl.getShaderInfoLog(shader));
            gl.deleteShader(shader);
            return null;
        }
        return shader;
    }

    private observe(): void {
        const el = this.canvas;
        const ro = new ResizeObserver(() => {
            this.resize();
            if (!this.running) this.draw(this.elapsed);
        });
        ro.observe(el);
        this.observers.push(() => ro.disconnect());

        if (this.opts.autoPause) {
            const io = new IntersectionObserver(([e]) => {
                this.visible = !!e?.isIntersecting;
                this.visible ? this.play() : this.pause();
            });
            io.observe(el);
            this.observers.push(() => io.disconnect());
            const onVisibility = () => (document.hidden ? this.pause() : this.visible && this.play());
            document.addEventListener('visibilitychange', onVisibility);
            this.observers.push(() => document.removeEventListener('visibilitychange', onVisibility));
        }

        const onLost = (e: Event) => {
            e.preventDefault();
            this.pause();
        };
        const onRestored = () => {
            this.init();
            this.resize();
            this.play();
        };
        el.addEventListener('webglcontextlost', onLost);
        el.addEventListener('webglcontextrestored', onRestored);
        this.observers.push(() => {
            el.removeEventListener('webglcontextlost', onLost);
            el.removeEventListener('webglcontextrestored', onRestored);
        });
    }

    /** Follow the pointer over `target` (defaults to the canvas). Values are 0..1, origin bottom-left. */
    trackPointer(target: HTMLElement = this.canvas, smoothing = 0): void {
        let tx = 0.5;
        let ty = 0.5;
        const move = (e: PointerEvent) => {
            const r = target.getBoundingClientRect();
            tx = (e.clientX - r.left) / Math.max(1, r.width);
            ty = 1 - (e.clientY - r.top) / Math.max(1, r.height);
            if (smoothing <= 0) {
                this.pointer[0] = tx;
                this.pointer[1] = ty;
            }
        };
        target.addEventListener('pointermove', move, { passive: true });
        this.observers.push(() => target.removeEventListener('pointermove', move));
        if (smoothing > 0) {
            const prev = this.onFrame;
            this.onFrame = (dt) => {
                const k = 1 - Math.exp(-dt / smoothing);
                this.pointer[0] += (tx - this.pointer[0]) * k;
                this.pointer[1] += (ty - this.pointer[1]) * k;
                prev?.(dt);
            };
        }
    }

    /** Called before each draw with the frame delta in seconds. */
    onFrame: ((dt: number) => void) | null = null;

    /** Set a user uniform. Numbers become `float`, arrays of 2 to 4 become `vecN`, longer arrays become `float[]`. */
    set(name: string, value: UniformValue): void {
        this.values.set(name, value);
        if (!this.running) this.draw(this.elapsed);
    }

    /** Time multiplier. */
    setSpeed(speed: number): void {
        this.speed = speed;
    }

    setScale(scale: number): void {
        this.opts.scale = Math.min(1, Math.max(0.25, scale));
        this.resize();
    }

    play(): void {
        if (this.disposed || !this.ready || this.running || this.opts.freeze) {
            if (this.opts.freeze) this.draw(this.elapsed);
            return;
        }
        this.running = true;
        this.last = performance.now();
        this.raf = requestAnimationFrame(this.tick);
    }

    pause(): void {
        this.running = false;
        cancelAnimationFrame(this.raf);
    }

    /** Switch between a static image and a running loop. Reduced motion always wins: it stays static. */
    setFreeze(on: boolean): void {
        this.opts.freeze = on || this.reduced;
        if (this.disposed || !this.ready) return;
        this.pause();
        if (this.opts.freeze) this.draw(this.elapsed);
        else if (this.visible && !document.hidden) this.play();
    }

    private tick = (now: number): void => {
        if (!this.running) return;
        const dt = Math.min(0.1, (now - this.last) / 1000);
        this.last = now;
        this.elapsed += dt * this.speed;
        this.onFrame?.(dt);
        this.draw(this.elapsed);
        this.raf = requestAnimationFrame(this.tick);
    };

    private resize(): void {
        const dpr = Math.min(this.opts.maxPixelRatio, window.devicePixelRatio || 1) * this.opts.scale;
        const w = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
        const h = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
        if (w === this.width && h === this.height) return;
        this.width = this.canvas.width = w;
        this.height = this.canvas.height = h;
        this.gl?.viewport(0, 0, w, h);
    }

    private loc(name: string): WebGLUniformLocation | null {
        if (!this.locations.has(name)) this.locations.set(name, this.gl!.getUniformLocation(this.program!, name));
        return this.locations.get(name) ?? null;
    }

    private draw(time: number): void {
        const gl = this.gl;
        if (!gl || !this.program || gl.isContextLost()) return;
        this.resize();
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(this.loc('uTime'), time);
        gl.uniform2f(this.loc('uResolution'), this.width, this.height);
        gl.uniform2f(this.loc('uPointer'), this.pointer[0], this.pointer[1]);
        this.values.forEach((v, name) => {
            const l = this.loc(name);
            if (l === null) return;
            if (typeof v === 'number') gl.uniform1f(l, v);
            else if (v.length === 2) gl.uniform2fv(l, v);
            else if (v.length === 3) gl.uniform3fv(l, v);
            else if (v.length === 4) gl.uniform4fv(l, v);
            else gl.uniform1fv(l, v);
        });
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    dispose(): void {
        this.disposed = true;
        this.pause();
        this.observers.forEach((o) => o());
        this.observers.length = 0;
        const gl = this.gl;
        if (gl) {
            if (this.program) gl.deleteProgram(this.program);
            gl.getExtension('WEBGL_lose_context')?.loseContext();
        }
        this.texture = null;
        this.gl = null;
        this.program = null;
    }
}

/** GLSL helpers to paste into a fragment shader. */
export const GLSL_NOISE = `
float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1,0)), u.x), mix(hash21(i + vec2(0,1)), hash21(i + vec2(1,1)), u.x), u.y);
}
float fbm(vec2 p){ float a = 0.5, s = 0.0; for(int i = 0; i < 5; i++){ s += a * vnoise(p); p = p * 2.02 + 17.1; a *= 0.5; } return s; }
`;
