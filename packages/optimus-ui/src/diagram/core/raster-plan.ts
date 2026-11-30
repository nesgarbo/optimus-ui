/**
 * Raster planning: validated page grids for PNG and JPEG output. The plan is portable data with constant-size pages; tiles are derived on demand and nothing here
 * touches a canvas or the DOM.
 */
import type { DiagramExportDiagnostic, DiagramExportResult, DiagramExportScene, DiagramRasterLimits, DiagramRasterOptions, DiagramRasterPage, DiagramRasterPlan, DiagramRasterTile, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import { isExportColor } from './export-svg';

/** The ceilings of the contract. Options may lower them, never raise them. */
export const DIAGRAM_RASTER_LIMITS: Readonly<Required<DiagramRasterLimits>> = Object.freeze({
    surfaceAxis: 8192,
    surfacePixels: 16_777_216,
    pageAxis: 1_000_000,
    totalPixels: 1_000_000_000,
    tiles: 4096,
    liveBytes: 268_435_456,
    outputBytes: 64_000_000,
    timeoutMs: 30_000
});

const OPAQUE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const SURFACE_BYTES_PER_PIXEL = 24;

const fail = (code: string, message: string, extra: Partial<DiagramExportDiagnostic> = {}): { ok: false; diagnostics: DiagramExportDiagnostic[] } => ({ ok: false, diagnostics: [{ severity: 'error', code, message, ...extra }] });

/** The pixel size of a PNG from its IHDR, read from the first bytes of the base64 payload; null when it is not a PNG header. */
function pngSize(base64: string): { width: number; height: number } | null {
    if (typeof atob !== 'function') return null;

    try {
        const head = atob(base64.slice(0, 44));

        if (head.charCodeAt(0) !== 0x89 || head.slice(1, 4) !== 'PNG') return null;

        const at = (i: number) => ((head.charCodeAt(i) << 24) | (head.charCodeAt(i + 1) << 16) | (head.charCodeAt(i + 2) << 8) | head.charCodeAt(i + 3)) >>> 0;

        return { width: at(16), height: at(20) };
    } catch {
        return null;
    }
}

/** Conservative decoded size of the resources: RGBA for PNG images, four times the encoded size for expanded WOFF2. */
export function estimateResourceBytes(scene: DiagramReadonly<Pick<DiagramExportScene, 'resources'>>): number {
    let total = 0;

    for (const resource of scene.resources) {
        const encoded = Math.floor((resource.data.length * 3) / 4);

        if (resource.kind === 'font') total += encoded * 5;
        else {
            const size = pngSize(resource.data);

            total += encoded + (size ? size.width * size.height * 4 : encoded * 8);
        }
    }

    return total;
}

/**
 * Plans the raster output of a scene: one grid per page. A single image needs the page to fit one drawing surface; tiles stream separate surfaces.
 * Fails with `raster-plan-failed` for invalid options and surface ceilings, and with `render-resource-limit` for the aggregate ceilings.
 */
export function createDiagramRasterPlan(input: DiagramReadonly<DiagramExportScene>, options: DiagramRasterOptions): DiagramExportResult<DiagramRasterPlan> {
    const scene = input as DiagramExportScene;

    if (!scene || !Array.isArray(scene.pages) || !scene.pages.length) return fail('raster-plan-failed', 'The scene has no page to rasterize.');

    if (!options || (options.format !== 'png' && options.format !== 'jpeg')) return fail('raster-plan-failed', 'The raster format must be png or jpeg.');

    if (options.mode !== undefined && options.mode !== 'single' && options.mode !== 'tiles') return fail('raster-plan-failed', 'The raster mode must be single or tiles.');

    if (options.format === 'png' && options.quality !== undefined) return fail('raster-plan-failed', 'A PNG has no quality setting.');

    if (options.quality !== undefined && !(Number.isFinite(options.quality) && options.quality >= 0 && options.quality <= 1)) return fail('raster-plan-failed', 'The JPEG quality must be between 0 and 1.');

    if (options.format === 'jpeg' && !(typeof options.background === 'string' && OPAQUE.test(options.background))) return fail('raster-background', 'JPEG needs an explicit opaque hexadecimal background (#RGB or #RRGGBB).');

    if (options.background !== undefined && !isExportColor(options.background)) return fail('raster-background', 'The background is not a supported color.');

    const limits = { ...DIAGRAM_RASTER_LIMITS } as Required<DiagramRasterLimits>;

    for (const key of Object.keys(DIAGRAM_RASTER_LIMITS) as (keyof DiagramRasterLimits)[]) {
        const wanted = options.limits?.[key];

        if (wanted === undefined) continue;

        if (!(typeof wanted === 'number' && Number.isFinite(wanted) && wanted > 0)) return fail('raster-plan-failed', `The ${key} limit must be a positive number.`);

        limits[key] = Math.min(wanted, DIAGRAM_RASTER_LIMITS[key]);
    }

    const tiles = options.mode === 'tiles';
    const tileSize = tiles ? Math.floor(options.tileSize ?? 1024) : 0;

    if (tiles && !(tileSize >= 16)) return fail('raster-plan-failed', 'The tile size must be at least 16 pixels.');

    if (tiles && (tileSize > limits.surfaceAxis || tileSize * tileSize > limits.surfacePixels)) return fail('raster-plan-failed', 'The tile is larger than one drawing surface may be.');

    const pages: DiagramRasterPage[] = [];
    let tileCount = 0;
    let totalPixels = 0;
    let largestSurface = 0;

    for (const page of scene.pages) {
        const scale = Number.isFinite(page.scale) && page.scale > 0 ? page.scale : 1;
        const width = Math.max(1, Math.ceil(page.bounds.width * scale));
        const height = Math.max(1, Math.ceil(page.bounds.height * scale));

        if (width > limits.pageAxis || height > limits.pageAxis) return fail('raster-plan-failed', `The page ${page.id} is larger than the page axis limit.`, { pageId: page.id });

        const size = tiles ? tileSize : Math.max(width, height);
        const columns = tiles ? Math.ceil(width / size) : 1;
        const rows = tiles ? Math.ceil(height / size) : 1;

        if (!tiles && (width > limits.surfaceAxis || height > limits.surfaceAxis || width * height > limits.surfacePixels)) {
            return fail('raster-plan-failed', `The image of ${width} x ${height} pixels does not fit one drawing surface; use tiles or a smaller scale.`, { pageId: page.id });
        }

        tileCount += columns * rows;
        totalPixels += width * height;
        largestSurface = Math.max(largestSurface, tiles ? Math.min(tileSize, width) * Math.min(tileSize, height) : width * height);
        pages.push({ pageId: page.id, bounds: { ...page.bounds }, scale, width, height, columns, rows, tileSize: size, background: options.background ?? page.background });
    }

    if (tileCount > limits.tiles) return fail('render-resource-limit', 'The output needs more tiles than the limit allows.');

    if (totalPixels > limits.totalPixels) return fail('render-resource-limit', 'The output has more pixels than the limit allows.');

    const estimatedLiveBytes = largestSurface * SURFACE_BYTES_PER_PIXEL + estimateResourceBytes(scene);

    if (estimatedLiveBytes > limits.liveBytes) return fail('render-resource-limit', `The estimated working memory of ${estimatedLiveBytes} bytes is larger than the ${limits.liveBytes} byte limit.`);

    return { ok: true, value: { scene, format: options.format, quality: options.quality ?? 0.92, pages, tileCount, totalPixels, estimatedLiveBytes, limits }, diagnostics: [] } as DiagramExportResult<DiagramRasterPlan>;
}

/** One exact tile of a page, in row-major order. The last row and column may be smaller; their world rectangle extends to the last pixel. */
export function getDiagramRasterTile(page: DiagramReadonly<DiagramRasterPage>, index: number): DiagramRasterTile {
    const total = page.columns * page.rows;

    if (!Number.isInteger(index) || index < 0 || index >= total) throw new RangeError(`The tile index ${index} is outside the page grid.`);

    const column = index % page.columns;
    const row = Math.floor(index / page.columns);
    const x = column * page.tileSize;
    const y = row * page.tileSize;
    const width = Math.min(page.tileSize, page.width - x);
    const height = Math.min(page.tileSize, page.height - y);

    return {
        pageId: page.pageId,
        index,
        column,
        row,
        pixels: { x, y, width, height },
        world: { x: page.bounds.x + x / page.scale, y: page.bounds.y + y / page.scale, width: width / page.scale, height: height / page.scale }
    };
}
