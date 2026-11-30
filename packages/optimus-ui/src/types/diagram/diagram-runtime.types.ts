/**
 * Public shapes of the Angular runtime of a diagram that carry no Angular type: viewport options, what the viewport mounts and the opaque
 * export handle.
 */
import type { DiagramBounds, DiagramPoint, DiagramReadonly } from './diagram-model.types';

/** Opt-in one-time viewport framing after the first nonzero measurement and a visible target. */
export interface DiagramInitialFrame {
    targetId: string;
    /** Canvases narrower than this show the target in detail; wider ones fit everything. Defaults to 600 CSS pixels. */
    detailBelowWidth?: number;
    /** Defaults to 0.9. */
    minZoom?: number;
    /** CSS pixels; defaults to 16. */
    padding?: number;
}

/** Readable target framing options. */
export interface DiagramDetailFrameOptions {
    minZoom?: number;
    padding?: number;
}

/** Budgets of the rich views a viewport mounts. Everything else queried is drawn as aggregate geometry. */
export interface DiagramVirtualizationOptions {
    /** CSS pixels added around the viewport before querying. Defaults to 160. */
    overscan?: number;
    /** CSS pixels of extra query coverage that keeps the mounted set from flickering. Defaults to 96. */
    hysteresis?: number;
    /** Rich node budget, 4 to 1000. Defaults to 160. */
    maxNodes?: number;
    /** Rich connector budget, 4 to 2000. Defaults to 300. */
    maxConnectors?: number;
    /** Below this zoom rich views yield to aggregate geometry. Defaults to 0.35. */
    overviewZoom?: number;
    /** Measures the first content element of mounted nodes. Defaults to false. */
    measureNodes?: boolean;
}

export interface DiagramVisibleLayer {
    id: string;
    nodeIds: readonly string[];
    connectorIds: readonly string[];
}

/** What a viewport currently mounts as rich views. */
export interface DiagramVisibility {
    layers: readonly DiagramVisibleLayer[];
    nodeIds: readonly string[];
    connectorIds: readonly string[];
    totalNodes: number;
    totalConnectors: number;
    /** Rich detail has yielded to aggregate geometry because of the zoom. */
    overview: boolean;
    /** The world rectangle that was queried. */
    queryBounds: DiagramBounds;
    queryCount: number;
}

/** Opaque viewport instance handle with no public fields. Capture requires a mounted source; destroying the viewport expires it. */
export interface DiagramRenderedExportSource {
    readonly __diagramRenderedExportSource?: never;
}

/** Port identity and configured node-local position before measurement overrides. */
export interface DiagramNodePortView {
    readonly id: string;
    readonly position: DiagramReadonly<DiagramPoint>;
}
