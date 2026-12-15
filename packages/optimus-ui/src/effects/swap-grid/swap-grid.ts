import { booleanAttribute, ChangeDetectionStrategy, Component, computed, contentChildren, Directive, effect, inject, InjectionToken, input, model, output, signal, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { SwapGridPassThrough, SwapGridSwap, SwapItemPassThrough } from '@openng/optimus-ui/types/swapgrid';
import { SwapGridStyle } from './style/swapgridstyle';
import { SwapItemStyle } from './style/swapitemstyle';
import { hitTest, neighbour, normalizeOrder, swapOrder } from './swap-logic';

export type { SwapGridSwap } from '@openng/optimus-ui/types/swapgrid';

const SWAP_GRID_INSTANCE = new InjectionToken<SwapGrid>('SWAP_GRID_INSTANCE');
const SWAP_ITEM_INSTANCE = new InjectionToken<SwapItem>('SWAP_ITEM_INSTANCE');

/**
 * Marks an element as a swappable cell of a `p-swap-grid`. The value is its id
 * (defaults to its index). It is focusable; Space or Enter grabs it, the arrow keys move it.
 * @group Directives
 */
@Directive({
    selector: '[pSwapItem]',
    standalone: true,
    host: {
        '[class]': "cx('root')",
        role: 'group',
        'aria-roledescription': 'swappable item',
        '[attr.tabindex]': 'swapDisabled() ? null : 0'
    },
    hostDirectives: [Bind],
    providers: [SwapItemStyle, { provide: SWAP_ITEM_INSTANCE, useExisting: SwapItem }, { provide: PARENT_INSTANCE, useExisting: SwapItem }]
})
export class SwapItem extends BaseComponent<SwapItemPassThrough> {
    componentName = 'SwapItem';

    $pcSwapItem: SwapItem | undefined = inject(SWAP_ITEM_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(SwapItemStyle);

    /**
     * Item id.
     * @group Props
     */
    readonly id = input('', { alias: 'pSwapItem' });
    /**
     * Keep this item fixed.
     * @group Props
     */
    readonly swapDisabled = input(false, { transform: booleanAttribute });
    /** @internal */
    get elem(): HTMLElement {
        return this.el.nativeElement;
    }
    /** @internal */
    readonly dragging = signal(false);
    /** @internal */
    readonly over = signal(false);
    /** @internal */
    readonly grabbed = signal(false);

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}

interface DragState {
    item: SwapItem;
    id: string;
    pointerId: number;
    /** Touch and pen presses must be held before they start a drag. */
    armed: boolean;
    timer?: ReturnType<typeof setTimeout>;
    touchMove?: (e: TouchEvent) => void;
    startX: number;
    startY: number;
    grabX: number;
    grabY: number;
    tx: number;
    ty: number;
    active: boolean;
    target?: string;
}

/** How long a touch or pen press must be held, and how far it may drift, before it counts as a drag. */
const HOLD_MS = 250;
const HOLD_SLOP = 8;

const INTERACTIVE = 'input,textarea,select,button,a[href],[contenteditable="true"],[data-swap-ignore]';

/**
 * Grid whose cells can be reordered by dragging one onto another (they swap places) or with the keyboard.
 * Own pointer-event implementation; neighbours glide to their new spot with a FLIP animation (WAAPI).
 * Mark each cell with `pSwapItem`. Bind `[(order)]` to read or restore the arrangement.
 * @group Components
 */
@Component({
    selector: 'p-swap-grid',
    standalone: true,
    imports: [BindModule],
    template: `<ng-content /><span [class]="cx('status')" [pBind]="ptm('status')" role="status" aria-live="assertive">{{ message() }}</span>`,
    host: {
        '[class]': "cx('root')",
        '[style.grid-template-columns]': 'templateColumns()',
        '[style.--swap-gap]': 'gap()',
        '(pointerdown)': 'onDown($event)',
        '(pointermove)': 'onMove($event)',
        '(pointerup)': 'onUp($event)',
        '(pointercancel)': 'onUp($event)',
        '(contextmenu)': 'onContextMenu($event)',
        '(keydown)': 'onKey($event)',
        '(focusout)': 'onFocusOut($event)'
    },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [SwapGridStyle, { provide: SWAP_GRID_INSTANCE, useExisting: SwapGrid }, { provide: PARENT_INSTANCE, useExisting: SwapGrid }]
})
export class SwapGrid extends BaseComponent<SwapGridPassThrough> {
    componentName = 'SwapGrid';

    $pcSwapGrid: SwapGrid | undefined = inject(SWAP_GRID_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(SwapGridStyle);

    /**
     * Order of item ids. Two-way: read it to persist, set it to restore.
     * @group Props
     */
    readonly order = model<string[]>([]);
    /**
     * CSS `grid-template-columns`.
     * @group Props
     */
    readonly templateColumns = input('repeat(3, minmax(0, 1fr))');
    /**
     * Gap between cells. Defaults to the `--p-swapgrid-gap` design token.
     * @group Props
     */
    readonly gap = input<string | undefined>(undefined);
    /**
     * `hover` swaps as soon as the pointer crosses another cell, `drop` swaps on release.
     * @group Props
     */
    readonly swapMode = input<'hover' | 'drop'>('hover');
    /**
     * Turn dragging and keyboard moves off.
     * @group Props
     */
    readonly disabled = input(false, { transform: booleanAttribute });
    /**
     * FLIP animation length in ms.
     * @group Props
     */
    readonly animationDuration = input(220);
    /**
     * Pixels the pointer must travel before a drag starts.
     * @group Props
     */
    readonly dragThreshold = input(4);
    /**
     * Optional selector; when set only elements matching it start a drag. Matching elements get `touch-action: none`,
     * so touch drags start at once from them while the rest of a cell keeps scrolling the page.
     * Without it a touch or pen drag starts after a short press.
     * @group Props
     */
    readonly handle = input<string | null>(null);

    /**
     * A drag began.
     * @group Emits
     */
    readonly swapStart = output<{ id: string }>();
    /**
     * Two items traded places.
     * @group Emits
     */
    readonly swapped = output<SwapGridSwap>();
    /**
     * A drag ended.
     * @group Emits
     */
    readonly swapEnd = output<{ id: string; order: string[] }>();

    private readonly items = contentChildren(SwapItem, { descendants: true });
    private readonly ids = computed(() => this.items().map((it, i) => it.id() || String(i)));
    protected readonly message = signal('');
    private drag?: DragState;
    private grabbedId?: string;
    private coolUntil = 0;
    private syncing = false;
    private readonly anims = new Map<HTMLElement, Animation>();
    private readonly handles = new Set<HTMLElement>();

    private get host(): HTMLElement {
        return this.el.nativeElement;
    }

    constructor() {
        super();
        effect(() => {
            const order = normalizeOrder(this.ids(), this.order());
            this.applyOrder(order);
            if (!this.drag?.active) this.syncDom(order);
        });
        // Handles take the touch gestures; everything else in a cell keeps scrolling the page.
        effect(() => {
            const handle = this.handle();
            const off = this.disabled();
            this.items();
            this.handles.forEach((h) => (h.style.touchAction = ''));
            this.handles.clear();
            if (!handle || off) return;
            this.host.querySelectorAll<HTMLElement>(handle).forEach((h) => {
                h.style.touchAction = 'none';
                this.handles.add(h);
            });
        });
    }

    private current(): string[] {
        return normalizeOrder(this.ids(), this.order());
    }

    private itemById(id: string): SwapItem | undefined {
        return this.items().find((it, i) => (it.id() || String(i)) === id);
    }

    private idOf(item: SwapItem): string {
        return this.ids()[this.items().indexOf(item)];
    }

    private applyOrder(order: string[]): void {
        this.items().forEach((it, i) => (it.elem.style.order = String(order.indexOf(it.id() || String(i)))));
    }

    /**
     * Make the DOM order follow the visual order, so Tab and screen readers meet the cells as they look.
     * Cells are moved among the slots they already occupy (anchors and other siblings stay put).
     * Skipped when the cells do not share one parent.
     */
    private syncDom(order: string[]): void {
        const els = order.map((id) => this.itemById(id)?.elem).filter((el): el is HTMLElement => !!el);
        const parent = els[0]?.parentElement;
        if (!parent || els.some((el) => el.parentElement !== parent)) return;
        const slots = [...els].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
        if (slots.every((el, i) => el === els[i])) return;
        const active = document.activeElement as HTMLElement | null;
        const focused = active && this.host.contains(active) ? active : null;
        this.syncing = true;
        const marks = slots.map((el) => parent.insertBefore(document.createComment(''), el));
        els.forEach((el, i) => parent.insertBefore(el, marks[i]));
        marks.forEach((m) => m.remove());
        // Moving a node drops its focus.
        focused?.focus({ preventScroll: true });
        this.syncing = false;
    }

    /** Swap two items, animating every other item from its old place to its new one. */
    private swap(from: string, to: string): void {
        const next = swapOrder(this.current(), from, to);
        const moving = this.items().filter((it) => !it.dragging());
        const before = new Map(moving.map((it) => [it.elem, it.elem.getBoundingClientRect()]));
        this.anims.forEach((a) => a.cancel());
        this.anims.clear();
        this.order.set(next);
        this.applyOrder(next);
        if (!this.drag?.active) this.syncDom(next);
        const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
        const duration = reduce ? 0 : this.animationDuration();
        if (duration > 0) {
            for (const it of moving) {
                const a = before.get(it.elem)!;
                const b = it.elem.getBoundingClientRect();
                const dx = a.left - b.left;
                const dy = a.top - b.top;
                if (!dx && !dy) continue;
                const anim = it.elem.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
                anim.onfinish = anim.oncancel = () => this.anims.delete(it.elem);
                this.anims.set(it.elem, anim);
            }
        }
        this.coolUntil = performance.now() + duration;
        this.swapped.emit({ from, to, order: next });
    }

    protected onDown(e: PointerEvent): void {
        if (this.disabled() || e.button > 0 || this.drag) return;
        const target = e.target as Element;
        const el = target.closest<HTMLElement>('.p-swap-item');
        const item = this.items().find((it) => it.elem === el);
        if (!el || !item || item.swapDisabled()) return;
        const inner = target.closest(INTERACTIVE);
        if (inner && el.contains(inner) && inner !== el) return;
        const handle = this.handle();
        if (handle && !target.closest(handle)) return;
        const rect = el.getBoundingClientRect();
        this.drag = { item, id: this.idOf(item), pointerId: e.pointerId, armed: e.pointerType === 'mouse' || !!handle, startX: e.clientX, startY: e.clientY, grabX: e.clientX - rect.left, grabY: e.clientY - rect.top, tx: 0, ty: 0, active: false };
        el.setPointerCapture(e.pointerId);
        if (!this.drag.armed) {
            const d = this.drag;
            d.timer = setTimeout(() => {
                d.armed = true;
                // From now on the finger drags the cell instead of scrolling the page.
                d.touchMove = (ev) => ev.cancelable && ev.preventDefault();
                el.addEventListener('touchmove', d.touchMove, { passive: false });
            }, HOLD_MS);
        }
    }

    /** Stop waiting for a hold and drop the scroll lock of a touch drag. */
    private clearHold(d: DragState): void {
        clearTimeout(d.timer);
        if (d.touchMove) d.item.elem.removeEventListener('touchmove', d.touchMove);
        d.touchMove = undefined;
    }

    protected onContextMenu(e: Event): void {
        // A long press on touch would open the context menu over the drag.
        if (this.drag) e.preventDefault();
    }

    protected onMove(e: PointerEvent): void {
        const d = this.drag;
        if (!d || e.pointerId !== d.pointerId) return;
        if (!d.active) {
            const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
            if (!d.armed) {
                // Moved before the hold finished: the user is scrolling, not dragging.
                if (dist > HOLD_SLOP) {
                    this.clearHold(d);
                    this.drag = undefined;
                    if (d.item.elem.hasPointerCapture(e.pointerId)) d.item.elem.releasePointerCapture(e.pointerId);
                }
                return;
            }
            if (dist < this.dragThreshold()) return;
            d.active = true;
            d.item.dragging.set(true);
            this.swapStart.emit({ id: d.id });
        }
        this.follow(d, e.clientX, e.clientY);
        const rects = new Map<string, DOMRect>();
        this.items().forEach((it, i) => it !== d.item && !it.swapDisabled() && rects.set(it.id() || String(i), it.elem.getBoundingClientRect()));
        const hit = hitTest(rects, e.clientX, e.clientY, d.id);
        if (this.swapMode() === 'hover') {
            if (hit && performance.now() >= this.coolUntil) {
                this.swap(d.id, hit);
                this.follow(d, e.clientX, e.clientY);
            }
        } else if (hit !== d.target) {
            if (d.target) this.itemById(d.target)?.over.set(false);
            d.target = hit;
            if (hit) this.itemById(hit)?.over.set(true);
        }
    }

    /** Keep the dragged element under the pointer, whatever its layout position is now. */
    private follow(d: DragState, x: number, y: number): void {
        const el = d.item.elem;
        const rect = el.getBoundingClientRect();
        const baseLeft = rect.left - d.tx;
        const baseTop = rect.top - d.ty;
        d.tx = x - d.grabX - baseLeft;
        d.ty = y - d.grabY - baseTop;
        el.style.transform = `translate(${d.tx}px, ${d.ty}px)`;
    }

    protected onUp(e: PointerEvent): void {
        const d = this.drag;
        if (!d || e.pointerId !== d.pointerId) return;
        this.drag = undefined;
        this.clearHold(d);
        const el = d.item.elem;
        if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
        if (!d.active) return;
        if (d.target) {
            this.itemById(d.target)?.over.set(false);
            if (e.type === 'pointerup') this.swap(d.id, d.target);
        }
        // Settle the dragged item into its cell.
        const rect = el.getBoundingClientRect();
        const left = rect.left;
        const top = rect.top;
        el.style.transform = '';
        d.item.dragging.set(false);
        this.syncDom(this.current());
        const after = el.getBoundingClientRect();
        const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!reduce && this.animationDuration() > 0) el.animate([{ transform: `translate(${left - after.left}px, ${top - after.top}px)` }, { transform: 'none' }], { duration: this.animationDuration(), easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
        // A drag must not count as a click on whatever is under the pointer.
        const block = (ev: Event) => ev.stopPropagation();
        this.host.addEventListener('click', block, { capture: true, once: true });
        setTimeout(() => this.host.removeEventListener('click', block, { capture: true }), 0);
        this.swapEnd.emit({ id: d.id, order: this.current() });
    }

    protected onKey(e: KeyboardEvent): void {
        if (this.disabled()) return;
        const item = this.items().find((it) => it.elem === e.target);
        if (!item || item.swapDisabled()) return;
        const id = this.idOf(item);
        const total = this.ids().length;
        if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            if (this.grabbedId === id) return this.release(item, true);
            this.release(undefined, false);
            this.grabbedId = id;
            item.grabbed.set(true);
            this.message.set(`Grabbed item ${this.current().indexOf(id) + 1} of ${total}. Use the arrow keys to move it, Space to drop, Escape to cancel.`);
        } else if (this.grabbedId === id) {
            if (e.key === 'Escape') return this.release(item, false);
            const delta = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : 0;
            if (!delta) return;
            e.preventDefault();
            const to = neighbour(this.current(), id, delta);
            if (to && to !== id) {
                this.swap(id, to);
                this.message.set(`Moved to position ${this.current().indexOf(id) + 1} of ${total}.`);
            }
        }
    }

    protected onFocusOut(e: FocusEvent): void {
        if (this.syncing) return;
        const item = this.items().find((it) => it.elem === e.target);
        if (item && this.grabbedId === this.idOf(item)) this.release(item, false);
    }

    private release(item: SwapItem | undefined, dropped: boolean): void {
        const id = this.grabbedId;
        const it = item ?? (id ? this.itemById(id) : undefined);
        this.grabbedId = undefined;
        it?.grabbed.set(false);
        if (it && id) {
            this.message.set(dropped ? `Dropped at position ${this.current().indexOf(id) + 1} of ${this.ids().length}.` : 'Move ended.');
            this.swapEnd.emit({ id, order: this.current() });
        }
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
