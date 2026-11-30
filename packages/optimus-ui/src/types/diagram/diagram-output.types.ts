/**
 * Raster and print output of the diagram. The plans and the options are pure data; only the renderers touch the platform.
 */
import type { DiagramBounds } from './diagram-model.types';
import type { DiagramExportScene } from './diagram-scene.types';

export interface DiagramRasterLimits {
    surfaceAxis?: number;
    surfacePixels?: number;
    totalPixels?: number;
    pageAxis?: number;
    tiles?: number;
    liveBytes?: number;
    outputBytes?: number;
    timeoutMs?: number;
}

export interface DiagramRasterOptions {
    format: 'png' | 'jpeg';
    /** JPEG only, 0-1, default .92. PNG is lossless. */
    quality?: number;
    /** PNG defaults to each scene page background; JPEG requires an explicit opaque hex color. */
    background?: string;
    mode?: 'single' | 'tiles';
    /** Output pixels per tile axis, default 1024; never multiplied by devicePixelRatio. */
    tileSize?: number;
    limits?: DiagramRasterLimits;
}

export interface DiagramRasterPage {
    pageId: string;
    bounds: DiagramBounds;
    scale: number;
    width: number;
    height: number;
    columns: number;
    rows: number;
    tileSize: number;
    background: string;
}

export interface DiagramRasterPlan {
    scene: DiagramExportScene;
    format: 'png' | 'jpeg';
    quality: number;
    pages: DiagramRasterPage[];
    tileCount: number;
    totalPixels: number;
    /** 24 bytes/surface pixel plus encoded resources, decoded PNG RGBA and expanded font estimates. */
    estimatedLiveBytes: number;
    limits: Required<DiagramRasterLimits>;
}

export interface DiagramRasterTile {
    pageId: string;
    index: number;
    column: number;
    row: number;
    /** Exact destination rectangle in page output pixels. Place without rescaling or overlap. */
    pixels: DiagramBounds;
    /** Corresponding world rectangle; the final pixel may extend beyond fractional page bounds. */
    world: DiagramBounds;
}

export interface DiagramRasterChunk {
    tile: DiagramRasterTile;
    blob: Blob;
}

export interface DiagramRasterSummary {
    tiles: number;
    bytes: number;
    widthByPage: { pageId: string; width: number; height: number }[];
    estimatedLiveBytes: number;
}

/** Awaited consumer supplies backpressure. Persist or release each Blob; retaining tiles is the consumer's memory responsibility. */
export type DiagramRasterConsumer = (chunk: DiagramRasterChunk) => void | Promise<void>;

export interface DiagramPrintPaper {
    widthMm: number;
    heightMm: number;
}

export interface DiagramPrintMargins {
    top: number;
    right: number;
    bottom: number;
    left: number;
}

export interface DiagramPrintLimits {
    pages?: number;
    outputBytes?: number;
    /** Aggregate conservative decoded PNG pixels and expanded WOFF2 size before browser preparation. */
    decodedResourceBytes?: number;
    timeoutMs?: number;
}

export interface DiagramPrintOptions {
    /** Dimensions before orientation is applied. Defaults to A4. */
    paper?: DiagramPrintPaper;
    orientation?: 'portrait' | 'landscape';
    marginsMm?: DiagramPrintMargins;
    /** Fit places each selected source page on one sheet. Actual scale paginates in row-major order. */
    mode?: 'fit' | 'actual';
    /** CSS pixels per scene world unit. Only valid in actual mode; default 1. */
    scale?: number;
    limits?: DiagramPrintLimits;
}

export interface DiagramPrintPage {
    sourcePageId: string;
    sourcePageName: string;
    index: number;
    row: number;
    column: number;
    world: DiagramBounds;
    scale: number;
    /** Self-contained, clipped SVG for this physical sheet. */
    svg: string;
    bytes: number;
}

export interface DiagramPrintPlan {
    paperMm: DiagramPrintPaper;
    marginsMm: DiagramPrintMargins;
    printableMm: DiagramPrintPaper;
    pages: DiagramPrintPage[];
    outputBytes: number;
    limits: Required<DiagramPrintLimits>;
}

export interface DiagramPreparedPrint {
    readonly frame: HTMLIFrameElement;
    readonly pageCount: number;
    /** A request to open browser print UI. Neither return nor afterprint confirms a physical job. */
    print(): void;
    close(): void;
}
