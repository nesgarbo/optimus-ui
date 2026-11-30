/**
 * Browser rasterization of a detached scene: the SVG of each page is drawn on a canvas tile by tile and every encoded tile is handed to an awaited consumer.
 * Importing this module is safe on the server; only `renderDiagramRaster` needs a document.
 */
import type { DiagramDataAbortSignal, DiagramExportDiagnostic, DiagramExportResult, DiagramExportScene, DiagramRasterConsumer, DiagramRasterOptions, DiagramRasterPlan, DiagramRasterSummary, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import { serializeDiagramSvg } from './export-svg';
import { createDiagramRasterPlan, getDiagramRasterTile } from './raster-plan';

const fail = (code: string, message: string, extra: Partial<DiagramExportDiagnostic> = {}): { ok: false; diagnostics: DiagramExportDiagnostic[] } => ({ ok: false, diagnostics: [{ severity: 'error', code, message, ...extra }] });
const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** The SVG of one tile: the page document with the viewport moved to the tile rectangle. */
export function diagramTileSvg(svg: string, tile: { x: number; y: number; width: number; height: number }): string {
    const head = svg.slice(0, svg.indexOf('>') + 1);
    const next = head
        .replace(/ width="[^"]*"/, ` width="${tile.width}"`)
        .replace(/ height="[^"]*"/, ` height="${tile.height}"`)
        .replace(/ viewBox="[^"]*"/, ` viewBox="${tile.x} ${tile.y} ${tile.width} ${tile.height}"`);

    return next + svg.slice(head.length);
}

function loadImage(dom: Document, svg: string, signal?: DiagramDataAbortSignal): Promise<HTMLImageElement> {
    const view = dom.defaultView;

    if (!view) return Promise.reject(new Error('A browser document is required.'));

    const image = new view.Image();

    return new Promise((resolve, reject) => {
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('The SVG could not be decoded as an image.'));
        image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
        signal?.addEventListener('abort', () => reject(new Error('The export was cancelled.')));
    });
}

function canvasBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob | null> {
    return new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
}

/**
 * Renders the scene and awaits `consume({ tile, blob })` for every tile in order, so the consumer decides how much it retains. Consumer failure, cancellation, an encoding
 * error or the deadline can happen after earlier chunks were delivered; persisted output counts only after `ok: true`.
 */
export async function renderDiagramRaster(
    scene: DiagramReadonly<DiagramExportScene>,
    options: DiagramRasterOptions,
    consume: DiagramRasterConsumer,
    signal?: DiagramDataAbortSignal,
    dom: Document | undefined = typeof document === 'undefined' ? undefined : document
): Promise<DiagramExportResult<DiagramRasterSummary>> {
    if (!dom) return fail('raster-canvas', 'A browser document is required to render a raster.');

    const planned = createDiagramRasterPlan(scene, options);

    if (planned.ok === false) return planned;

    const plan = planned.value as DiagramRasterPlan;
    const limits = plan.limits;
    const deadline = Date.now() + limits.timeoutMs;
    const mime = plan.format === 'jpeg' ? 'image/jpeg' : 'image/png';
    const widthByPage: { pageId: string; width: number; height: number }[] = [];
    let bytes = 0;
    let tiles = 0;

    // The canvas carries the background, so the page documents are serialized without their own.
    const clear = { ...plan.scene, pages: plan.scene.pages.map((page) => ({ ...page, background: 'transparent' })) } as DiagramExportScene;

    for (const page of plan.pages) {
        const documents = serializeDiagramSvg({ ...clear, pages: clear.pages.filter((p) => p.id === page.pageId) }, { outputBytes: limits.outputBytes });

        if (documents.ok === false) return documents;

        const svg = documents.value[0].svg;

        widthByPage.push({ pageId: page.pageId, width: page.width, height: page.height });

        for (let index = 0; index < page.columns * page.rows; index++) {
            if (signal?.aborted) return fail('cancelled', 'The export was cancelled.');

            if (Date.now() > deadline) return fail('raster-timeout', 'The rasterization took longer than the limit.');

            const tile = getDiagramRasterTile(page, index);
            const canvas = dom.createElement('canvas');

            canvas.width = tile.pixels.width;
            canvas.height = tile.pixels.height;

            const context = canvas.getContext('2d');

            if (!context) return fail('raster-canvas', 'A canvas context is not available.');

            try {
                if (page.background !== 'transparent' && page.background !== 'none') {
                    context.fillStyle = page.background;
                    context.fillRect(0, 0, canvas.width, canvas.height);
                }

                // The tile viewport is page output pixels; the page document is in output pixels as well.
                const image = await loadImage(dom, diagramTileSvg(svg, tile.pixels), signal);

                context.drawImage(image, 0, 0, tile.pixels.width, tile.pixels.height);

                const blob = await canvasBlob(canvas, mime, plan.format === 'jpeg' ? plan.quality : undefined);

                if (!blob) return fail('raster-encode', 'The canvas could not produce an image.');

                bytes += blob.size;

                if (bytes > limits.outputBytes) return fail('render-resource-limit', 'The encoded output is larger than the byte limit.');

                canvas.width = 0;
                canvas.height = 0;
                await consume({ tile, blob });
                tiles++;
            } catch (error) {
                return fail(signal?.aborted ? 'cancelled' : 'raster-failed', messageOf(error), { pageId: page.pageId });
            }
        }
    }

    return { ok: true, value: { tiles, bytes, widthByPage, estimatedLiveBytes: plan.estimatedLiveBytes }, diagnostics: [] } as DiagramExportResult<DiagramRasterSummary>;
}
