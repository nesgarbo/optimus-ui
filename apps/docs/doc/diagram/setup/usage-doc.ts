import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-setup-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>After the provider is in place, use this standalone component as a first canvas. It contains the typed model, the node template and the local styles.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Pass a page ID of the model and give <i>p-diagram-viewport</i> an explicit height. When you create the store yourself, validate it before you mount <i>p-diagram-root</i> and dispose it when its owner is destroyed. This example lets
                the root own the store, so there is nothing to dispose.
            </p>
        </app-docsectiontext>
    `
})
export class SetupUsageDoc {
    code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DiagramModule } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';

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
    selector: 'first-diagram',
    imports: [DiagramModule],
    template: \`<p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [value]="model" pageId="page">
        <strong *pDiagramNodeDef="'task'; let node = node" class="node-content">{{ node.data?.['title'] }}</strong>

        <p-diagram-viewport label="First workflow" [autoFit]="true" />
    </p-diagram-root>\`,
    styles: \`
        :host {
            display: block;
            min-width: 0;
        }
        p-diagram-viewport {
            height: 22rem;
        }
        .node-content {
            box-sizing: border-box;
            display: grid;
            place-items: center;
            height: 100%;
            padding: 1rem;
            text-align: center;
            font-weight: 600;
            overflow-wrap: anywhere;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class FirstDiagram {
    readonly model = model;
}`
    };
}
