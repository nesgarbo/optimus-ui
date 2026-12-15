import { AppDocPtViewer } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { DiagramModule } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { getPTOptions } from './ptOptions';

const model: DiagramModel = {
    schemaVersion: 1,
    id: 'pt-viewer',
    pages: [{ id: 'page', name: 'Workflow' }],
    layers: [{ id: 'layer', pageId: 'page', name: 'Steps' }],
    nodes: [
        { id: 'request', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 180, height: 100 }, rotation: 0, ports: [], labels: [], data: { title: 'Request' } },
        { id: 'review', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 300, y: 0, width: 180, height: 100 }, rotation: 0, ports: [], labels: [], data: { title: 'Review' } }
    ],
    connectors: [{ id: 'request-review', type: 'straight', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'request' }, target: { kind: 'node', nodeId: 'review' }, waypoints: [], labels: [] }]
};

@Component({
    selector: 'diagram-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, DiagramModule],
    template: `
        <app-docptviewer [docs]="docs">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [value]="model" pageId="page">
                <strong *pDiagramNodeDef="'task'; let node = node" class="grid h-full place-items-center p-4 text-center font-semibold">{{ node.data?.['title'] }}</strong>

                <p-diagram-viewport label="Pass through example" [autoFit]="true" style="height: 16rem" />
            </p-diagram-root>
        </app-docptviewer>
    `
})
export class PTViewer {
    readonly model = model;

    docs = [
        {
            data: getPTOptions(),
            key: 'Diagram'
        }
    ];
}
