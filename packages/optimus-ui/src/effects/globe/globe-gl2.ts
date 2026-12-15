import { MASK_HEIGHT, MASK_WIDTH } from './globe-math';
import { buildLandTexture, DATA_FLOATS, DATA_WIDTH, SphereFrame, usedSlots } from './globe-pack';
import { SphereOptions, SphereRenderer } from './globe-gpu';
import { SPHERE_GLSL, SPHERE_GLSL_VERTEX } from './globe-sphere.shader';

/**
 * WebGL2 fallback of the sphere renderer. Same data block as WebGPU, read from a float texture. This whole file, `SPHERE_GLSL`
 * and the `webgl2` step of `useGlobeRenderer` go away the day WebGPU is everywhere.
 * Resolves to `undefined` when there is no WebGL2 or the shader does not compile.
 */
export function startGl2Sphere(canvas: HTMLCanvasElement, options: SphereOptions): SphereRenderer | undefined {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) return undefined;
    const program = gl.createProgram();
    const vs = compile(gl, gl.VERTEX_SHADER, SPHERE_GLSL_VERTEX);
    const fs = compile(gl, gl.FRAGMENT_SHADER, SPHERE_GLSL);
    if (!program || !vs || !fs) return fail(gl);
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error('[optimus-ui effects]', gl.getProgramInfoLog(program));
        return fail(gl);
    }
    gl.useProgram(program);
    gl.bindVertexArray(gl.createVertexArray());
    gl.clearColor(0, 0, 0, 0);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

    const rows = DATA_FLOATS / 4 / DATA_WIDTH;
    const land = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, land);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, MASK_WIDTH, MASK_HEIGHT, 0, gl.RED, gl.UNSIGNED_BYTE, buildLandTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const dataTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, dataTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, DATA_WIDTH, rows, 0, gl.RGBA, gl.FLOAT, null);
    // Float textures are not filterable: read them with texelFetch and keep NEAREST.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(program, 'uLand'), 0);
    gl.uniform1i(gl.getUniformLocation(program, 'uData'), 1);

    const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const maxPixelRatio = options.maxPixelRatio ?? 2;
    const data = new Float32Array(DATA_FLOATS);
    let width = 0;
    let height = 0;
    let dpr = 1;
    let raf = 0;
    let last = 0;
    let running = false;
    let visible = true;
    let disposed = false;

    const resize = () => {
        dpr = Math.min(maxPixelRatio, window.devicePixelRatio || 1);
        const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
        const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
        if (w === width && h === height) return;
        width = canvas.width = w;
        height = canvas.height = h;
        gl.viewport(0, 0, w, h);
    };
    const draw = (dt: number) => {
        if (disposed || gl.isContextLost()) return;
        resize();
        const frame: SphereFrame = { time: 0, dt, width, height, dpr: width / Math.max(1, canvas.clientWidth) };
        const arcs = options.fill(frame, data);
        const used = Math.ceil(usedSlots(arcs) / DATA_WIDTH);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, dataTex);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, DATA_WIDTH, used, gl.RGBA, gl.FLOAT, data, 0);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, land);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const tick = (now: number) => {
        if (!running) return;
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        draw(dt);
        raf = requestAnimationFrame(tick);
    };
    const play = () => {
        if (disposed || running) return;
        if (reduced) return draw(0);
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(tick);
    };
    const pause = () => {
        running = false;
        cancelAnimationFrame(raf);
    };

    const ro = new ResizeObserver(() => {
        resize();
        if (!running) draw(0);
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
        visible = !!e?.isIntersecting;
        if (visible) play();
        else pause();
    });
    io.observe(canvas);
    const onVisibility = () => (document.hidden ? pause() : visible && play());
    document.addEventListener('visibilitychange', onVisibility);

    play();
    return {
        redraw: () => {
            if (!running) draw(0);
        },
        dispose: () => {
            disposed = true;
            pause();
            ro.disconnect();
            io.disconnect();
            document.removeEventListener('visibilitychange', onVisibility);
            gl.deleteProgram(program);
            gl.deleteTexture(land);
            gl.deleteTexture(dataTex);
            gl.getExtension('WEBGL_lose_context')?.loseContext();
        }
    };
}

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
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

function fail(gl: WebGL2RenderingContext): undefined {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return undefined;
}
