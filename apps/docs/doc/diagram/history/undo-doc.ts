import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramCommandGroupUI, DiagramModule, type DiagramRoot } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'accounts-example',
        pages: [{ id: 'page', name: 'Accounts' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Main' }],
        nodes: [
            { id: 'review', pageId: 'page', layerId: 'layer', type: 'card', bounds: { x: 40, y: 60, width: 180, height: 90 }, rotation: 0, ports: [], labels: [], data: { title: 'Review account' } },
            { id: 'approve', pageId: 'page', layerId: 'layer', type: 'card', bounds: { x: 330, y: 160, width: 180, height: 90 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve account' } }
        ],
        connectors: []
    };
    const result = createDiagramStore(model, { historyLimit: 3 });

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-history-undo-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, DiagramCommandGroupUI, ButtonDirective, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Drag a card through several positions and release it, then Undo once: the whole drag is reversed. Pointer previews are transient, so each pointer movement does not become a history entry, and cancelling a drag creates no committed
                edit.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="store" pageId="page" [editingOptions]="editing()">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Model history controls">
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Model edits">
                        <span class="control-heading basis-full font-semibold">Model edits</span><button pButton class="demo-action" type="button" (click)="batch()">Atomic two-command edit</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="select(root)">Select and focus Review</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().commands.execute('delete')">Delete selected</button>
                    </div>
                    <section class="scenarios basis-full min-w-0" aria-label="Replay and navigation scenarios">
                        <h3 class="demo-section-title mx-0 mt-0 mb-2 text-sm font-semibold leading-normal">Replay and navigation scenarios</h3>
                        <div class="scenario-actions pt-2 flex flex-wrap items-end gap-2 min-w-0" role="group" aria-label="Replay and navigation scenarios">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="noop()">Submit no-op</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [attr.aria-pressed]="readOnly()" (click)="toggleReadOnly()">Toggle read-only</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().panBy(30, 0)">Pan view</button>
                        </div>
                    </section>
                    <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History and view">
                        <p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" /><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Restart example</button>
                    </div>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    Drag a card through several positions, then Undo once. The batch changes two records in one entry. Delete a selected, focused Review card and Undo to restore its selection and focus. Pan does not add history. Read-only blocks
                    editor replay; host batch transactions remain application authority.
                </p>
                <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Model history canvas" [autoFit]="true" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Use <i>Atomic two-command edit</i> and then Undo. The example moves Review and changes the title of Approve in one store transaction, so both changes reverse together. The batch is validated as a whole before it commits. This
                abbreviated host transaction assumes an existing <i>store</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A batch fits when several changes form one application operation. Separate transactions create separate history entries. Do not rebuild a drag engine out of host transactions just to group pointer movements.</p>
        </app-docsectiontext>
    `
})
export class HistoryUndoDoc {
    store = createStore();
    readonly tick = signal(0);
    readonly readOnly = signal(false);
    readonly editing = computed(() => ({ readOnly: this.readOnly() }));
    readonly feedback = signal('History limit: three entries.');
    private sequence = 0;
    private disposeOwned: () => void = () => {};

    code = {
        typescript: `store.transact({
    id: 'application-batch-1',
    origin: { kind: 'api' },
    baseRevision: store.revision,
    commands: [
        { kind: 'update', collection: 'nodes', id: 'review', changes: { rotation: 15 } },
        { kind: 'update', collection: 'nodes', id: 'approve', changes: { rotation: 15 } }
    ]
});`
    };

    constructor() {
        this.start();
        inject(DestroyRef).onDestroy(() => this.disposeOwned());
    }

    private start(): void {
        const remove = this.store.subscribeTransactions((result) => {
            this.feedback.set(result.diagnostics[0]?.message ?? result.status);
            this.tick.update((n) => n + 1);
        });

        this.disposeOwned = () => {
            remove();
            this.store.dispose();
        };
    }

    batch(): void {
        const node = this.store.getRecord('nodes', 'review');

        if (!node) return;

        this.store.transact({
            id: 'batch-' + ++this.sequence,
            origin: { kind: 'api' },
            commands: [
                { kind: 'update', collection: 'nodes', id: 'review', changes: { bounds: { ...node.bounds, x: node.bounds.x + 20 } } },
                { kind: 'update', collection: 'nodes', id: 'approve', changes: { data: { title: 'Batch ' + this.sequence } } }
            ]
        });
    }

    toggleReadOnly(): void {
        this.readOnly.update((value) => !value);
    }

    noop(): void {
        const node = this.store.getRecord('nodes', 'review');

        if (node) this.store.transact({ id: 'noop-' + ++this.sequence, origin: { kind: 'api' }, commands: [{ kind: 'update', collection: 'nodes', id: node.id, changes: { rotation: node.rotation } }] });
    }

    select(root: DiagramRoot): void {
        root.session().select(['review']);
        root.session().focus('review');
    }

    summary(root: DiagramRoot): string {
        this.tick();
        const state = root.interaction();

        return (
            this.feedback() +
            ' · editor ' +
            (this.readOnly() ? 'read-only' : 'editable') +
            ' · revision ' +
            this.store.revision +
            ' · Undo entries ' +
            this.store.historySize +
            '/3 · Redo ' +
            (this.store.canRedo ? 'ready' : 'empty') +
            ' · selected ' +
            (state.selectedIds.join(', ') || 'none') +
            ' · focus ' +
            (state.focusedId ?? 'none')
        );
    }

    reset(): void {
        this.disposeOwned();
        this.store = createStore();
        this.tick.set(0);
        this.readOnly.set(false);
        this.feedback.set('History limit: three entries.');
        this.sequence = 0;
        this.start();
    }
}
