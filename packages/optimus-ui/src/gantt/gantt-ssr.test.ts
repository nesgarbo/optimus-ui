import { ChangeDetectionStrategy, Component, PLATFORM_ID, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGanttModel } from './core/model';
import { GanttModule } from './gantt.module';

// What this protects: a Gantt rendered by Angular on the server. The server has no layout and no animation frames: no `ResizeObserver`, `requestAnimationFrame`,
// `matchMedia`, `Worker`, and elements without `getBoundingClientRect`. The Gantt must render its frame without reading the layout, start no worker and destroy cleanly.

const created = createGanttModel({
    id: 'ssr',
    projects: [{ anchor: '2026-11-16T08:00:00Z', id: 'plan', name: 'Plan', zone: 'UTC' }],
    tasks: [{ id: 'a', name: 'Alpha', duration: { unit: 'day', value: 2 } }]
} as never);
if (!created.ok) throw new Error('model');
const MODEL = created.value;

@Component({
    standalone: true,
    imports: [GanttModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <p-gantt-root projectId="plan" [value]="model">
            <p-gantt-toolbar label="Plan" />
            <p-gantt-workspace><p-gantt-grid label="Tasks" /><p-gantt-timeline label="Timeline" /></p-gantt-workspace>
        </p-gantt-root>
    `
})
class ServerHost {
    readonly model = MODEL;
}

describe('Gantt on the server', () => {
    let layoutReads: string[];

    beforeEach(() => {
        layoutReads = [];
        for (const name of ['requestAnimationFrame', 'cancelAnimationFrame', 'ResizeObserver', 'IntersectionObserver', 'matchMedia', 'Worker', 'requestIdleCallback']) vi.stubGlobal(name, undefined);
        vi.stubGlobal('ngServerMode', true);
        vi.stubGlobal('getComputedStyle', () => {
            layoutReads.push('getComputedStyle');
            throw new Error('getComputedStyle is not available on the server');
        });
        vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => {
            layoutReads.push('getBoundingClientRect');
            throw new TypeError('e.getBoundingClientRect is not a function');
        });
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideOptimus(), { provide: PLATFORM_ID, useValue: 'server' }] });
    });

    afterEach(() => {
        TestBed.resetTestingModule();
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('renders the frame, starts no worker and destroys without a browser global', async () => {
        const errors: unknown[] = [];
        const onError = (event: ErrorEvent) => errors.push(event.error);
        window.addEventListener('error', onError);
        const fixture = TestBed.createComponent(ServerHost);
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 30));
        await fixture.whenStable();
        const root = fixture.nativeElement.querySelector('p-gantt-root') as HTMLElement;
        expect(root.getAttribute('dir')).toBe('ltr');
        expect(root.querySelector('.p-gantt-treegrid')?.getAttribute('role')).toBe('treegrid');
        expect(root.querySelector('.p-gantt-grid-header')).not.toBeNull();
        expect(() => fixture.destroy()).not.toThrow();
        window.removeEventListener('error', onError);
        expect(errors).toEqual([]);
        expect(layoutReads).toEqual([]);
    });
});
