import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-model-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramModel</i> is the saved graph. It contains authored records and JSON metadata. Selection, focus, viewport, live measurements, route caches and editing previews belong to the runtime state and are excluded from serialization.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                IDs are caller-assigned, case-sensitive strings of 1 to 128 ASCII letters, digits, dots, colons, underscores or hyphens, starting with a letter or a digit (<i>isValidDiagramId</i> checks one, <i>createDiagramId</i> builds a fresh
                one). An identity must be unique across the records of the model, including nested labels and ports, and a page and a layer cannot share an ID. Preserve IDs when you change an existing record; assign fresh IDs when you create a
                separate record or remap pasted content.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Record</th>
                            <th>Required members</th>
                            <th>Optional configuration</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DiagramModel</i></td>
                            <td><i>id</i>, <i>schemaVersion: 1</i>, <i>pages</i>, <i>layers</i>, <i>nodes</i>, <i>connectors</i></td>
                            <td><i>data</i>, <i>extensions</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramPage</i></td>
                            <td><i>id</i>, <i>name</i></td>
                            <td><i>data</i>, <i>extensions</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramLayer</i></td>
                            <td><i>id</i>, <i>pageId</i>, <i>name</i></td>
                            <td><i>visible</i>, <i>locked</i>, <i>data</i>, <i>extensions</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramNodeRecord</i></td>
                            <td><i>id</i>, <i>pageId</i>, <i>layerId</i>, <i>type</i>, <i>bounds</i>, <i>rotation</i>, <i>ports</i>, <i>labels</i></td>
                            <td>Parent, container, pool, lane and phase, attachment, compartments, frame and page link</td>
                        </tr>
                        <tr>
                            <td><i>DiagramConnectorRecord</i></td>
                            <td><i>id</i>, <i>pageId</i>, <i>layerId</i>, <i>type</i>, <i>source</i>, <i>target</i>, <i>waypoints</i>, <i>labels</i></td>
                            <td>Parent, Bézier controls, dash pattern, line cap, midpoint adornment and decorators</td>
                        </tr>
                        <tr>
                            <td><i>DiagramPortRecord</i></td>
                            <td><i>id</i>, <i>position</i></td>
                            <td><i>mode</i>, <i>direction</i>, <i>connectionType</i>, <i>capacity</i>, metadata</td>
                        </tr>
                        <tr>
                            <td><i>DiagramLabelRecord</i></td>
                            <td><i>id</i>, <i>text</i>, <i>position</i></td>
                            <td>Stacking, layout, alignment, rotation, font, connector path placement, metadata</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                <i>DiagramNode</i>, <i>DiagramConnector</i>, <i>DiagramLabel</i> and <i>DiagramPort</i> of <i>&#64;openng/optimus-ui/diagram</i> are Angular rendering parts; the portable shapes are the <i>...Record</i> types of the types entry. The
                <a routerLink="/diagram" fragment="api-api" class="doc-link">API</a> tab lists the exact members.
            </p>
            <p>
                The optional connector <i>lineCap</i> is a saved <i>'butt'</i>, <i>'round'</i> or <i>'square'</i> value, and omitting it keeps the flat <i>'butt'</i> default. For round dots, combine it with <i>strokeDash: [0, 6]</i>. Dash arrays
                allow 1 to 8 finite lengths from 0 to 64, with at least one length above zero. These optional fields keep the native schema version at 1. The array order of the records is the authored order: reordering changes the stacking through a
                store command, and sorting a readonly snapshot does not update the graph.
            </p>
        </app-docsectiontext>
    `
})
export class ModelUsageDoc {
    code = {
        typescript: `import { createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';

const model: DiagramModel = {
    schemaVersion: 1,
    id: 'document',
    pages: [{ id: 'page', name: 'Page' }],
    layers: [{ id: 'layer', pageId: 'page', name: 'Main' }],
    nodes: [
        {
            id: 'node',
            pageId: 'page',
            layerId: 'layer',
            type: 'rectangle',
            bounds: { x: 40, y: 40, width: 160, height: 80 },
            rotation: 0,
            ports: [],
            labels: []
        }
    ],
    connectors: []
};
const created = createDiagramStore(model);
if (!created.ok) throw new Error(created.diagnostics.map((item) => item.message).join('; '));
const store = created.value;
// Dispose this application-owned store when its owner is destroyed.`
    };
}
