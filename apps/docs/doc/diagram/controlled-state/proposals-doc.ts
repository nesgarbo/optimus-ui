import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramModule, type DiagramRoot } from '@openng/optimus-ui/diagram';
import type { DiagramModel, DiagramProposal } from '@openng/optimus-ui/types/diagram';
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
    selector: 'diagram-controlled-state-proposals-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Propose a move and read the committed x: it stays unchanged until the host accepts. Reject or cancel another proposal. Then accept an edit, propose again, synchronize a newer host snapshot and try to accept the remembered proposal.
                Use
                <i>Stale acknowledgement and synchronization</i> to try a mismatched base while a proposal is pending.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="store" pageId="page">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Controlled host controls">
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Model proposal">
                        <span class="control-heading basis-full font-semibold">Model proposal</span><button pButton class="demo-action" type="button" [disabled]="!!store.pendingProposal" (click)="propose(root)">Propose move</button>
                    </div>
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Host decision">
                        <span class="control-heading basis-full font-semibold">Host decision</span
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [disabled]="!store.pendingProposal" (click)="decide(true)">Accept proposal</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [disabled]="!store.pendingProposal" (click)="decide(false)">Reject proposal</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [disabled]="!store.pendingProposal" (click)="cancel()">Cancel proposal</button>
                    </div>
                    <section class="scenarios basis-full min-w-0" aria-label="Stale acknowledgement and synchronization">
                        <h3 class="demo-section-title mx-0 mt-0 mb-2 text-sm font-semibold leading-normal">Stale acknowledgement and synchronization</h3>
                        <div class="scenario-actions pt-2 flex flex-wrap items-end gap-2 min-w-0" role="group" aria-label="Stale acknowledgement and synchronization">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [disabled]="!store.pendingProposal" (click)="wrongBase()">Try mismatched base</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="synchronize()">Synchronize newer host</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [disabled]="!lastProposal()" (click)="decide(true, true)">Accept remembered proposal</button>
                        </div>
                    </section>
                    <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History and view">
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Restart example</button>
                    </div>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    Propose a move: committed x and revision stay unchanged until acceptance. Accept one edit to create history, then propose another and synchronize a newer host snapshot. Try a mismatched base while a proposal is pending to see
                    stale rejection. Synchronization clears history; a remembered finalized ID returns duplicate.
                </p>
                <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Controlled host canvas" [autoFit]="true" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                A controlled transaction returns <i>pending</i> and exposes <i>pendingProposal</i>, which is <i>{{ '{' }} id, origin, baseRevision, model, patches {{ '}' }}</i
                >. The proposal model is the immutable candidate, while <i>getSnapshot()</i> remains the committed model. <i>subscribeProposals(listener)</i> observes the candidates and <i>subscribeTransactions</i> observes their outcomes. The root
                emits completed <i>commit</i> events, so proposals and transactions are observed through the store subscriptions.
            </p>
            <p>This abbreviated handler assumes a current <i>proposal</i> and <i>store</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Acceptance needs the exact proposal ID and base revision, and the accepted revision must directly follow that base. Reject with <i>{{ '{' }} transactionId, status: 'rejected', baseRevision {{ '}' }}</i
                >, or cancel the current proposal with <i>cancelProposal(proposal.id)</i>. Neither one commits the candidate or adds history. An acknowledgement whose ID or base does not match the current proposal is <i>stale</i> and leaves that
                proposal pending. A finalized transaction ID that is still remembered returns <i>duplicate</i> before its base is compared, so it never applies twice. A newer synchronization finalizes the pending proposal as stale, and accepting its
                remembered ID then returns <i>duplicate</i> while the receipt is kept. A second local transaction cannot take ownership while a proposal is pending.
            </p>
            <p>Cancelling or disposing a binding, persistence or clipboard controller does not cancel a proposal that was already submitted to the host. Decide or cancel that proposal explicitly on the store.</p>
        </app-docsectiontext>
    `
})
export class ControlledStateProposalsDoc {
    store = createStore();
    readonly tick = signal(0);
    readonly lastProposal = signal<DiagramProposal | undefined>(undefined);
    readonly feedback = signal('Move a card to propose a change.');
    private sequence = 0;
    private disposeOwned: () => void = () => {};

    code = {
        typescript: `store.acknowledge({
    transactionId: proposal.id,
    status: 'accepted',
    baseRevision: proposal.baseRevision,
    revision: proposal.baseRevision + 1
});`
    };

    constructor() {
        this.start();
        inject(DestroyRef).onDestroy(() => this.disposeOwned());
    }

    private start(): void {
        const remove = [
            this.store.subscribeProposals((proposal) => this.lastProposal.set(proposal)),
            this.store.subscribeTransactions((result) => {
                this.feedback.set(result.diagnostics[0]?.message ?? result.status);
                this.tick.update((n) => n + 1);
            })
        ];

        this.disposeOwned = () => {
            remove.forEach((fn) => fn());
            this.store.dispose();
        };
    }

    propose(root: DiagramRoot): void {
        root.session().edit({ kind: 'move', delta: { x: 30, y: 0 } }, ['review']);
    }

    decide(accepted: boolean, remembered = false): void {
        const proposal = remembered ? this.lastProposal() : this.store.pendingProposal;

        if (proposal) {
            const result = this.store.acknowledge(
                accepted ? { transactionId: proposal.id, status: 'accepted', baseRevision: proposal.baseRevision, revision: proposal.baseRevision + 1 } : { transactionId: proposal.id, status: 'rejected', baseRevision: proposal.baseRevision }
            );

            this.feedback.set(result.diagnostics[0]?.message ?? result.status);
            this.tick.update((value) => value + 1);
        }
    }

    wrongBase(): void {
        const proposal = this.store.pendingProposal;

        if (!proposal) return;

        const result = this.store.acknowledge({ transactionId: proposal.id, status: 'accepted', baseRevision: proposal.baseRevision + 1, revision: proposal.baseRevision + 2 });

        this.feedback.set(result.diagnostics[0]?.message ?? result.status);
        this.tick.update((value) => value + 1);
    }

    cancel(): void {
        const proposal = this.store.pendingProposal;

        if (proposal) this.store.cancelProposal(proposal.id);
    }

    synchronize(): void {
        const snapshot = this.store.getSnapshot();
        const model = { ...snapshot, nodes: snapshot.nodes.map((node) => (node.id === 'review' ? { ...node, bounds: { ...node.bounds, x: 80 }, data: { title: 'Newer host snapshot' } } : node)) };

        this.store.synchronize(model, this.store.revision + 1, 'host-sync-' + ++this.sequence);
    }

    summary(root: DiagramRoot): string {
        this.tick();
        root.interaction();
        const proposal = this.store.pendingProposal;

        return (
            this.feedback() +
            ' · committed x ' +
            this.store.getRecord('nodes', 'review')?.bounds.x +
            ' · revision ' +
            this.store.revision +
            ' · history ' +
            this.store.historySize +
            (proposal ? ' · proposal ' + proposal.id + ' at base ' + proposal.baseRevision : ' · no pending proposal')
        );
    }

    reset(): void {
        this.disposeOwned();
        this.store = createStore();
        this.tick.set(0);
        this.lastProposal.set(undefined);
        this.feedback.set('Move a card to propose a change.');
        this.sequence = 0;
        this.start();
    }
}
