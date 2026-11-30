import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramDataController, DiagramModule } from '@openng/optimus-ui/diagram';
import type { DiagramDataMapping, DiagramDataMutation, DiagramDataRequestContext, DiagramDataState, DiagramModel, DiagramNodeRecord, DiagramReadonly } from '@openng/optimus-ui/types/diagram';

function createStore() {
    const model: DiagramModel = { schemaVersion: 1, id: 'accounts-example', pages: [{ id: 'page', name: 'Accounts' }], layers: [{ id: 'layer', pageId: 'page', name: 'Main' }], nodes: [], connectors: [] };
    const result = createDiagramStore(model, { mode: 'controlled' });

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

interface Account {
    id: string | number;
    name: string;
    x: number;
    y: number;
}
const initial: Account[] = [
    { id: 1, name: 'Ada', x: 40, y: 60 },
    { id: '1', name: 'Lin', x: 330, y: 160 }
];
const mapping: DiagramDataMapping<Account> = {
    namespace: 'accounts',
    pageId: 'page',
    layerId: 'layer',
    id: (row) => row.id,
    node: (row) => ({ type: 'card', bounds: { x: row.x, y: row.y, width: 180, height: 90 }, rotation: 0, ports: [], labels: [], data: { name: row.name } })
};

function wait(context: DiagramDataRequestContext): Promise<void> {
    return new Promise((resolve, reject) => {
        const finish = () => {
            context.signal.removeEventListener('abort', abort);
            resolve();
        };

        const timer = setTimeout(finish, 1400);

        const abort = () => {
            clearTimeout(timer);
            context.signal.removeEventListener('abort', abort);
            reject(new Error('Local provider cancelled.'));
        };

        context.signal.addEventListener('abort', abort);
        if (context.signal.aborted) abort();
    });
}

@Component({
    selector: 'diagram-data-binding-writer-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                Create, update or remove the new account. The local writer answers with <b>all</b> rows, and then the controlled host makes its own decision. Reject a write that succeeded to see the service and the committed canvas disagree in the
                status line.
            </p>
            <p>
                <i>mutate(&#123; id, kind, payload &#125;, writer)</i> hands the writer an immutable mutation and the same request context as a loader. <i>kind</i> is <i>create</i>, <i>update</i> or <i>remove</i>, and <i>payload</i> is inert JSON
                that the application defines. Resolving the writer acknowledges the service operation and returns the complete snapshot of the binding. There are no optimistic local edits, no automatic retry writes and no rollback writes.
            </p>
            <p>
                The mutation <i>id</i> is an idempotency key owned by the application. Repeating an identical mutation returns the original promise and does not call the writer again; reusing the ID with another payload fails. The controller
                remembers 1,000 keys, so reconcile before you replace it, and let your service enforce idempotency across reloads and controller lifetimes. After a failed or uncertain write, reconcile the service state before you decide to send a new
                mutation.
            </p>
            <p>
                <i>remoteAcknowledged</i> reports the success of the writer apart from the acceptance of the controlled host, so a result can be <i>pending</i> and acknowledged at once. Cancelling or disposing a controller does not withdraw a host
                proposal that was already submitted, and cancellation is advisory: it cannot undo a service write. A late response to a cancelled or stale request is ignored, so reload or reconcile the service state with the protocol of your
                application. Observers of the store never call the writer.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="store" pageId="page">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Application writer controls">
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Local service operation">
                        <span class="control-heading basis-full font-semibold">Local service operation</span>
                        <button pButton class="demo-action" type="button" [disabled]="busy() || exists()" (click)="mutate('create')">Create account</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [disabled]="busy() || !exists()" (click)="mutate('update')">Update account</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [disabled]="busy() || !exists()" (click)="mutate('remove')">Remove account</button>
                    </div>
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Host decision">
                        <span class="control-heading basis-full font-semibold">Host decision</span>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [disabled]="!store.pendingProposal" (click)="decide(true)">Accept host snapshot</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [disabled]="!store.pendingProposal" (click)="decide(false)">Reject host snapshot</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [disabled]="!store.pendingProposal" (click)="cancelProposal()">Cancel host proposal</button>
                    </div>
                    <section class="scenarios basis-full min-w-0" aria-label="Request scenarios">
                        <h3 class="demo-section-title mx-0 mt-0 mb-2 text-sm font-semibold leading-normal">Request scenarios</h3>
                        <div class="scenario-actions pt-2 flex flex-wrap items-end gap-2 min-w-0" role="group" aria-label="Request scenarios">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [attr.aria-pressed]="failNext()" (click)="failNext.set(!failNext())">
                                {{ failNext() ? 'Next writer will fail' : 'Fail next writer' }}
                            </button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="repeat()">Repeat request ID</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="binding.cancel()">Cancel request</button>
                        </div>
                    </section>
                    <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History and view">
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Restart example</button>
                    </div>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    This deliberate local service returns all rows after each write. Service success creates a controlled proposal. Reject it to keep the canvas unchanged while the local service has changed. Cancel request does not roll back that
                    service or withdraw an already submitted host proposal.
                </p>
                <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ title(node) }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Application writer canvas" [autoFit]="true" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary() }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DataBindingWriterDoc {
    store = createStore();
    binding = new DiagramDataController(this.store, mapping);
    readonly state = signal<DiagramDataState>(this.binding.state);
    readonly tick = signal(0);
    readonly serviceRows = signal<Account[]>(initial.map((row) => ({ ...row })));
    readonly failNext = signal(false);
    private sequence = 0;
    private lastMutation: DiagramDataMutation | undefined;
    private disposeOwned: () => void = () => {};

    readonly writer = async (mutation: DiagramReadonly<DiagramDataMutation>, context: DiagramDataRequestContext) => {
        await wait(context);

        const exists = this.serviceRows().some((row) => row.id === 'new-account');

        if ((mutation.kind === 'create' && exists) || (mutation.kind !== 'create' && !exists)) throw new Error('Local service record state does not permit this operation.');

        if (this.failNext()) {
            this.failNext.set(false);
            throw new Error('Local writer rejected the request. Create a new request after reconciliation.');
        }

        const rows = this.serviceRows().filter((row) => row.id !== 'new-account');

        if (mutation.kind !== 'remove') rows.push({ id: 'new-account', name: mutation.kind === 'create' ? 'New account' : 'Updated account', x: 180, y: 260 });

        this.serviceRows.set(rows);

        return { nodes: rows };
    };

    constructor() {
        this.start();
        inject(DestroyRef).onDestroy(() => this.disposeOwned());
    }

    private start(): void {
        const remove = [this.binding.subscribe((state) => this.state.set(state)), this.store.subscribeTransactions(() => this.tick.update((n) => n + 1))];

        this.binding.refresh({ nodes: initial });
        this.decide(true);

        this.disposeOwned = () => {
            remove.forEach((fn) => fn());
            this.binding.dispose();
            this.store.dispose();
        };
    }

    busy(): boolean {
        return ['mutating', 'loading', 'pending'].includes(this.state().status) || !!this.store.pendingProposal;
    }

    exists(): boolean {
        return this.serviceRows().some((row) => row.id === 'new-account');
    }

    mutate(kind: 'create' | 'update' | 'remove'): void {
        if (this.busy() || (kind === 'create' ? this.exists() : !this.exists())) return;

        this.lastMutation = { id: 'account-request-' + ++this.sequence, kind, payload: { accountId: 'new-account' } };
        void this.binding.mutate(this.lastMutation, this.writer);
    }

    repeat(): void {
        if (this.lastMutation) void this.binding.mutate(this.lastMutation, this.writer);
    }

    decide(accepted: boolean): void {
        const proposal = this.store.pendingProposal;

        if (proposal)
            this.store.acknowledge(
                accepted ? { transactionId: proposal.id, status: 'accepted', baseRevision: proposal.baseRevision, revision: proposal.baseRevision + 1 } : { transactionId: proposal.id, status: 'rejected', baseRevision: proposal.baseRevision }
            );
    }

    cancelProposal(): void {
        const proposal = this.store.pendingProposal;

        if (proposal) this.store.cancelProposal(proposal.id);
    }

    summary(): string {
        this.tick();
        const state = this.state();

        return (
            state.status +
            ' · service acknowledged: ' +
            (state.remoteAcknowledged ? 'yes' : 'no') +
            ' · local service: ' +
            this.serviceRows().length +
            ' rows · committed canvas: ' +
            this.store.getSnapshot().nodes.length +
            ' nodes · ' +
            (state.message ?? (this.store.pendingProposal ? 'Host decision required.' : 'No pending host proposal.'))
        );
    }

    title(node: DiagramReadonly<DiagramNodeRecord>): string {
        const value = node.data?.['accounts'];

        return value && typeof value === 'object' && 'name' in value ? String(value.name ?? '') : String(node.data?.['title'] ?? 'Local note');
    }

    reset(): void {
        this.disposeOwned();
        this.store = createStore();
        this.binding = new DiagramDataController(this.store, mapping);
        this.state.set(this.binding.state);
        this.tick.set(0);
        this.serviceRows.set(initial.map((row) => ({ ...row })));
        this.failNext.set(false);
        this.lastMutation = undefined;
        this.sequence = 0;
        this.start();
    }
}
