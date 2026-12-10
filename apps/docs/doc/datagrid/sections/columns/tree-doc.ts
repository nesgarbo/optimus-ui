import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesColumnsColumnTreeDemo } from '../../demos/features-columns-column-tree-demo';

@Component({
    selector: 'dg-columns-tree-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesColumnsColumnTreeDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="tree-folding-columns">Folding columns</h3>
            <p>Stack group rows over each other and the header becomes a column tree. Add <i>collapsible</i> to a group cell and it gets a button that expands and collapses it.</p>
            <p>
                <i>groupShow</i> on a column says when it shows. A collapsed group shows its columns with <i>groupShow="closed"</i> and hides those with <i>"open"</i>; an expanded group does the reverse. <i>groupShow</i> needs
                <i>columnVisibilityPlugin()</i> in the grid's plugins.
            </p>
            <p>Press a group's button in the demo, or use the two buttons above the grid. Folding 2026 folds both halves into one Total column.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-column-tree-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>expanded</i> is a model, so <i>[(expanded)]</i> lets the application own the state. A group cell is expanded unless set otherwise.</p>
            <h3 id="tree-which-group-a-column-follows">Which group a column follows</h3>
            <p>A column follows the innermost collapsible group above it. A group cell takes <i>groupShow</i> as well, so a collapsed outer group can fold the groups within it.</p>
            <h3 id="tree-details">Details</h3>
            <ul>
                <li>A column without <i>groupShow</i> always shows.</li>
                <li>The button has <i>aria-expanded</i> and takes its name from the group. Enter on the group cell presses it.</li>
                <li>Columns the user hid or showed, from the column menu or with <i>setColumnsHidden</i>, stay as they set them.</li>
            </ul>
            <h3 id="tree-api">API</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Where</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>groupShow</i></td>
                            <td>Header cell, group cell</td>
                            <td><i>open</i> or <i>closed</i>; also a property of a column definition, so metadata works</td>
                        </tr>
                        <tr>
                            <td><i>collapsible</i></td>
                            <td>Group cell</td>
                            <td>Adds the button that expands and collapses the group</td>
                        </tr>
                        <tr>
                            <td><i>expanded</i></td>
                            <td>Group cell</td>
                            <td>A model: the state, <i>true</i> unless set; bind it with <i>[(expanded)]</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="tree-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/columns'" fragment="groups" class="doc-link">Column Groups</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="group-move" class="doc-link">Move and Resize Groups</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="metadata" class="doc-link">Columns from Metadata</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgColumnsTreeDoc {
    readonly code1: Code = {
        html: `<p-data-grid-thead-row>
    <p-data-grid-column-group-cell [colSpan]="3" [collapsible]="true" [(expanded)]="firstHalf">First half</p-data-grid-column-group-cell>
</p-data-grid-thead-row>
<p-data-grid-thead-row>
    <p-data-grid-thead-cell field="q1" groupShow="open" />
    <p-data-grid-thead-cell field="q2" groupShow="open" />
    <p-data-grid-thead-cell field="h1" groupShow="closed" />
</p-data-grid-thead-row>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { columnVisibilityPlugin, DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';

interface Sales {
    id: number;
    region: string;
    q1: number;
    q2: number;
    h1: number;
    q3: number;
    q4: number;
    h2: number;
    total: number;
}

const REGIONS = ['North', 'South', 'East', 'West', 'Central', 'Coast', 'Mountain', 'Islands'];

@Component({
    selector: 'data-grid-column-tree-demo',
    imports: [DataGridParts, ButtonDirective],
    standalone: true,
    template: \`
        <div class="flex items-center gap-3 mb-3">
            <button pButton type="button" severity="secondary" [outlined]="first()" [attr.aria-pressed]="!first()" (click)="first.set(!first())">Fold the first half</button>
            <button pButton type="button" severity="secondary" [outlined]="second()" [attr.aria-pressed]="!second()" (click)="second.set(!second())">Fold the second half</button>
        </div>
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Sales by quarter">
            <p-data-grid-table-container [style.height.px]="320">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-column-group-cell>Region</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="7" [collapsible]="true" [(expanded)]="year">2026</p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-column-group-cell aria-label="Region" />
                            <p-data-grid-column-group-cell [colSpan]="3" [collapsible]="true" [(expanded)]="first" groupShow="open">First half</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell [colSpan]="3" [collapsible]="true" [(expanded)]="second" groupShow="open">Second half</p-data-grid-column-group-cell>
                            <p-data-grid-column-group-cell>Year</p-data-grid-column-group-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="region" [flex]="2" [minWidth]="140">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            @for (column of quarters; track column.field) {
                                <p-data-grid-thead-cell [field]="column.field" dataType="number" [flex]="1" [minWidth]="90" [groupShow]="column.show">
                                    <p-data-grid-thead-title>{{ column.title }}</p-data-grid-thead-title>
                                </p-data-grid-thead-cell>
                            }
                            <p-data-grid-thead-cell field="total" dataType="number" [flex]="1" [minWidth]="110" groupShow="closed">
                                <p-data-grid-thead-title>Total</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="region" />
                            @for (column of quarters; track column.field) {
                                <p-data-grid-cell [field]="column.field" />
                            }
                            <p-data-grid-cell field="total" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ColumnTreeDemo {
    readonly plugins = [columnVisibilityPlugin()];
    readonly year = signal(true);
    readonly first = signal(true);
    readonly second = signal(true);
    readonly quarters = [
        { field: 'q1' as const, title: 'Q1', show: 'open' as const },
        { field: 'q2' as const, title: 'Q2', show: 'open' as const },
        { field: 'h1' as const, title: 'H1', show: 'closed' as const },
        { field: 'q3' as const, title: 'Q3', show: 'open' as const },
        { field: 'q4' as const, title: 'Q4', show: 'open' as const },
        { field: 'h2' as const, title: 'H2', show: 'closed' as const }
    ];
    readonly rows: Sales[] = REGIONS.map((region, i) => {
        const [q1, q2, q3, q4] = [0, 1, 2, 3].map((quarter) => 120 + ((i * 37 + quarter * 53) % 90));

        return { id: i + 1, region, q1, q2, h1: q1 + q2, q3, q4, h2: q3 + q4, total: q1 + q2 + q3 + q4 };
    });
}`
    };
}
