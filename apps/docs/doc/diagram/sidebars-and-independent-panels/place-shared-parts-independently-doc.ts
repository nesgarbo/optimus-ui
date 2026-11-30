import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-sidebars-and-independent-panels-place-shared-parts-independently-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The shell is optional. Use these compositions for different jobs:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Job</th>
                            <th>Part / surrounding authority</th>
                            <th>Working example</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Choose a page or insertion layer</td>
                            <td><i>DiagramPagesUI</i>, <i>DiagramLayersUI</i> under one <i>DiagramWorkspaceHost</i> or <i>DiagramWorkspaceUI</i> context</td>
                            <td>Pages and layers</td>
                        </tr>
                        <tr>
                            <td>Find saved records without mounting their content</td>
                            <td><i>DiagramExplorerUI</i> under a root, with the actual viewport as <i>canvas</i></td>
                            <td>Graph explorer</td>
                        </tr>
                        <tr>
                            <td>Preview the visible scene and change zoom</td>
                            <td><i>DiagramOverviewUI</i> under a root</td>
                            <td>Without a shell</td>
                        </tr>
                        <tr>
                            <td>Insert reusable content</td>
                            <td><i>DiagramPaletteUI</i> with collection, symbol registry and viewport target</td>
                            <td>Palette</td>
                        </tr>
                        <tr>
                            <td>Edit only the chosen properties</td>
                            <td>Label/Transform/Arrange/Connector sections using the root's selection inspector model</td>
                            <td>Inspector</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Keep each part within its required context. Moving Pages outside WorkspaceUI without supplying a WorkspaceHost loses its authority. Moving a toolbar or inspector outside the root loses the shared Diagram context.</p>
            <p>The shell uses logical start/end placement and responsive panel sizing. A hidden sidebar retains subscriptions until actual destruction; hiding a panel is not a store-disposal policy. See Editor composition and Locale and RTL.</p>
        </app-docsectiontext>
    `
})
export class SidebarsAndIndependentPanelsPlaceSharedPartsIndependentlyDoc {}
