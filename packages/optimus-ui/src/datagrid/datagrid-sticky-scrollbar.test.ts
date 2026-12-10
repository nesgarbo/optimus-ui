import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { DataGridModule } from './datagrid.module';

// What this protects: the sticky horizontal scroll bar of the table container: a hidden copy that follows the container as its next sibling, shown
// while the container scrolls sideways and ends below the screen, with the two bars sharing the scroll position.

@Component({
    standalone: true,
    imports: [DataGridModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Wide">
            <p-data-grid-table-container [style.height.px]="3000" [style.width.px]="300" [stickyScrollbar]="sticky">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="a" [width]="400"><p-data-grid-thead-title>A</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="b" [width]="400"><p-data-grid-thead-title>B</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let row of rows">
                            <p-data-grid-cell field="a" />
                            <p-data-grid-cell field="b" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    `
})
class Host {
    sticky = true;
    readonly rows = [{ id: 1, a: 'x', b: 'y' }];
}

describe('sticky scroll bar', () => {
    afterEach(() => TestBed.resetTestingModule());

    it('adds a bar after the container, active while the container scrolls sideways and ends below the screen, and keeps the scroll in step', async () => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
        const fixture = TestBed.createComponent(Host);
        document.body.appendChild(fixture.nativeElement);
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 100));
        const container = (fixture.nativeElement as HTMLElement).querySelector('[data-part="table-container"]') as HTMLElement;
        const bar = container.nextElementSibling as HTMLElement;
        expect(bar.getAttribute('data-part')).toBe('sticky-scrollbar');
        expect(bar.getAttribute('aria-hidden')).toBe('true');
        expect(bar.firstElementChild?.getAttribute('data-part')).toBe('sticky-scrollbar-track');
        expect(bar.hasAttribute('data-active')).toBe(true);
        expect(bar.style.width).toBe(`${container.clientWidth}px`);
        const track = bar.firstElementChild as HTMLElement;
        track.scrollLeft = 120;
        await new Promise((resolve) => setTimeout(resolve, 100));
        expect(container.scrollLeft).toBe(120);
        container.scrollLeft = 40;
        await new Promise((resolve) => setTimeout(resolve, 100));
        expect(track.scrollLeft).toBe(40);
    });
});
