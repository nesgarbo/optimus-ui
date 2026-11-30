import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, untracked, viewChild, ViewEncapsulation } from '@angular/core';
import { Bind } from '@openng/optimus-ui/bind';
import { PDF_EDITOR } from './pdf-context';
import { PdfInteraction } from './pdf-interaction';
import { boundsOf, isBoxed } from './pdf-model';
import { LINE_HEIGHT, TEXT_PADDING } from './pdf-backend';
import { CSS_FONTS } from './pdf-text';
import type { PdfAnnotation, PdfFontFamily } from '@openng/optimus-ui/types/pdfeditor';

const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const;
const HANDLE_AT: Record<(typeof HANDLES)[number], { left: string; top: string; cursor: string }> = {
    nw: { left: '0%', top: '0%', cursor: 'nwse-resize' },
    n: { left: '50%', top: '0%', cursor: 'ns-resize' },
    ne: { left: '100%', top: '0%', cursor: 'nesw-resize' },
    e: { left: '100%', top: '50%', cursor: 'ew-resize' },
    se: { left: '100%', top: '100%', cursor: 'nwse-resize' },
    s: { left: '50%', top: '100%', cursor: 'ns-resize' },
    sw: { left: '0%', top: '100%', cursor: 'nesw-resize' },
    w: { left: '0%', top: '50%', cursor: 'ew-resize' }
};

/**
 * The layer over the page where annotations are drawn and worked on: the annotations as SVG, the frame and the handles of the one
 * that is selected, and the box a text is typed in.
 *
 * The SVG is measured in pixels and its content is scaled to the zoom, so that the frame and the handles keep their size at any zoom.
 *
 * @group Components
 */
@Component({
    selector: 'p-pdfeditor-annotations',
    standalone: true,
    imports: [Bind],
    template: `
        <svg
            #overlay
            [class]="ctx.cx('overlay')"
            role="group"
            [attr.aria-label]="ctx.text().annotations"
            [attr.data-tool]="ctx.tool()"
            [attr.width]="pixelWidth()"
            [attr.height]="pixelHeight()"
            (pointerdown)="interaction.onPointerDown($event)"
            (pointermove)="interaction.onPointerMove($event)"
            (pointerup)="interaction.onPointerUp($event)"
            (pointercancel)="interaction.onPointerUp($event)"
            (dblclick)="interaction.onDoubleClick($event)"
        >
            <g [attr.transform]="'scale(' + ctx.scale() + ')'">
                @for (a of drawn(); track a.id) {
                    <g [attr.data-annotation]="a.id" [attr.data-type]="a.type" [attr.opacity]="a.id === ctx.editingId() ? 0 : null">
                        @switch (a.type) {
                            @case ('text') {
                                <text [attr.font-size]="a.fontSize" [attr.font-family]="cssFont(a.fontFamily)" [attr.fill]="a.color">
                                    @for (line of ctx.metrics.lines(a); track $index) {
                                        <tspan [attr.x]="a.x + textPadding" [attr.y]="a.y + textPadding + ctx.metrics.ascent(a) + $index * a.fontSize * lineHeight">{{ line }}</tspan>
                                    }
                                </text>
                            }
                            @case ('highlight') {
                                <rect [attr.x]="a.x" [attr.y]="a.y" [attr.width]="a.width" [attr.height]="a.height" [attr.fill]="a.color" [attr.fill-opacity]="a.opacity" style="mix-blend-mode: multiply" />
                            }
                            @case ('rectangle') {
                                <rect
                                    [attr.x]="a.x"
                                    [attr.y]="a.y"
                                    [attr.width]="a.width"
                                    [attr.height]="a.height"
                                    [attr.stroke]="a.strokeWidth > 0 ? a.color : 'none'"
                                    [attr.stroke-width]="a.strokeWidth"
                                    [attr.fill]="a.fillColor || 'none'"
                                    [attr.fill-opacity]="a.fillOpacity"
                                />
                            }
                            @case ('ellipse') {
                                <ellipse
                                    [attr.cx]="a.x + a.width / 2"
                                    [attr.cy]="a.y + a.height / 2"
                                    [attr.rx]="a.width / 2"
                                    [attr.ry]="a.height / 2"
                                    [attr.stroke]="a.strokeWidth > 0 ? a.color : 'none'"
                                    [attr.stroke-width]="a.strokeWidth"
                                    [attr.fill]="a.fillColor || 'none'"
                                    [attr.fill-opacity]="a.fillOpacity"
                                />
                            }
                            @case ('line') {
                                <line [attr.x1]="a.x1" [attr.y1]="a.y1" [attr.x2]="a.x2" [attr.y2]="a.y2" [attr.stroke]="a.color" [attr.stroke-width]="a.strokeWidth" stroke-linecap="round" />
                            }
                            @case ('arrow') {
                                <path [attr.d]="arrowPath(a)" [attr.stroke]="a.color" [attr.stroke-width]="a.strokeWidth" stroke-linecap="round" fill="none" />
                            }
                            @case ('draw') {
                                @if (a.points.length === 1) {
                                    <circle [attr.cx]="a.points[0][0]" [attr.cy]="a.points[0][1]" [attr.r]="a.strokeWidth / 2" [attr.fill]="a.color" />
                                } @else {
                                    <path [attr.d]="inkPath(a.points)" [attr.stroke]="a.color" [attr.stroke-width]="a.strokeWidth" stroke-linecap="round" stroke-linejoin="round" fill="none" />
                                }
                            }
                            @case ('image') {
                                <image [attr.href]="a.dataUrl" [attr.x]="a.x" [attr.y]="a.y" [attr.width]="a.width" [attr.height]="a.height" preserveAspectRatio="none" />
                            }
                            @case ('signature') {
                                <image [attr.href]="a.dataUrl" [attr.x]="a.x" [attr.y]="a.y" [attr.width]="a.width" [attr.height]="a.height" preserveAspectRatio="none" />
                            }
                        }
                    </g>
                }
            </g>
        </svg>
        @if (selection(); as s) {
            <div
                data-scope="pdfeditor"
                data-part="selection"
                [class]="ctx.cx('selection')"
                [pBind]="ctx.ptm('selection')"
                [style.left.px]="s.box.x * ctx.scale()"
                [style.top.px]="s.box.y * ctx.scale()"
                [style.width.px]="s.box.width * ctx.scale()"
                [style.height.px]="s.box.height * ctx.scale()"
            >
                @if (!ctx.readonly() && !ctx.editingId()) {
                    @for (h of s.handles; track h.name) {
                        <span [class]="ctx.cx('handle')" [attr.data-handle]="h.name" [style.left]="h.left" [style.top]="h.top" [style.cursor]="h.cursor" (pointerdown)="interaction.onHandleDown($event, h.name)"></span>
                    }
                }
            </div>
        }
        @if (editing(); as e) {
            <textarea
                #textEditor
                [class]="ctx.cx('editor')"
                [style.left.px]="e.x * ctx.scale()"
                [style.top.px]="e.y * ctx.scale()"
                [style.width.px]="e.width * ctx.scale()"
                [style.height.px]="e.height * ctx.scale()"
                [style.padding.px]="textPadding * ctx.scale()"
                [style.font-size.px]="e.fontSize * ctx.scale()"
                [style.font-family]="cssFont(e.fontFamily)"
                [style.color]="e.color"
                [value]="e.text"
                [attr.aria-label]="ctx.text().toolText"
                (blur)="ctx.commitText($any($event.target).value)"
                (keydown)="onEditorKeydown($event)"
            ></textarea>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { style: 'display: contents' }
})
export class PdfAnnotationLayer {
    protected readonly ctx = inject(PDF_EDITOR);
    private readonly overlayRef = viewChild<ElementRef<SVGSVGElement>>('overlay');
    private readonly editorRef = viewChild<ElementRef<HTMLTextAreaElement>>('textEditor');

    protected readonly interaction = new PdfInteraction(this.ctx, () => this.overlayRef()?.nativeElement);
    protected readonly textPadding = TEXT_PADDING;
    protected readonly lineHeight = LINE_HEIGHT;

    protected readonly pixelWidth = computed(() => (this.ctx.current()?.width ?? 0) * this.ctx.scale());
    protected readonly pixelHeight = computed(() => (this.ctx.current()?.height ?? 0) * this.ctx.scale());

    /** The annotations of the page that is shown, with the one being drawn on top. */
    protected readonly drawn = computed(() => {
        const page = this.ctx.pageIndex();
        const list = this.ctx.annotations().filter((a) => a.page === page);
        const draft = this.interaction.draft();

        return draft && draft.page === page ? [...list, draft] : list;
    });

    protected readonly editing = computed(() => {
        const id = this.ctx.editingId();
        const a = id ? this.ctx.annotations().find((x) => x.id === id) : null;

        return a?.type === 'text' ? a : null;
    });

    /** The frame of the selected annotation, and the handles it can be resized by. */
    protected readonly selection = computed(() => {
        const id = this.ctx.selectedId();
        const a = id ? this.ctx.annotations().find((x) => x.id === id && x.page === this.ctx.pageIndex()) : null;

        if (!a) return null;

        const box = boundsOf(a);

        if (a.type === 'line' || a.type === 'arrow') {
            const at = (x: number, y: number, name: string) => ({ name, left: `${(x - box.x) * this.ctx.scale()}px`, top: `${(y - box.y) * this.ctx.scale()}px`, cursor: 'move' });

            return { box, handles: [at(a.x1, a.y1, 'p1'), at(a.x2, a.y2, 'p2')] };
        }

        if (!isBoxed(a)) return { box, handles: [] as { name: string; left: string; top: string; cursor: string }[] };

        return { box, handles: HANDLES.map((name) => ({ name, ...HANDLE_AT[name] })) };
    });

    constructor() {
        // The text box takes the focus when it appears.
        effect(() => {
            const editor = this.editorRef();

            if (editor) untracked(() => queueMicrotask(() => (editor.nativeElement.focus(), editor.nativeElement.select())));
        });

        // Changing page, tool or document drops a shape half drawn.
        effect(() => {
            this.ctx.pageIndex();
            this.ctx.tool();
            untracked(() => this.interaction.draft.set(null));
        });
    }

    protected cssFont(family: PdfFontFamily): string {
        return CSS_FONTS[family] ?? CSS_FONTS.helvetica;
    }

    protected onEditorKeydown(event: KeyboardEvent): void {
        event.stopPropagation();

        if (event.key === 'Escape') {
            event.preventDefault();
            this.ctx.commitText((event.target as HTMLTextAreaElement).value);
        }
    }

    protected arrowPath(a: { x1: number; y1: number; x2: number; y2: number; strokeWidth: number }): string {
        const angle = Math.atan2(a.y2 - a.y1, a.x2 - a.x1);
        const head = Math.max(a.strokeWidth * 4, 10);
        const wing = (side: number) => `M${a.x2} ${a.y2}L${a.x2 - head * Math.cos(angle + (side * Math.PI) / 7)} ${a.y2 - head * Math.sin(angle + (side * Math.PI) / 7)}`;

        return `M${a.x1} ${a.y1}L${a.x2} ${a.y2}${wing(-1)}${wing(1)}`;
    }

    protected inkPath(points: [number, number][]): string {
        return points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join('');
    }
}
