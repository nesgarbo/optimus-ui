import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramConnectionOptions, DiagramEndpoint, DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
import { Select } from '@openng/optimus-ui/select';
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
        id: 'topology-rules-demo-document',
        pages: [{ id: 'page', name: 'Requests' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            { ...node('source', 'Request received', 40, 100), type: 'request' },
            { ...node('target', 'Approve request', 310, 50), type: 'approval' },
            { ...node('archive', 'Archive request', 520, 230), type: 'archive' }
        ],
        connectors: [
            { id: 'initial-link', type: 'polyline', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'source' }, target: { kind: 'node', nodeId: 'target' }, waypoints: [], labels: [], targetDecorator: { kind: 'arrow', size: 12 } }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid Topology policy fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-connection-rules-and-approval-restrict-types-loops-cycles-and-free-endpoints-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                The initial graph has Request received → Approve request. Choose a case and <b>Try connection</b>: a valid parallel edge, a reverse cycle, a self-loop, a forbidden request-to-archive type pair or a free target. The status explains
                rejection and the saved count stays unchanged.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')" [connectionOptions]="options">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Topology policy controls">
                        <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Topology policy actions">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="topology-case">Connection to try</label
                                ><p-select
                                    class="w-44 max-w-full"
                                    inputId="topology-case"
                                    ariaLabel="Connection to try"
                                    [options]="cases"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="choice()"
                                    (ngModelChange)="choice.set($event)"
                                    appendTo="body"
                                />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="tryConnection(root)">Try connection</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        The saved Request received → Approve request edge is the starting graph. Try a valid parallel edge, a reverse cycle, a self-loop, a disallowed node-type pair or a free target. Rejected requests leave the saved graph unchanged.
                    </p>

                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Topology policy canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>nodeTypes</i> maps a source node type to permitted target types. A missing source entry is unrestricted; an empty target list disallows all node targets for that source type. Direction matters. A cycle check follows outgoing node
                attachments from the candidate target back to its source, excluding the replaced connector.
            </p>
            <p>
                Free endpoints require <i>allowDangling: true</i>; it defaults to false. Self-loops and directed cycles are allowed unless their option is explicitly false. The example sets both false. Endpoint nodes must exist on the connector's
                page; saved layer and parent ownership must also be valid. Body connections do not bypass node-type or topology rules.
            </p>
            <p>
                Read-only, hidden/locked owners and operation constraints remain separate editor permissions. A host's direct store transaction has a different authority from an editor request. Model validation still rejects invalid references and
                geometry, but a host must enforce its own application policy for its direct edits.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ConnectionRulesAndApprovalRestrictTypesLoopsCyclesAndFreeEndpointsDoc {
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
    readonly choice = signal('cycle');
    readonly options: DiagramConnectionOptions = { allowCycles: false, allowSelfLoops: false, allowDangling: false, nodeTypes: new Map([['request', ['approval', 'request']]]) };
    readonly cases = [
        { label: 'Valid: request to approval', value: 'valid' },
        { label: 'Cycle: approval back to request', value: 'cycle' },
        { label: 'Self-loop: request to itself', value: 'self' },
        { label: 'Type pair: request to archive', value: 'type' },
        { label: 'Dangling: free target', value: 'free' }
    ];
    tryConnection(root: DiagramRoot): void {
        const choice = this.choice();
        const source: DiagramEndpoint = { kind: 'node', nodeId: choice === 'cycle' ? 'target' : 'source' };
        const target: DiagramEndpoint = choice === 'free' ? { kind: 'point', point: { x: 470, y: 150 } } : { kind: 'node', nodeId: choice === 'cycle' || choice === 'self' ? 'source' : choice === 'type' ? 'archive' : 'target' };
        const editor = root.session().connections;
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
        this.choice.set('cycle');
    }

    code = {
        typescript: `import type { DiagramConnectionOptions } from '@openng/optimus-ui/diagram';

const connectionOptions: DiagramConnectionOptions = {
    allowDangling: false,
    allowSelfLoops: false,
    allowCycles: false,
    nodeTypes: new Map([['request', ['approval', 'request']]])
};`
    };
}
