import { ChangeDetectionStrategy, Component, computed, inject, ViewEncapsulation } from '@angular/core';
import type { DiagramPoint, DiagramPool, DiagramReadonly, DiagramSwimlaneCommand } from '@openng/optimus-ui/types/diagram';
import { DIAGRAM_CONTEXT } from './context';
import { applyMatrix, invertMatrix } from './core/geometry';
import { layoutDiagramPool, minimumSize, poolLaneHeaderSize } from './core/swimlane-layout';

interface Drag {
    token: string;
    pointerId: number;
    command: (point: DiagramPoint) => DiagramSwimlaneCommand | null;
}

/**
 * The authoring controls of pools: a divider handle that resizes a lane, buttons that reorder it, and a handle that carries selected
 * lane content to another lane or out to page space. The viewport mounts it; every gesture runs through the session's swimlane editor.
 *
 * @group Components
 */
@Component({
    selector: 'p-diagram-swimlane-tools',
    standalone: true,
    template: `
        @if (preview(); as p) {
            <svg class="p-diagram-overlay-svg p-diagram-swimlane-preview" aria-hidden="true" data-swimlane-preview>
                @for (shape of p; track $index) {
                    <path [attr.d]="shape" />
                }
            </svg>
        }
        @for (h of dividers(); track h.key) {
            <button
                type="button"
                class="p-diagram-handle p-diagram-swimlane-divider"
                [attr.data-swimlane-divider]="h.laneId"
                [attr.data-axis]="h.axis"
                [attr.aria-label]="h.label"
                [attr.aria-disabled]="h.available ? null : 'true'"
                [attr.title]="h.available ? null : h.reason"
                [style.left.px]="h.x"
                [style.top.px]="h.y"
                (pointerdown)="beginResize($event, h)"
                (pointermove)="move($event)"
                (pointerup)="end($event)"
                (pointercancel)="cancel($event)"
                (lostpointercapture)="cancel($event)"
                (keydown)="resizeKey($event, h)"
            ></button>
        }
        @for (r of reorders(); track r.key) {
            <button
                type="button"
                class="p-diagram-swimlane-button"
                [attr.data-swimlane-reorder]="r.laneId + ':' + r.direction"
                [attr.aria-label]="r.label"
                [attr.aria-disabled]="r.available ? null : 'true'"
                [attr.title]="r.available ? null : r.reason"
                [style.left.px]="r.x"
                [style.top.px]="r.y"
                (pointerdown)="$event.stopPropagation()"
                (click)="reorder(r)"
            >
                <span class="pi" [class]="r.icon" aria-hidden="true"></span>
            </button>
        }
        @if (transfer(); as t) {
            <button
                type="button"
                class="p-diagram-swimlane-button p-diagram-swimlane-transfer"
                data-swimlane-transfer
                [attr.aria-label]="t.label"
                [attr.aria-disabled]="t.available ? null : 'true'"
                [attr.title]="t.available ? null : t.reason"
                [style.left.px]="t.x"
                [style.top.px]="t.y"
                (pointerdown)="beginTransfer($event, t)"
                (pointermove)="move($event)"
                (pointerup)="end($event)"
                (pointercancel)="cancel($event)"
                (lostpointercapture)="cancel($event)"
                (keydown)="transferKey($event)"
            >
                <span class="pi pi-arrows-alt" aria-hidden="true"></span>
            </button>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { class: 'p-diagram-swimlane-tools', 'data-part': 'swimlane-tools' }
})
export class DiagramSwimlaneTools {
    private readonly ctx = inject(DIAGRAM_CONTEXT);
    private drag: Drag | null = null;

    private toScreen(world: DiagramPoint): DiagramPoint {
        return this.ctx.session().worldToScreen(world);
    }

    /** Pools that are selected or own selected content: the ones that show their controls. */
    private readonly active = computed(() => {
        const state = this.ctx.interaction();
        const scene = this.ctx.scene();

        if (!scene || this.ctx.readOnly() || state.activeTool !== 'select') return [];

        const model = this.ctx.model();
        const selected = new Set(state.selectedIds);
        const out: { id: string; pool: DiagramReadonly<DiagramPool>; node: (typeof scene.nodes)[number]; direct: boolean }[] = [];

        for (const record of model.nodes) {
            if (!record.pool) continue;

            const node = scene.nodes.find((n) => n.id === record.id);
            const direct = selected.has(record.id);
            const owns = !direct && [...selected].some((id) => model.nodes.find((n) => n.id === id)?.parentId !== undefined && model.nodes.find((n) => n.id === model.nodes.find((m) => m.id === id)?.parentId)?.laneOf === record.id);

            if (node && !node.hidden && (direct || owns)) out.push({ id: record.id, pool: record.pool, node, direct });
        }

        return out;
    });

    protected readonly dividers = computed(() => {
        const session = this.ctx.session();
        const out: { key: string; poolId: string; laneId: string; axis: 'x' | 'y'; label: string; available: boolean; reason: string; x: number; y: number; size: number }[] = [];

        for (const a of this.active()) {
            const layout = layoutDiagramPool(a.pool);
            const horizontal = a.pool.orientation !== 'vertical';
            const along = poolLaneHeaderSize(a.pool);

            a.pool.lanes.forEach((lane, i) => {
                const [p0, p1] = layout.lanes[i].divider;
                const length = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1;
                const at = Math.min(length / 2, along > 0 ? along / 2 : 24);
                const local = { x: p0.x + ((p1.x - p0.x) / length) * at, y: p0.y + ((p1.y - p0.y) / length) * at };
                const screen = this.toScreen(applyMatrix(a.node.transform, local));
                const availability = session.swimlanes.availability({ kind: 'lane-update', poolId: a.id, id: lane.id, changes: { size: lane.size } });

                out.push({
                    key: a.id + ':' + lane.id,
                    poolId: a.id,
                    laneId: lane.id,
                    axis: horizontal ? 'y' : 'x',
                    label: 'Resize lane ' + lane.name,
                    available: availability.available,
                    reason: availability.diagnostics[0]?.message ?? '',
                    x: screen.x,
                    y: screen.y,
                    size: lane.size
                });
            });
        }

        return out;
    });

    protected readonly reorders = computed(() => {
        const session = this.ctx.session();
        const out: { key: string; poolId: string; laneId: string; direction: 'previous' | 'next'; icon: string; label: string; available: boolean; reason: string; x: number; y: number }[] = [];

        for (const a of this.active()) {
            if (a.pool.lanes.length < 2) continue;

            const layout = layoutDiagramPool(a.pool);
            const horizontal = a.pool.orientation !== 'vertical';

            a.pool.lanes.forEach((lane, i) => {
                const header = layout.lanes[i].header;
                const ids = a.pool.lanes.map((l) => l.id);

                for (const direction of ['previous', 'next'] as const) {
                    const target = i + (direction === 'previous' ? -1 : 1);

                    if (target < 0 || target >= ids.length) continue;

                    const order = [...ids];

                    [order[i], order[target]] = [order[target], order[i]];

                    const availability = session.swimlanes.availability({ kind: 'lane-order', poolId: a.id, ids: order });
                    const local = { x: header.x + 14 + (direction === 'next' ? 22 : 0), y: header.y + 14 };
                    const screen = this.toScreen(applyMatrix(a.node.transform, local));

                    out.push({
                        key: a.id + ':' + lane.id + ':' + direction,
                        poolId: a.id,
                        laneId: lane.id,
                        direction,
                        icon: horizontal ? (direction === 'previous' ? 'pi-chevron-up' : 'pi-chevron-down') : direction === 'previous' ? 'pi-chevron-left' : 'pi-chevron-right',
                        label: `Move lane ${lane.name} ${direction === 'previous' ? (horizontal ? 'up' : 'left') : horizontal ? 'down' : 'right'}`,
                        available: availability.available,
                        reason: availability.diagnostics[0]?.message ?? '',
                        x: screen.x,
                        y: screen.y
                    });
                }
            });
        }

        return out;
    });

    /** The handle that carries selected lane content: shown for a selection whose nodes all sit directly in lanes. */
    protected readonly transfer = computed(() => {
        const state = this.ctx.interaction();
        const scene = this.ctx.scene();

        if (!scene || this.ctx.readOnly() || state.activeTool !== 'select' || !state.selectedIds.length) return null;

        const model = this.ctx.model();
        const nodes = state.selectedIds.map((id) => model.nodes.find((n) => n.id === id));

        if (nodes.some((n) => !n || n.parentId === undefined || model.nodes.find((m) => m.id === n.parentId)?.laneOf === undefined)) return null;

        const first = scene.nodes.find((n) => n.id === state.selectedIds[0]);

        if (!first || first.hidden) return null;

        const corner = this.toScreen(applyMatrix(first.transform, { x: first.localBounds.width, y: 0 }));
        const availability = this.ctx.session().swimlanes.availability({ kind: 'transfer', ids: [...state.selectedIds], parentId: null });

        return { ids: [...state.selectedIds], label: 'Transfer selected content to another lane', available: availability.available, reason: availability.diagnostics[0]?.message ?? '', x: corner.x + 14, y: corner.y - 14 };
    });

    /** The proposed layout of a running gesture, as outlines in screen space. */
    protected readonly preview = computed(() => {
        const state = this.ctx.interaction();
        const proposed = this.ctx.session().swimlanes.getSnapshot();

        if (!state || proposed.status !== 'preview' || !proposed.scene) return null;

        const shapes: string[] = [];
        const model = this.ctx.model();

        for (const node of proposed.scene.nodes) {
            if (!proposed.affectedIds.includes(node.id) && !model.nodes.find((n) => n.id === node.id)?.laneOf) continue;

            const b = node.localBounds;
            const corners = [
                { x: b.x, y: b.y },
                { x: b.x + b.width, y: b.y },
                { x: b.x + b.width, y: b.y + b.height },
                { x: b.x, y: b.y + b.height }
            ].map((p) => this.toScreen(applyMatrix(node.transform, p)));

            shapes.push(corners.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ') + ' Z');
        }

        return shapes.length ? shapes : null;
    });

    // ---- gestures ---------------------------------------------------------------------------------------------------------

    /** A screen delta as a delta in the pool's own coordinates. */
    private localDelta(poolId: string, from: DiagramPoint, to: DiagramPoint): DiagramPoint {
        const node = this.ctx.session().geometry.nodes.get(poolId);
        const zoom = this.ctx.session().getSnapshot().viewport.zoom || 1;
        const world = { x: (to.x - from.x) / zoom, y: (to.y - from.y) / zoom };
        const inverse = node ? invertMatrix(node.transform) : null;

        if (!inverse) return world;

        return { x: inverse.a * world.x + inverse.c * world.y, y: inverse.b * world.x + inverse.d * world.y };
    }

    protected beginResize(event: PointerEvent, h: { poolId: string; laneId: string; axis: 'x' | 'y'; size: number }): void {
        event.stopPropagation();

        if (event.button !== 0) return;

        const session = this.ctx.session();
        const model = this.ctx.model();
        const lane = model.nodes.find((n) => n.id === h.poolId)?.pool?.lanes.find((l) => l.id === h.laneId);
        const start = { x: event.clientX, y: event.clientY };
        const make = (size: number): DiagramSwimlaneCommand => ({ kind: 'lane-update', poolId: h.poolId, id: h.laneId, changes: { size } });
        const begun = session.swimlanes.begin(make(h.size));

        if (begun.status === 'rejected') return;

        (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
        this.drag = {
            token: begun.transactionId,
            pointerId: event.pointerId,
            command: (p) => {
                const delta = this.localDelta(h.poolId, start, { x: p.x, y: p.y });

                return make(Math.max(lane ? minimumSize(lane) : 32, Math.round(h.size + (h.axis === 'y' ? delta.y : delta.x))));
            }
        };
    }

    protected beginTransfer(event: PointerEvent, t: { ids: string[] }): void {
        event.stopPropagation();

        if (event.button !== 0) return;

        const session = this.ctx.session();
        const first = this.ctx.model().nodes.find((n) => n.id === t.ids[0]);
        const lane = first?.parentId;

        if (!first || !lane) return;

        const begun = session.swimlanes.begin({ kind: 'transfer', ids: [...t.ids], laneId: lane });

        if (begun.status === 'rejected') return;

        (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);

        const host = (event.currentTarget as HTMLElement).closest('.p-diagram-viewport') as HTMLElement | null;

        this.drag = {
            token: begun.transactionId,
            pointerId: event.pointerId,
            command: (p) => {
                const rect = host?.getBoundingClientRect();
                const world = session.screenToWorld({ x: p.x - (rect?.left ?? 0), y: p.y - (rect?.top ?? 0) });

                return session.swimlanes.transferAt(t.ids, world);
            }
        };
    }

    protected move(event: PointerEvent): void {
        const drag = this.drag;

        if (!drag || event.pointerId !== drag.pointerId) return;

        const command = drag.command({ x: event.clientX, y: event.clientY });

        if (command) this.ctx.session().swimlanes.update(command, drag.token);
    }

    protected end(event: PointerEvent): void {
        const drag = this.drag;

        if (!drag || event.pointerId !== drag.pointerId) return;

        this.drag = null;
        this.ctx.session().swimlanes.finish(drag.token);
        (event.currentTarget as HTMLElement).releasePointerCapture?.(event.pointerId);
    }

    protected cancel(event: PointerEvent): void {
        const drag = this.drag;

        if (!drag || event.pointerId !== drag.pointerId) return;

        this.drag = null;
        this.ctx.session().swimlanes.cancel(drag.token);
    }

    protected resizeKey(event: KeyboardEvent, h: { poolId: string; laneId: string; axis: 'x' | 'y'; size: number }): void {
        if (event.key === 'Escape') {
            this.drag = null;
            this.ctx.session().swimlanes.cancel();

            return;
        }

        const grow = h.axis === 'y' ? 'ArrowDown' : 'ArrowRight';
        const shrink = h.axis === 'y' ? 'ArrowUp' : 'ArrowLeft';

        if (event.key !== grow && event.key !== shrink) return;

        event.preventDefault();
        event.stopPropagation();

        const lane = this.ctx
            .model()
            .nodes.find((n) => n.id === h.poolId)
            ?.pool?.lanes.find((l) => l.id === h.laneId);
        const step = event.shiftKey ? 20 : 5;

        if (lane) this.ctx.session().swimlanes.execute({ kind: 'lane-update', poolId: h.poolId, id: h.laneId, changes: { size: lane.size + (event.key === grow ? step : -step) } });
    }

    protected transferKey(event: KeyboardEvent): void {
        if (event.key === 'Escape') {
            this.drag = null;
            this.ctx.session().swimlanes.cancel();
        }
    }

    protected reorder(r: { poolId: string; laneId: string; direction: 'previous' | 'next' }): void {
        const pool = this.ctx.model().nodes.find((n) => n.id === r.poolId)?.pool;

        if (!pool) return;

        const order = pool.lanes.map((l) => l.id);
        const at = order.indexOf(r.laneId);
        const target = at + (r.direction === 'previous' ? -1 : 1);

        if (target < 0 || target >= order.length) return;

        [order[at], order[target]] = [order[target], order[at]];
        this.ctx.session().swimlanes.execute({ kind: 'lane-order', poolId: r.poolId, ids: order });
    }
}
