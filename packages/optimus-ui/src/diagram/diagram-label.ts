import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, input, signal, untracked, viewChild, ViewEncapsulation, type OnDestroy } from '@angular/core';
import { Bind } from '@openng/optimus-ui/bind';
import type { DiagramLabelRecord, DiagramMatrix, DiagramPoint, DiagramReadonly, DiagramSceneLabel } from '@openng/optimus-ui/types/diagram';
import { DIAGRAM_CONTEXT } from './context';
import { applyMatrix, invertMatrix } from './core/geometry';
import { DIAGRAM_VIEWPORT } from './diagram-internal';
import { matrixCss } from './diagram-node';

/** The CSS transform of a label box: the owner-to-world matrix applied to the box at its owner-local origin. */
function boxMatrix(m: DiagramMatrix, x: number, y: number): DiagramMatrix {
    return { a: m.a, b: m.b, c: m.c, d: m.d, e: m.a * x + m.c * y + m.e, f: m.b * x + m.d * y + m.f };
}

/**
 * One label of a node or a connector, with the inline editor a double click (or Enter, Space or F2 on the focused label) opens.
 * The viewport draws every saved label; add no `p-diagram-label` of your own.
 *
 * @group Components
 */
@Component({
    selector: 'p-diagram-label',
    standalone: true,
    imports: [Bind],
    template: `
        @if (editing()) {
            <textarea
                #editor
                class="p-diagram-label-editor"
                rows="1"
                data-diagram-interactive
                [pBind]="viewport.ptm('labelEditor')"
                [attr.aria-label]="ctx.wording().labelEditor"
                [attr.cols]="columns()"
                [value]="draft()"
                (input)="onInput($event)"
                (keydown)="onEditorKey($event)"
                (blur)="commit()"
            ></textarea>
        } @else {
            <span #text class="p-diagram-label-text"><i data-label-probe style="display: inline-block; width: 0; height: 0"></i>{{ geometry().text }}</span>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: {
        class: 'p-diagram-label',
        '[class.p-diagram-label-raised]': 'geometry().overlay',
        '[class.p-diagram-label-editable]': 'editable()',
        '[class.p-diagram-label-selected]': 'selectedLabel()',
        '[attr.data-label-id]': 'geometry().id',
        '[attr.data-entity-id]': 'ownerId()',
        '[attr.role]': 'editable() ? "button" : null',
        '[attr.tabindex]': 'editable() && !editing() ? 0 : null',
        '[attr.aria-label]': 'editable() ? ctx.wording().editLabel(geometry().text) : null',
        '[style.width.px]': 'geometry().localBounds.width',
        '[style.height.px]': 'geometry().localBounds.height',
        '[style.transform]': 'transformCss()',
        '[style.font-size.px]': 'geometry().fontSize',
        '[style.font-family]': 'geometry().fontFamily ?? null',
        '[style.font-weight]': 'geometry().fontWeight ?? null',
        '[style.color]': 'geometry().color ?? null',
        '[style.text-align]': 'textAlign()',
        '[style.clip-path]': 'clipPath()',
        '(keydown)': 'onKey($event)'
    },
    hostDirectives: [Bind]
})
export class DiagramLabel implements OnDestroy {
    /** The ID of the node or connector the label belongs to. */
    readonly ownerId = input.required<string>();
    /** The projected label: text box, transform and typography. */
    readonly geometry = input.required<DiagramReadonly<DiagramSceneLabel>>();
    /** World polygon of the container that clips the label, when there is one. */
    readonly clip = input<readonly DiagramPoint[] | undefined>(undefined);
    /** Owner-local polygon the label is clipped to, for text centered inside its node. */
    readonly shapeClip = input<readonly DiagramPoint[] | undefined>(undefined);

    protected readonly ctx = inject(DIAGRAM_CONTEXT);
    protected readonly viewport = inject(DIAGRAM_VIEWPORT);
    private readonly bind = inject(Bind, { self: true });
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly text = viewChild<ElementRef<HTMLElement>>('text');
    private readonly editor = viewChild<ElementRef<HTMLTextAreaElement>>('editor');

    protected readonly draft = signal('');
    private finished = false;
    private composing = false;

    protected readonly selectedLabel = computed(() => {
        const s = this.viewport.selectedLabel();

        return !!s && s.ownerId === this.ownerId() && s.labelId === this.geometry().id;
    });

    protected readonly editing = computed(() => {
        const e = this.viewport.editingLabel();

        return !!e && e.ownerId === this.ownerId() && e.labelId === this.geometry().id;
    });

    /** Whether the content policy lets the label be edited: read-only and restricted labels have no edit action. */
    protected readonly editable = computed(() => {
        this.viewport.policyVersion();
        this.ctx.model();

        return this.ctx.session().editor.permission([this.ownerId()], 'labels').available;
    });

    protected readonly matrix = computed(() => {
        const g = this.geometry();

        return boxMatrix(g.transform, g.localBounds.x, g.localBounds.y);
    });

    protected readonly transformCss = computed(() => matrixCss(this.matrix()));
    protected readonly textAlign = computed(() => (this.geometry().align === 'start' ? 'left' : this.geometry().align === 'end' ? 'right' : 'center'));
    protected readonly columns = computed(() =>
        Math.max(
            4,
            ...this.draft()
                .split('\n')
                .map((l) => [...l].length + 1)
        )
    );

    protected readonly clipPath = computed(() => {
        const g = this.geometry();
        const inverse = invertMatrix(this.matrix());
        const shape = this.shapeClip();
        const world = this.clip();

        if (shape && g.layout === 'centered-inside' && inverse) {
            // The owner-local silhouette, moved into the box: valid while the label is not rotated against its owner.
            const local = shape.map((p) => ({ x: p.x - g.localBounds.x, y: p.y - g.localBounds.y }));

            return `polygon(${local.map((p) => `${p.x}px ${p.y}px`).join(', ')})`;
        }

        if (world && inverse)
            return `polygon(${world
                .map((p) => applyMatrix(inverse, p))
                .map((p) => `${p.x}px ${p.y}px`)
                .join(', ')})`;

        return null;
    });

    private readonly record = computed<DiagramReadonly<DiagramLabelRecord> | undefined>(() => {
        this.ctx.model();

        const store = this.ctx.store();
        const owner = store.getRecord('nodes', this.ownerId()) ?? store.getRecord('connectors', this.ownerId());

        return owner?.labels.find((l) => l.id === this.geometry().id);
    });

    constructor() {
        effect(() => this.bind.setAttrs(this.viewport.ptm('label') as Record<string, unknown>));

        // The measurements read the natural size of the text, which is independent of the box the scene gives it.
        effect((onCleanup) => {
            const element = this.text()?.nativeElement;

            if (!element) return;

            untracked(() => onCleanup(this.ctx.measurements.registerLabel(this.ownerId(), this.geometry().id, element)));
        });

        // An editor opens a content draft and takes the focus; closing it ends the draft.
        effect(() => {
            if (!this.editing()) return;

            untracked(() => this.open());
        });
    }

    ngOnDestroy(): void {
        if (this.editing()) {
            this.ctx.session().content.cancel();
            this.viewport.editingLabel.set(null);
        }
    }

    private open(): void {
        const record = this.record();

        if (!record) {
            this.viewport.editingLabel.set(null);

            return;
        }

        const state = this.ctx.session().content.begin({ kind: 'label', ownerId: this.ownerId(), label: record as DiagramLabelRecord });

        if (state.status !== 'editing') {
            this.viewport.editingLabel.set(null);

            return;
        }

        this.finished = false;
        this.draft.set(record.text);

        // The textarea exists after the next render; select its text so typing replaces it.
        setTimeout(() => {
            const editor = this.editor()?.nativeElement;

            editor?.focus({ preventScroll: true });
            editor?.select();
        });
    }

    protected onInput(event: Event): void {
        const text = (event.target as HTMLTextAreaElement).value;
        const record = this.record();

        this.draft.set(text);

        if (record) this.ctx.session().content.update({ kind: 'label', ownerId: this.ownerId(), label: { ...(record as DiagramLabelRecord), text } });
    }

    protected onEditorKey(event: KeyboardEvent): void {
        // Composition, text selection and clipboard keys belong to the field.
        event.stopPropagation();

        if (event.isComposing || event.keyCode === 229) return;

        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            this.commit();
        } else if (event.key === 'Escape') {
            event.preventDefault();
            this.cancel();
        }
    }

    protected commit(): void {
        if (this.finished || !this.editing()) return;

        this.finished = true;

        const record = this.record();
        const content = this.ctx.session().content;

        if (record) content.update({ kind: 'label', ownerId: this.ownerId(), label: { ...(record as DiagramLabelRecord), text: this.draft() } });

        content.finish();
        this.viewport.editingLabel.set(null);
        this.host.nativeElement.focus({ preventScroll: true });
    }

    private cancel(): void {
        if (this.finished) return;

        this.finished = true;
        this.ctx.session().content.cancel();
        this.viewport.editingLabel.set(null);
        this.host.nativeElement.focus({ preventScroll: true });
    }

    protected onKey(event: KeyboardEvent): void {
        if (event.target !== this.host.nativeElement || !this.editable() || this.editing()) return;

        if (event.key === 'Enter' || event.key === ' ' || event.key === 'F2') {
            event.preventDefault();
            event.stopPropagation();
            this.ctx.session().selectLabel(this.ownerId(), this.geometry().id);
            this.viewport.editingLabel.set({ ownerId: this.ownerId(), labelId: this.geometry().id });
        }
    }
}
