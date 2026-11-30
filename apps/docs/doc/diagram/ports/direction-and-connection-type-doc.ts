import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const node = (id: string, title: string, x: number, y: number, direction: 'input' | 'output', connectionType: string): DiagramModel['nodes'][number] => ({
        id,
        type: 'task',
        pageId: 'page',
        layerId: 'layer',
        bounds: { x, y, width: 160, height: 90 },
        rotation: 0,
        ports: [{ id: id + '-port', mode: 'dynamic', position: { x: direction === 'output' ? 1 : 0, y: 0.5 }, direction, connectionType, data: { title: connectionType + ' ' + direction } }],
        labels: [],
        data: { title }
    });
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'port-compatibility',
        pages: [{ id: 'page', name: 'Compatibility' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Nodes' }],
        nodes: [
            node('source', 'Flow output', 0, 110, 'output', 'flow'),
            node('valid', 'Flow input', 350, 0, 'input', 'flow'),
            node('wrong-direction', 'Flow output', 350, 130, 'output', 'flow'),
            node('wrong-type', 'Audit input', 350, 260, 'input', 'audit')
        ],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid compatibility model.');

    return result.value;
}

@Component({
    selector: 'diagram-ports-direction-and-connection-type-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, DiagramNodeContentUI],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Port direction and type describe compatibility. They do not select a connector path such as straight or Bézier. This example tries three targets using the session's connection gateway:</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page">
                    <div class="controls p-4 m-0 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Port compatibility controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                            <button pButton class="demo-action" type="button" (click)="connect(root, 'valid')">Connect valid input</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="connect(root, 'wrong-direction')">Try wrong direction</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="connect(root, 'wrong-type')">Try wrong type</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Only output-to-input with matching flow tags is accepted. Type tags describe compatibility, not the connector path. Rejections leave the current diagram unchanged.</p>
                    <p-diagram-node-content-ui class="text-center" *pDiagramNodeDef="'task'; let node = node"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong></p-diagram-node-content-ui
                    >
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Port compatibility" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p><strong>Connect valid input</strong> succeeds. <strong>Try wrong direction</strong> and <strong>Try wrong type</strong> report a rejection and leave the model unchanged.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Field</th>
                            <th>Connection behavior</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>direction: 'input'</i></td>
                            <td>May be a target; rejected as a source</td>
                        </tr>
                        <tr>
                            <td><i>direction: 'output'</i></td>
                            <td>May be a source; rejected as a target</td>
                        </tr>
                        <tr>
                            <td><i>direction: 'both'</i> or omitted</td>
                            <td>Permits either endpoint role</td>
                        </tr>
                        <tr>
                            <td><i>connectionType</i></td>
                            <td>If both attached ports have nonempty tags, the tags must match; an omitted tag does not require a match</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Connection policies apply through <i>root.session().connections.execute()</i> and the canvas authoring flow. Direct host transactions are application-owned; use the connection gateway for interactive edits and inspect its diagnostics.
                Additional node-type, cycle, self-loop and approval rules are described in the Connection rules.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortsDirectionAndConnectionTypeDoc {
    readonly store = signal(createStore());
    readonly feedback = signal('Ready.');
    private count = 0;

    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }

    connect(root: DiagramRoot, target: 'valid' | 'wrong-direction' | 'wrong-type'): void {
        const result = root.session().connections.execute({
            kind: 'create',
            connector: {
                id: `connection-${++this.count}`,
                type: 'straight',
                pageId: 'page',
                layerId: 'layer',
                source: { kind: 'node', nodeId: 'source', portId: 'source-port' },
                target: { kind: 'node', nodeId: target, portId: target + '-port' },
                waypoints: [],
                labels: []
            }
        });

        this.feedback.set(result.diagnostics[0]?.message ?? `Connection: ${result.status}.`);
    }

    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.count = 0;
        this.feedback.set('Original model, history and view restored.');
    }
}
