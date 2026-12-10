import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-sorting-accessibility-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="accessibility-what-is-built-in">What is built in</h3>
            <p>A sortable column header follows the ARIA grid pattern. Add the sort part and the rest comes with it.</p>
            <ul>
                <li>
                    <strong>Keyboard.</strong> Press Enter or Space on a focused header cell to sort. Add Shift, Ctrl or Cmd to add the column to a multi sort. See <a [routerLink]="'/datagrid/keyboard'" fragment="keys" class="doc-link">Keyboard</a>.
                </li>
                <li><strong>State.</strong> The header cell has <i>aria-sort</i>: <i>ascending</i> or <i>descending</i> on the sorted column, <i>none</i> on the other sortable ones. <i>[sortable]="false"</i> removes it.</li>
                <li><strong>Priority.</strong> In a multi sort the button has <i>aria-description</i> set to "Sort priority 2".</li>
                <li><strong>Announcements.</strong> Each change the user makes is announced once, for example "Sorted by Price, descending" or "Sorting removed from Price".</li>
                <li><strong>Indicators.</strong> Icons and chips are <i>aria-hidden</i>, because <i>aria-sort</i> already carries the state.</li>
            </ul>
            <p>A sort set through the model, with <i>[(sort)]</i>, is not announced. <i>sortColumn</i> is, as a click is.</p>
            <h3 id="accessibility-translating-the-announcements">Translating the announcements</h3>
            <p>The texts come from the <i>localeText</i> input of the root.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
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
                            <td><i>sortedAscending</i></td>
                            <td><i>Sorted by &#123;field&#125;, ascending</i></td>
                        </tr>
                        <tr>
                            <td><i>sortedDescending</i></td>
                            <td><i>Sorted by &#123;field&#125;, descending</i></td>
                        </tr>
                        <tr>
                            <td><i>sortRemoved</i></td>
                            <td><i>Sorting removed from &#123;field&#125;</i></td>
                        </tr>
                        <tr>
                            <td><i>sortJoin</i></td>
                            <td><i>, then </i></td>
                        </tr>
                        <tr>
                            <td><i>sortPriority</i></td>
                            <td><i>Sort priority &#123;position&#125;</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                <i>&#123;field&#125;</i> is the header's <i>aria-label</i>, else its title text, else the field name. <i>sortJoin</i> goes between the messages of a multi sort. All labels are on
                <a [routerLink]="'/datagrid/internationalization'" fragment="locale-text" class="doc-link">Texts and translations</a>.
            </p>
            <h3 id="accessibility-custom-sort-button">Custom sort button</h3>
            <p>
                A custom sort button keeps the state and the announcement. Its text is its accessible name, so use the column title, for example "Price". Outside a header cell there is no <i>aria-sort</i>, so give the button text that makes sense
                alone.
            </p>
            <h3 id="accessibility-details">Details</h3>
            <ul>
                <li>The sort button has <i>tabindex="-1"</i>, so it adds no tab stop.</li>
                <li>A header without a sort part has no <i>aria-sort</i> unless <i>sortable</i> is <i>true</i>.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSortingAccessibilityDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Produkte" [localeText]="{ sortedAscending: 'Sortiert nach {field}, aufsteigend' }"> </p-data-grid-root>` };
}
