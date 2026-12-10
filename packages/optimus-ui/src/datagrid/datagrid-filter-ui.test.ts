import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { columnReorderPlugin, filterPlugin } from './core';
import { DataGridFilterBuilderDirective } from './datagrid-filter-builder';
import { DataGridRoot } from './datagrid-root';
import { DataGridToolPanelDirective, type DataGridToolPanelName } from './datagrid-tool-panel';
import { DataGridModule, DataGridUIModule } from './datagrid.module';

// What this protects: the filter menu (conditions staged until Apply, AND / OR, Clear), the tool panel (rail, column list, filter list, moves, the
// `data-tool-panel` attribute of the root) and the filter builder (tree of groups and conditions, moves, the query it writes), as the original draws them.

interface Row {
    id: number;
    name: string;
    balance: number;
    status: string;
}

const ROWS: Row[] = [
    { id: 1, name: 'Ada', balance: 100, status: 'new' },
    { id: 2, name: 'Bram', balance: 250, status: 'won' },
    { id: 3, name: 'Cleo', balance: 400, status: 'new' },
    { id: 4, name: 'Dario', balance: 900, status: 'lost' }
];

@Component({
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DataGridModule, DataGridUIModule],
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Customers" [plugins]="plugins" [(filterQuery)]="query">
            <p-data-grid-table-container [style.height.px]="240" [style.width.px]="600">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [width]="140"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="balance" dataType="number" [width]="120">
                                <p-data-grid-thead-title>Balance</p-data-grid-thead-title>
                                <p-data-grid-filter-menu-ui />
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="status" [width]="120"><p-data-grid-thead-title>Status</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="balance" />
                            <p-data-grid-cell field="status" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
            <p-data-grid-tool-panel-ui [(open)]="panel" />
            <p-data-grid-filter-builder-ui [fields]="['name', 'balance', 'status']" [maxDepth]="2" />
        </p-data-grid-root>
    `
})
class Host {
    readonly grid = viewChild.required(DataGridRoot);
    readonly rows = ROWS;
    readonly plugins = [filterPlugin(), columnReorderPlugin()];
    readonly query = signal<unknown>(null);
    readonly panel = signal<DataGridToolPanelName | null>('columns');
}

describe('DataGrid filter menu, tool panel and filter builder', () => {
    let fixture: ComponentFixture<Host>;
    let root: HTMLElement;

    const settle = async () => {
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 30));
        await fixture.whenStable();
    };
    const all = (selector: string, scope: ParentNode = document.body) => Array.from(scope.querySelectorAll<HTMLElement>(selector));
    const one = (selector: string, scope: ParentNode = document.body) => scope.querySelector<HTMLElement>(selector) as HTMLElement;
    const mount = async () => {
        await TestBed.configureTestingModule({ imports: [Host], providers: [provideZonelessChangeDetection()] }).compileComponents();
        fixture = TestBed.createComponent(Host);
        document.body.appendChild(fixture.nativeElement);
        root = fixture.nativeElement.querySelector('p-data-grid-root');
        await settle();
    };
    const toolPanel = () => fixture.debugElement.query((node) => node.name === 'p-data-grid-tool-panel').injector.get(DataGridToolPanelDirective);
    const builder = () => fixture.debugElement.query((node) => node.name === 'p-data-grid-filter-builder').injector.get(DataGridFilterBuilderDirective);
    const rowNames = () => all('[data-part="row"] [data-field="name"]', root).map((cell) => cell.textContent?.trim());

    afterEach(() => {
        TestBed.resetTestingModule();
        document.body.innerHTML = '';
    });

    it('marks the root while a tool panel sits in it and draws the rail with the lists the original names', async () => {
        await mount();
        expect(root.hasAttribute('data-tool-panel')).toBe(true);
        const panel = one('[data-part="tool-panel"]', root);
        expect(panel.getAttribute('role')).toBe('region');
        expect(panel.getAttribute('aria-label')).toBe('Side panel, Customers');
        expect(panel.getAttribute('data-open')).toBe('columns');
        const buttons = all('[data-part="tool-panel-button"]', panel);
        expect(buttons.map((b) => b.getAttribute('data-panel'))).toEqual(['columns', 'filters']);
        expect(buttons.map((b) => b.getAttribute('aria-expanded'))).toEqual(['true', 'false']);
        expect(buttons[0]?.getAttribute('aria-controls')).toBe(one('[data-part="tool-panel-body"]', panel).id);
        expect(all('[data-part="tool-panel-item"]', panel).map((item) => item.getAttribute('data-field'))).toEqual(['name', 'balance', 'status']);
        expect(one('[data-part="tool-panel-more"]', panel).textContent).toBe('  ');
    });

    it('hides and shows a column from the list, searches the list and moves a column one place', async () => {
        await mount();
        const panel = one('[data-part="tool-panel"]', root);
        const box = one('[data-field="status"] input[type="checkbox"]', panel) as HTMLInputElement;
        box.click();
        await settle();
        expect(fixture.componentInstance.grid().engine.columns.visible()).toEqual(['name', 'balance']);
        const search = one('[data-part="tool-panel-search"]', panel) as HTMLInputElement;
        search.value = 'bal';
        search.dispatchEvent(new Event('input', { bubbles: true }));
        await settle();
        expect(all('[data-part="tool-panel-item"]', panel).map((item) => item.getAttribute('data-field'))).toEqual(['balance']);
        search.value = '';
        search.dispatchEvent(new Event('input', { bubbles: true }));
        await settle();
        expect(one('[data-field="name"] [data-action="earlier"]', panel).hasAttribute('disabled')).toBe(true);
        expect(one('[data-field="name"] [data-action="later"]', panel).getAttribute('aria-label')).toBe('Move Name later');
        toolPanel().move('name', 1);
        await settle();
        expect(all('[data-part="tool-panel-item"]', panel).map((item) => item.getAttribute('data-field'))).toEqual(['balance', 'name', 'status']);
    });

    it('lists the filters with a count, clears one and says so', async () => {
        await mount();
        fixture.componentInstance.panel.set('filters');
        await settle();
        const panel = one('[data-part="tool-panel"]', root);
        expect(all('[data-part="tool-panel-item"]', panel).map((item) => item.getAttribute('data-field'))).toEqual(['name', 'balance', 'status']);
        const api = fixture.componentInstance.grid().engine.use('filter');
        api?.setFieldFilter('balance', { value: 300, matchMode: 'gte' } as never);
        await settle();
        expect(one('[data-action="toggle"][data-panel="filters"]', panel).hasAttribute('data-active')).toBe(true);
        expect(one('[data-part="tool-panel-badge"]', panel).textContent).toBe('1');
        expect(one('[data-part="tool-panel-count"]', panel).textContent).toBe('1 filter active');
        expect(rowNames()).toEqual(['Cleo', 'Dario']);
        one('[data-field="balance"] [data-action="clear"]', panel).click();
        await settle();
        expect(rowNames()).toEqual(['Ada', 'Bram', 'Cleo', 'Dario']);
        expect(one('[data-part="live-region"]', fixture.nativeElement).parentElement?.textContent).toContain('Filter of Balance cleared. 4 rows');
    });

    it('stages the conditions of the filter menu until Apply, joins them with the operator and clears them', async () => {
        await mount();
        const button = one('[data-part="filter-menu-button"]', root);
        expect(button.getAttribute('aria-label')).toBe('Filter balance');
        expect(button.getAttribute('aria-haspopup')).toBe('dialog');
        button.click();
        await settle();
        const menu = one('[data-part="filter-menu"]');
        expect(menu.getAttribute('role')).toBe('group');
        expect(all('[data-part="filter-menu-rule"]', menu).length).toBe(1);
        const input = one('[data-part="filter-menu-rule"] input', menu) as HTMLInputElement;
        input.value = '250';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('blur', { bubbles: true }));
        await settle();
        expect(rowNames().length).toBe(4);
        one('[data-action="apply"]', menu).click();
        await settle();
        expect(button.hasAttribute('data-active')).toBe(true);
        expect(rowNames()).toEqual(['Bram']);
        const filter = fixture.componentInstance.grid().engine.use('filter');
        expect(filter?.hasFilterValue('balance')).toBe(true);
        button.click();
        await settle();
        one('[data-part="filter-menu-add"]').click();
        await settle();
        expect(all('[data-part="filter-menu-rule"]').length).toBe(2);
        expect(one('[data-part="filter-menu-operator"]')).toBeTruthy();
        one('[data-action="clear"]').click();
        await settle();
        expect(button.hasAttribute('data-active')).toBe(false);
        expect(rowNames().length).toBe(4);
    });

    it('builds a query of conditions and groups and writes it to the model', async () => {
        await mount();
        const fb = builder();
        const host = one('[data-part="filter-builder"]');
        expect(host.getAttribute('role')).toBe('group');
        expect(host.getAttribute('aria-label')).toBe('Filter query, Customers');
        expect(one('[data-part="filter-builder-group"]', host).getAttribute('data-depth')).toBe('0');
        one('[data-part="filter-builder-add"]', host).click();
        await settle();
        expect(all('[data-part="filter-builder-item"]', host).length).toBe(1);
        expect(one('[data-part="filter-builder-condition"]', host).getAttribute('aria-label')).toBe('Condition 1');
        fb.setValue([0], 'Ada');
        await settle();
        expect(fixture.componentInstance.query()).toMatchObject({ operator: 'and', conditions: [{ field: 'name', matchMode: 'startsWith', value: 'Ada' }] });
        expect(rowNames()).toEqual(['Ada']);
        fb.addGroup([]);
        await settle();
        expect(all('[data-part="filter-builder-group"]', host).map((group) => group.getAttribute('data-depth'))).toEqual(['0', '1']);
        expect(one('[data-part="filter-builder-remove-group"]', host).textContent).toContain('Remove group 2');
        fb.setOperator([], 'or');
        await settle();
        expect(fb.query().operator).toBe('or');
        expect(fb.moves([0]).map((move) => move.kind)).toEqual(['down', 'into']);
        expect(fb.move([0], [1, 1])).toEqual([0, 1]);
        await settle();
        expect(fb.activeCount()).toBeGreaterThanOrEqual(1);
        fb.clear();
        await settle();
        expect(fixture.componentInstance.query()).toBeNull();
    });
});
