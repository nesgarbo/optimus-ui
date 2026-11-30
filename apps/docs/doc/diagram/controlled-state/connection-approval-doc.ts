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
    const result = createDiagramStore(model, { mode: 'controlled' });

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-controlled-state-connection-approval-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Request a connection, approve its endpoints, then accept the host proposal. Reject or cancel at the connection stage to create nothing. Reject at the host stage to leave the candidate uncommitted.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="store" pageId="page" [connectionOptions]="options">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Two approval layers controls">
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Create connection">
                        <span class="control-heading basis-full font-semibold">Create connection</span
                        ><button pButton class="demo-action" type="button" [disabled]="pending(root) || !!store.pendingProposal" (click)="connect(root)">Request connection</button>
                    </div>
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Connection decision">
                        <span class="control-heading basis-full font-semibold">Connection decision</span
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [disabled]="!pending(root)" (click)="resolve(root, true)">Approve connection</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [disabled]="!pending(root)" (click)="resolve(root, false)">Reject connection</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [disabled]="!pending(root)" (click)="root.session().connections.cancel()">Cancel connection</button>
                    </div>
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Host decision">
                        <span class="control-heading basis-full font-semibold">Host decision</span
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [disabled]="!store.pendingProposal" (click)="decide(true)">Accept host proposal</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [disabled]="!store.pendingProposal" (click)="decide(false)">Reject host proposal</button>
                    </div>
                    <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History and view">
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Restart example</button>
                    </div>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    Connection approval validates prospective endpoints before submitting a store transaction. Approval then produces a separate controlled host proposal. The connector is committed only after both decisions accept it.
                </p>
                <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Two approval layers canvas" [autoFit]="true" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The root option <i>connectionOptions.requireApproval</i> defaults to false. When it is true, <i>session.connections</i> exposes an immutable request <i>{{ '{' }} id, revision, command {{ '}' }}</i
                >. Call <i>resolve(request.id, true | false)</i> once, or <i>cancel()</i> before the submission. Acceptance checks the revision, the geometry, the policy and the preview ownership again, and only then submits the store transaction. In
                controlled mode that transaction still needs host acceptance. <i>onApprovalRequest(request)</i> is an optional application notification callback and never accepts the host proposal.
            </p>
            <p>The connection status tells <i>pending-approval</i> from <i>pending-store</i> and <i>committed</i>. Cancelling after the store submission does not withdraw the host proposal. The connector rules page covers the endpoint policy.</p>
        </app-docsectiontext>
    `
})
export class ControlledStateConnectionApprovalDoc {
    store = createStore();
    readonly tick = signal(0);
    readonly feedback = signal('Request a connection.');
    readonly options = { requireApproval: true };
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

    connect(root: DiagramRoot): void {
        const editor = root.session().connections;

        editor.execute({ kind: 'create', connector: editor.create({ kind: 'node', nodeId: 'review' }, { kind: 'node', nodeId: 'approve' }, 'straight') });
    }

    resolve(root: DiagramRoot, accepted: boolean): void {
        const editor = root.session().connections;
        const request = editor.getSnapshot().request;

        if (request) editor.resolve(request.id, accepted);
    }

    decide(accepted: boolean): void {
        const proposal = this.store.pendingProposal;

        if (proposal)
            this.store.acknowledge(
                accepted ? { transactionId: proposal.id, status: 'accepted', baseRevision: proposal.baseRevision, revision: proposal.baseRevision + 1 } : { transactionId: proposal.id, status: 'rejected', baseRevision: proposal.baseRevision }
            );
    }

    pending(root: DiagramRoot): boolean {
        root.interaction();

        return !!root.session().connections.getSnapshot().request;
    }

    summary(root: DiagramRoot): string {
        this.tick();
        root.interaction();
        const state = root.session().connections.getSnapshot();

        return (
            'Connection: ' +
            state.status +
            ' · host: ' +
            (this.store.pendingProposal ? 'proposal pending' : this.feedback()) +
            ' · committed connectors ' +
            this.store.getSnapshot().connectors.length +
            ' · ' +
            (state.diagnostics[0]?.message ?? 'Approve the connection, then decide the host proposal.')
        );
    }

    reset(): void {
        this.disposeOwned();
        this.store = createStore();
        this.tick.set(0);
        this.feedback.set('Request a connection.');
        this.start();
    }
}
