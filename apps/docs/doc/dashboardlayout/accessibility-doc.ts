import { AppCodeModule } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { Component } from '@angular/core';

@Component({
    selector: 'accessibility-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCodeModule],
    template: ` <div>
        <app-docsectiontext label="Accessibility">
            <h3>Screen Reader</h3>
            <p>
                The grid has the <i>group</i> role and is named by <i>aria-label</i>, or by <i>defaultLabel</i> (<i>Dashboard</i>) when there is none. Each panel is also a <i>group</i>, takes its <i>aria-label</i> from the panel header, is part of
                the tab order, and is announced as a <i>draggable panel</i> through <i>aria-roledescription</i> while it can be moved. A disabled panel leaves the tab order. The resize handles and the drop placeholder are hidden from assistive
                technology.
            </p>
            <p>
                The keyboard instructions in <i>helpText</i> are linked to the grid with <i>aria-describedby</i>. A polite live region reads <i>movedText</i> and <i>resizedText</i> after a move or a resize made with the keyboard. All three texts are
                inputs, so they can be translated.
            </p>
            <app-code [code]="code" [hideToggleCode]="true"></app-code>
            <h3>Keyboard Support</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Function</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>tab</i></td>
                            <td>Moves focus to the next panel, and to the focusable content inside a panel.</td>
                        </tr>
                        <tr>
                            <td><i>shift + tab</i></td>
                            <td>Moves focus to the previous panel.</td>
                        </tr>
                        <tr>
                            <td><i>alt + arrow keys</i></td>
                            <td>Moves the focused panel one cell up, down, left or right. Needs <i>allowDragging</i>, and does nothing in the one-column layout.</td>
                        </tr>
                        <tr>
                            <td><i>shift + arrow keys</i></td>
                            <td>Resizes the focused panel by one cell: up and down change its height, left and right change its width. Needs <i>allowResizing</i>.</td>
                        </tr>
                        <tr>
                            <td><i>escape</i></td>
                            <td>Cancels a drag or a resize made with the pointer and puts the panel back.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The arrow keys are ignored while focus is on a button, a link, a field or a label inside a panel, so they keep working there.</p>
        </app-docsectiontext>
    </div>`
})
export class AccessibilityDoc {
    code: Code = {
        html: `<p-dashboardlayout
    [(panels)]="panels"
    aria-label="Sales dashboard"
    helpText="Alt and the arrow keys move a panel. Shift and the arrow keys resize it."
    movedText="{title} moved to row {row}, column {col}"
    resizedText="{title} is now {sizeX} by {sizeY}"
/>`
    };
}
