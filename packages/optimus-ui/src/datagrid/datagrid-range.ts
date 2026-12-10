import { afterNextRender, effect } from '@angular/core';
import type { DataGridFillRange } from '@openng/optimus-ui/types/datagrid';
import { copySelection, cutSelection, lastSelectedRange, pasteClipboard, resolveRanges } from './core';
import type { DataGridRootBase } from './datagrid-root';
import { cancelFrame, requestFrame } from './core/frame';

/**
 * Cell ranges and the clipboard: the drag that selects a range, the overlays that draw it (`range`, `range-layer`, `fill-handle`, `fill-preview`), the
 * fill handle drag, and copy, cut and paste. It listens on the root element and writes its overlays into the render zone, as the original does with
 * plain DOM.
 *
 * @internal
 */
export class DataGridRangeController {
    readonly #stops: Array<() => void> = [];
    #drag: { began: boolean; field: string; key: string | number | bigint; modifiers: { ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }; x: number; y: number } | null = null;
    #fill: { source: DataGridFillRange; extent: DataGridFillRange } | null = null;
    #raf = 0;
    #pasteField: HTMLTextAreaElement | null = null;
    #headersOnce = false;
    #pasting: HTMLElement | null = null;

    constructor(
        private readonly root: DataGridRootBase,
        private readonly host: HTMLElement
    ) {
        const injector = root.injector2;
        effect(
            () => {
                root.selectionTick();
                root.viewportTick();
                root.columnsTick();
                root.orderTick();
                root.dataTick();
                root.window();
                root.fillHandle();
                root.selectionUnit();
                afterNextRender(() => this.draw(), { injector });
            },
            { injector }
        );
        this.on(host, 'pointerdown', (event) => this.onPointerDown(event as PointerEvent));
        this.on(host, 'dblclick', (event) => this.onDoubleClick(event as MouseEvent));
        this.on(host, 'selectstart', (event) => {
            if (this.#drag?.began || this.#fill) event.preventDefault();
        });
        this.on(host, 'keydown', (event) => this.onKeydown(event as KeyboardEvent));
        // Chrome sends the copy of a key press to the body when nothing is selected, not to the focused cell, so the page level is where the original (and this
        // grid) listen; the focus decides whether the grid owns the event. The cut key never fires a `cut` event on a cell: Ctrl+X is read in `onKeydown`.
        const page = host.ownerDocument;
        this.on(page, 'copy', (event) => {
            if (this.owns(event)) this.onCopy(event as ClipboardEvent, this.#cutting);
        });
        this.on(page, 'cut', (event) => {
            if (this.owns(event)) this.onCopy(event as ClipboardEvent, true);
        });
        this.on(host, 'paste', (event) => this.onPaste(event as ClipboardEvent));
    }

    destroy(): void {
        cancelFrame(this.#raf);
        for (const stop of this.#stops.splice(0)) stop();
        this.#pasteField?.remove();
    }

    private on(target: EventTarget, type: string, listener: (event: Event) => void, capture = false): void {
        target.addEventListener(type, listener, capture);
        this.#stops.push(() => target.removeEventListener(type, listener, capture));
    }

    private get engine() {
        return this.root.engine;
    }

    // ---- Overlays ------------------------------------------------------------------------------------------------------------------------

    private zone(): HTMLElement | null {
        return this.host.querySelector<HTMLElement>('[data-part="render-zone"]');
    }

    private make(parent: HTMLElement, part: string, attributes: Record<string, string> = {}): HTMLElement {
        const document = this.host.ownerDocument;
        const element = document.createElement('div');
        element.className = this.root.partClassOf(part);
        element.setAttribute('data-scope', 'datagrid');
        element.setAttribute('data-part', part);
        for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
        element.setAttribute('aria-hidden', 'true');
        parent.appendChild(element);
        return element;
    }

    /** The place of a rectangle of visible columns and view rows inside each zone: start, center and end. */
    private boxes(range: DataGridFillRange): Array<{ end: boolean; height: number; start: boolean; width: number; x: number; y: number; zone: 'center' | 'end' | 'start' }> {
        const engine = this.engine;
        const visible = engine.columns.visible();
        const startFields = engine.columns.frozenStart();
        const endFields = engine.columns.frozenEnd();
        const width = (field: string): number => this.root.previewWidths()?.get(field) ?? engine.getColumnWidth(field);
        const pinned = engine.getRowIndex().pinned ?? 0;
        const pinnedBottom = engine.getRowIndex().pinnedBottom ?? 0;
        if (range.rowStart < pinned || range.rowEnd >= engine.getRowCount() - pinnedBottom) return [];
        const layout = engine.getRowLayout();
        const window = this.root.window();
        const y = layout.offsetOf(range.rowStart - pinned) - window.offsetY;
        const height = layout.offsetOf(range.rowEnd - pinned + 1) - layout.offsetOf(range.rowStart - pinned);
        const fields = visible.slice(range.colStart, range.colEnd + 1);
        const inStart = fields.filter((f) => startFields.includes(f));
        const inEnd = fields.filter((f) => endFields.includes(f));
        const inCenter = fields.filter((f) => !startFields.includes(f) && !endFields.includes(f));
        const sum = (list: readonly string[]): number => list.reduce((total, f) => total + width(f), 0);
        const boxes: Array<{ end: boolean; height: number; start: boolean; width: number; x: number; y: number; zone: 'center' | 'end' | 'start' }> = [];
        const spansCenter = inCenter.length > 0;
        if (inStart.length) {
            const first = startFields.indexOf(inStart[0] as string);
            boxes.push({ end: spansCenter || inEnd.length > 0, height, start: false, width: sum(inStart), x: sum(startFields.slice(0, first)), y, zone: 'start' });
        }
        if (inCenter.length) {
            const center = engine.columns.center();
            const first = center.indexOf(inCenter[0] as string);
            boxes.push({ end: inEnd.length > 0, height, start: inStart.length > 0, width: sum(inCenter), x: sum(startFields) + sum(center.slice(0, first)), y, zone: 'center' });
        }
        if (inEnd.length) {
            const first = endFields.indexOf(inEnd[0] as string);
            boxes.push({ end: false, height, start: spansCenter || inStart.length > 0, width: sum(inEnd), x: sum(endFields.slice(0, first)) - sum(endFields), y, zone: 'end' });
        }
        return boxes;
    }

    private place(element: HTMLElement, box: { height: number; width: number; x: number; y: number }, extra: { end: boolean; start: boolean }): void {
        element.style.transform = `translate(${box.x}px, ${box.y}px)`;
        element.style.width = `${box.width}px`;
        element.style.height = `${box.height}px`;
        element.toggleAttribute('data-open-start', extra.start);
        element.toggleAttribute('data-open-end', extra.end);
    }

    private draw(): void {
        const zone = this.zone();
        if (!zone) return;
        for (const old of Array.from(zone.querySelectorAll(':scope > [data-part="range"], :scope > [data-part="range-layer"]'))) old.remove();
        const engine = this.engine;
        const unit = this.root.selectionUnit();
        const selection = this.root.selectionMode() && unit !== 'row' ? engine.getSelection() : null;
        const ranges = selection ? resolveRanges(engine, selection.ranges) : [];
        zone.toggleAttribute('data-range', ranges.length > 0);
        if (ranges.length === 0) return;
        const handleOn = this.root.fillHandle() && !!engine.use('fillHandle')?.enabled;
        const layers = new Map<string, HTMLElement>();
        ranges.forEach((range, index) => {
            const last = index === ranges.length - 1;
            for (const box of this.boxes(range)) {
                let parent: HTMLElement = zone;
                if (box.zone !== 'center') {
                    let layer = layers.get(box.zone);
                    if (!layer) {
                        layer = this.make(zone, 'range-layer', { 'data-zone': box.zone });
                        layers.set(box.zone, layer);
                    }
                    parent = layer;
                }
                const element = this.make(parent, 'range', { 'data-zone': box.zone });
                this.place(element, box, { end: box.end, start: box.start });
                // The handle sits on the last corner of the range, in the zone that holds it.
                const holdsCorner = box.zone === (this.cornerZone(range) ?? box.zone);
                if (last && handleOn && holdsCorner) this.make(element, 'fill-handle');
            }
        });
    }

    /** The zone that holds the bottom end corner of a range. */
    private cornerZone(range: DataGridFillRange): 'center' | 'end' | 'start' | null {
        const field = this.engine.columns.visible()[range.colEnd];
        if (field === undefined) return null;
        return this.engine.columns.frozenStart().includes(field) ? 'start' : this.engine.columns.frozenEnd().includes(field) ? 'end' : 'center';
    }

    // ---- Selecting by drag -----------------------------------------------------------------------------------------------------------------

    private cellAt(x: number, y: number): { field: string; key: string | number | bigint } | null {
        const element = this.host.ownerDocument.elementFromPoint(x, y)?.closest<HTMLElement>('[data-part="cell"]');
        const row = element?.closest<HTMLElement>('[data-part="row"]');
        const field = element?.getAttribute('data-field');
        if (!element || !row || !field || !this.host.contains(element)) return null;
        const index = Number(row.getAttribute('data-index'));
        if (this.engine.getRowKind(index) !== 'data') return null;
        return { field, key: this.engine.getKey(index) };
    }

    private onPointerDown(event: PointerEvent): void {
        if (event.button !== 0 || !event.isPrimary) return;
        const target = event.target as HTMLElement;
        const handle = target.closest('[data-part="fill-handle"]');
        if (handle) {
            this.startFill(event);
            return;
        }
        if (!this.root.selectionMode() || this.root.selectionUnit() === 'row') return;
        if (target.closest('button, a[href], input, select, textarea, label, [role="checkbox"], [role="button"], [data-part="cell-editor"][data-editing]')) return;
        const found = this.cellAt(event.clientX, event.clientY);
        if (!found) return;
        this.#drag = { began: false, field: found.field, key: found.key, modifiers: { ctrlKey: event.ctrlKey, metaKey: event.metaKey, shiftKey: event.shiftKey }, x: event.clientX, y: event.clientY };
        // The press holds the text of the cells still, as `data-dragging` does in the original.
        const container = this.root.container();
        container?.setAttribute('data-dragging', '');
        const document = this.host.ownerDocument;
        const move = (e: Event) => this.onDragMove(e as PointerEvent);
        const up = (e: Event) => {
            document.removeEventListener('pointermove', move, true);
            document.removeEventListener('pointerup', up, true);
            document.removeEventListener('pointercancel', up, true);
            cancelFrame(this.#raf);
            container?.removeAttribute('data-dragging');
            const drag = this.#drag;
            this.#drag = null;
            if (drag?.began) this.engine.notifySelectionByUser('row', e);
        };
        document.addEventListener('pointermove', move, true);
        document.addEventListener('pointerup', up, true);
        document.addEventListener('pointercancel', up, true);
    }

    private onDragMove(event: PointerEvent): void {
        const drag = this.#drag;
        if (!drag) return;
        drag.x = event.clientX;
        drag.y = event.clientY;
        this.extend();
        this.autoScroll();
    }

    private extend(): void {
        const drag = this.#drag;
        if (!drag) return;
        const found = this.cellAt(drag.x, drag.y);
        if (!found) return;
        if (!drag.began) {
            if (found.field === drag.field && String(found.key) === String(drag.key)) return;
            drag.began = true;
            this.engine.selectFromClick(drag.key, drag.field, drag.modifiers);
        }
        this.engine.extendSelectionTo(found.key, found.field);
    }

    /** Scrolls the grid while the pointer is within 32 px of an edge, until it leaves or the button goes up. */
    private autoScroll(): void {
        cancelFrame(this.#raf);
        const container = this.root.container();
        const point = this.#drag ?? (this.#fill ? this.#fillPoint : null);
        if (!container || !point) return;
        const box = container.getBoundingClientRect();
        const header = this.root.headerHeight();
        let dx = 0;
        let dy = 0;
        if (point.y > box.bottom - 32) dy = Math.min(24, (point.y - (box.bottom - 32)) / 2 + 2);
        else if (point.y < box.top + header + 32) dy = -Math.min(24, (box.top + header + 32 - point.y) / 2 + 2);
        if (point.x > box.right - 32) dx = Math.min(24, (point.x - (box.right - 32)) / 2 + 2);
        else if (point.x < box.left + 32) dx = -Math.min(24, (box.left + 32 - point.x) / 2 + 2);
        if (dx === 0 && dy === 0) return;
        this.#raf = requestFrame(() => {
            container.scrollTop += dy;
            container.scrollLeft += dx;
            if (this.#drag) this.extend();
            else if (this.#fill) this.fillMove(this.#fillPoint.x, this.#fillPoint.y);
            this.autoScroll();
        });
    }

    // ---- Fill handle -----------------------------------------------------------------------------------------------------------------------

    #fillPoint = { x: 0, y: 0 };

    private sourceRange(): DataGridFillRange | null {
        const range = lastSelectedRange(this.engine);
        return range ? { colEnd: range.colEnd, colStart: range.colStart, rowEnd: range.rowEnd, rowStart: range.rowStart } : null;
    }

    private startFill(event: PointerEvent): void {
        const source = this.sourceRange();
        if (!source || !this.engine.use('fillHandle')) return;
        event.preventDefault();
        this.#fill = { extent: source, source };
        this.#fillPoint = { x: event.clientX, y: event.clientY };
        this.root.container()?.setAttribute('data-filling', '');
        const document = this.host.ownerDocument;
        const move = (e: Event) => {
            const p = e as PointerEvent;
            this.#fillPoint = { x: p.clientX, y: p.clientY };
            this.fillMove(p.clientX, p.clientY);
            this.autoScroll();
        };
        const finish = (e: Event, apply: boolean) => {
            document.removeEventListener('pointermove', move, true);
            document.removeEventListener('pointerup', up, true);
            document.removeEventListener('pointercancel', cancel, true);
            document.removeEventListener('keydown', key, true);
            cancelFrame(this.#raf);
            const fill = this.#fill;
            this.#fill = null;
            this.root.container()?.removeAttribute('data-filling');
            this.zone()?.querySelector(':scope > [data-part="fill-preview"]')?.remove();
            for (const preview of Array.from(this.host.querySelectorAll('[data-part="fill-preview"]'))) preview.remove();
            if (apply && fill) {
                const mouse = e as PointerEvent;
                this.engine.use('fillHandle')?.fillRange(fill.source, fill.extent, { ctrl: mouse.ctrlKey || mouse.metaKey });
            }
        };
        const up = (e: Event) => finish(e, true);
        const cancel = (e: Event) => finish(e, false);
        const key = (e: Event) => {
            if ((e as KeyboardEvent).key === 'Escape') {
                e.preventDefault();
                finish(e, false);
            }
        };
        document.addEventListener('pointermove', move, true);
        document.addEventListener('pointerup', up, true);
        document.addEventListener('pointercancel', cancel, true);
        document.addEventListener('keydown', key, true);
    }

    private fillMove(x: number, y: number): void {
        const fill = this.#fill;
        if (!fill) return;
        const found = this.cellAt(x, y);
        if (!found) return;
        const row = this.engine.getViewIndexOfKey(found.key);
        const col = this.engine.columns.visible().indexOf(found.field);
        if (row < 0 || col < 0) return;
        const { source } = fill;
        const dRow = row > source.rowEnd ? row - source.rowEnd : row < source.rowStart ? row - source.rowStart : 0;
        const dCol = col > source.colEnd ? col - source.colEnd : col < source.colStart ? col - source.colStart : 0;
        let extent: DataGridFillRange = source;
        if (Math.abs(dRow) >= Math.abs(dCol) && dRow !== 0) extent = dRow > 0 ? { ...source, rowEnd: row } : { ...source, rowStart: row };
        else if (dCol !== 0) extent = dCol > 0 ? { ...source, colEnd: col } : { ...source, colStart: col };
        fill.extent = extent;
        this.drawPreview(source, extent);
    }

    /** The new cells of a fill, outlined with a dashed line. */
    private drawPreview(source: DataGridFillRange, extent: DataGridFillRange): void {
        const zone = this.zone();
        if (!zone) return;
        for (const old of Array.from(zone.querySelectorAll('[data-part="fill-preview"]'))) old.remove();
        let fresh: DataGridFillRange | null = null;
        if (extent.rowEnd > source.rowEnd) fresh = { ...source, rowEnd: extent.rowEnd, rowStart: source.rowEnd + 1 };
        else if (extent.rowStart < source.rowStart) fresh = { ...source, rowEnd: source.rowStart - 1, rowStart: extent.rowStart };
        else if (extent.colEnd > source.colEnd) fresh = { ...source, colEnd: extent.colEnd, colStart: source.colEnd + 1 };
        else if (extent.colStart < source.colStart) fresh = { ...source, colEnd: source.colStart - 1, colStart: extent.colStart };
        if (!fresh) return;
        const layers = new Map<string, HTMLElement>();
        for (const box of this.boxes(fresh)) {
            let parent = zone;
            if (box.zone !== 'center') {
                let layer = layers.get(box.zone);
                if (!layer) {
                    layer = zone.querySelector<HTMLElement>(`:scope > [data-part="range-layer"][data-zone="${box.zone}"]`) ?? this.make(zone, 'range-layer', { 'data-zone': box.zone });
                    layers.set(box.zone, layer);
                }
                parent = layer;
            }
            const element = this.make(parent, 'fill-preview', { 'data-zone': box.zone });
            this.place(element, box, { end: box.end, start: box.start });
        }
    }

    private onDoubleClick(event: MouseEvent): void {
        if (!(event.target as HTMLElement).closest('[data-part="fill-handle"]')) return;
        const api = this.engine.use('fillHandle');
        const source = this.sourceRange();
        if (!api || !source) return;
        const extent = api.autoFillExtent(source);
        if (extent) api.fillRange(source, extent, { ctrl: event.ctrlKey || event.metaKey });
    }

    // ---- Clipboard -------------------------------------------------------------------------------------------------------------------------

    /** Whether the grid has the focus, or the event came from inside it. */
    private owns(event: Event): boolean {
        const active = this.host.ownerDocument.activeElement;
        return this.host.contains(event.target as Node | null) || (!!active && this.host.contains(active));
    }

    /** Whether the copy that runs is a cut. */
    #cutting = false;

    /** Whether a clipboard event belongs to a field of the page and not to the grid. */
    private foreign(target: EventTarget | null): boolean {
        const element = target as HTMLElement | null;
        if (!element?.closest) return false;
        if (element === this.#pasteField) return false;
        return element.closest('input, textarea, select, [contenteditable="true"]') !== null;
    }

    private onKeydown(event: KeyboardEvent): void {
        const mod = event.ctrlKey || event.metaKey;
        if (!mod || event.altKey || this.foreign(event.target)) return;
        const key = event.key.toLowerCase();
        if (key === 'c' && event.shiftKey) {
            if (!this.root.selectionMode()) return;
            // Ctrl+Shift+C is the browser's inspector: the grid copies with the titles instead.
            event.preventDefault();
            this.#headersOnce = true;
            const done = this.host.ownerDocument.execCommand('copy');
            this.#headersOnce = false;
            if (!done) this.writeCopy(false, true);
        } else if (key === 'x' && !event.shiftKey && this.root.selectionMode()) {
            // Cut is a copy that clears: a key press on a cell fires no `cut` event, so the key runs the copy command and the copy event does the rest.
            this.#cutting = true;
            const done = this.host.ownerDocument.execCommand('copy');
            this.#cutting = false;
            if (!done) this.writeCopy(true, false);
        } else if (key === 'v' && !event.shiftKey && this.root.selectionMode()) {
            // A paste needs a field that takes it: the hidden one in the table container gets the focus for the key.
            const field = this.pasteField();
            if (!field) return;
            this.#pasting = event.target as HTMLElement;
            field.value = '';
            field.focus({ preventScroll: true });
            setTimeout(() => {
                if (this.#pasting) this.root.focusActive();
                this.#pasting = null;
            }, 0);
        }
    }

    private pasteField(): HTMLTextAreaElement | null {
        if (this.#pasteField?.isConnected) return this.#pasteField;
        const container = this.root.container();
        if (!container) return null;
        const field = this.host.ownerDocument.createElement('textarea');
        field.className = this.root.partClassOf('paste-field');
        field.setAttribute('data-scope', 'datagrid');
        field.setAttribute('data-part', 'paste-field');
        field.tabIndex = -1;
        field.setAttribute('aria-hidden', 'true');
        container.appendChild(field);
        this.#pasteField = field;
        return field;
    }

    /** Puts the copy on the clipboard through the event, or writes it with the async API when there is no event. */
    private onCopy(event: ClipboardEvent, cut: boolean): void {
        if (!this.root.selectionMode() || this.foreign(event.target)) return;
        const result = this.copy(cut);
        if (!result) return;
        event.clipboardData?.setData('text/plain', result.text);
        event.clipboardData?.setData('text/html', result.html);
        event.preventDefault();
    }

    private copy(cut: boolean) {
        const options = { headers: this.root.copyHeaders() || this.#headersOnce };
        return cut ? cutSelection(this.engine, options) : copySelection(this.engine, options);
    }

    private writeCopy(cut: boolean, headers: boolean): void {
        const options = { headers: this.root.copyHeaders() || headers };
        const result = cut ? cutSelection(this.engine, options) : copySelection(this.engine, options);
        if (result) this.host.ownerDocument.defaultView?.navigator.clipboard?.writeText(result.text).catch(() => undefined);
    }

    private onPaste(event: ClipboardEvent): void {
        if (!this.root.selectionMode() || this.foreign(event.target)) return;
        const data = event.clipboardData;
        if (!data) return;
        const done = pasteClipboard(this.engine, { html: data.getData('text/html'), text: data.getData('text/plain') });
        if (!done) return;
        event.preventDefault();
        this.#pasting = null;
        this.root.focusActive();
    }
}
