import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-imports-module-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p><i>DiagramModule</i> exports the base rendering and authoring surface:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Group</th>
                            <th>Parts</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Rendering</td>
                            <td><i>DiagramRoot</i>, <i>DiagramViewport</i>, <i>DiagramNode</i>, <i>DiagramConnector</i>, <i>DiagramLabel</i></td>
                        </tr>
                        <tr>
                            <td>Content</td>
                            <td><i>DiagramNodeDef</i>, <i>DiagramNodeComponentDef</i>, <i>DiagramNodePortsDef</i>, <i>DiagramDiagnosticsDef</i>, <i>DiagramField</i>, <i>DiagramPort</i></td>
                        </tr>
                        <tr>
                            <td>Commands and inspector</td>
                            <td><i>DiagramCommandButton</i>, <i>DiagramInspector</i>, <i>DiagramInspectorDef</i></td>
                        </tr>
                        <tr>
                            <td>Overlays</td>
                            <td><i>DiagramUserHandle</i>, <i>DiagramUserHandleDef</i>, <i>DiagramContextMenu</i>, <i>DiagramContextMenuDef</i>, <i>DiagramTooltip</i>, <i>DiagramTooltipDef</i>, <i>DiagramTooltipTrigger</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                It does not include <i>DiagramLayout</i> (the layout directive), the notation roots, the swimlane tools, the pipe <i>DiagramIdentity</i> or the editor parts. Import those by name from the same entry. <i>DiagramUIModule</i> bundles the
                base editor parts: see <a routerLink="/diagram" fragment="copied-ui-parts-usage" class="doc-link">UI Parts</a>.
            </p>
            <p>Avoid private source paths and the <i>ɵ</i> declarations of Angular in application code. The <a routerLink="/diagram" fragment="api-api" class="doc-link">API</a> tab lists the documented classes with their bindings.</p>
        </app-docsectiontext>
    `
})
export class ImportsModuleDoc {}
