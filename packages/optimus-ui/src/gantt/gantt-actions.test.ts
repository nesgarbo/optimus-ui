import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, viewChild } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import type { GanttModel, GanttProjection } from '@openng/optimus-ui/types/gantt';
import { afterEach, describe, expect, it } from 'vitest';
import { createGanttModel } from './core/model';
import { GanttModule } from './gantt.module';
import { GanttRoot } from './gantt-root';

const plan = (): GanttModel => {
    const created = createGanttModel({
        id: 'actions',
        projects: [{ anchor: '2026-11-16T08:00:00Z', id: 'plan', name: 'Plan', zone: 'UTC' }],
        tasks: [
            { id: 'sum', kind: 'summary', name: 'Phase' },
            { id: 'a', name: 'Alpha', parentId: 'sum', duration: { unit: 'day', value: 2 }, order: 0 },
            { id: 'b', name: 'Beta', parentId: 'sum', duration: { unit: 'day', value: 2 }, order: 1 },
            { id: 'c', name: 'Gamma', duration: { unit: 'day', value: 1 }, order: 1 }
        ]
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
            [(projection)]="projection"
            [(view)]="view"
            [useWorker]="false"
            [readOnly]="readOnly"
            (commit)="commits.push($event)"
            (operationError)="errors.push($event)"
            style="display: block; height: 300px; width: 900px"
        >
            <p-gantt-workspace><p-gantt-grid /><p-gantt-timeline /></p-gantt-workspace>
        </p-gantt-root>
    `
})
class Host {
    readonly model = plan();
    projection: GanttProjection = { columns: [], groupBy: [], search: '', sort: [] };
    view: 'tasks' | 'resources' | 'split' = 'tasks';
    readOnly = false;
    readonly commits: unknown[] = [];
    readonly errors: unknown[][] = [];
    readonly root = viewChild.required(GanttRoot);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
    for (let index = 0; index < 6; index += 1) {
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve, 20));
        fixture.detectChanges();
    }
}

async function mount(configure?: (host: Host) => void): Promise<{ fixture: ComponentFixture<Host>; root: GanttRoot; el: HTMLElement }> {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideOptimus()] });
    const fixture = TestBed.createComponent(Host);
    configure?.(fixture.componentInstance);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    await settle(fixture);
    return { el: fixture.nativeElement, fixture, root: fixture.componentInstance.root() };
}

const names = (el: HTMLElement) => Array.from(el.querySelectorAll<HTMLElement>('.p-gantt-grid-row')).map((row) => row.dataset['taskId']);

describe('GanttActions', () => {
    afterEach(() => {
        TestBed.resetTestingModule();
        document.body.innerHTML = '';
    });

    it('runs commands, commits once and supports undo and redo', async () => {
        const { root, fixture, el } = await mount();
        const result = await root.actions.execute([{ collection: 'tasks', kind: 'put', record: { ...fixture.componentInstance.model.tasks.find((task) => task.id === 'c')!, name: 'Renamed' } as never }]);
        expect(result.status).toBe('committed');
        await settle(fixture);
        expect(fixture.componentInstance.commits).toHaveLength(1);
        expect(el.textContent).toContain('Renamed');
        const undone = await root.actions.undo();
        expect(undone.status).toBe('committed');
        await settle(fixture);
        expect(el.textContent).toContain('Gamma');
        const redone = await root.actions.redo();
        expect(redone.status).toBe('committed');
        await settle(fixture);
        expect(el.textContent).toContain('Renamed');
    });

    it('refuses commands in read-only mode and reports availability', async () => {
        const { root } = await mount((host) => (host.readOnly = true));
        const availability = root.actions.getAvailability('undo');
        expect(availability.enabled).toBe(false);
        const result = await root.actions.execute([{ collection: 'tasks', kind: 'remove', key: { id: 'c', kind: 'entity', projectId: 'plan' } } as never]);
        expect(result.status).toBe('rejected');
    });

    it('sets the expansion, the projection and the view', async () => {
        const { root, fixture, el } = await mount();
        expect(root.actions.setExpanded([]).ok).toBe(true);
        await settle(fixture);
        expect(names(el)).toEqual(['sum', 'c']);
        expect(root.actions.setProjection({ columns: [], groupBy: [], search: 'gamma', sort: [] }).ok).toBe(true);
        await settle(fixture);
        expect(fixture.componentInstance.projection.search).toBe('gamma');
        expect(names(el)).toEqual(['c']);
        expect(root.actions.setView('resources').ok).toBe(true);
        await settle(fixture);
        expect(fixture.componentInstance.view).toBe('resources');
    });

    it('reveals only visible tasks: one under a collapsed summary is not scrolled to', async () => {
        const { root, fixture } = await mount();
        expect(root.actions.reveal({ projectId: 'plan', taskId: 'a' }).ok).toBe(true);
        root.actions.setExpanded([]);
        await settle(fixture);
        const hidden = root.actions.reveal({ projectId: 'plan', taskId: 'a' });
        expect(hidden.ok).toBe(false);
        expect(root.actions.reveal({ projectId: 'plan', taskId: 'c' }).ok).toBe(true);
    });

    it('creates and removes a dependency between two tasks', async () => {
        const { root, fixture } = await mount();
        const linked = await root.actions.linkTasks(
            [
                { projectId: 'plan', taskId: 'a' },
                { projectId: 'plan', taskId: 'c' }
            ],
            new MouseEvent('click')
        );
        expect(linked.status).toBe('committed');
        await settle(fixture);
        expect(root.snapshotSignal().model.dependencies).toHaveLength(1);
        const unlinked = await root.actions.unlinkTasks([
            { projectId: 'plan', taskId: 'a' },
            { projectId: 'plan', taskId: 'c' }
        ]);
        expect(unlinked.status).toBe('committed');
        await settle(fixture);
        expect(root.snapshotSignal().model.dependencies).toHaveLength(0);
    });

    it('answers an unknown task or view with a diagnostic, not a throw', async () => {
        const { root } = await mount();
        const result = root.actions.select([{ projectId: 'plan', taskId: 'missing' }]);
        expect(result.ok).toBe(false);
        expect(() => root.actions.reveal({ projectId: 'nope', taskId: 'x' })).not.toThrow();
    });
});
