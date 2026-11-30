import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DiagramModule } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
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
    selector: 'diagram-architecture-first-diagram-doc',
    standalone: true,
    imports: [DiagramModule, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Start with two nodes and one connector. The diagram needs a model, a page of that model and a root with a viewport. <i>[value]</i> takes the model, <i>pageId</i> names the page to show, and <i>*pDiagramNodeDef="'task'"</i> gives the
                content of the nodes of type <i>task</i>. Diagram supplies the shape, the border and the clipping. Click a node to select it, drag it to move it, or drag the empty canvas to select an area.
            </p>
            <p>
                Open the source tab for a complete standalone component with its typed model. The theme preset you configured with <i>provideOptimus</i> styles the canvas, so the component needs no stylesheet import. Give the viewport an explicit
                height: <i>[autoFit]="true"</i> fits the content once, after the first non-zero measurement.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [value]="model" pageId="page">
                <strong *pDiagramNodeDef="'task'; let node = node" class="node-content">{{ node.data?.['title'] }}</strong>

                <p-diagram-viewport label="First workflow" [autoFit]="true" />
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Supply exactly one of <i>[value]</i> or <i>[store]</i>, together with the required <i>pageId</i>. <i>undefined</i> means absent. <i>null</i>, both sources and neither source are errors that go to Angular's <i>ErrorHandler</i>; the
                root then keeps the last valid diagram, or an inert empty one when there was none. The root creates its managed store from <i>[value]</i> and disposes it when it is destroyed or when a new model reference arrives.
            </p>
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
export class ArchitectureFirstDiagramDoc {
    readonly model = model;
}
