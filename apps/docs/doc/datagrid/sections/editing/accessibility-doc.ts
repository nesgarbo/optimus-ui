import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-editing-accessibility-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Editing is announced and labelled without application code. This page lists what the grid adds, as a guide to what to test and which texts to translate.</p>
            <h3 id="accessibility-accessibility">Accessibility</h3>
            <ul>
                <li>Editable cells have <i>aria-readonly="false"</i>. A cell locked by <i>cellEditable</i> has <i>aria-readonly="true"</i>.</li>
                <li>The open field is named by its column title. When it is invalid it has <i>aria-invalid="true"</i> and <i>aria-describedby</i> pointing at the message.</li>
                <li>A commit is announced once in the polite live region ("Edited Price, row 12"; a row save says "Saved row 12"). Paste, fill, revert, undo, redo and row insert or remove are announced too. Cancelling says nothing.</li>
                <li>A refused value is announced once in a separate assertive region.</li>
                <li>
                    The keys are those of the <a [routerLink]="'/datagrid/keyboard'" fragment="keys" class="doc-link">grid pattern</a>: <i>Enter</i> or <i>F2</i> opens a cell, <i>Enter</i>, <i>Tab</i> and <i>Escape</i> close it, and the focus returns
                    to the cell.
                </li>
                <li>A custom editor names itself: give the control an <i>ariaLabel</i>, as the demos do.</li>
            </ul>
            <p>
                The texts come from <i>localeText</i>: <i>cellEdited</i>, <i>rowSaved</i>, <i>rowInserted</i>, <i>rowsRemoved</i>, <i>cellsPasted</i>, <i>cellsFilled</i>, <i>cellsRefused</i>, <i>cellsReverted</i>, <i>undone</i>, <i>redone</i>,
                <i>editRow</i>, <i>saveRow</i>, <i>cancelRowEdit</i>, <i>validating</i>, <i>invalidNumber</i>, <i>invalidDate</i> and <i>invalidBoolean</i>. Set them for the users' language; see
                <a [routerLink]="'/datagrid/internationalization'" fragment="locale-text" class="doc-link">Texts and translations</a>.
            </p>
        </app-docsectiontext>
    `
})
export class DgEditingAccessibilityDoc {}
