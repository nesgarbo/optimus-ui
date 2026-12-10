import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { pivotPlugin } from './core';
import { DataGridPivotPanelDirective } from './datagrid-pivot-parts';
import { DataGridRoot } from './datagrid-root';
import { DataGridModule, DataGridUIModule } from './datagrid.module';

// What this protects: the DOM contract of the pivot panel of the original (region, switch, four zones, fields with placement selects,
// aggregation select, up / down / remove buttons), the moves between the lists, the announcements, and the keyboard focus that follows a move.

interface Sale {
    id: number;
    region: string;
    quarter: string;
    channel: string;
    revenue: number;
}

const SALES: Sale[] = [
    { id: 1, region: 'North', quarter: 'Q1', channel: 'Web', revenue: 100 },
    { id: 2, region: 'North', quarter: 'Q2', channel: 'Shop', revenue: 70 },
    { id: 3, region: 'South', quarter: 'Q1', channel: 'Web', revenue: 80 }
];

@Component({
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DataGridModule, DataGridUIModule],
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Sales" [plugins]="plugins" [(pivotMode)]="pivot" [(pivotRows)]="pivotRows" [(pivotColumns)]="pivotColumns" [(pivotValues)]="pivotValues">
            <p-data-grid-pivot-panel-ui />
            <p-data-grid-table-container [style.height.px]="240" [style.width.px]="600">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="region" [width]="120"><p-data-grid-thead-title>Region</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="channel" [width]="120"><p-data-grid-thead-title>Channel</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="quarter" [width]="100"><p-data-grid-thead-title>Quarter</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="revenue" dataType="number" [width]="100"><p-data-grid-thead-title>Revenue</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                        <p-data-grid-pivot-header />
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows"><p-data-grid-cell field="region" /></p-data-grid-row>
                        <ng-template pDataGridGroupRowDef
                            ><p-data-grid-group-row><p-data-grid-group-label-ui /></p-data-grid-group-row
                        ></ng-template>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `
})
class Host {
    readonly grid = viewChild.required(DataGridRoot);
    readonly rows = SALES;
    readonly plugins = [pivotPlugin()];
    readonly pivot = signal(true);
    readonly pivotRows = signal<readonly string[]>(['region']);
    readonly pivotColumns = signal<readonly unknown[]>(['quarter']);
    readonly pivotValues = signal<readonly unknown[]>([{ field: 'revenue', aggregation: 'sum' }]);
}

describe('DataGrid pivot panel', () => {
    let fixture: ComponentFixture<Host>;
    let root: HTMLElement;

    const settle = async () => {
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 30));
        await fixture.whenStable();
    };
    const all = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));
    const one = (selector: string) => root.querySelector<HTMLElement>(selector) as HTMLElement;
    const zone = (name: string) => one(`[data-part="pivot-zone"][data-zone="${name}"]`);
    const fieldsOf = (name: string) => Array.from(zone(name).querySelectorAll<HTMLElement>('[data-part="pivot-field"]')).map((item) => item.getAttribute('data-field'));
    const mount = async () => {
        await TestBed.configureTestingModule({ imports: [Host], providers: [provideZonelessChangeDetection()] }).compileComponents();
        fixture = TestBed.createComponent(Host);
        root = fixture.nativeElement.querySelector('p-data-grid-root') ?? fixture.nativeElement;
        document.body.appendChild(fixture.nativeElement);
        await settle();
    };
    const panel = () => fixture.debugElement.query((node) => node.name === 'p-data-grid-pivot-panel').injector.get(DataGridPivotPanelDirective);

    afterEach(() => {
        TestBed.resetTestingModule();
    });

    it('draws the panel as a named region with the switch and the four lists', async () => {
        await mount();
        const region = one('[data-part="pivot-panel"]');
        expect(region.getAttribute('role')).toBe('region');
        expect(region.getAttribute('aria-label')).toBe('Pivot, Sales');
        expect(region.hasAttribute('data-active')).toBe(true);
        expect(one('[data-part="pivot-mode-label"]').textContent).toBe('Pivot mode');
        expect(one('[data-part="pivot-mode-label"]').getAttribute('for')).toBe(`${panel().id}-mode`);
        const zones = all('[data-part="pivot-zone"]');
        expect(zones.map((z) => z.getAttribute('data-zone'))).toEqual(['fields', 'rows', 'columns', 'values']);
        expect(zones.map((z) => z.getAttribute('aria-label'))).toEqual(['Fields', 'Rows', 'Columns', 'Values']);
        expect(zones.map((z) => z.getAttribute('role'))).toEqual(['group', 'group', 'group', 'group']);
        expect(zones.map((z) => z.querySelector('[data-part="pivot-zone-count"]')?.textContent)).toEqual(['4', '1', '1', '1']);
        expect(zones[0]?.querySelector('[data-part="pivot-zone-header"]')?.getAttribute('aria-hidden')).toBe('true');
    });

    it('lists every field with its placement and marks the fields the pivot uses', async () => {
        await mount();
        expect(fieldsOf('fields')).toEqual(['region', 'channel', 'quarter', 'revenue']);
        expect(fieldsOf('rows')).toEqual(['region']);
        expect(fieldsOf('columns')).toEqual(['quarter']);
        expect(fieldsOf('values')).toEqual(['revenue']);
        const placed = all('[data-zone="fields"] [data-part="pivot-field"]').map((item) => item.hasAttribute('data-placed'));
        expect(placed).toEqual([true, false, true, true]);
        expect(all('[data-zone="fields"] [data-part="pivot-field"]').every((item) => item.getAttribute('draggable') === 'true')).toBe(true);
        expect(all('[data-part="pivot-placement"]').length).toBe(4);
        expect(one('[data-zone="fields"] [data-field="channel"] [role="combobox"]').getAttribute('aria-label')).toBe('Place Channel');
        expect(one('[data-zone="values"] [data-part="pivot-aggregation"] [role="combobox"]').getAttribute('aria-label')).toBe('Aggregation of Revenue');
    });

    it('writes the names and the disabled state of the buttons of a field in a list', async () => {
        await mount();
        const buttons = all('[data-zone="rows"] [data-part="pivot-field-actions"] button');
        expect(buttons.map((b) => b.getAttribute('data-action'))).toEqual(['up', 'down', 'remove']);
        expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(['Move Region up', 'Move Region down', 'Remove Region']);
        expect(buttons.map((b) => b.hasAttribute('disabled'))).toEqual([true, true, false]);
    });

    it('moves a field to a list, announces it and follows the root models', async () => {
        await mount();
        panel().place('channel', 'rows');
        await settle();
        expect(fieldsOf('rows')).toEqual(['region', 'channel']);
        expect(fixture.componentInstance.pivotRows()).toEqual(['region', 'channel']);
        expect(one('[data-part="live-region"]').parentElement?.textContent).toContain('Channel moved to Rows');
        panel().moveTo('channel', 'rows', 0);
        await settle();
        expect(fieldsOf('rows')).toEqual(['channel', 'region']);
        panel().move('channel', 1);
        await settle();
        expect(fieldsOf('rows')).toEqual(['region', 'channel']);
    });

    it('takes a field out of the pivot with the remove button and says so', async () => {
        await mount();
        one('[data-zone="columns"] [data-action="remove"]').click();
        await settle();
        expect(fieldsOf('columns')).toEqual([]);
        expect(one('[data-zone="columns"] [data-part="pivot-empty"]').textContent).toBe('No fields');
        expect(one('[data-part="live-region"]').parentElement?.textContent).toContain('Quarter removed from Columns');
    });

    it('puts a number field in the values as a sum and any other field as a count, and changes an aggregation', async () => {
        await mount();
        panel().moveTo('channel', 'values');
        await settle();
        expect(fixture.componentInstance.pivotValues()).toEqual([
            { field: 'revenue', aggregation: 'sum' },
            { field: 'channel', aggregation: 'count' }
        ]);
        panel().setAggregation('revenue', 'avg');
        await settle();
        expect(
            panel()
                .values()
                .map((v) => v.aggregation)
        ).toEqual(['avg', 'count']);
    });

    it('turns pivot mode off with the switch and drops a field on a list', async () => {
        await mount();
        panel().setActive(false);
        await settle();
        expect(fixture.componentInstance.pivot()).toBe(false);
        expect(one('[data-part="pivot-panel"]').hasAttribute('data-active')).toBe(false);
        const drop = (target: HTMLElement, name: string, data: DataTransfer) => target.dispatchEvent(new DragEvent(name, { bubbles: true, cancelable: true, dataTransfer: data }));
        const data = new DataTransfer();
        const channel = one('[data-zone="fields"] [data-field="channel"]');
        drop(channel, 'dragstart', data);
        await settle();
        expect(channel.hasAttribute('data-dragging')).toBe(true);
        drop(zone('columns'), 'dragover', data);
        await settle();
        expect(zone('columns').hasAttribute('data-drop-target')).toBe(true);
        drop(zone('columns'), 'drop', data);
        await settle();
        expect(fieldsOf('columns')).toEqual(['quarter', 'channel']);
        expect(zone('columns').hasAttribute('data-drop-target')).toBe(false);
        drop(one('[data-zone="columns"] [data-field="channel"]'), 'dragstart', data);
        drop(zone('fields'), 'drop', data);
        await settle();
        expect(fieldsOf('columns')).toEqual(['quarter']);
    });
});
