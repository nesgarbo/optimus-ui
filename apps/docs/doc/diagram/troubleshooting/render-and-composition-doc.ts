import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-troubleshooting-render-and-composition-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Start with the result of the operation and with the active owner. Keep the current valid store while you fix a rejected candidate. A diagnostic describes a specific failure: bypassing the validation or casting the result to a success
                does not repair it.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Symptom</th>
                            <th>Check</th>
                            <th>Recovery</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Empty canvas</td>
                            <td>The required store or value, a valid page ID, the height of the viewport and the diagnostics of the scene</td>
                            <td>Validate the candidate, select an existing page and give the viewport a measurable height.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramRoot has no store yet</i> error</td>
                            <td>Where <i>root.store()</i> or <i>root.session()</i> is read</td>
                            <td>Read them after the inputs are initialized, not in a constructor.</td>
                        </tr>
                        <tr>
                            <td>Error in the <i>ErrorHandler</i> from the root</td>
                            <td>The source inputs of the root</td>
                            <td>Supply exactly one of <i>[value]</i> and <i>[store]</i>, never <i>null</i>, and a page that exists in it.</td>
                        </tr>
                        <tr>
                            <td>Missing custom node content</td>
                            <td>A matching type or fallback definition registered under the same root</td>
                            <td>Mount <i>pDiagramNodeDef</i>, or register <i>pDiagramNodeComponent</i> with the required <i>nodeType</i>.</td>
                        </tr>
                        <tr>
                            <td>Missing symbol or placeholder</td>
                            <td>The symbol registry of the root and the explicit <i>contentAvailability</i></td>
                            <td>Register the supported symbol or type, or show the recoverable placeholder. Do not invent a serialized component.</td>
                        </tr>
                        <tr>
                            <td>Injection error in a control</td>
                            <td>The root, node or workspace ancestor</td>
                            <td>Move the part under its required owner. Use <i>DiagramWorkspaceHost</i> (<i>diagramWorkspace</i>) for independent Pages and Layers controls.</td>
                        </tr>
                        <tr>
                            <td>Inspector sections do not share their state</td>
                            <td>A second provider of the inspector model</td>
                            <td>Place the sections inside one <i>DiagramInspectorUI</i>, which provides the shared <i>DiagramSelectionInspectorModel</i>.</td>
                        </tr>
                        <tr>
                            <td>Editor parts without style or icons</td>
                            <td>A theme preset without the <i>diagram</i> tokens, and the icon package</td>
                            <td>Use an Optimus UI preset or add the <i>diagram</i> section to your preset, and install <i>&#64;openng/icons</i> for the <i>pi pi-*</i> command icons.</td>
                        </tr>
                        <tr>
                            <td>Import cannot be resolved</td>
                            <td>The entry point</td>
                            <td>Import values from <i>&#64;openng/optimus-ui/diagram</i> and types from <i>&#64;openng/optimus-ui/types/diagram</i>. See <a routerLink="/diagram" fragment="imports-entry-point" class="doc-link">Imports</a>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The names <i>DiagramNode</i>, <i>DiagramConnector</i>, <i>DiagramLabel</i> and <i>DiagramPort</i> of the primary entry refer to Angular parts: use the matching <i>...Record</i> types for authored data. <i>DiagramModule</i> does not
                include every optional feature or editor part. The ancestor, the imports and the projection of each part are in <a routerLink="/diagram" fragment="copied-ui-parts-usage" class="doc-link">UI Parts</a>.
            </p>
        </app-docsectiontext>
    `
})
export class TroubleshootingRenderAndCompositionDoc {}
