import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-api-part-bindings-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Part</th>
                            <th>Selector</th>
                            <th>Bindings</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DiagramNodeDef</i></td>
                            <td><i>[pDiagramNodeDef]</i></td>
                            <td><i>pDiagramNodeDef</i>: node type, <i>null</i> for the fallback.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramNodeComponentDef</i></td>
                            <td><i>[pDiagramNodeComponent]</i></td>
                            <td><i>pDiagramNodeComponent</i> (required component class) and <i>nodeType</i> (required).</td>
                        </tr>
                        <tr>
                            <td><i>DiagramNodePortsDef</i></td>
                            <td><i>[pDiagramNodePortsDef]</i></td>
                            <td><i>pDiagramNodePortsDef</i>: node type, empty for the fallback.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramField</i></td>
                            <td><i>input[pDiagramField], textarea[pDiagramField]</i></td>
                            <td><i>pDiagramField</i> (required key of <i>node.data</i>), <i>readonly</i>, <i>readOnly</i>.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramPort</i></td>
                            <td><i>[pDiagramPort]</i></td>
                            <td><i>pDiagramPort</i> (required port ID), <i>disabled</i>.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramCommandButton</i></td>
                            <td><i>button[pDiagramCommand]</i></td>
                            <td><i>pDiagramCommand</i> (required command ID); readable <i>context()</i>.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramInspector</i></td>
                            <td><i>p-diagram-inspector</i></td>
                            <td><i>commandIds</i>: the commands it lists, empty for all.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramUserHandle</i></td>
                            <td><i>p-diagram-user-handle</i></td>
                            <td><i>commandId</i> (required), <i>nodeId</i>, <i>offset</i>.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramContextMenu</i></td>
                            <td><i>p-diagram-context-menu</i></td>
                            <td><i>commandIds</i>, <i>label</i>, <i>defaultPresentation</i>.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramTooltip</i></td>
                            <td><i>p-diagram-tooltip</i></td>
                            <td><i>defaultPresentation</i>: set it to <i>false</i> when the definition draws its own surface.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramTooltipTrigger</i></td>
                            <td><i>[pDiagramTooltip]</i></td>
                            <td><i>pDiagramTooltip</i>: the required text.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramLayout</i></td>
                            <td><i>p-diagram-root[diagramLayout]</i></td>
                            <td><i>diagramLayout</i> (options), <i>provider</i> (default <i>layeredDiagramLayout</i>), <i>executor</i> (default <i>executeDiagramLayout</i>); readable <i>state</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class ApiPartBindingsDoc {}
