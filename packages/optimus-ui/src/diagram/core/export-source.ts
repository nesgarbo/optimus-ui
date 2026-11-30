/**
 * The link between a rendered viewport handle and the code that captures it. The viewport registers its capturer on the opaque handle it hands out; the export
 * functions look the handle up here, so the core never imports the DOM and a handle carries no readable member.
 */
import type { DiagramExportDiagnostic, DiagramExportOptions, DiagramExportResult, DiagramExportScene, DiagramRenderedExportSource } from '@openng/optimus-ui/types/diagram';

export type DiagramRenderedCapturer = (value: unknown, options: DiagramExportOptions) => Promise<DiagramExportResult<DiagramExportScene>>;

const CAPTURERS = new WeakMap<object, DiagramRenderedCapturer>();

/** Registers what captures a handle. Returns the function that expires it. */
export function registerDiagramRenderedSource(source: DiagramRenderedExportSource, capturer: DiagramRenderedCapturer): () => void {
    CAPTURERS.set(source, capturer);

    return () => {
        if (CAPTURERS.get(source) === capturer) CAPTURERS.delete(source);
    };
}

const failure = (code: string, message: string): { ok: false; diagnostics: DiagramExportDiagnostic[] } => ({ ok: false, diagnostics: [{ severity: 'error', code, message }] });

/** Creates the scene of a rendered source: the capture of its viewport, projected like a detached scene. */
export async function captureDiagramRenderedScene(value: unknown, options: DiagramExportOptions, source: DiagramRenderedExportSource): Promise<DiagramExportResult<DiagramExportScene>> {
    const capturer = source && typeof source === 'object' ? CAPTURERS.get(source) : undefined;

    if (!capturer) return failure('render-source-expired', 'The rendered source is unavailable: its viewport is destroyed or the handle is not a viewport source.');

    return capturer(value, options);
}

const TRUSTED = new WeakSet<object>();

/** Marks an adapter made by the rendered capture: only those may return `html` graphics, whose markup is serialized from the live DOM and never from user input. */
export function trustDiagramRenderedAdapter<T extends object>(adapter: T): T {
    TRUSTED.add(adapter);

    return adapter;
}

export function isTrustedDiagramRenderedAdapter(adapter: object): boolean {
    return TRUSTED.has(adapter);
}
