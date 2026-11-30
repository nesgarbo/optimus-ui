import { signal } from '@angular/core';
import type { PdfAnnotation, PdfTool } from '@openng/optimus-ui/types/pdfeditor';
import type { PdfEditorContext } from './pdf-context';
import { isBoxed, moveAnnotation, pickAnnotation, resizeAnnotation, type Box } from './pdf-model';
import { LINE_HEIGHT, TEXT_PADDING } from './pdf-backend';

/** What the pointer is doing between pointer down and pointer up. */
type Gesture =
    | { kind: 'move'; id: string; start: [number, number]; original: PdfAnnotation; moved: boolean }
    | { kind: 'resize'; id: string; handle: string; original: PdfAnnotation; moved: boolean }
    | { kind: 'endpoint'; id: string; end: 1 | 2; original: PdfAnnotation; moved: boolean }
    | { kind: 'create'; start: [number, number] }
    | { kind: 'ink' };

/** The smallest a box gets when it is resized by a handle, in points. */
const MIN_SIDE = 4;

/**
 * What the pointer does on the page: it picks, moves and resizes annotations, and draws new ones with the tool that is chosen.
 *
 * It owns the shape that is being drawn (`draft`) and changes the annotations of the editor through its context. Each change that
 * is a step to undo is recorded once, when it starts.
 */
export class PdfInteraction {
    /** The annotation being drawn, until the pointer is released. */
    readonly draft = signal<PdfAnnotation | null>(null);

    private gesture: Gesture | null = null;

    constructor(
        private readonly ctx: PdfEditorContext,
        private readonly overlay: () => SVGSVGElement | undefined
    ) {}

    /** Drops what is being done: a draft and a gesture. */
    cancel(): void {
        this.draft.set(null);
        this.gesture = null;
    }

    /** A point of the page, in points, from a pointer event. */
    toPage(event: PointerEvent | MouseEvent): [number, number] {
        const svg = this.overlay();

        if (!svg) return [0, 0];

        const rect = svg.getBoundingClientRect();
        const scale = this.ctx.scale();

        return [(event.clientX - rect.left) / scale, (event.clientY - rect.top) / scale];
    }

    private capture(el: Element | undefined, id: number): void {
        try {
            el?.setPointerCapture?.(id);
        } catch {
            // A pointer that is not active, such as one made by a script, cannot be captured; the drag works without.
        }
    }

    private release(el: Element, id: number): void {
        try {
            el.releasePointerCapture?.(id);
        } catch {
            // As above.
        }
    }

    private clampToPage(x: number, y: number): [number, number] {
        const page = this.ctx.current();

        return page ? [Math.min(Math.max(x, 0), page.width), Math.min(Math.max(y, 0), page.height)] : [x, y];
    }

    onPointerDown(event: PointerEvent): void {
        if (this.ctx.readonly() || event.button !== 0 || this.ctx.editingId()) return;

        const [x, y] = this.toPage(event);
        const page = this.ctx.pageIndex();
        const tool = this.ctx.tool();

        this.capture(event.currentTarget as Element, event.pointerId);
        (event.currentTarget as Element).closest<HTMLElement>('.p-pdfeditor-stage')?.focus({ preventScroll: true });

        if (tool === 'select') {
            const hit = pickAnnotation(this.ctx.annotations(), page, x, y);

            this.ctx.selectedId.set(hit?.id ?? null);

            if (hit) this.gesture = { kind: 'move', id: hit.id, start: [x, y], original: hit, moved: false };

            return;
        }

        this.ctx.selectedId.set(null);

        switch (tool) {
            case 'text': {
                const size = this.ctx.fontSize();
                const width = Math.min(200, (this.ctx.current()?.width ?? 200) - x);
                const a = this.ctx.addAnnotation<PdfAnnotation>({
                    page,
                    type: 'text',
                    x,
                    y,
                    width: Math.max(width, 40),
                    height: size * LINE_HEIGHT + TEXT_PADDING * 2,
                    text: '',
                    fontSize: size,
                    fontFamily: this.ctx.fontFamily(),
                    color: this.ctx.color()
                });

                this.ctx.selectedId.set(a.id);
                this.ctx.editingId.set(a.id);
                this.ctx.switchTool('select');
                break;
            }
            case 'image':
                this.ctx.pickPicture([x, y]);
                break;
            case 'signature': {
                const url = this.ctx.signature();

                if (!url) return this.ctx.requestSignature();

                this.ctx.placePictureSafely(url, x, y, 'signature');
                break;
            }
            case 'draw':
                this.draft.set({ id: 'draft', page, type: 'draw', points: [[x, y]], color: this.ctx.color(), strokeWidth: this.ctx.strokeWidth() });
                this.gesture = { kind: 'ink' };
                break;
            default:
                this.draft.set(this.newShape(tool, page, x, y));
                this.gesture = { kind: 'create', start: [x, y] };
        }
    }

    private newShape(tool: PdfTool, page: number, x: number, y: number): PdfAnnotation | null {
        switch (tool) {
            case 'highlight':
                return { id: 'draft', page, type: 'highlight', x, y, width: 0, height: 0, color: this.ctx.highlightColor(), opacity: this.ctx.highlightOpacity() };
            case 'rectangle':
            case 'ellipse':
                return { id: 'draft', page, type: tool, x, y, width: 0, height: 0, color: this.ctx.color(), strokeWidth: this.ctx.strokeWidth(), fillColor: this.ctx.fillColor(), fillOpacity: 0.35 };
            case 'line':
            case 'arrow':
                return { id: 'draft', page, type: tool, x1: x, y1: y, x2: x, y2: y, color: this.ctx.color(), strokeWidth: this.ctx.strokeWidth() };
            default:
                return null;
        }
    }

    onPointerMove(event: PointerEvent): void {
        const g = this.gesture;

        if (!g) return;

        const [x, y] = this.clampToPage(...this.toPage(event));

        switch (g.kind) {
            case 'ink': {
                const d = this.draft();

                if (d?.type !== 'draw') return;

                const last = d.points[d.points.length - 1];

                // Points closer than a point to the last one add nothing a reader can see.
                if (Math.hypot(x - last[0], y - last[1]) >= 1) this.draft.set({ ...d, points: [...d.points, [x, y]] });

                break;
            }
            case 'create':
                this.growDraft(g.start, x, y, event.shiftKey);
                break;
            case 'move': {
                const dx = x - g.start[0];
                const dy = y - g.start[1];

                if (!g.moved && Math.hypot(dx, dy) < 2) return;

                this.begin(g);
                this.replace(g.id, () => moveAnnotation(g.original, dx, dy));
                break;
            }
            case 'resize': {
                const o = g.original;

                if (!isBoxed(o)) return;

                this.begin(g);

                const next = this.resizedBox(o, g.handle, x, y);

                this.replace(g.id, (a) => resizeAnnotation(a, next, o.type === 'image' || o.type === 'signature' || event.shiftKey));
                break;
            }
            case 'endpoint': {
                const o = g.original;

                if (o.type !== 'line' && o.type !== 'arrow') return;

                this.begin(g);
                this.replace(g.id, () => (g.end === 1 ? { ...o, x1: x, y1: y } : { ...o, x2: x, y2: y }));
                break;
            }
        }
    }

    /** The first change of a gesture is a step to undo; the rest of it is not. */
    private begin(g: { moved: boolean }): void {
        if (g.moved) return;

        this.ctx.remember();
        g.moved = true;
    }

    private replace(id: string, change: (a: PdfAnnotation) => PdfAnnotation): void {
        this.ctx.annotations.update((list) => list.map((a) => (a.id === id ? change(a) : a)));
    }

    private growDraft(start: [number, number], x: number, y: number, shift: boolean): void {
        const d = this.draft();

        if (!d) return;

        if (d.type === 'line' || d.type === 'arrow') {
            let [ex, ey] = [x, y];

            // Shift holds the line to a multiple of 45 degrees.
            if (shift) {
                const angle = Math.round(Math.atan2(y - d.y1, x - d.x1) / (Math.PI / 4)) * (Math.PI / 4);
                const length = Math.hypot(x - d.x1, y - d.y1);

                [ex, ey] = [d.x1 + length * Math.cos(angle), d.y1 + length * Math.sin(angle)];
            }

            this.draft.set({ ...d, x2: ex, y2: ey });
        } else if (isBoxed(d)) {
            let w = x - start[0];
            let h = y - start[1];

            // Shift holds a rectangle to a square and an ellipse to a circle.
            if (shift && d.type !== 'highlight') {
                const side = Math.max(Math.abs(w), Math.abs(h));

                w = Math.sign(w || 1) * side;
                h = Math.sign(h || 1) * side;
            }

            this.draft.set({ ...d, x: Math.min(start[0], start[0] + w), y: Math.min(start[1], start[1] + h), width: Math.abs(w), height: Math.abs(h) });
        }
    }

    private resizedBox(o: Box, handle: string, x: number, y: number): Box {
        let left = o.x;
        let top = o.y;
        let right = o.x + o.width;
        let bottom = o.y + o.height;

        if (handle.includes('w')) left = Math.min(x, right - MIN_SIDE);
        if (handle.includes('e')) right = Math.max(x, left + MIN_SIDE);
        if (handle.includes('n')) top = Math.min(y, bottom - MIN_SIDE);
        if (handle.includes('s')) bottom = Math.max(y, top + MIN_SIDE);

        return { x: left, y: top, width: right - left, height: bottom - top };
    }

    onPointerUp(event: PointerEvent): void {
        const g = this.gesture;

        this.gesture = null;
        this.release(event.currentTarget as Element, event.pointerId);

        if (!g) return;

        if (g.kind === 'move' || g.kind === 'resize' || g.kind === 'endpoint') {
            if (g.moved) this.ctx.emitChange('annotation');

            return;
        }

        const d = this.draft();

        this.draft.set(null);

        if (!d) return;

        // A click that did not drag makes nothing, except a dot with the pen.
        const size = d.type === 'line' || d.type === 'arrow' ? Math.hypot(d.x2 - d.x1, d.y2 - d.y1) : isBoxed(d) ? Math.max(d.width, d.height) : d.type === 'draw' ? d.points.length : 99;

        if (d.type !== 'draw' && size < 3) return;

        const { id: _draft, ...rest } = d;
        const added = this.ctx.addAnnotation<PdfAnnotation>(rest as never);

        this.ctx.selectedId.set(added.id);
        // The highlighter and the pen stay on for the next stroke; the other tools hand back to selection.
        if (this.ctx.tool() !== 'highlight' && this.ctx.tool() !== 'draw') this.ctx.switchTool('select');
    }

    /** A handle of the selected annotation was pressed: the pointer is captured on the whole overlay so that leaving the handle does not lose the drag. */
    onHandleDown(event: PointerEvent, handle: string): void {
        event.stopPropagation();

        const id = this.ctx.selectedId();
        const a = this.ctx.annotations().find((x) => x.id === id);

        if (!a || this.ctx.readonly()) return;

        this.capture(this.overlay(), event.pointerId);
        this.gesture = handle === 'p1' || handle === 'p2' ? { kind: 'endpoint', id: a.id, end: handle === 'p1' ? 1 : 2, original: a, moved: false } : { kind: 'resize', id: a.id, handle, original: a, moved: false };
    }

    onDoubleClick(event: MouseEvent): void {
        if (this.ctx.readonly()) return;

        const [x, y] = this.toPage(event);
        const hit = pickAnnotation(this.ctx.annotations(), this.ctx.pageIndex(), x, y);

        if (hit?.type === 'text') {
            this.ctx.remember();
            this.ctx.selectedId.set(hit.id);
            this.ctx.editingId.set(hit.id);
        }
    }
}
