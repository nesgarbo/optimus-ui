import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, DiagramNodeContentUI, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'port-capacity',
        pages: [{ id: 'page', name: 'Capacity' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Nodes' }],
        nodes: [
            {
                id: 'source',
                type: 'task',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 0, y: 65, width: 160, height: 90 },
                rotation: 0,
                ports: [{ id: 'limited-out', mode: 'dynamic', position: { x: 1, y: 0.5 }, direction: 'output', capacity: 1, data: { title: 'One attachment' } }],
                labels: [],
                data: { title: 'Capacity: 1' }
            },
            {
                id: 'first',
                type: 'task',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 340, y: 0, width: 160, height: 90 },
                rotation: 0,
                ports: [{ id: 'first-in', mode: 'dynamic', position: { x: 0, y: 0.5 }, direction: 'input' }],
                labels: [],
                data: { title: 'First target' }
            },
            {
                id: 'second',
                type: 'task',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 340, y: 160, width: 160, height: 90 },
                rotation: 0,
                ports: [{ id: 'second-in', mode: 'dynamic', position: { x: 0, y: 0.5 }, direction: 'input' }],
                labels: [],
                data: { title: 'Second target' }
            }
        ],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid capacity model.');

    return result.value;
}

@Component({
    selector: 'diagram-ports-capacity-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, DiagramNodeContentUI],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Set <i>capacity</i> to a nonnegative integer to limit endpoint attachments at a port. Omit it for no port-specific limit. A capacity of zero permits no attachments. Capacity counts endpoint attachments, so both ends of a self-loop at
                the same port count when self-loops are otherwise allowed.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page">
                    <div class="controls p-4 m-0 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Port capacity controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                            <button pButton class="demo-action" type="button" (click)="connect(root, 'first')">Connect first target</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="connect(root, 'second')">Try second target</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Connect the first target, then try the second. One source-port attachment is allowed. Undo releases that capacity; the same second attempt can then succeed.</p>
                    <p-diagram-node-content-ui class="text-center" *pDiagramNodeDef="'task'; let node = node"
                        ><strong class="text-sm font-semibold leading-[1.35] wrap-anywhere" diagramNodeHeader>{{ node.data?.['title'] }}</strong></p-diagram-node-content-ui
                    >
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Port capacity" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Choose <strong>Connect first target</strong>, then <strong>Try second target</strong>. The source capacity is one, so the second attempt is rejected. Choose <strong>Undo</strong>, then try the second target again: capacity is
                available. A node-wide capacity can separately count all incident endpoint attachments, including body connections.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortsCapacityDoc {
    readonly store = signal(createStore());
    readonly feedback = signal('Ready.');
    private count = 0;

    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }

    connect(root: DiagramRoot, target: 'first' | 'second'): void {
        const result = root.session().connections.execute({
            kind: 'create',
            connector: {
                id: `capacity-edge-${++this.count}`,
                type: 'straight',
                pageId: 'page',
                layerId: 'layer',
                source: { kind: 'node', nodeId: 'source', portId: 'limited-out' },
                target: { kind: 'node', nodeId: target, portId: target + '-in' },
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
