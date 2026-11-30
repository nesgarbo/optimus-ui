/**
 * Print planning and preparation. The plan splits a scene into physical sheets (pure data, no DOM); preparation mounts the sheets in an isolated frame so the
 * application can request the browser print dialog from a user gesture.
 */
import type {
    DiagramBounds,
    DiagramExportDiagnostic,
    DiagramExportResult,
    DiagramExportScene,
    DiagramPreparedPrint,
    DiagramPrintLimits,
    DiagramPrintMargins,
    DiagramPrintOptions,
    DiagramPrintPage,
    DiagramPrintPaper,
    DiagramPrintPlan,
    DiagramReadonly
} from '@openng/optimus-ui/types/diagram';
import { estimateResourceBytes } from './raster-plan';
import { serializeDiagramSvg } from './export-svg';

const DEFAULT_PAPER: DiagramPrintPaper = { widthMm: 210, heightMm: 297 };
const DEFAULT_MARGINS: DiagramPrintMargins = { top: 10, right: 10, bottom: 10, left: 10 };
const LIMITS: Readonly<Required<DiagramPrintLimits>> = Object.freeze({ pages: 256, outputBytes: 64_000_000, decodedResourceBytes: 256_000_000, timeoutMs: 30_000 });
const CSS_PX_PER_MM = 96 / 25.4;
const ORPHAN_CLEANUP_MS = 120_000;

const fail = (code: string, message: string, extra: Partial<DiagramExportDiagnostic> = {}): { ok: false; diagnostics: DiagramExportDiagnostic[] } => ({ ok: false, diagnostics: [{ severity: 'error', code, message, ...extra }] });

function intersects(a: DiagramBounds, b: DiagramBounds): boolean {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/**
 * Plans the sheets of a scene. In `fit` mode each source page occupies one sheet at the scale that fills the printable area; in `actual` mode the page is cut into
 * sheets in row-major order at `scale` CSS pixels per world unit. Every sheet carries its own clipped SVG.
 */
export function createDiagramPrintPlan(input: DiagramReadonly<DiagramExportScene>, options: DiagramPrintOptions = {}): DiagramExportResult<DiagramPrintPlan> {
    const scene = input as DiagramExportScene;

    if (!scene || !Array.isArray(scene.pages) || !scene.pages.length) return fail('print-plan-failed', 'The scene has no page to print.');

    const paper = options.paper ?? DEFAULT_PAPER;
    const margins = options.marginsMm ?? DEFAULT_MARGINS;
    const mode = options.mode ?? 'fit';

    if (mode !== 'fit' && mode !== 'actual') return fail('print-options', 'The print mode must be fit or actual.');

    if (options.orientation !== undefined && options.orientation !== 'portrait' && options.orientation !== 'landscape') return fail('print-options', 'The orientation must be portrait or landscape.');

    if (![paper.widthMm, paper.heightMm].every((v) => Number.isFinite(v) && v >= 50 && v <= 1200)) return fail('print-options', 'Each paper dimension must be between 50 and 1200 mm.');

    const landscape = options.orientation === 'landscape';
    const paperMm = landscape ? { widthMm: paper.heightMm, heightMm: paper.widthMm } : { widthMm: paper.widthMm, heightMm: paper.heightMm };

    if (!Object.values(margins).every((v) => Number.isFinite(v) && v >= 0 && v <= 100)) return fail('print-options', 'Each margin must be between 0 and 100 mm.');

    const printableMm = { widthMm: paperMm.widthMm - margins.left - margins.right, heightMm: paperMm.heightMm - margins.top - margins.bottom };

    if (printableMm.widthMm < 10 || printableMm.heightMm < 10) return fail('print-options', 'The margins leave less than 10 mm to print on.');

    if (mode === 'fit' && options.scale !== undefined) return fail('print-options', 'A scale is only valid in actual mode.');

    const actualScale = options.scale ?? 1;

    if (!(Number.isFinite(actualScale) && actualScale >= 0.01 && actualScale <= 16)) return fail('print-options', 'The scale must be between 0.01 and 16.');

    const limits = { ...LIMITS } as Required<DiagramPrintLimits>;

    for (const key of Object.keys(LIMITS) as (keyof DiagramPrintLimits)[]) {
        const wanted = options.limits?.[key];

        if (wanted === undefined) continue;

        if (!(typeof wanted === 'number' && Number.isFinite(wanted) && wanted > 0)) return fail('print-options', `The ${key} limit must be a positive number.`);

        limits[key] = Math.min(wanted, LIMITS[key]);
    }

    if (estimateResourceBytes(scene) > limits.decodedResourceBytes) return fail('render-resource-limit', 'The decoded resources are larger than the print limit allows.');

    const printablePx = { width: printableMm.widthMm * CSS_PX_PER_MM, height: printableMm.heightMm * CSS_PX_PER_MM };
    const pages: DiagramPrintPage[] = [];
    let outputBytes = 0;

    for (const page of scene.pages) {
        const frame = page.bounds;
        const scale = mode === 'fit' ? Math.min(printablePx.width / frame.width, printablePx.height / frame.height) : actualScale;
        const columns = mode === 'fit' ? 1 : Math.max(1, Math.ceil((frame.width * scale) / printablePx.width - 1e-9));
        const rows = mode === 'fit' ? 1 : Math.max(1, Math.ceil((frame.height * scale) / printablePx.height - 1e-9));

        if (pages.length + columns * rows > limits.pages) return fail('print-limit', `The output needs more than ${limits.pages} sheet(s).`, { pageId: page.id });

        for (let row = 0; row < rows; row++) {
            for (let column = 0; column < columns; column++) {
                const world: DiagramBounds =
                    mode === 'fit'
                        ? { ...frame }
                        : {
                              x: frame.x + (column * printablePx.width) / scale,
                              y: frame.y + (row * printablePx.height) / scale,
                              width: Math.min(printablePx.width / scale, frame.x + frame.width - (frame.x + (column * printablePx.width) / scale)),
                              height: Math.min(printablePx.height / scale, frame.y + frame.height - (frame.y + (row * printablePx.height) / scale))
                          };
                const clip = mode === 'actual' ? world : page.clipBounds;
                const primitives = mode === 'actual' ? page.primitives.filter((p) => intersects(p.bounds, world)) : page.primitives;
                const sheet: DiagramExportScene = {
                    ...scene,
                    pages: [{ ...page, bounds: world, scale, ...(clip ? { clipBounds: { ...clip } } : {}), primitives }]
                };
                const svg = serializeDiagramSvg(sheet, { outputBytes: limits.outputBytes - outputBytes });

                if (svg.ok === false) return fail('print-limit', 'The sheets are larger than the output byte limit.', { pageId: page.id });

                const doc = svg.value[0];

                outputBytes += doc.bytes;
                pages.push({ sourcePageId: page.id, sourcePageName: page.name, index: pages.length, row, column, world: { ...world }, scale, svg: doc.svg, bytes: doc.bytes });
            }
        }
    }

    return { ok: true, value: { paperMm, marginsMm: { ...margins }, printableMm, pages, outputBytes, limits }, diagnostics: [] } as DiagramExportResult<DiagramPrintPlan>;
}

const esc = (value: string): string => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

/** The print document of a plan: one section per sheet, each an inert image of its own SVG. */
export function createDiagramPrintHtml(plan: DiagramReadonly<DiagramPrintPlan>): string {
    const { paperMm, marginsMm: m, printableMm } = plan as DiagramPrintPlan;
    const sheets = (plan as DiagramPrintPlan).pages.map((page) => `<section class="sheet"><img alt="" src="${esc(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(page.svg)}`)}"></section>`).join('');
    const css =
        `@page{size:${paperMm.widthMm}mm ${paperMm.heightMm}mm;margin:${m.top}mm ${m.right}mm ${m.bottom}mm ${m.left}mm}` +
        `html,body{margin:0;padding:0;background:#fff}` +
        `.sheet{box-sizing:border-box;width:${printableMm.widthMm}mm;height:${printableMm.heightMm}mm;overflow:hidden;display:flex;align-items:flex-start;justify-content:flex-start;break-after:page;break-inside:avoid}` +
        `.sheet:last-child{break-after:auto}.sheet img{display:block;flex:none}`;

    return `<!doctype html><html><head><meta charset="utf-8"><title>Diagram</title><style>${css}</style></head><body>${sheets}</body></html>`;
}

/**
 * Mounts the sheets in an isolated frame and waits until their images and fonts settle. The returned handle requests the browser print dialog; call `print()` directly
 * from a click. The caller closes the frame, and it also closes when the browser reports the end of printing.
 */
export async function prepareDiagramPrintDocument(
    plan: DiagramReadonly<DiagramPrintPlan>,
    scene: DiagramReadonly<Pick<DiagramExportScene, 'resources' | 'fonts'>>,
    dom: Document,
    signal: AbortSignal,
    onClosed?: () => void,
    onBefore?: () => void,
    deadline?: number
): Promise<DiagramPreparedPrint> {
    void scene;

    const html = createDiagramPrintHtml(plan);
    const limit = deadline ?? Date.now() + (plan as DiagramPrintPlan).limits.timeoutMs;
    const frame = dom.createElement('iframe');

    frame.setAttribute('aria-hidden', 'true');
    frame.setAttribute('tabindex', '-1');
    frame.title = 'Diagram print';
    frame.style.cssText = 'position:fixed;inset-inline-end:0;bottom:0;width:0;height:0;border:0;visibility:hidden';

    let closed = false;
    const close = (): void => {
        if (closed) return;

        closed = true;
        frame.remove();
        onClosed?.();
    };
    const aborted = (): Error => new Error(signal.aborted ? 'The preparation was cancelled.' : 'The preparation took longer than the limit.');

    try {
        await new Promise<void>((resolve, reject) => {
            const timer = setTimeout(() => reject(aborted()), Math.max(1, limit - Date.now()));

            signal.addEventListener('abort', () => reject(aborted()), { once: true });
            frame.onload = () => {
                clearTimeout(timer);
                resolve();
            };
            frame.srcdoc = html;
            dom.body.appendChild(frame);
        });

        const view = frame.contentWindow;
        const doc = frame.contentDocument;

        if (!view || !doc) throw new Error('The print frame is unavailable.');

        const images = Array.from(doc.images);

        await Promise.all(images.map((image) => image.decode().catch(() => Promise.reject(new Error('A print sheet could not be decoded.')))));
        await doc.fonts?.ready;

        if (signal.aborted) throw aborted();
    } catch (error) {
        closed = true;
        frame.remove();
        throw error;
    }

    return {
        frame,
        pageCount: (plan as DiagramPrintPlan).pages.length,
        print() {
            const view = frame.contentWindow;

            if (closed || !view) return;

            const before = () => onBefore?.();
            const after = () => {
                view.removeEventListener('beforeprint', before);
                view.removeEventListener('afterprint', after);
                close();
            };

            view.addEventListener('beforeprint', before);
            view.addEventListener('afterprint', after);
            view.focus();

            // A blocked dialog can supply no lifecycle event; release the orphaned document after a while.
            setTimeout(close, ORPHAN_CLEANUP_MS);
            view.print();
        },
        close
    };
}
