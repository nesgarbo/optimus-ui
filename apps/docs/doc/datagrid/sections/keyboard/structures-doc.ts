import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesKeyboardStructureKeysDemo } from '../../demos/features-keyboard-structure-keys-demo';

@Component({
    selector: 'dg-keyboard-structures-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesKeyboardStructureKeysDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Rows that open (a group, a tree node, a detail panel) add keys to the basic movement, and a right to left page flips the horizontal arrows.</p>
            <h3 id="structures-groups-trees-and-detail-rows">Groups, trees and detail rows</h3>
            <p>
                In a <a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">grouped</a> grid or a <a [routerLink]="'/datagrid/tree'" fragment="overview" class="doc-link">tree</a> the first cell of a row also opens and closes it.
                Press the right arrow on EMEA, then on United Kingdom, then the left arrow on London.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-structure-keys-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The arrow that points into the content opens a closed row. The one that points out closes an open row or, on a closed row, goes to its parent.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Key</th>
                            <th>On</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Right arrow</td>
                            <td>First cell, closed row</td>
                            <td>Open the row (the left arrow in a right to left grid)</td>
                        </tr>
                        <tr>
                            <td>Left arrow</td>
                            <td>First cell, open row</td>
                            <td>Close the row</td>
                        </tr>
                        <tr>
                            <td>Left arrow</td>
                            <td>First cell, other row</td>
                            <td>Go to the parent row, when it has one</td>
                        </tr>
                        <tr>
                            <td><i>Alt</i> with Right or Left</td>
                            <td>Any cell</td>
                            <td>Open or close the row</td>
                        </tr>
                        <tr>
                            <td><i>Enter</i></td>
                            <td>Group row</td>
                            <td>Open or close the group</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p><a [routerLink]="'/datagrid/row-detail'" fragment="overview" class="doc-link">Detail panels</a> have no first cell, so <i>Alt</i> with an arrow is the only way to open them.</p>
            <h3 id="structures-rows-out-of-view">Rows out of view</h3>
            <p>When the active row scrolls out of view, focus moves to the grid's scroll container and returns to the cell when the row is back. <i>Ctrl</i> or <i>Cmd</i> with <i>End</i> reaches the exact last row at any size.</p>
            <h3 id="structures-right-to-left">Right to left</h3>
            <p>
                In a <i>dir="rtl"</i> grid the arrows follow the screen: the left arrow goes to the next column, which is on the left. <i>Home</i> and <i>End</i> stay logical, so <i>Home</i> is the first column, at the right edge. Range selection,
                group header rows, the resizer, column reorder and the tree keys follow the screen too. See <a [routerLink]="'/datagrid/internationalization'" fragment="rtl" class="doc-link">Right to left</a>.
            </p>
            <h3 id="structures-details">Details</h3>
            <ul>
                <li>On an open row the arrow that points into the content does nothing; the down arrow enters the children.</li>
                <li>On a group row, <i>Space</i> also opens and closes the group while rows cannot be selected.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgKeyboardStructuresDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DataGridParts, DataGridRowToggleIconsUI, type DataGridTreeNode, treePlugin } from '@openng/optimus-ui/datagrid';

interface Region {
    name: string;
    owner: string;
    accounts: number;
}

const nodes: DataGridTreeNode<Region>[] = [
    {
        key: 'emea',
        data: { name: 'EMEA', owner: 'Dana Whitfield', accounts: 42 },
        children: [
            {
                key: 'emea-uk',
                data: { name: 'United Kingdom', owner: 'Omar Haddad', accounts: 18 },
                children: [
                    { key: 'emea-uk-london', data: { name: 'London', owner: 'Priya Nair', accounts: 11 } },
                    { key: 'emea-uk-leeds', data: { name: 'Leeds', owner: 'Tom Becker', accounts: 7 } }
                ]
            },
            { key: 'emea-de', data: { name: 'Germany', owner: 'Lena Fischer', accounts: 24 }, children: [{ key: 'emea-de-berlin', data: { name: 'Berlin', owner: 'Jonas Weber', accounts: 24 } }] }
        ]
    },
    {
        key: 'amer',
        data: { name: 'Americas', owner: 'Carlos Mendes', accounts: 57 },
        children: [
            { key: 'amer-us', data: { name: 'United States', owner: 'Grace Lin', accounts: 39 } },
            { key: 'amer-br', data: { name: 'Brazil', owner: 'Rafael Costa', accounts: 18 } }
        ]
    },
    { key: 'apac', data: { name: 'Asia Pacific', owner: 'Mei Tanaka', accounts: 31 } }
];

@Component({
    selector: 'data-grid-structure-keys-demo',
    imports: [DataGridRowToggleIconsUI, DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root [data]="tree" dataKey="key" [plugins]="plugins" ariaLabel="Sales regions as a tree, operated with the keyboard" [treeMode]="true">
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="220">
                                <p-data-grid-thead-title>Region</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="owner" [flex]="1" [minWidth]="160">
                                <p-data-grid-thead-title>Owner</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="accounts" dataType="number" [width]="120">
                                <p-data-grid-thead-title>Accounts</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item; tree: tree">
                            <p-data-grid-cell field="name">
                                <div class="flex items-center gap-2">
                                    <p-data-grid-row-toggle>
                                        <p-data-grid-row-toggle-icons-ui />
                                    </p-data-grid-row-toggle>
                                    {{ item.name }}
                                </div>
                            </p-data-grid-cell>
                            <p-data-grid-cell field="owner" />
                            <p-data-grid-cell field="accounts" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class StructureKeysDemo {
    readonly plugins = [treePlugin({ childrenKey: 'children' })];
    readonly tree = nodes;
}`
    };
}
