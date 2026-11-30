import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-toolbar-and-actions-choose-action-surfaces-deliberately-doc',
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
                            <th>Inputs / default set</th>
                            <th>Placement</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DiagramCommandGroupUI</i></td>
                            <td><i>label='Diagram commands'</i>, <i>commandIds=['undo','redo','fit']</i></td>
                            <td>Your toolbar or independent root child</td>
                        </tr>
                        <tr>
                            <td><i>DiagramSelectionActionsUI</i></td>
                            <td><i>commandIds=['duplicate']</i></td>
                            <td>Inside the viewport's transformed overlay surface</td>
                        </tr>
                        <tr>
                            <td><i>DiagramContextActionsUI</i></td>
                            <td><i>label='Diagram quick actions'</i>, default duplicate/delete/front/back/copy/cut/paste/undo/redo/fit</td>
                            <td>Inside viewport; runtime menu uses the browser top layer</td>
                        </tr>
                        <tr>
                            <td><i>DiagramQuickActionsUI</i></td>
                            <td><i>selectionCommandIds</i>, <i>menuCommandIds</i>, <i>menuLabel</i></td>
                            <td>Convenience composition of those two independent parts</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Context menus keep unavailable items with a reason. The runtime guards execution; a custom menu must preserve its menu roles, roving focus and close action. Selection handles use the selected node's scene geometry, clip and current
                zoom.
            </p>
            <p>
                Application commands belong in root <i>commands</i> or the public registry. Use the existing custom command example to register an action with label, availability and execution, and clean up the owned registration. Reusing an ID on
                several surfaces does not duplicate its engine. Command IDs are stable application identities; display wording can change.
            </p>
            <p>
                See Overlays for replacement templates and Commands for shortcuts, results and permission/history semantics. Clipboard operations also need the corresponding browser permission or event path; a menu entry does not grant clipboard
                access.
            </p>
        </app-docsectiontext>
    `
})
export class ToolbarAndActionsChooseActionSurfacesDeliberatelyDoc {}
