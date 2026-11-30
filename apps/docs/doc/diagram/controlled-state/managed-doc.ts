import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramModule, type DiagramRoot } from '@openng/optimus-ui/diagram';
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
    const result = createDiagramStore(model, {});

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-controlled-state-managed-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Drag a card or change its title: a valid edit commits at once. Try the invalid two-command batch and notice that neither card changes.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="store" pageId="page">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Managed store controls">
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Managed store actions">
                        <button pButton class="demo-action" type="button" (click)="rename()">Host changes title</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="invalid()">Try invalid batch</button>
                    </div>
                    <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History and view">
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Restart example</button>
                    </div>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    Managed mode commits a valid edit immediately. Drag a card or change its title. The invalid two-command batch commits neither change. Store callbacks observe results; the application still owns the store.
                </p>
                <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Managed store canvas" [autoFit]="true" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>createDiagramStore(model, options?)</i> returns <i>{{ '{' }} ok: true, value: store {{ '}' }}</i> or <i>{{ '{' }} ok: false, diagnostics {{ '}' }}</i
                >. Check that result before you mount the root. The defaults are <i>mode: 'managed'</i>, <i>revision: 0</i>, <i>historyLimit: 100</i> and <i>receiptLimit: 4096</i>. <i>getSnapshot()</i> and <i>getRecord(collection, id)</i> return
                immutable records that you must not mutate. <i>getEntity</i>, <i>getOrder</i>, <i>getIncoming</i> and <i>getOutgoing</i> read records and indexes without building a second model.
            </p>
            <p>
                Submit a host edit with <i>transact({{ '{' }} id, origin, baseRevision?, commands {{ '}' }})</i>. Use a unique transaction ID. A base revision, when given, must match the current revision. <i>origin.kind</i> is <i>user</i>,
                <i>api</i>, <i>import</i>, <i>remote</i>, <i>undo</i> or <i>redo</i>, and the optional <i>actorId</i> names the host actor without changing ownership. The commands are <i>add</i>, <i>replace</i>, <i>update</i>, <i>remove</i> and
                <i>reorder</i> for pages, layers, nodes and connectors, plus <i>replace-model</i>. <i>add</i> takes an optional insertion index, <i>reorder</i> supplies the whole collection order, and removing a referenced record requires resolving
                its references in the same batch.
            </p>
            <p>
                All commands validate together, so an invalid last command cannot leave the earlier changes committed. <i>beforeTransaction(proposal)</i> can veto by returning false, and an exception rejects. An observer cannot roll back a completed
                commit, and the optional <i>onObserverError(error)</i> receives the errors that were isolated.
            </p>
            <p>
                Editor actions such as <i>session.edit</i> check the current session permissions, while the host can still write straight to the store. Enforce the application rules in those transactions and acknowledgements. A read-only root blocks
                the editor actions only.
            </p>
        </app-docsectiontext>
    `
})
export class ControlledStateManagedDoc {
    store = createStore();
    readonly tick = signal(0);
    readonly feedback = signal('Select or drag a card.');
    private sequence = 0;
    private disposeOwned: () => void = () => {};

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

    rename(): void {
        this.store.transact({
            id: 'host-title-' + ++this.sequence,
            origin: { kind: 'api' },
            baseRevision: this.store.revision,
            commands: [{ kind: 'update', collection: 'nodes', id: 'review', changes: { data: { title: 'Host edit ' + this.sequence } } }]
        });
    }

    invalid(): void {
        this.store.transact({
            id: 'invalid-' + ++this.sequence,
            origin: { kind: 'api' },
            commands: [
                { kind: 'update', collection: 'nodes', id: 'review', changes: { bounds: { x: 40, y: 60, width: -10, height: 90 } } },
                { kind: 'update', collection: 'nodes', id: 'approve', changes: { data: { title: 'Must stay unchanged' } } }
            ]
        });
    }

    summary(root: DiagramRoot): string {
        this.tick();
        root.interaction();

        return this.feedback() + ' · revision ' + this.store.revision + ' · history ' + this.store.historySize + ' · ' + (this.store.pendingProposal ? 'pending' : 'no proposal');
    }

    reset(): void {
        this.disposeOwned();
        this.store = createStore();
        this.tick.set(0);
        this.feedback.set('Select or drag a card.');
        this.sequence = 0;
        this.start();
    }
}
