import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesSortingSortOptionsDemo } from '../../demos/features-sorting-sort-options-demo';

@Component({
    selector: 'dg-sorting-null-order-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesSortingSortOptionsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="null-order-empty-values-and-language-rules">Empty values and language rules</h3>
            <p>Two inputs of the root decide the order of rows that are not plain numbers: where rows with no value go, and how letters rank. Change Rows without a rating and Sort texts as in the demo.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-sort-options-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="null-order-where-empty-values-go">Where empty values go</h3>
            <p><i>nullOrder</i> places the rows whose value is <i>null</i>, <i>undefined</i> or an empty string.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th><i>nullOrder</i></th>
                            <th>Ascending</th>
                            <th>Descending</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>last</i> (default)</td>
                            <td>Empty rows last</td>
                            <td>Empty rows last</td>
                        </tr>
                        <tr>
                            <td><i>first</i></td>
                            <td>Empty rows first</td>
                            <td>Empty rows last</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Use <i>first</i> where the empty rows are the ones to find, such as tasks without a due date.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="null-order-collation">Collation</h3>
            <p>
                Text is ordered by the <i>locale</i> of the root, or, without it, the one from <i>provideDataGridDefaults</i> if set, and the browser's locale otherwise. The same tag formats numbers and dates; see
                <a [routerLink]="'/datagrid/internationalization'" fragment="locale" class="doc-link">Locale</a>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>In <i>sv</i>, Å, Ä and Ö come after Z, while in <i>de</i> Ä sits next to A.</p>
            <h3 id="null-order-a-sort-button-outside-the-header">A sort button outside the header</h3>
            <p>
                A <i>p-data-grid-sort</i> with a <i>field</i> works anywhere inside the root, like the Sort by rating from here button in the demo. See <a [routerLink]="'/datagrid/sorting'" fragment="controlled" class="doc-link">Controlled sort</a>.
            </p>
            <h3 id="null-order-details">Details</h3>
            <ul>
                <li>A <a [routerLink]="'/datagrid/sorting'" fragment="comparator" class="doc-link">custom comparator</a> never gets empty values, so <i>nullOrder</i> applies to those columns too.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgSortingNullOrderDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Reviews" nullOrder="first"> </p-data-grid-root>` };
    readonly code2: Code = { html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Kunden" locale="sv"> </p-data-grid-root>` };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, DataGridSortIconsUI } from '@openng/optimus-ui/datagrid';
import { Select } from '@openng/optimus-ui/select';
import { createProducts } from '../data/products';

@Component({
    selector: 'data-grid-sort-options-demo',
    imports: [DataGridSortIconsUI, DataGridParts, FormsModule, Select],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with null ratings" [nullOrder]="nullOrder()" [locale]="locale()" [removableSort]="true">
            <p-data-grid-toolbar ariaLabel="Sort options">
                <label class="flex flex-wrap items-center gap-2">
                    Rows without a rating
                    <p-select appendTo="body" ariaLabel="Rows without a rating" [options]="nullSortOptions" optionLabel="label" optionValue="value" [ngModel]="nullOrder()" (ngModelChange)="nullOrder.set($event)" />
                </label>
                <label class="flex flex-wrap items-center gap-2">
                    Sort texts as
                    <p-select appendTo="body" ariaLabel="Sort texts as" [options]="localeOptions" optionLabel="label" optionValue="value" [ngModel]="locale()" (ngModelChange)="locale.set($event)" />
                </label>
                <p-data-grid-sort field="rating">
                    Sort by rating from here
                    <p-data-grid-sort-icons-ui />
                </p-data-grid-sort>
            </p-data-grid-toolbar>
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="220">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="rating" dataType="number" [flex]="1" [minWidth]="160" [valueFormatter]="rate">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Rating</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody />
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SortOptionsDemo {
    readonly rows = createProducts(500).map((product, i) => ({ id: product.id, name: i % 7 === 0 ? \`Åke \${product.name}\` : product.name, rating: i % 4 === 0 ? null : product.rating }));
    readonly nullOrder = signal<'first' | 'last'>('last');
    readonly locale = signal('en');
    readonly nullSortOptions = [
        { label: 'Last', value: 'last' },
        { label: 'First when ascending', value: 'first' }
    ];
    readonly localeOptions = [
        { label: 'English', value: 'en' },
        { label: 'Swedish', value: 'sv' }
    ];
    readonly rate = (value: unknown) => (value === null ? 'No rating' : (value as number).toFixed(1));
}`
    };
}
