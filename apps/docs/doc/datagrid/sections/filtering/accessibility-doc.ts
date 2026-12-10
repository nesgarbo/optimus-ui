import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-filtering-accessibility-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="accessibility-what-is-built-in">What is built in</h3>
            <ul>
                <li><strong>Row count.</strong> After a filter changes, the root's live region announces the rows that remain: "1,204 rows", "1 row" or "No rows". It works with any custom control.</li>
                <li>
                    <strong>Empty state.</strong> The <i>p-data-grid-empty-tbody</i> row is a grid cell, so a screen reader reads it as part of the grid. See <a [routerLink]="'/datagrid/filtering'" fragment="empty" class="doc-link">Empty state</a>.
                </li>
                <li>
                    <strong>Filter menu.</strong> The button of <i>p-data-grid-filter-menu-ui</i> is named after the column, "Filter Balance", and "Filter Balance, filtered" when a filter is applied. It has <i>aria-haspopup="dialog"</i> and
                    <i>aria-expanded</i>. Each rule's controls are named with the rule number: "Rule 2 match mode", "Rule 2 value", "Remove rule 2".
                </li>
                <li>
                    <strong>Set filter.</strong> The list is a <i>listbox</i> with <i>aria-multiselectable</i>; its options carry <i>aria-selected</i>, <i>aria-setsize</i> and <i>aria-posinset</i>. Keys are listed on
                    <a [routerLink]="'/datagrid/filtering'" fragment="set-filter" class="doc-link">Set filter</a>.
                </li>
                <li>
                    <strong>Filter builder.</strong> Controls are named by their place in the tree, "Condition 2.1 value". Drag handles also open a menu with the same moves for the keyboard. See
                    <a [routerLink]="'/datagrid/filtering'" fragment="query" class="doc-link">Filter query and builder</a>.
                </li>
            </ul>
            <h3 id="accessibility-custom-controls">Custom controls</h3>
            <p>
                The grid names nothing in a template for <i>p-data-grid-filter</i>. Give every field an accessible name that says its column, and let Escape clear it by calling <i>clear()</i>, as
                <a [routerLink]="'/datagrid/filtering'" fragment="filter-row" class="doc-link">Filter row</a> does.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="accessibility-translating-the-texts">Translating the texts</h3>
            <p>The announcement texts come from the <i>localeText</i> input of the root:</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>Default</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>rowCount</i></td>
                            <td><i>&#123;count&#125; rows</i></td>
                        </tr>
                        <tr>
                            <td><i>rowCountOne</i></td>
                            <td><i>1 row</i></td>
                        </tr>
                        <tr>
                            <td><i>rowCountNone</i></td>
                            <td><i>No rows</i></td>
                        </tr>
                        <tr>
                            <td><i>empty</i></td>
                            <td><i>No rows to show</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The texts of the filter parts, which the UI parts read from <i>localeText</i> as well, are listed on <a [routerLink]="'/datagrid/internationalization'" fragment="locale-text" class="doc-link">Texts and translations</a>. A text that
                counts, such as <i>rowCount</i>, can hold a text per plural form of the language.
            </p>
            <h3 id="accessibility-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/internationalization'" fragment="locale-text" class="doc-link">Texts and translations</a></li>
                <li><a [routerLink]="'/datagrid/filtering'" fragment="empty" class="doc-link">Empty state</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgFilteringAccessibilityDoc {
    readonly code1: Code = { html: `<input type="search" [attr.aria-label]="'Filter ' + column.title" [value]="value ?? ''" (input)="set($any($event.target).value)" />` };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Produkte" [localeText]="{ rowCountNone: 'Keine Zeilen', rowCountOne: '1 Zeile', rowCount: '{count} Zeilen' }"> </p-data-grid-root>` };
}
