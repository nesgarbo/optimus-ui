import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-architecture-compound-anatomy-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Start with the root and the viewport, then add only the parts your application needs.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Part</th>
                            <th>Role</th>
                            <th>Guide</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DiagramRoot</i></td>
                            <td>Connects the store to a session and provides the shared context.</td>
                            <td><a routerLink="/diagram" fragment="architecture-first-diagram" class="doc-link">First Diagram</a></td>
                        </tr>
                        <tr>
                            <td><i>DiagramViewport</i></td>
                            <td>Measures and renders the active scene, including nodes, connectors, labels, aids and swimlane tools. These renderers need no separate child declarations.</td>
                            <td><a routerLink="/diagram" fragment="pan-and-zoom-usage" class="doc-link">Pan and Zoom</a></td>
                        </tr>
                        <tr>
                            <td><i>DiagramNodeDef</i></td>
                            <td>Registers a fallback or type-specific content template under the root. <i>DiagramNodeComponentDef</i> is the component-backed alternative.</td>
                            <td><a routerLink="/diagram" fragment="node-ui-and-native-fields-usage" class="doc-link">Node UI</a></td>
                        </tr>
                        <tr>
                            <td><i>DiagramField</i>, <i>DiagramPort</i></td>
                            <td>Edit saved fields, or mark existing ports, inside the content of a mounted node. A port marker must reference a port of the record of that node.</td>
                            <td><a routerLink="/diagram" fragment="content-usage" class="doc-link">Content</a>, <a routerLink="/diagram" fragment="ports-usage" class="doc-link">Ports</a></td>
                        </tr>
                        <tr>
                            <td><i>DiagramCommandButton</i></td>
                            <td>Runs a root command through <i>pDiagramCommand</i> on a button.</td>
                            <td><a routerLink="/diagram" fragment="commands-usage" class="doc-link">Commands</a></td>
                        </tr>
                        <tr>
                            <td><i>DiagramInspector</i></td>
                            <td>Hosts a <i>DiagramInspectorDef</i> template for the controls of the selection.</td>
                            <td><a routerLink="/diagram" fragment="inspector-composition-usage" class="doc-link">Inspector</a></td>
                        </tr>
                        <tr>
                            <td>User handle, context menu and tooltip</td>
                            <td>Host their matching definition templates under the viewport. Custom controls supply their roles, focusable actions and dismissal behavior.</td>
                            <td><a routerLink="/diagram" fragment="overlay-templates-usage" class="doc-link">Overlays</a></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>For a small canvas, import only the parts it uses and add them to the <i>imports</i> array of the component. <i>DiagramModule</i> is the convenient base import that bundles them all.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Everything lives in one entry point, so there are no optional sub-entries to add for palette, layout, notation or output. <a routerLink="/diagram" fragment="imports-entry-point" class="doc-link">Imports</a> explains what the entry
                exports and what its single module includes.
            </p>
        </app-docsectiontext>
    `
})
export class ArchitectureCompoundAnatomyDoc {
    code = {
        typescript: `import { DiagramRoot, DiagramViewport, DiagramNodeDef } from '@openng/optimus-ui/diagram';`
    };
}
