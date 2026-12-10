import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DATA_GRID_GROUP_PANEL_CONTEXT, DataGridParts, DataGridRowToggleIconsUI, groupPlugin } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'app-group-levels',
    imports: [],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-2 p-2">
            <span class="text-muted-color">Grouped by</span>
            @for (level of panel.levels(); track level.field) {
                <span class="inline-flex items-center gap-1 pl-3 pr-1 border border-surface rounded-full">
                    {{ level.title }}
                    <button type="button" class="cursor-pointer" [attr.aria-label]="panel.name('groupRemove', level.title)" [disabled]="panel.disabled()" (click)="panel.remove(level.field)"><i class="pi pi-times" aria-hidden="true"></i></button>
                </span>
            } @empty {
                <span class="text-muted-color">nothing yet</span>
            }
            @for (choice of panel.choices(); track choice.field) {
                <button type="button" class="px-3 border border-surface rounded-full cursor-pointer" [disabled]="panel.disabled()" (click)="panel.add(choice.field)">Group by {{ choice.title }}</button>
            }
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
class GroupLevels {
    readonly panel = inject(DATA_GRID_GROUP_PANEL_CONTEXT);
}

@Component({
    selector: 'data-grid-custom-group-panel-demo',
    imports: [DataGridParts, DataGridRowToggleIconsUI, GroupLevels],
    standalone: true,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Products with a group panel built from its context" [(groupRowsBy)]="by">
            <p-data-grid-group-panel>
                <app-group-levels />
            </p-data-grid-group-panel>
            <p-data-grid-table-container [style.height.px]="340">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [flex]="1" [minWidth]="120"><p-data-grid-thead-title>Status</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of rows">
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="status" />
                            <p-data-grid-cell field="name" />
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef let-group="group" let-count="count">
                            <p-data-grid-group-row>
                                <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                {{ group.value }} ({{ count }})
                            </p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesCustomPartsCustomGroupPanelDemo {
    readonly plugins = [groupPlugin({ defaultExpandedDepth: 1 })];
    readonly rows: Product[] = createProducts(200);
    readonly by = signal<readonly string[]>(['category']);
}
