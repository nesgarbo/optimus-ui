import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import type { GanttModel, GanttTaskInteractionEvent, GanttTaskRef } from '@openng/optimus-ui/types/gantt';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGanttModel } from './core/model';
import { GanttModule } from './gantt.module';
import { GanttRoot } from './gantt-root';

const plan = (): GanttModel => {
    const created = createGanttModel({
        id: 'component',
        projects: [{ anchor: '2026-11-16T08:00:00Z', id: 'plan', name: 'Plan', zone: 'UTC' }],
        tasks: [
            { id: 'sum', kind: 'summary', name: 'Phase' },
            { id: 'a', name: 'Alpha', parentId: 'sum', duration: { unit: 'day', value: 2 }, order: 0 },
            { id: 'b', name: 'Beta', parentId: 'sum', duration: { unit: 'day', value: 2 }, order: 1 },
            { id: 'c', name: 'Gamma', duration: { unit: 'day', value: 1 }, order: 1 }
        ],
        dependencies: [{ from: { projectId: 'plan', taskId: 'a' }, id: 'd1', projectId: 'plan', to: { projectId: 'plan', taskId: 'b' }, type: 'FS' }]
    } as never);
    if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));
    return created.value;
};

@Component({
    standalone: true,
    imports: [GanttModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <p-gantt-root
            #root
            projectId="plan"
            [value]="model"
            [readOnly]="readOnly()"
            [selectionMode]="mode()"
            [(selection)]="selection"
            [useWorker]="false"
            (taskClick)="clicks.push($event)"
            (commit)="commits.push($event)"
            [style.height.px]="420"
            [style.width.px]="1100"
            style="display: block"
        >
            <p-gantt-workspace>
                <p-gantt-grid label="Plan tasks" />
                <p-gantt-timeline label="Plan timeline" />
            </p-gantt-workspace>
        </p-gantt-root>
    `
})
class Host {
    readonly model = plan();
    readonly readOnly = signal(false);
    readonly mode = signal<'single' | 'multiple' | 'none'>('multiple');
    selection: readonly GanttTaskRef[] = [];
    readonly clicks: GanttTaskInteractionEvent[] = [];
    readonly commits: unknown[] = [];
    readonly root = viewChild.required(GanttRoot);
}

async function mount(): Promise<{ fixture: ComponentFixture<Host>; el: HTMLElement }> {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideOptimus()] });
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    await settle(fixture);
    return { el: fixture.nativeElement as HTMLElement, fixture };
}

/** Lets the engine calculate and the layout effects run. */
async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
    for (let index = 0; index < 8; index += 1) {
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 20));
        fixture.detectChanges();
    }
}

const rowIds = (el: HTMLElement): string[] => Array.from(el.querySelectorAll<HTMLElement>('.p-gantt-grid-row')).map((row) => row.dataset['taskId'] ?? '');

describe('Gantt component', () => {
    afterEach(() => {
        TestBed.resetTestingModule();
        document.body.innerHTML = '';
    });

    it('renders the skeleton of the DOM contract', async () => {
        const { el } = await mount();
        const root = el.querySelector('p-gantt-root')!;
        expect(root.classList.contains('p-gantt-root')).toBe(true);
        expect(root.getAttribute('dir')).toBe('ltr');
        expect(root.hasAttribute('role')).toBe(false);
        const workspace = el.querySelector('p-gantt-workspace.p-gantt-workspace')!;
        expect(workspace.querySelector('.p-gantt-workspace-scroll')).toBeTruthy();
        const treegrid = el.querySelector('.p-gantt-treegrid')!;
        expect(treegrid.getAttribute('role')).toBe('treegrid');
        expect(treegrid.getAttribute('aria-label')).toBe('Plan tasks');
        expect(treegrid.getAttribute('aria-multiselectable')).toBe('true');
        expect(el.querySelector('.p-gantt-grid-header[role=row]')).toBeTruthy();
        expect(el.querySelectorAll('.p-gantt-grid-header [role=columnheader]').length).toBeGreaterThan(1);
        expect(el.querySelector('.p-gantt-splitter[role=separator]')).toBeTruthy();
        expect(el.querySelector('p-gantt-timeline.p-gantt-timeline')).toBeTruthy();
    });

    it('lists the tasks as treegrid rows with hierarchy attributes', async () => {
        const { el } = await mount();
        expect(rowIds(el)).toEqual(['sum', 'a', 'b', 'c']);
        const row = (id: string) => el.querySelector<HTMLElement>(`.p-gantt-grid-row[data-task-id="${id}"]`)!;
        expect(row('sum').getAttribute('aria-level')).toBe('1');
        expect(row('sum').getAttribute('aria-expanded')).toBe('true');
        expect(row('a').getAttribute('aria-level')).toBe('2');
        expect(row('a').getAttribute('aria-setsize')).toBe('2');
        expect(row('a').hasAttribute('aria-expanded')).toBe(false);
        expect(row('sum').querySelector('button.p-gantt-disclosure')).toBeTruthy();
        expect(row('a').querySelector('.p-gantt-disclosure-spacer')).toBeTruthy();
        expect(el.querySelector('.p-gantt-treegrid')!.getAttribute('aria-rowcount')).toBe('5');
    });

    it('collapses and expands a summary from its disclosure button', async () => {
        const { el, fixture } = await mount();
        const button = el.querySelector<HTMLButtonElement>('.p-gantt-grid-row[data-task-id="sum"] button.p-gantt-disclosure')!;
        expect(button.getAttribute('aria-label')).toBe('Collapse Phase');
        button.click();
        await settle(fixture);
        expect(rowIds(el)).toEqual(['sum', 'c']);
        el.querySelector<HTMLButtonElement>('.p-gantt-grid-row[data-task-id="sum"] button.p-gantt-disclosure')!.click();
        await settle(fixture);
        expect(rowIds(el)).toEqual(['sum', 'a', 'b', 'c']);
    });

    it('selects on click and extends with Ctrl, emitting taskClick', async () => {
        const { el, fixture } = await mount();
        const cell = (id: string) => el.querySelector<HTMLElement>(`.p-gantt-grid-row[data-task-id="${id}"] [role=gridcell]`)!;
        cell('a').dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await settle(fixture);
        expect(fixture.componentInstance.selection.map((ref) => ref.taskId)).toEqual(['a']);
        expect(el.querySelector('.p-gantt-grid-row[data-task-id="a"]')!.getAttribute('aria-selected')).toBe('true');
        expect(el.querySelector('.p-gantt-grid-row[data-task-id="a"]')!.classList.contains('p-gantt-row-selected')).toBe(true);
        cell('c').dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }));
        await settle(fixture);
        expect(fixture.componentInstance.selection.map((ref) => ref.taskId)).toEqual(['a', 'c']);
        expect(fixture.componentInstance.clicks.map((event) => event.ref.taskId)).toEqual(['a', 'c']);
    });

    it('moves focus between cells with the arrow keys', async () => {
        const { el, fixture } = await mount();
        const first = el.querySelector<HTMLElement>('.p-gantt-grid-row[data-task-id="sum"] [role=gridcell][tabindex="0"]')!;
        first.focus();
        first.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowDown' }));
        await settle(fixture);
        expect((document.activeElement as HTMLElement).closest('.p-gantt-grid-row')?.getAttribute('data-task-id')).toBe('a');
        (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowRight' }));
        await settle(fixture);
        expect((document.activeElement as HTMLElement).getAttribute('aria-colindex')).toBe('2');
    });

    it('draws a bar for each scheduled task with its accepted dates', async () => {
        const { el } = await mount();
        const bars = Array.from(el.querySelectorAll<HTMLElement>('.p-gantt-taskbar'));
        expect(bars.length).toBeGreaterThanOrEqual(4);
        const alpha = bars.find((bar) => bar.getAttribute('aria-label')?.includes('Alpha'))!;
        expect(alpha.dataset['start']).toBe('2026-11-16T08:00:00Z');
        expect(alpha.getAttribute('role')).toBeTruthy();
        expect(el.querySelectorAll('.p-gantt-dependency').length).toBe(1);
        expect(el.querySelector('.p-gantt-time-cell')).toBeTruthy();
    });

    it('writes aria-readonly on the treegrid and the root in read-only mode', async () => {
        const { el, fixture } = await mount();
        expect(el.querySelector('p-gantt-root')!.hasAttribute('aria-readonly')).toBe(false);
        fixture.componentInstance.readOnly.set(true);
        await settle(fixture);
        expect(el.querySelector('p-gantt-root')!.getAttribute('aria-readonly')).toBe('true');
        expect(el.querySelector('.p-gantt-treegrid')!.getAttribute('aria-readonly')).toBe('true');
    });

    it('keeps selection empty in none mode', async () => {
        const { el, fixture } = await mount();
        fixture.componentInstance.mode.set('none');
        await settle(fixture);
        el.querySelector<HTMLElement>('.p-gantt-grid-row[data-task-id="a"] [role=gridcell]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await settle(fixture);
        expect(fixture.componentInstance.selection).toEqual([]);
    });

    it('selects and reveals through the actions of the root', async () => {
        const { fixture } = await mount();
        const root = fixture.componentInstance.root();
        const result = root.actions.select([{ projectId: 'plan', taskId: 'b' }]);
        expect(result.ok).toBe(true);
        await settle(fixture);
        expect(fixture.componentInstance.selection.map((ref) => ref.taskId)).toEqual(['b']);
    });

    it('moves a task from the keyboard with Alt+Arrow and commits it on Enter', async () => {
        const { el, fixture } = await mount();
        const bar = Array.from(el.querySelectorAll<HTMLElement>('.p-gantt-taskbar')).find((item) => item.getAttribute('aria-label')?.includes('Gamma'))!;
        const before = bar.dataset['start'];
        bar.focus();
        bar.dispatchEvent(new KeyboardEvent('keydown', { altKey: true, bubbles: true, key: 'ArrowRight' }));
        await settle(fixture);
        bar.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' }));
        await settle(fixture);
        const moved = Array.from(el.querySelectorAll<HTMLElement>('.p-gantt-taskbar')).find((item) => item.getAttribute('aria-label')?.includes('Gamma'))!;
        expect(moved.dataset['start']).not.toBe(before);
        expect(fixture.componentInstance.commits.length).toBeGreaterThan(0);
    });

    it('cancels a keyboard move with Escape', async () => {
        const { el, fixture } = await mount();
        const find = () => Array.from(el.querySelectorAll<HTMLElement>('.p-gantt-taskbar')).find((item) => item.getAttribute('aria-label')?.includes('Gamma'))!;
        const bar = find();
        const before = bar.dataset['start'];
        bar.focus();
        bar.dispatchEvent(new KeyboardEvent('keydown', { altKey: true, bubbles: true, key: 'ArrowRight' }));
        await settle(fixture);
        bar.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }));
        await settle(fixture);
        expect(find().dataset['start']).toBe(before);
        expect(fixture.componentInstance.commits).toHaveLength(0);
    });

    it('drags a bar with the pointer and writes manual dates on drop', async () => {
        const { el, fixture } = await mount();
        const find = () => Array.from(el.querySelectorAll<HTMLElement>('.p-gantt-taskbar')).find((item) => item.getAttribute('aria-label')?.includes('Gamma'))!;
        const bar = find();
        const rect = bar.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        const before = bar.dataset['start'];
        bar.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, clientX: x, clientY: y, isPrimary: true, pointerId: 1, pointerType: 'mouse' }));
        document.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: x + 120, clientY: y, isPrimary: true, pointerId: 1, pointerType: 'mouse' }));
        await settle(fixture);
        expect(el.querySelector('p-gantt-task-ghost, .p-gantt-ghost')).toBeTruthy();
        document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: x + 120, clientY: y, isPrimary: true, pointerId: 1, pointerType: 'mouse' }));
        await settle(fixture);
        expect(find().dataset['start']).not.toBe(before);
        expect(fixture.componentInstance.commits.length).toBeGreaterThan(0);
    });

    it('does not drag in read-only mode', async () => {
        const { el, fixture } = await mount();
        fixture.componentInstance.readOnly.set(true);
        await settle(fixture);
        const find = () => Array.from(el.querySelectorAll<HTMLElement>('.p-gantt-taskbar')).find((item) => item.getAttribute('aria-label')?.includes('Gamma'))!;
        const bar = find();
        const rect = bar.getBoundingClientRect();
        const before = bar.dataset['start'];
        bar.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, clientX: rect.left + 5, clientY: rect.top + 5, isPrimary: true, pointerId: 1, pointerType: 'mouse' }));
        document.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: rect.left + 150, clientY: rect.top + 5, isPrimary: true, pointerId: 1, pointerType: 'mouse' }));
        document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: rect.left + 150, clientY: rect.top + 5, isPrimary: true, pointerId: 1, pointerType: 'mouse' }));
        await settle(fixture);
        expect(find().dataset['start']).toBe(before);
        expect(fixture.componentInstance.commits).toHaveLength(0);
    });

    it('resizes the grid with the keyboard on the splitter', async () => {
        const { el, fixture } = await mount();
        const splitter = el.querySelector<HTMLElement>('.p-gantt-splitter')!;
        const before = Number(splitter.getAttribute('aria-valuenow'));
        splitter.focus();
        splitter.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowRight' }));
        await settle(fixture);
        expect(Number(splitter.getAttribute('aria-valuenow'))).toBeGreaterThan(before);
        splitter.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Home' }));
        await settle(fixture);
        expect(Number(splitter.getAttribute('aria-valuenow'))).toBe(Number(splitter.getAttribute('aria-valuemin')));
    });

    it('mirrors the layout when the direction is rtl', async () => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideOptimus()] });
        const fixture = TestBed.createComponent(RtlHost);
        document.body.appendChild(fixture.nativeElement);
        fixture.detectChanges();
        await settle(fixture);
        expect(fixture.nativeElement.querySelector('p-gantt-root').getAttribute('dir')).toBe('rtl');
        expect(fixture.nativeElement.querySelector('.p-gantt-grid-row [role=gridcell]')).toBeTruthy();
    });

    it('renders timeline and grid header definitions without an endless change detection loop (NG0103)', async () => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideOptimus()] });
        const errors: unknown[] = [];
        const spy = vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
            errors.push(args);
        });
        try {
            const fixture = TestBed.createComponent(HeaderDefHost);
            document.body.appendChild(fixture.nativeElement);
            fixture.detectChanges();
            await settle(fixture);
            const el = fixture.nativeElement as HTMLElement;
            expect(el.querySelectorAll('.timeline-caption').length).toBeGreaterThan(0);
            expect(el.querySelectorAll('.grid-caption').length).toBeGreaterThan(0);
            expect(errors.map((entry) => String(entry)).filter((text) => text.includes('NG0103'))).toEqual([]);
        } finally {
            spy.mockRestore();
        }
    });
});

@Component({
    standalone: true,
    imports: [GanttModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <p-gantt-root projectId="plan" [value]="model" direction="rtl" [useWorker]="false" style="display: block; height: 300px; width: 900px">
            <p-gantt-workspace><p-gantt-grid /><p-gantt-timeline /></p-gantt-workspace>
        </p-gantt-root>
    `
})
class RtlHost {
    readonly model = plan();
}

@Component({
    standalone: true,
    imports: [GanttModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <p-gantt-root projectId="plan" [value]="model" [useWorker]="false" style="display: block; height: 300px; width: 900px">
            <ng-container *pGanttHeaderDef="'timeline'; let header"
                ><b class="timeline-caption">{{ header.label }}</b></ng-container
            >
            <ng-container *pGanttHeaderDef="'grid'; let header"
                ><b class="grid-caption">{{ header.label }}</b></ng-container
            >
            <p-gantt-workspace><p-gantt-grid /><p-gantt-timeline /></p-gantt-workspace>
        </p-gantt-root>
    `
})
class HeaderDefHost {
    readonly model = plan();
}
