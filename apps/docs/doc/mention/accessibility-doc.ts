import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { Component } from '@angular/core';

@Component({
    selector: 'accessibility-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <h3>Screen Reader</h3>
            <p>
                Mention does not draw a field of its own, so the text field keeps its own label. While the component is attached to the field it sets <i>aria-autocomplete="list"</i>, <i>aria-haspopup="listbox"</i>, <i>aria-controls</i> and
                <i>aria-expanded</i> on it, and <i>aria-activedescendant</i> while a row is highlighted, so the focus stays in the field and a screen reader announces the highlighted row. The list is a <i>listbox</i> and each item an
                <i>option</i> with <i>aria-selected</i>, plus <i>aria-disabled</i> for a disabled item. The name of the list is the <i>aria-label</i> prop, if not present the <i>suggestionsLabel</i> prop is used, <i>Suggestions</i> by default.
            </p>
        </app-docsectiontext>

        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true" [hideCodeSandbox]="true"></app-code>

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
                        <td><i>trigger character</i></td>
                        <td>Typed into the field, opens the list. <i>&#64;</i> by default, see <i>mentionChar</i>.</td>
                    </tr>
                    <tr>
                        <td><i>down arrow</i></td>
                        <td>Moves the highlight to the next enabled item, and to the first one after the last.</td>
                    </tr>
                    <tr>
                        <td><i>up arrow</i></td>
                        <td>Moves the highlight to the previous enabled item, and to the last one before the first.</td>
                    </tr>
                    <tr>
                        <td><i>enter</i></td>
                        <td>Picks the highlighted item and closes the list.</td>
                    </tr>
                    <tr>
                        <td><i>tab</i></td>
                        <td>Picks the highlighted item and closes the list, while the list is open.</td>
                    </tr>
                    <tr>
                        <td><i>escape</i></td>
                        <td>Closes the list.</td>
                    </tr>
                </tbody>
            </table>
        </div>
    `
})
export class AccessibilityDoc {
    code: Code = {
        html: `<label for="comment">Comment</label>
<p-mention [dataSource]="people" aria-label="People">
    <textarea pTextarea id="comment" rows="4"></textarea>
</p-mention>`
    };
}
