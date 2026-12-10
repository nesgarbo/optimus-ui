import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DataGridGroupLabelUI, DataGridParts, type DataGridRoot, groupPlugin, paginationPlugin, searchPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';

interface Item {
    id: number;
    k: string;
    name: string;
}

@Component({
    selector: 'data-grid-find-paging-groups-demo',
    imports: [DataGridParts, DataGridGroupLabelUI, ButtonDirective, InputText],
    standalone: true,
    template: `
        <div class="flex flex-wrap items-center gap-3 mb-2" role="search" aria-label="Find in the paged rows">
            <input pInputText #pagedFind type="search" placeholder="Find" aria-label="Find" (input)="run(paged, pagedFind.value)" (keydown.enter)="step(paged, $event)" />
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="paged.searchNext()" [disabled]="!paged.searchState().count">Next</button>
            <span aria-live="polite">{{ counter(paged) }}</span>
            <span>Page {{ page() + 1 }} of 4</span>
        </div>
        <p-data-grid-root #paged="pDataGrid" [data]="rows" dataKey="id" [plugins]="pagedPlugins" ariaLabel="Paged rows to search" [paginator]="true" [(page)]="page" [rows]="3">
            <p-data-grid-table-container [style.height.px]="200">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="k" [width]="80">
                                <p-data-grid-thead-title>Group</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="k" />
                            <p-data-grid-cell field="name" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
        <div class="h-6"></div>
        <div class="flex flex-wrap items-center gap-3 mb-2" role="search" aria-label="Find in the grouped rows">
            <input pInputText #groupedFind type="search" placeholder="Find" aria-label="Find" (input)="run(grouped, groupedFind.value)" (keydown.enter)="step(grouped, $event)" />
            <button pButton type="button" severity="secondary" [outlined]="true" (click)="grouped.searchNext()" [disabled]="!grouped.searchState().count">Next</button>
            <span aria-live="polite">{{ counter(grouped) }}</span>
            <span>{{ open().length }} of 2 groups open</span>
        </div>
        <p-data-grid-root #grouped="pDataGrid" [data]="rows" dataKey="id" [plugins]="groupedPlugins" ariaLabel="Grouped rows to search" [groupRowsBy]="['k']" [(expandedGroups)]="open">
            <p-data-grid-table-container [style.height.px]="280">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="k" [width]="120">
                                <p-data-grid-thead-title>Group</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="1" [minWidth]="140">
                                <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="k" />
                            <p-data-grid-cell field="name" />
                        </p-data-grid-row>
                        <ng-template pDataGridGroupRowDef>
                            <p-data-grid-group-row>
                                <p-data-grid-group-label-ui />
                            </p-data-grid-group-row>
                        </ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesFilteringFindPagingGroupsDemo {
    readonly pagedPlugins = [paginationPlugin(), searchPlugin()];
    readonly groupedPlugins = [groupPlugin(), searchPlugin()];
    readonly rows = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, k: i % 2 === 0 ? 'A' : 'B', name: i % 3 === 0 ? `needle ${i}` : `hay ${i}` }));
    readonly page = signal(0);
    readonly open = signal<readonly string[]>([]);

    run(grid: DataGridRoot<Item>, text: string): void {
        if (text) grid.search(text);
        else grid.clearSearch();
    }

    step(grid: DataGridRoot<Item>, event: Event): void {
        if (event instanceof KeyboardEvent && event.shiftKey) grid.searchPrevious();
        else grid.searchNext();
    }

    counter(grid: DataGridRoot<Item>): string {
        const { count, index } = grid.searchState();

        return count === 0 ? 'No matches' : index < 0 ? `${count} ${count === 1 ? 'match' : 'matches'}` : `${index + 1} of ${count}`;
    }
}
