/**
 * DOM reads of a root, written back to its session as one geometry change. Mounted nodes and labels register their elements; a
 * ResizeObserver and explicit invalidation mark them dirty; one animation frame later every dirty entry is read, and the changes go out
 * together. The reads are batched before the write, and a measurement that keeps changing is paused after `convergenceLimit` rounds.
 */
import type { DiagramLabelMetrics, DiagramMeasurement as SceneMeasurement, DiagramPoint, DiagramSession } from '@openng/optimus-ui/types/diagram';
import { applyMatrix, invertMatrix } from './core/geometry';
import type { DiagramMeasurement, DiagramMeasurements } from './context';

/** The measured values the root feeds into the scene options. The maps are replaced, never changed, so their identity tells what changed. */
export interface DiagramMeasuredMaps {
    measurements: ReadonlyMap<string, SceneMeasurement>;
    portMeasurements: ReadonlyMap<string, ReadonlyMap<string, DiagramPoint>>;
    labelMeasurements: ReadonlyMap<string, DiagramLabelMetrics>;
}

interface NodeEntry {
    id: string;
    element: HTMLElement;
    ports?: () => ReadonlyMap<string, HTMLElement>;
    size: boolean;
}

interface LabelEntry {
    id: string;
    ownerId: string;
    element: HTMLElement;
}

/** Quiet time after which a new epoch of convergence may begin. */
const QUIET_MS = 250;
const EPSILON = 0.01;

const round = (n: number) => Math.round(n * 100) / 100;

export class DiagramMeasurementsImpl implements DiagramMeasurements {
    readonly pausedIds = new Set<string>();
    readonly convergenceLimit = 8 as const;

    private session: DiagramSession | null = null;
    private viewport: HTMLElement | null = null;
    private readonly nodes = new Map<string, NodeEntry>();
    private readonly labels = new Map<string, LabelEntry>();
    private readonly owners = new WeakMap<Element, { kind: 'node' | 'label'; id: string }>();
    private observer: ResizeObserver | null = null;
    private readonly dirty = new Set<string>();
    private dirtyAll = false;
    private frame: number | ReturnType<typeof setTimeout> | null = null;
    private quiet: ReturnType<typeof setTimeout> | null = null;
    private epoch = 0;
    private disposed = false;
    private fontsBound = false;
    private readonly onFonts = () => this.invalidate();

    private sizes = new Map<string, SceneMeasurement>();
    private ports = new Map<string, ReadonlyMap<string, DiagramPoint>>();
    private metrics = new Map<string, DiagramLabelMetrics>();

    constructor(private readonly changed: () => void) {}

    /** The current measured values. */
    get maps(): DiagramMeasuredMaps {
        return { measurements: this.sizes, portMeasurements: this.ports, labelMeasurements: this.metrics };
    }

    bind(session: DiagramSession | null): void {
        if (session === this.session) return;

        this.session = session;
        this.epoch = 0;
        this.pausedIds.clear();

        // Another session means another scene: what was measured for the old one is read again from the mounted elements.
        if (this.sizes.size || this.ports.size || this.metrics.size) {
            this.sizes = new Map();
            this.ports = new Map();
            this.metrics = new Map();
        }

        this.dirtyAll = true;
        this.schedule();
    }

    attachViewport(element: HTMLElement | null): () => void {
        this.viewport = element;
        this.bindFonts();
        this.dirtyAll = true;
        this.schedule();

        return () => {
            if (this.viewport === element) this.viewport = null;
        };
    }

    invalidate(ids?: readonly string[]): void {
        if (this.disposed) return;

        this.epoch = 0;

        if (ids) for (const id of ids) this.pausedIds.delete(id);
        else this.pausedIds.clear();

        if (ids) for (const id of ids) this.dirty.add(id);
        else this.dirtyAll = true;

        this.schedule();
    }

    registerNode(nodeId: string, element: HTMLElement, options?: { ports?: () => ReadonlyMap<string, HTMLElement>; size?: boolean }): () => void {
        const entry: NodeEntry = { id: nodeId, element, ports: options?.ports, size: options?.size !== false };

        this.nodes.set(nodeId, entry);
        this.owners.set(element, { kind: 'node', id: nodeId });
        this.observe(element);
        this.dirty.add(nodeId);
        this.schedule();

        return () => {
            if (this.nodes.get(nodeId) === entry) this.nodes.delete(nodeId);

            this.observer?.unobserve(element);
        };
    }

    registerLabel(ownerId: string, labelId: string, element: HTMLElement): () => void {
        const entry: LabelEntry = { id: labelId, ownerId, element };

        this.labels.set(labelId, entry);
        this.owners.set(element, { kind: 'label', id: labelId });
        this.observe(element);
        this.dirty.add(labelId);
        this.schedule();

        return () => {
            this.observer?.unobserve(element);

            if (this.labels.get(labelId) !== entry) return;

            this.labels.delete(labelId);

            // A label that is no longer mounted falls back to the portable estimate.
            if (this.metrics.has(labelId)) {
                const next = new Map(this.metrics);

                next.delete(labelId);
                this.metrics = next;

                if (!this.disposed) this.changed();
            }
        };
    }

    dispose(): void {
        this.disposed = true;
        this.observer?.disconnect();
        this.observer = null;

        if (this.frame !== null) this.cancelFrame(this.frame);

        if (this.quiet !== null) clearTimeout(this.quiet);

        if (this.fontsBound && typeof document !== 'undefined') document.fonts?.removeEventListener?.('loadingdone', this.onFonts);

        this.nodes.clear();
        this.labels.clear();
        this.dirty.clear();
        this.pausedIds.clear();
    }

    // ---- scheduling ------------------------------------------------------------------------------------------------

    private bindFonts(): void {
        if (this.fontsBound || typeof document === 'undefined' || !document.fonts) return;

        this.fontsBound = true;
        document.fonts.addEventListener?.('loadingdone', this.onFonts);
    }

    private observe(element: HTMLElement): void {
        if (typeof ResizeObserver === 'undefined') return;

        this.observer ??= new ResizeObserver((entries) => {
            for (const entry of entries) {
                const owner = this.owners.get(entry.target);

                if (owner) this.dirty.add(owner.id);
            }

            this.schedule();
        });
        this.observer.observe(element);
    }

    private schedule(): void {
        if (this.disposed || this.frame !== null) return;

        const run = () => {
            this.frame = null;
            this.flush();
        };

        this.frame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(run) : setTimeout(run, 16);
    }

    private cancelFrame(handle: number | ReturnType<typeof setTimeout>): void {
        if (typeof handle === 'number' && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(handle);
        else clearTimeout(handle);
    }

    // ---- reading ---------------------------------------------------------------------------------------------------

    private readNode(entry: NodeEntry): DiagramMeasurement | null {
        const { element } = entry;

        if (!element.isConnected) return null;

        // Layout sizes are in the unscaled space of the element, so neither the camera nor the node transform changes them.
        const width = element.offsetWidth;
        const height = element.offsetHeight;

        if (!(width > 0) || !(height > 0)) return null;

        return { width, height };
    }

    private readPorts(entry: NodeEntry): Map<string, DiagramPoint> | null {
        const elements = entry.ports?.();
        const session = this.session;
        const viewport = this.viewport;

        if (!elements?.size || !session || !viewport) return null;

        const node = session.geometry.nodes.get(entry.id);
        const inverse = node ? invertMatrix(node.transform) : null;

        if (!inverse) return null;

        const rect = viewport.getBoundingClientRect();
        const sx = viewport.offsetWidth > 0 ? rect.width / viewport.offsetWidth : 1;
        const sy = viewport.offsetHeight > 0 ? rect.height / viewport.offsetHeight : 1;
        const out = new Map<string, DiagramPoint>();

        if (!(sx > 0) || !(sy > 0)) return null;

        for (const [portId, element] of elements) {
            if (!element.isConnected) continue;

            const box = element.getBoundingClientRect();
            const local = { x: (box.left + box.width / 2 - rect.left) / sx, y: (box.top + box.height / 2 - rect.top) / sy };
            const point = applyMatrix(inverse, session.screenToWorld(local));

            out.set(portId, { x: round(point.x), y: round(point.y) });
        }

        return out.size ? out : null;
    }

    private readLabel(entry: LabelEntry): DiagramLabelMetrics | null {
        const { element } = entry;

        if (!element.isConnected) return null;

        const width = element.offsetWidth;
        const height = element.offsetHeight;

        if (!(height > 0)) return null;

        const probe = element.querySelector<HTMLElement>('[data-label-probe]');

        return { width, height, baseline: probe ? probe.offsetTop : height * 0.8 };
    }

    private flush(): void {
        if (this.disposed || !this.session) return;

        const all = this.dirtyAll;
        const ids = new Set(this.dirty);

        this.dirtyAll = false;
        this.dirty.clear();

        const wants = (id: string) => (all || ids.has(id)) && !this.pausedIds.has(id);
        const sizes = new Map(this.sizes);
        const ports = new Map(this.ports);
        const metrics = new Map(this.metrics);
        const touched: string[] = [];
        let changed = false;

        for (const entry of this.nodes.values()) {
            if (!wants(entry.id)) continue;

            const size = entry.size ? this.readNode(entry) : null;
            const before = sizes.get(entry.id);

            if (size && (!before || Math.abs(before.width - size.width) > EPSILON || Math.abs(before.height - size.height) > EPSILON)) {
                sizes.set(entry.id, { width: size.width, height: size.height });
                touched.push(entry.id);
                changed = true;
            }

            const anchors = this.readPorts(entry);
            const previous = ports.get(entry.id);

            if (anchors && !samePorts(previous, anchors)) {
                ports.set(entry.id, anchors);
                touched.push(entry.id);
                changed = true;
            }
        }

        for (const entry of this.labels.values()) {
            if (!wants(entry.id)) continue;

            const next = this.readLabel(entry);
            const before = metrics.get(entry.id);

            if (next && (!before || Math.abs(before.width - next.width) > EPSILON || Math.abs(before.height - next.height) > EPSILON || Math.abs(before.baseline - next.baseline) > EPSILON)) {
                metrics.set(entry.id, next);
                touched.push(entry.id);
                changed = true;
            }
        }

        if (this.quiet !== null) clearTimeout(this.quiet);

        this.quiet = setTimeout(() => {
            this.quiet = null;
            this.epoch = 0;
        }, QUIET_MS);

        if (!changed) return;

        // A measurement that still changes after the limit is not applied again: its content feeds back into its own size.
        if (++this.epoch > this.convergenceLimit) {
            for (const id of touched) this.pausedIds.add(id);

            return;
        }

        this.sizes = sizes;
        this.ports = ports;
        this.metrics = metrics;
        this.changed();
    }
}

function samePorts(a: ReadonlyMap<string, DiagramPoint> | undefined, b: ReadonlyMap<string, DiagramPoint>): boolean {
    if (!a || a.size !== b.size) return false;

    for (const [id, point] of b) {
        const before = a.get(id);

        if (!before || Math.abs(before.x - point.x) > EPSILON || Math.abs(before.y - point.y) > EPSILON) return false;
    }

    return true;
}
