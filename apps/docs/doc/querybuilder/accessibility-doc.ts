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
                QueryBuilder is made of Optimus UI controls, so each part follows the screen reader behavior of its control. Every group has <i>role="group"</i>, and every condition is a <i>group</i> named after its field, such as <i>Field Age</i>.
                The field, operator and value editors, the AND / OR switch and the delete buttons all carry an accessible name. The names come from the <i>messages</i> prop, which also translates the visible text, so replace them together. The root
                gets <i>aria-disabled</i> when the control is disabled and <i>aria-invalid</i> when its form field is invalid. With <i>allowValidation</i>, the explanation of a condition that cannot be evaluated is shown as an <i>alert</i>.
            </p>
        </app-docsectiontext>

        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true" [hideCodeSandbox]="true"></app-code>

        <h3>Keyboard Support</h3>
        <p>QueryBuilder adds no key handling of its own. Each control inside it works as documented for that control.</p>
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
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">tab</i>
                                <i>shift + tab</i>
                            </span>
                        </td>
                        <td>Moves focus to the next and the previous control, in reading order: the group header first, then each condition.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">enter</i>
                                <i>space</i>
                            </span>
                        </td>
                        <td>Activates the focused button, such as Add condition, Add group and Delete, and toggles the NOT button.</td>
                    </tr>
                    <tr>
                        <td><i>arrow keys</i></td>
                        <td>Change the selection of the AND / OR switch, and drive the open list of a field, operator or value editor.</td>
                    </tr>
                </tbody>
            </table>
        </div>
    `
})
export class AccessibilityDoc {
    code: Code = {
        html: `<p-querybuilder
    [columns]="columns"
    [(value)]="value"
    [allowValidation]="true"
    [messages]="{ addRule: 'Add a condition', deleteRule: 'Remove this condition', field: 'Column' }"
/>`
    };
}
