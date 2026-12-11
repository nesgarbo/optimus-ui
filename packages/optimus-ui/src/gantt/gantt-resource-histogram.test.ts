import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { GANTT_ROOT } from './gantt-context';
import { createFakeRoot, type FakeRoot } from './gantt-resource-fixture';
import { GanttHistogram } from './gantt-resource-histogram';

@Component({
    standalone: true,
    imports: [GanttHistogram],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<p-gantt-histogram [zone]="zone()" [range]="range" [bucket]="bucket()" />`
})
class Host {
    readonly zone = signal('UTC');
    readonly bucket = signal<'day' | 'week' | 'month'>('day');
    readonly range = { end: '2026-11-19T00:00:00Z', start: '2026-11-16T00:00:00Z' };
}

describe('p-gantt-histogram', () => {
    let fake: FakeRoot;
    let fixture: ComponentFixture<Host>;
    const histogram = (): HTMLElement => fixture.nativeElement.querySelector('p-gantt-histogram');
    const settle = async (): Promise<void> => {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    };

    beforeEach(async () => {
        fake = await createFakeRoot();
        TestBed.configureTestingModule({ imports: [Host], providers: [provideZonelessChangeDetection(), { provide: GANTT_ROOT, useValue: fake.api }] });
        fixture = TestBed.createComponent(Host);
        await settle();
    });

    it('writes the summary and the table of the original', () => {
        const host = histogram();
        expect(host.className).toBe('p-gantt-histogram');
        const section = host.querySelector(':scope > section')!;
        expect(section.getAttribute('aria-label')).toBe('Resource workload');
        const header = section.querySelector(':scope > header.p-gantt-load-header')!;
        expect(header.querySelector(':scope > h3.p-gantt-resource-title')?.textContent).toBe('Resource workload');
        const summary = header.querySelector(':scope > dl.p-gantt-load-summary')!;
        expect(summary.getAttribute('aria-live')).toBe('polite');
        expect([...summary.querySelectorAll(':scope > div')].map((item) => [item.querySelector('dt')?.textContent, item.querySelector('dd')?.textContent])).toEqual([
            ['Load interval', 'Day'],
            ['Time zone', 'UTC'],
            ['Calculation', 'Complete']
        ]);
        const table = section.querySelector(':scope > table')!;
        expect(table.getAttribute('aria-label')).toBe('Work / Capacity');
        const columns = table.querySelectorAll('thead > tr > th');
        expect([...columns].map((th) => th.getAttribute('scope'))).toEqual(['col', 'col', 'col']);
        expect(columns[0]!.textContent).toBe('Resources / Timeline');
        expect(columns[2]!.textContent).toBe('Status');
        const legend = columns[1]!.querySelector('span.p-gantt-load-legend')!;
        expect(legend.querySelector('i.p-gantt-load-legend-work')?.getAttribute('aria-hidden')).toBe('true');
        expect(legend.querySelector('i.p-gantt-load-legend-capacity')?.getAttribute('aria-hidden')).toBe('true');
        expect(legend.textContent).toContain('Work');
        expect(legend.textContent).toContain('Capacity');
        const status = section.querySelector(':scope > div[role=status]')!;
        expect(status.getAttribute('aria-label')).toBe('Workload diagnostics');
        expect(status.children.length).toBe(0);
    });

    it('lists each work resource once with a row for each day', () => {
        const bodies = histogram().querySelectorAll('table > tbody');
        expect(bodies.length).toBe(2);
        const crew = bodies[0]!;
        const group = crew.querySelector(':scope > tr:first-child > th')!;
        expect(group.getAttribute('scope')).toBe('rowgroup');
        expect(group.getAttribute('colspan')).toBe('3');
        expect(group.textContent).toBe('Field crew');
        const rows = crew.querySelectorAll(':scope > tr');
        expect(rows.length).toBe(4);
        const first = rows[1]!;
        const head = first.querySelector(':scope > th')!;
        expect(head.getAttribute('scope')).toBe('row');
        expect(head.getAttribute('title')).toContain(' – ');
        const time = head.querySelector('time')!;
        expect(time.getAttribute('datetime')).toBe('2026-11-16T00:00:00Z');
        expect(time.textContent).toBe('Mon, Nov 16');
        expect(rows[2]!.querySelector('time')?.textContent).toBe('Tue, Nov 17');
        expect(bodies[1]!.querySelector(':scope > tr:first-child > th')?.textContent).toBe('Inspection crew');
    });

    it('draws the work as a bar and the capacity as a marker', () => {
        const crew = histogram().querySelectorAll('table > tbody')[0]!;
        const first = crew.querySelectorAll(':scope > tr')[1]!;
        expect(first.className).toBe('p-gantt-overload');
        const cells = first.querySelectorAll(':scope > td');
        expect(cells.length).toBe(2);
        const effort = cells[0]!.querySelector('strong.p-gantt-load-effort')!.textContent;
        const available = cells[0]!.querySelector('span.p-gantt-load-available')!.textContent;
        expect(effort).toBe('16 hr');
        expect(available).toBe(' / 9 hr');
        const svg = cells[0]!.querySelector('svg.p-gantt-load-chart')!;
        expect([svg.getAttribute('width'), svg.getAttribute('height'), svg.getAttribute('viewBox'), svg.getAttribute('aria-hidden')]).toEqual(['120', '24', '-1 0 112 24', 'true']);
        const bar = svg.querySelector('rect.p-gantt-load-bar')!;
        expect([bar.getAttribute('x'), bar.getAttribute('y'), bar.getAttribute('height'), bar.getAttribute('rx'), bar.getAttribute('width')]).toEqual(['0', '6', '12', '3', '110']);
        const marker = svg.querySelector('line')!;
        expect([marker.getAttribute('y1'), marker.getAttribute('y2'), marker.getAttribute('stroke'), marker.getAttribute('stroke-width'), marker.getAttribute('x1'), marker.getAttribute('x2')]).toEqual([
            '1',
            '23',
            'currentColor',
            '2',
            '61.875',
            '61.875'
        ]);
        const next = crew.querySelectorAll(':scope > tr')[2]!;
        expect(next.hasAttribute('class')).toBe(false);
        expect(next.querySelector('strong')?.textContent).toBe('0 hr');
        expect(next.querySelector('rect')?.getAttribute('width')).toBe('0');
        expect(next.querySelector('line')?.getAttribute('x1')).toBe('110');
        const inspection = histogram().querySelectorAll('table > tbody')[1]!.querySelectorAll(':scope > tr')[2]!;
        expect(inspection.querySelector('strong')?.textContent).toBe('4 hr');
        expect(inspection.querySelector('rect')?.getAttribute('width')).toBe(String((4 / 9) * 110));
    });

    it('offers a button for an overload and the status text otherwise', () => {
        const crew = histogram().querySelectorAll('table > tbody')[0]!;
        const rows = crew.querySelectorAll(':scope > tr');
        const drill = rows[1]!.querySelector<HTMLButtonElement>(':scope > td:last-child > button.p-gantt-load-drill')!;
        expect(drill.getAttribute('type')).toBe('button');
        expect(drill.textContent?.trim()).toBe('Overload (1)');
        expect(drill.getAttribute('aria-label')).toMatch(/^Overload \(1\), select contributing tasks for Field crew, Nov 16, 2026/);
        expect(drill.getAttribute('aria-description')).toBe(rows[1]!.querySelector('th')!.getAttribute('title'));
        expect(rows[2]!.querySelector(':scope > td:last-child > span.p-gantt-load-status')?.textContent).toBe('Within capacity');
        expect(rows[2]!.querySelector('button')).toBeNull();
    });

    it('selects the tasks that contribute to an overload', async () => {
        histogram().querySelector<HTMLButtonElement>('button.p-gantt-load-drill')!.click();
        await settle();
        expect(fake.selectCalls.at(-1)).toEqual([
            { projectId: 'field', taskId: 'survey' },
            { projectId: 'field', taskId: 'install' }
        ]);
        expect(fake.announcements.at(-1)).toContain('2 tasks selected');
    });

    it('aggregates by week with a period in the row', async () => {
        fixture.componentInstance.bucket.set('week');
        await settle();
        const summary = histogram().querySelectorAll('dl.p-gantt-load-summary dd');
        expect(summary[0]!.textContent).toBe('Week');
        const row = histogram().querySelectorAll('table > tbody')[0]!.querySelectorAll(':scope > tr')[1]!;
        const period = row.querySelector('th > span.p-gantt-load-period')!;
        expect(period.querySelectorAll('time').length).toBe(2);
        expect(period.querySelector('time')?.getAttribute('datetime')).toBe('2026-11-16T00:00:00Z');
        expect(period.querySelectorAll('time')[1]?.textContent).toBe('Wed, Nov 18');
    });

    it('moves the day boundaries to the report zone', async () => {
        fixture.componentInstance.zone.set('Europe/Berlin');
        await settle();
        expect(histogram().querySelectorAll('dl.p-gantt-load-summary dd')[1]!.textContent).toBe('Europe/Berlin');
        const time = histogram().querySelector('table > tbody th[scope=row] time')!;
        expect(time.getAttribute('datetime')).toBe('2026-11-16T00:00:00Z');
        expect(histogram().querySelector('table > tbody th[scope=row]')?.getAttribute('title')).toContain('1:00 AM');
    });

    it('lists the diagnostics of a query that cannot answer', async () => {
        fixture.componentInstance.zone.set('Not/AZone');
        await settle();
        expect(histogram().querySelector('table')).toBeNull();
        expect(histogram().querySelectorAll('dl.p-gantt-load-summary dd')[2]!.textContent).toBe('Partial');
        const status = histogram().querySelector('div[role=status]')!;
        expect(status.querySelector('.p-gantt-load-diagnostics h4')?.textContent).toBe('Calculation diagnostics');
        expect(status.querySelectorAll('.p-gantt-load-diagnostics li').length).toBeGreaterThan(0);
    });

    it('shows only the header while the schedule is not calculated', async () => {
        const pending = await createFakeRoot({ calculate: false });
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({ imports: [Host], providers: [provideZonelessChangeDetection(), { provide: GANTT_ROOT, useValue: pending.api }] });
        fixture = TestBed.createComponent(Host);
        await settle();
        expect(histogram().querySelector('table')).toBeNull();
        expect(histogram().querySelector('div[role=status]')?.children.length).toBe(0);
    });
});
