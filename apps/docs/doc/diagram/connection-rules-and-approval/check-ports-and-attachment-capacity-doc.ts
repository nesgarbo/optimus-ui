import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramConnectionOptions, DiagramEndpoint, DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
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
        id: 'port-rules-demo-document',
        pages: [{ id: 'page', name: 'Requests' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            node('source', 'Request received', 40, 130, [
                { id: 'source-output', mode: 'dynamic', position: { x: 1, y: 0.5 }, direction: 'output', connectionType: 'flow', data: { title: 'Flow output' } },
                { id: 'source-input', mode: 'dynamic', position: { x: 0, y: 0.5 }, direction: 'input', connectionType: 'flow', data: { title: 'Flow input' } }
            ]),
            node('target', 'Review request', 310, 40, [{ id: 'target-input', mode: 'dynamic', position: { x: 0, y: 0.5 }, direction: 'input', connectionType: 'flow', capacity: 1, data: { title: 'Flow input (one attachment)' } }]),
            node('archive', 'Archive data', 310, 230, [{ id: 'archive-input', mode: 'dynamic', position: { x: 0, y: 0.5 }, direction: 'input', connectionType: 'data', data: { title: 'Data input' } }])
        ],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid Port and node rules fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-connection-rules-and-approval-check-ports-and-attachment-capacity-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Connect Request received to <b>Review input</b> twice. The first attachment can commit; the second rejects because that input's capacity is one. Connect to <b>Review body</b> next: the body bypasses the port count, but Review permits
                only two attachments across all its endpoints. Another body connection rejects.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')" [connectionOptions]="options">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Port and node rules controls">
                        <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Port and node rules actions">
                            <button pButton class="demo-action" type="button" (click)="connect(root, 'input')">Connect to Review input</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="connect(root, 'body')">Connect to Review body</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="connect(root, 'mismatch')">Try Archive data input</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="connect(root, 'direction')">Try input as source</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Connect to Review input twice: its capacity is one. Connect to Review body next: it bypasses the port count, but Review allows only two total attachments. Archive has a different type tag. Try input as source to see direction
                        rejection.
                    </p>

                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Port and node rules canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Try <b>Archive data input</b> to see incompatible tags: the source has <i>connectionType: 'flow'</i>, Archive has <i>'data'</i>. Try <b>input as source</b> for a direction rejection. Undo removes a committed connector and releases its
                capacity; Reset restores the empty graph.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Port member</th>
                            <th>Rule</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>direction</i></td>
                            <td>Input cannot be a source; output cannot be a target. Omitted means both.</td>
                        </tr>
                        <tr>
                            <td><i>connectionType</i></td>
                            <td>Tags must match when both ports specify one. An omitted tag does not impose a match.</td>
                        </tr>
                        <tr>
                            <td><i>capacity</i></td>
                            <td>Nonnegative integer count of incident endpoint attachments at that port.</td>
                        </tr>
                        <tr>
                            <td><i>connectionOptions.nodeCapacities</i></td>
                            <td>Node ID → nonnegative integer attachment limit, including body and port attachments.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                A same-port self-loop consumes two attachments. Reconnection excludes the old edge while checking the candidate's counts. Port compatibility tags differ from root <i>connectionType</i>, which chooses a geometric path type. Read Ports
                for position modes, measurement and port replacement/removal policies.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ConnectionRulesAndApprovalCheckPortsAndAttachmentCapacityDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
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
    readonly options: DiagramConnectionOptions = { allowDangling: false, nodeCapacities: new Map([['target', 2]]) };
    connect(root: DiagramRoot, mode: string): void {
        const editor = root.session().connections;
        const source: DiagramEndpoint = { kind: 'node', nodeId: 'source', portId: mode === 'direction' ? 'source-input' : 'source-output' };
        const target: DiagramEndpoint = mode === 'mismatch' ? { kind: 'node', nodeId: 'archive', portId: 'archive-input' } : { kind: 'node', nodeId: 'target', ...(mode === 'body' ? {} : { portId: 'target-input' }) };
        const result = editor.execute({ kind: 'create', connector: editor.create(source, target, 'polyline') });

        this.feedback.set(result.diagnostics[0]?.message ?? 'Connection ' + result.status);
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
    }
}
