import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DiagramModule } from '@openng/optimus-ui/diagram';
import type { DiagramEditingOptions, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

const model: DiagramModel = {
    schemaVersion: 1,
    id: 'first-workflow',
    pages: [{ id: 'page', name: 'Workflow' }],
    layers: [{ id: 'layer', pageId: 'page', name: 'Steps' }],
    nodes: [
        { id: 'request', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 180, height: 100 }, rotation: 0, ports: [], labels: [], data: { title: 'Request' } },
        { id: 'review', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 300, y: 0, width: 180, height: 100 }, rotation: 0, ports: [], labels: [], data: { title: 'Review' } }
    ],
    connectors: [{ id: 'request-review', type: 'straight', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'request' }, target: { kind: 'node', nodeId: 'review' }, waypoints: [], labels: [] }]
};

@Component({
    selector: 'diagram-architecture-read-only-doc',
    standalone: true,
    imports: [DiagramModule, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Set <i>editingOptions.readOnly</i> on the root to block user edits while selection and navigation stay available. Try selecting or panning, then try dragging a node: its saved position does not change. There is no separate
                <i>readOnly</i> input on <i>p-diagram-root</i>.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [value]="model" pageId="page" [editingOptions]="editingOptions">
                <strong *pDiagramNodeDef="'task'; let node = node" class="node-content">{{ node.data?.['title'] }}</strong>

                <p-diagram-viewport label="Read-only workflow" [autoFit]="true" />
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>Read-only applies to editor interactions: application code can still submit transactions to the effective store. Read the flag back from the root with <i>root.readOnly()</i>.</p>
        </app-docsectiontext>
    `,
    styles: `
        :host {
            display: block;
            min-width: 0;
        }
        p-diagram-viewport {
            height: 22rem;
            font-size: 0.875rem;
            line-height: 1.4;
        }
        .node-content {
            box-sizing: border-box;
            display: grid;
            place-items: center;
            height: 100%;
            padding: 1rem;
            text-align: center;
            font-size: 0.875rem;
            font-weight: 600;
            line-height: 1.35;
            overflow-wrap: anywhere;
        }
    `
})
export class ArchitectureReadOnlyDoc {
    readonly model = model;
    readonly editingOptions: DiagramEditingOptions = { readOnly: true };
}
