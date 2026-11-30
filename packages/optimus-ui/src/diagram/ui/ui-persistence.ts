import { booleanAttribute, ChangeDetectionStrategy, Component, computed, Directive, effect, forwardRef, inject, InjectionToken, input, signal, untracked, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Fieldset } from '@openng/optimus-ui/fieldset';
import { Message } from '@openng/optimus-ui/message';
import { Tag } from '@openng/optimus-ui/tag';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import type { DiagramPersistenceController, DiagramPersistenceLoader, DiagramPersistenceSaver, DiagramPersistenceState, DiagramStore } from '@openng/optimus-ui/types/diagram';
import { DiagramUIPart } from './ui-base';
import { DiagramUIStyle } from './style/diagramuistyle';

const IDLE: DiagramPersistenceState = { status: 'idle', diagnostics: [] };

/**
 * Presents an application-owned persistence controller: save, load, import, retry and cancel, the dirty flag and one status message.
 * The application supplies storage (`loader`, `saver`) and owns the store and the controller; this part never creates or disposes them.
 */
@Directive({ standalone: true })
export abstract class DiagramPersistenceModel extends DiagramUIPart {
    readonly store = input.required<DiagramStore>();
    readonly controller = input.required<DiagramPersistenceController>();
    readonly loader = input.required<DiagramPersistenceLoader>();
    readonly saver = input.required<DiagramPersistenceSaver>();
    readonly readOnly = input(false, { transform: booleanAttribute });
    /** The host may retain a persisted checkpoint across a store replacement. */
    readonly persistedDirty = input<boolean | undefined>(undefined);

    readonly state = signal<DiagramPersistenceState>(IDLE);

    private readonly version = signal(0);

    /** True when the content differs from the last acknowledged save. */
    readonly dirty = computed(() => {
        this.version();

        return this.persistedDirty() ?? this.store().isDirty;
    });
    /** True while a host proposal waits for its approval. */
    readonly pending = computed(() => this.state().status === 'pending');
    /** True while a load or a save runs. */
    readonly busy = computed(() => this.state().status === 'loading' || this.state().status === 'saving');
    readonly canRetry = computed(() => this.state().status === 'error' && !this.readOnly());
    readonly message = computed(() => {
        const state = this.state();
        const t = this.t();
        const reason = state.diagnostics[0]?.message ?? '';

        switch (state.status) {
            case 'loading':
                return t.loading;
            case 'saving':
                return t.saving;
            case 'saved':
                return t.saved;
            case 'committed':
                return t.loaded;
            case 'pending':
                return t.pending;
            case 'cancelled':
                return t.cancelled;
            case 'stale':
                return t.stale;
            case 'error':
                return this.fill(t.failed, { reason });
            default:
                return t.idle;
        }
    });

    constructor() {
        super();

        // Follows the controller and the store that are bound now.
        effect((onCleanup) => {
            const controller = this.controller();
            const store = this.store();

            untracked(() => this.state.set(controller.state));

            const stopController = controller.subscribe((state) => {
                this.state.set(state);
                this.version.update((v) => v + 1);
            });
            const stopStore = store.subscribeCommits(() => this.version.update((v) => v + 1));

            onCleanup(() => {
                stopController();
                stopStore();
            });
        });
    }

    async save(): Promise<void> {
        if (this.readOnly() || this.busy()) return;

        await this.controller().save(this.saver());
    }

    async load(): Promise<void> {
        if (this.readOnly() || this.busy()) return;

        await this.controller().load(this.loader());
    }

    /** Validates the text as native JSON and replaces the model in one transaction. */
    import(text: string): void {
        if (this.readOnly() || this.busy()) return;

        this.controller().import(text);
    }

    async retry(): Promise<void> {
        if (!this.canRetry()) return;

        await this.controller().retry();
    }

    cancel(): void {
        this.controller().cancel();
    }
}

/** What the persistence parts read: supplied by the complete panel or by `pDiagramPersistenceHost`. */
export const DIAGRAM_PERSISTENCE_CONTEXT = new InjectionToken<DiagramPersistenceModel>('DIAGRAM_PERSISTENCE_CONTEXT');

/**
 * Shares one application-owned persistence controller across independently placed controls.
 * @group Directives
 */
@Directive({
    selector: '[pDiagramPersistenceHost]',
    exportAs: 'pDiagramPersistenceHost',
    standalone: true,
    providers: [DiagramUIStyle, { provide: DIAGRAM_PERSISTENCE_CONTEXT, useExisting: forwardRef(() => DiagramPersistenceHost) }]
})
export class DiagramPersistenceHost extends DiagramPersistenceModel {}

/**
 * Save, load, retry and cancel, with the dirty flag.
 * @group Components
 */
@Component({
    selector: 'p-diagram-persistence-actions-ui',
    exportAs: 'pDiagramPersistenceActionsUI',
    standalone: true,
    imports: [ButtonModule, Tag, Tooltip],
    template: `
        <div class="p-diagram-group" role="group" [attr.aria-label]="t().persistence">
            <p-button icon="pi pi-save" severity="secondary" size="small" [label]="t().save" [text]="!output.dirty()" [outlined]="output.dirty()" [disabled]="output.readOnly() || output.busy()" (onClick)="output.save()" />
            <p-button icon="pi pi-folder-open" severity="secondary" size="small" [text]="true" [label]="t().load" [disabled]="output.readOnly() || output.busy()" (onClick)="output.load()" />
            @if (output.canRetry()) {
                <p-button icon="pi pi-refresh" severity="secondary" size="small" [text]="true" [label]="t().retry" (onClick)="output.retry()" />
            }
            @if (output.busy() || output.pending()) {
                <p-button icon="pi pi-times" severity="secondary" size="small" [text]="true" [ariaLabel]="t().cancel" [pTooltip]="t().cancel" tooltipPosition="bottom" (onClick)="output.cancel()" />
            }
            <p-tag class="p-diagram-dirty" [severity]="output.dirty() ? 'warn' : 'secondary'" [value]="output.dirty() ? t().dirty : t().clean" [icon]="output.dirty() ? 'pi pi-circle-fill' : 'pi pi-check'" />
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-persistence-actions-ui', 'data-scope': 'diagramui', 'data-part': 'persistence-actions' }
})
export class DiagramPersistenceActionsUI extends DiagramUIPart {
    readonly output = inject(DIAGRAM_PERSISTENCE_CONTEXT);
}

/**
 * Native JSON import: a textarea and the import action.
 * @group Components
 */
@Component({
    selector: 'p-diagram-persistence-import-ui',
    exportAs: 'pDiagramPersistenceImportUI',
    standalone: true,
    imports: [FormsModule, ButtonModule, Textarea],
    template: `
        <div class="p-diagram-field">
            <label class="p-diagram-field-label" [attr.for]="id + '-json'">{{ t().importJson }}</label>
            <textarea pTextarea [id]="id + '-json'" rows="6" class="p-diagram-json" [placeholder]="t().importPlaceholder" [disabled]="output.readOnly()" [ngModel]="draft()" (ngModelChange)="draft.set($event)"></textarea>
            <div class="p-diagram-group">
                <p-button icon="pi pi-upload" severity="secondary" size="small" [label]="t().import" [disabled]="output.readOnly() || output.busy() || !draft().trim()" (onClick)="run()" />
            </div>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-persistence-import-ui', 'data-scope': 'diagramui', 'data-part': 'persistence-import' }
})
export class DiagramPersistenceImportUI extends DiagramUIPart {
    readonly output = inject(DIAGRAM_PERSISTENCE_CONTEXT);
    readonly draft = signal('');
    protected readonly id = `p-diagram-import-${Math.random().toString(36).slice(2, 8)}`;

    run(): void {
        this.output.import(this.draft());

        // A refused import keeps the text for the user to fix; an accepted one clears it.
        if (this.output.state().status === 'committed') this.draft.set('');
    }
}

/**
 * One polite live status for the persistence model.
 * @group Components
 */
@Component({
    selector: 'p-diagram-persistence-status-ui',
    exportAs: 'pDiagramPersistenceStatusUI',
    standalone: true,
    imports: [Message],
    template: `
        <div role="status" aria-live="polite" class="p-diagram-live">
            <p-message size="small" variant="simple" [severity]="severity()" [text]="output.message()" />
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-persistence-status-ui', 'data-scope': 'diagramui', 'data-part': 'persistence-status' }
})
export class DiagramPersistenceStatusUI extends DiagramUIPart {
    readonly output = inject(DIAGRAM_PERSISTENCE_CONTEXT);
    readonly severity = computed(() => {
        const status = this.output.state().status;

        return status === 'error' || status === 'stale' ? 'error' : status === 'pending' || status === 'cancelled' ? 'warn' : status === 'saved' || status === 'committed' ? 'success' : 'secondary';
    });
}

/**
 * The complete persistence panel: save and load stay visible and the manual native JSON import sits behind a disclosure.
 * It provides its own model; do not nest it in a `pDiagramPersistenceHost`.
 * @group Components
 */
@Component({
    selector: 'p-diagram-persistence-ui',
    exportAs: 'pDiagramPersistenceUI',
    standalone: true,
    imports: [Fieldset, DiagramPersistenceActionsUI, DiagramPersistenceImportUI, DiagramPersistenceStatusUI],
    template: `
        <div class="p-diagram-persistence-body" role="group" [attr.aria-label]="t().persistence">
            <p-diagram-persistence-actions-ui [messages]="messages()" />
            <p-fieldset class="p-diagram-section" [legend]="t().importJson" [toggleable]="true" [collapsed]="true">
                <p-diagram-persistence-import-ui [messages]="messages()" />
            </p-fieldset>
            <p-diagram-persistence-status-ui [messages]="messages()" />
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle, { provide: DIAGRAM_PERSISTENCE_CONTEXT, useExisting: forwardRef(() => DiagramPersistenceUI) }],
    host: { class: 'p-diagram-persistence-ui', 'data-scope': 'diagramui', 'data-part': 'persistence' }
})
export class DiagramPersistenceUI extends DiagramPersistenceModel {}
