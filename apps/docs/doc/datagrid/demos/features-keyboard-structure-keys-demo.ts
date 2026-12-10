import { ChangeDetectionStrategy, Component } from '@angular/core';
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
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesKeyboardStructureKeysDemo {
    readonly plugins = [treePlugin({ childrenKey: 'children' })];
    readonly tree = nodes;
}
