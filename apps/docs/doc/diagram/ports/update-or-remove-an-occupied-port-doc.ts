import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'occupied-port',
        pages: [{ id: 'page', name: 'Port policies' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Nodes' }],
        nodes: [
            {
                id: 'source',
                type: 'task',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 0, y: 0, width: 180, height: 120 },
                rotation: 0,
                ports: [{ id: 'occupied-out', mode: 'dynamic', position: { x: 1, y: 0.5 }, direction: 'output', data: { title: 'Occupied output' } }],
                labels: [],
                data: { title: 'Occupied output' }
            },
            { id: 'target', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 340, y: 20, width: 160, height: 90 }, rotation: 0, ports: [], labels: [], data: { title: 'Connected target' } }
        ],
        connectors: [{ id: 'attached', type: 'straight', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'source', portId: 'occupied-out' }, target: { kind: 'node', nodeId: 'target' }, waypoints: [], labels: [] }]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid occupied-port model.');

    return result.value;
}

@Component({
    selector: 'diagram-ports-update-or-remove-an-occupied-port-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, DiagramNodeContentUI, Select, FormsModule],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Use the <i>kind: 'port'</i> connection command for a port already in a node. A replacement retains or redirects its attached endpoints to the replacement ID. Removal needs an explicit policy when the port is occupied.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision)">
                    <div class="controls p-4 m-0 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Occupied port policies controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                            <button pButton class="demo-action" type="button" [disabled]="!hasPort()" (click)="replacePort(root)">Move occupied port</button>
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="occupied-port-policy">Removal policy</label>
                                <p-select
                                    class="w-44 max-w-full"
                                    inputId="occupied-port-policy"
                                    ariaLabel="Removal policy"
                                    [options]="policyOptions"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="policy()"
                                    (ngModelChange)="policy.set($event)"
                                    [disabled]="!hasPort()"
                                    appendTo="body"
                                />
                            </div>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" [disabled]="!hasPort()" (click)="removePort(root)">Apply removal</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Move the port to keep the attachment. Select a policy, then Apply removal. Use Undo or Reset between attempts.</p>
                    <p style="min-height: 3.25rem" class="policy-outcome px-4 pt-0 pb-4 m-0" id="occupied-port-policy-outcome">{{ policyOutcome() }}</p>
                    <p-diagram-node-content-ui class="text-center" *pDiagramNodeDef="'task'; let node = node"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong></p-diagram-node-content-ui
                    >
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Occupied port policies" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ attachment() }} · {{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Choose <strong>Move occupied port</strong> to replace its point while retaining its ID. The edge follows the new position. Choose a <strong>Removal policy</strong>, read its outcome below the controls, then choose
                <strong>Apply removal</strong>. Try each policy, using <strong>Undo</strong> or <strong>Reset</strong> between attempts to return to the original attachment. Reset also restores the Reject policy.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Command</th>
                            <th>Outcome for attached edges</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>replacement</i> supplied</td>
                            <td>Update the node's port list and rebind attached endpoints to <i>replacement.id</i>; validate prospective connections</td>
                        </tr>
                        <tr>
                            <td>No replacement, omitted policy or <i>'reject'</i></td>
                            <td>Reject occupied-port removal; keep the port and edges</td>
                        </tr>
                        <tr>
                            <td>No replacement, <i>'detach'</i></td>
                            <td>Remove the port; turn each affected endpoint into a point at its current scene position, expressed in the connector's coordinate space</td>
                        </tr>
                        <tr>
                            <td>No replacement, <i>'delete'</i></td>
                            <td>Remove the port and its attached connectors</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The port and connected-edge changes form one transaction and one Undo step. Undo restores their previous records together. A replacement can also change direction, type or capacity; incompatible prospective attachments reject the
                whole operation. Current editing permissions still apply to the node and connected edges. Detach explicitly permits the resulting dangling points even when ordinary dangling connection creation is disabled.
            </p>
            <p>An unoccupied port can be removed without a policy. The command requires an existing <i>portId</i>; adding a new port is a separate update to the node's port array. Use a new ID and preserve any ports referenced by existing edges.</p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortsUpdateOrRemoveAnOccupiedPortDoc {
    code1 = {
        typescript: `const result = root.session().connections.execute({
    kind: 'port',
    nodeId: 'source',
    portId: 'occupied-out',
    policy: 'detach'
});`
    };

    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('Ready.');
    readonly policy = signal<'reject' | 'detach' | 'delete'>('reject');
    readonly policyOptions = [
        { label: 'Reject', value: 'reject' },
        { label: 'Detach', value: 'detach' },
        { label: 'Delete', value: 'delete' }
    ];
    readonly policyOutcome = computed(
        () =>
            ({
                reject: 'Reject keeps the occupied port and its attached connector.',
                detach: 'Detach removes the port and keeps the connector at its current endpoint position.',
                delete: 'Delete removes the port and its attached connector.'
            })[this.policy()]
    );

    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }

    hasPort(): boolean {
        this.revision();

        return this.store()
            .getSnapshot()
            .nodes.find((node) => node.id === 'source')!
            .ports.some((port) => port.id === 'occupied-out');
    }

    replacePort(root: DiagramRoot): void {
        const result = root
            .session()
            .connections.execute({ kind: 'port', nodeId: 'source', portId: 'occupied-out', replacement: { id: 'occupied-out', mode: 'dynamic', position: { x: 1, y: 0.8 }, direction: 'output', data: { title: 'Occupied output' } } });

        this.feedback.set(result.diagnostics[0]?.message ?? `Replacement: ${result.status}. Attached edge follows the updated port.`);
    }

    removePort(root: DiagramRoot): void {
        const policy = this.policy();
        const result = root.session().connections.execute({ kind: 'port', nodeId: 'source', portId: 'occupied-out', policy });

        this.feedback.set(result.diagnostics[0]?.message ?? `Removal (${policy}): ${result.status}.`);
    }

    attachment(): string {
        this.revision();
        const edge = this.store()
            .getSnapshot()
            .connectors.find((edge) => edge.id === 'attached');

        if (!edge) return 'Connector deleted.';

        if (edge.source.kind === 'point') return 'Source detached to its previous scene point.';

        return `Source attached to ${edge.source.portId ?? 'node body'}.`;
    }

    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.revision.set(0);
        this.policy.set('reject');
        this.feedback.set('Original model, history and view restored.');
    }
}
