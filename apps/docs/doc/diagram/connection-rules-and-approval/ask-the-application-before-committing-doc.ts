import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramConnectionOptions, DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const node = (id: string, title: string, x: number, y: number, ports: DiagramNodeRecord['ports'] = []): DiagramNodeRecord => ({
        id,
        type: 'task',
        pageId: 'page',
        layerId: 'layer',
        bounds: { x, y, width: 120, height: 70 },
        rotation: 0,
        ports,
        labels: [],
        data: { title }
    });

    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'approval-lifecycle-demo-document',
        pages: [{ id: 'page', name: 'Requests' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            node('source', 'Request received', 40, 100, [{ id: 'source-output', mode: 'dynamic', position: { x: 1, y: 0.5 }, direction: 'output', data: { title: 'Output' } }]),
            node('target', 'Approve request', 520, 100, [{ id: 'target-input', mode: 'dynamic', position: { x: 0, y: 0.5 }, direction: 'input', data: { title: 'Input' } }])
        ],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid Application approval fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-connection-rules-and-approval-ask-the-application-before-committing-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Choose <b>Request connection</b>. It enters <i>pending-approval</i> and invokes the configured <i>onApprovalRequest</i>. No connector or history entry is saved yet. Accept, reject or cancel that request, then compare the saved count
                and current request ID.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')" [connectionOptions]="options">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Application approval controls">
                        <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Application approval actions">
                            <button pButton class="demo-action" type="button" (click)="request(root)" [disabled]="state(root).status === 'pending-approval'">Request connection</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="resolve(root, true)" [disabled]="state(root).status !== 'pending-approval'">Accept request</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="resolve(root, false)" [disabled]="state(root).status !== 'pending-approval'">Reject request</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="cancel(root)" [disabled]="state(root).status !== 'pending-approval'">Cancel request</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Request a connection, then accept, reject or cancel it. Invalidate a pending request with Host rename; Try previous reply cannot commit that stale ID. Start a new request and try the old reply again to see that the new request
                        stays pending.
                    </p>
                    <div class="extra-controls px-4 pt-0 pb-4 flex flex-wrap items-end gap-2" role="group" aria-label="Stale approval reply">
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="hostRename(root)" [disabled]="state(root).status !== 'pending-approval'">Host rename invalidates request</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="tryPrevious(root)" [disabled]="!previousRequest()">Try previous reply</button>
                    </div>
                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Application approval canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) + ' · Pending request: ' + (state(root).request?.id ?? 'none') }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Use <i>requireApproval: true</i> with a runtime callback that carries the exact <i>DiagramConnectionRequest</i>: <i>id</i>, model <i>revision</i>, and the immutable candidate <i>command</i>. Call
                <i>root.session().connections.resolve(request.id, true)</i> to accept, or false to reject. Resolve through the editor that owns that request. Cancellation uses the session's current pointer/candidate cancellation path. The same
                approval policy covers reconnection and manual path or decorator edits submitted through this connection editor, as well as new connections.
            </p>
            <p>To inspect stale replies:</p>
            <ol>
                <li>Request a connection, then choose <b>Host rename invalidates request</b>.</li>
                <li>Choose <b>Try previous reply</b>. The old ID cannot commit.</li>
                <li>Request a new connection and try the previous reply again. The new request stays pending until its own exact ID is resolved.</li>
            </ol>
            <p>
                External commits, geometry changes, policy changes, cancellation and disposal can invalidate pending requests. Acceptance checks the candidate again against current geometry and policy. Do not resolve whichever request happens to be
                current when an older network response arrives.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ConnectionRulesAndApprovalAskTheApplicationBeforeCommittingDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    private sequence = 0;
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    state(root: DiagramRoot) {
        root.interaction();

        return root.session().connections.getSnapshot();
    }
    summary(root: DiagramRoot): string {
        const state = this.state(root);
        const edge = this.snapshot().connectors.find((edge) => edge.id === 'link');

        return (
            this.snapshot().connectors.length +
            ' saved connectors · ' +
            (edge ? edge.type + ' · ' + edge.waypoints.length + ' saved bends · ' + (edge.controls ? 'explicit controls' : 'no explicit controls') + ' · ' : '') +
            state.status +
            (state.diagnostics[0] ? ': ' + state.diagnostics[0].message : '') +
            (this.feedback() ? ' · ' + this.feedback() : '')
        );
    }
    readonly previousRequest = signal<string | null>(null);
    readonly receivedRequest = signal<string | null>(null);
    readonly options: DiagramConnectionOptions = { requireApproval: true, onApprovalRequest: (request) => this.receivedRequest.set(request.id) };
    request(root: DiagramRoot): void {
        const editor = root.session().connections;

        editor.execute({ kind: 'create', connector: editor.create({ kind: 'node', nodeId: 'source', portId: 'source-output' }, { kind: 'node', nodeId: 'target', portId: 'target-input' }, 'polyline') });
        this.feedback.set('Callback request: ' + (this.receivedRequest() ?? 'none'));
    }
    remember(root: DiagramRoot): string | null {
        const id = this.state(root).request?.id ?? null;

        if (id) this.previousRequest.set(id);

        return id;
    }
    resolve(root: DiagramRoot, accepted: boolean): void {
        const id = this.remember(root);

        if (!id) {
            this.feedback.set('No pending request; request a new connection.');

            return;
        }

        const result = root.session().connections.resolve(id, accepted);

        this.feedback.set((accepted ? 'Accept' : 'Reject') + ' result: ' + result.status + (result.diagnostics[0] ? ' · ' + result.diagnostics[0].message : ''));
    }
    cancel(root: DiagramRoot): void {
        this.remember(root);
        root.session().cancelPointer();
        this.feedback.set('Application cancelled request.');
    }
    hostRename(root: DiagramRoot): void {
        this.remember(root);
        const node = this.snapshot().nodes.find((n) => n.id === 'source');

        if (!node) {
            this.feedback.set('Reset to restore Request received.');

            return;
        }

        const result = this.store().transact({
            id: 'rename-' + ++this.sequence,
            origin: { kind: 'api' },
            commands: [{ kind: 'update', collection: 'nodes', id: 'source', changes: { data: { ...node.data, title: 'Request received ' + this.sequence } } }]
        });

        if (result.status === 'committed') this.revision.set(this.store().revision);

        this.feedback.set('Host rename ' + result.status + '; reply ID retained for a stale attempt.');
    }
    tryPrevious(root: DiagramRoot): void {
        const id = this.previousRequest();

        if (!id) return;

        const result = root.session().connections.resolve(id, true);

        this.feedback.set('Previous reply ' + id + ' leaves current state ' + result.status + '.');
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.revision.set(0);
        this.feedback.set('');
        this.previousRequest.set(null);
        this.receivedRequest.set(null);
    }
}
