/**
 * The camera of a session as pure functions: screen = world * zoom + offset, in viewport-local CSS pixels. Zoom limits and scroll bounds
 * are applied by every operation, so a restrictive rectangle can prevent the requested framing.
 *
 * @module diagram/core/viewport
 */
import type { DiagramBounds, DiagramFrameOptions, DiagramNavigationOptions, DiagramPoint, DiagramViewportState } from '@openng/optimus-ui/types/diagram';

export interface ResolvedNavigation {
    minZoom: number;
    maxZoom: number;
    fitMaxZoom: number;
    scrollBounds?: DiagramBounds;
}

export interface ViewSize {
    width: number;
    height: number;
}

export const DEFAULT_MIN_ZOOM = 0.1;
export const DEFAULT_MAX_ZOOM = 4;
export const DEFAULT_FIT_PADDING = 32;
export const DEFAULT_FRAME_MIN_ZOOM = 0.9;
export const DEFAULT_FRAME_PADDING = 16;

const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

/** The navigation options with their defaults. Invalid members fall back to the default instead of failing. */
export function resolveNavigation(options: DiagramNavigationOptions = {}): ResolvedNavigation {
    const minZoom = finite(options.minZoom) && options.minZoom > 0 ? options.minZoom : DEFAULT_MIN_ZOOM;
    const maxZoom = finite(options.maxZoom) && options.maxZoom >= minZoom ? options.maxZoom : Math.max(DEFAULT_MAX_ZOOM, minZoom);
    const fit = finite(options.fitMaxZoom) && options.fitMaxZoom > 0 ? Math.min(maxZoom, Math.max(minZoom, options.fitMaxZoom)) : maxZoom;
    const b = options.scrollBounds;
    const scrollBounds = b && finite(b.x) && finite(b.y) && finite(b.width) && finite(b.height) && b.width > 0 && b.height > 0 ? { x: b.x, y: b.y, width: b.width, height: b.height } : undefined;

    return { minZoom, maxZoom, fitMaxZoom: fit, scrollBounds };
}

export function clampZoom(zoom: number, nav: ResolvedNavigation): number {
    return Math.min(nav.maxZoom, Math.max(nav.minZoom, zoom));
}

export function worldToScreen(view: DiagramViewportState, point: DiagramPoint): DiagramPoint {
    return { x: point.x * view.zoom + view.x, y: point.y * view.zoom + view.y };
}

export function screenToWorld(view: DiagramViewportState, point: DiagramPoint): DiagramPoint {
    return { x: (point.x - view.x) / view.zoom, y: (point.y - view.y) / view.zoom };
}

/** One axis of the scroll constraint: a small extent is centered, a large one keeps its edges at or past the viewport edges. */
function clampAxis(offset: number, zoom: number, start: number, length: number, size: number): number {
    const extent = length * zoom;

    // `|| 0` folds a negative zero into zero, so equal views compare equal.
    if (extent <= size) return (size - extent) / 2 - start * zoom || 0;

    const max = -start * zoom;
    const min = size - (start + length) * zoom;

    return Math.min(max, Math.max(min, offset)) || 0;
}

/** Applies the scroll bounds of the navigation options. Without bounds, or without a measured size, the view is unchanged. */
export function constrainView(view: DiagramViewportState, size: ViewSize, nav: ResolvedNavigation): DiagramViewportState {
    const b = nav.scrollBounds;

    if (!b || size.width <= 0 || size.height <= 0) return view;

    return { zoom: view.zoom, x: clampAxis(view.x, view.zoom, b.x, b.width, size.width), y: clampAxis(view.y, view.zoom, b.y, b.height, size.height) };
}

export function panView(view: DiagramViewportState, dx: number, dy: number, size: ViewSize, nav: ResolvedNavigation): DiagramViewportState {
    if (!finite(dx) || !finite(dy)) return view;

    return constrainView({ zoom: view.zoom, x: view.x + dx, y: view.y + dy }, size, nav);
}

/** An absolute zoom that keeps the world point under `anchor` where it is. */
export function zoomView(view: DiagramViewportState, zoom: number, anchor: DiagramPoint | undefined, size: ViewSize, nav: ResolvedNavigation): DiagramViewportState {
    if (!finite(zoom) || zoom <= 0) return view;

    const next = clampZoom(zoom, nav);
    const at = anchor && finite(anchor.x) && finite(anchor.y) ? anchor : { x: size.width / 2, y: size.height / 2 };
    const world = screenToWorld(view, at);

    return constrainView({ zoom: next, x: at.x - world.x * next, y: at.y - world.y * next }, size, nav);
}

/**
 * Frames `bounds` centered with `padding` CSS pixels around it. The zoom is capped by `fitMaxZoom`, so a sparse graph keeps a readable scale.
 * Returns null for an unmeasured viewport or empty bounds.
 */
export function fitView(bounds: DiagramBounds | null, size: ViewSize, padding: number, nav: ResolvedNavigation): DiagramViewportState | null {
    if (!bounds || size.width <= 0 || size.height <= 0 || !finite(padding) || padding < 0) return null;

    const availableW = Math.max(1, size.width - padding * 2);
    const availableH = Math.max(1, size.height - padding * 2);
    const candidates: number[] = [];

    if (bounds.width > 0) candidates.push(availableW / bounds.width);

    if (bounds.height > 0) candidates.push(availableH / bounds.height);

    // A point-sized target has no extent to fit; it keeps the ceiling.
    const zoom = Math.min(nav.fitMaxZoom, Math.max(nav.minZoom, candidates.length ? Math.min(...candidates) : nav.fitMaxZoom));
    const cx = bounds.x + bounds.width / 2;
    const cy = bounds.y + bounds.height / 2;

    return constrainView({ zoom, x: size.width / 2 - cx * zoom, y: size.height / 2 - cy * zoom }, size, nav);
}

/**
 * Frames a target with a readable zoom floor (default 0.9). A target too large for the floor aligns its leading edges inside the padding
 * instead of shrinking below it. Invalid options give null.
 */
export function frameView(bounds: DiagramBounds | null, size: ViewSize, options: DiagramFrameOptions | undefined, nav: ResolvedNavigation): DiagramViewportState | null {
    const minZoom = options?.minZoom ?? DEFAULT_FRAME_MIN_ZOOM;
    const padding = options?.padding ?? DEFAULT_FRAME_PADDING;

    if (!bounds || size.width <= 0 || size.height <= 0 || !finite(minZoom) || minZoom <= 0 || !finite(padding) || padding < 0) return null;

    const availableW = Math.max(1, size.width - padding * 2);
    const availableH = Math.max(1, size.height - padding * 2);
    const fits = [bounds.width > 0 ? availableW / bounds.width : Infinity, bounds.height > 0 ? availableH / bounds.height : Infinity];
    const fitZoom = Math.min(...fits);
    const wanted = Number.isFinite(fitZoom) ? Math.max(fitZoom, minZoom) : minZoom;
    const zoom = clampZoom(Math.min(wanted, nav.maxZoom), nav);
    const along = (start: number, length: number, extent: number): number => (length * zoom > extent - padding * 2 ? padding - start * zoom : extent / 2 - (start + length / 2) * zoom);

    return constrainView({ zoom, x: along(bounds.x, bounds.width, size.width), y: along(bounds.y, bounds.height, size.height) }, size, nav);
}

/** Centers `bounds` at the current zoom. */
export function revealView(view: DiagramViewportState, bounds: DiagramBounds | null, size: ViewSize, nav: ResolvedNavigation): DiagramViewportState | null {
    if (!bounds || size.width <= 0 || size.height <= 0) return null;

    const cx = bounds.x + bounds.width / 2;
    const cy = bounds.y + bounds.height / 2;

    return constrainView({ zoom: view.zoom, x: size.width / 2 - cx * view.zoom, y: size.height / 2 - cy * view.zoom }, size, nav);
}

/** Normalizes a wheel delta that a host may report in lines or pages into CSS pixels. */
export function normalizeWheelDelta(delta: number, mode: 0 | 1 | 2 = 0, lineHeight = 16, pageSize = 800): number {
    return mode === 1 ? delta * lineHeight : mode === 2 ? delta * pageSize : delta;
}

/** The zoom factor a built-in zoom step applies. */
export const ZOOM_STEP = 1.2;

export function viewsEqual(a: DiagramViewportState, b: DiagramViewportState): boolean {
    return Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9 && Math.abs(a.zoom - b.zoom) < 1e-12;
}
