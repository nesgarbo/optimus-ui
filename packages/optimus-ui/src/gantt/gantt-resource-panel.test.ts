import { ChangeDetectionStrategy, Component, inject, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { GanttLoadResult } from '@openng/optimus-ui/types/gantt';
import { GANTT_RESOURCE_CONTEXT, GANTT_ROOT } from './gantt-context';
import { GanttResourceDef } from './gantt-resource-def';
import { createFakeRoot, type FakeRoot } from './gantt-resource-fixture';
import { GanttResourcePanel } from './gantt-resource-panel';

@Component({
    selector: 'test-chip',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<i class="from-context">{{ context.resource().name }}</i>`
})
class Chip {
    readonly context = inject(GANTT_RESOURCE_CONTEXT);
}

@Component({
    standalone: true,
    imports: [GanttResourcePanel, GanttResourceDef, Chip],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <p-gantt-resource-panel [mode]="mode()" style="max-height: 24rem; flex: none;">
            @if (withDefs()) {
                <span *pGanttResourceDef="'work'; let row" class="work-chip">{{ row.resource.name }} {{ overloads(row.load, row.resource.id) }} <test-chip /></span>
                <span *pGanttResourceDef="'material'; let row" class="material-chip">per {{ row.resource.materialUnit }}</span>
            }
        </p-gantt-resource-panel>
    `
})
class Host {
    readonly mode = signal<'resources' | 'assignments' | undefined>(undefined);
    readonly withDefs = signal(false);
    overloads(load: GanttLoadResult, id: string): number {
        return load.buckets.filter(({ resource }) => resource.resourceId === id).reduce((total, { overloads }) => total + overloads.length, 0);
    }
}

describe('p-gantt-resource-panel', () => {
    let fake: FakeRoot;
    let fixture: ComponentFixture<Host>;
    const panel = (): HTMLElement => fixture.nativeElement.querySelector('p-gantt-resource-panel');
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

    it('writes the markup of the original', () => {
        const host = panel();
        expect(host.className).toBe('p-gantt-resource-panel');
        expect(host.getAttribute('style')).toContain('max-height: 24rem');
        expect(host.hasAttribute('hidden')).toBe(false);
        const section = host.querySelector(':scope > section')!;
        expect(section.getAttribute('aria-label')).toBe('Resources');
        expect(section.querySelector(':scope > h3.p-gantt-resource-title')?.textContent).toBe('Resources');
        const groups = section.querySelectorAll(':scope > section.p-gantt-resource-group');
        expect(groups.length).toBe(3);
        const crew = groups[0]!;
        expect(crew.querySelector(':scope > header.p-gantt-resource-heading > h4 > button.p-gantt-resource-name')?.getAttribute('type')).toBe('button');
        const marker = crew.querySelector('button.p-gantt-resource-name > span.p-gantt-resource-marker')!;
        expect(marker.getAttribute('aria-hidden')).toBe('true');
        expect(crew.querySelector('button.p-gantt-resource-name')?.textContent?.trim()).toBe('Field crew');
        expect([...crew.querySelectorAll(':scope > ul.p-gantt-resource-tasks > li > button.p-gantt-resource-task')].map((button) => button.textContent?.trim())).toEqual(['Survey site', 'Install equipment']);
        const task = crew.querySelector('button.p-gantt-resource-task')!;
        expect(task.getAttribute('type')).toBe('button');
        expect(task.getAttribute('aria-pressed')).toBe('false');
        expect(task.querySelectorAll(':scope > span').length).toBe(1);
        const status = section.querySelector(':scope > div[role=status]')!;
        expect(status.getAttribute('aria-label')).toBe('Resource diagnostics');
        expect(status.children.length).toBe(0);
        expect(crew.querySelector('header > span')).toBeNull();
    });

    it('follows the view of the root and hides in tasks', async () => {
        fake.view.set('tasks');
        await settle();
        expect(panel().hasAttribute('hidden')).toBe(true);
        fixture.componentInstance.mode.set('assignments');
        await settle();
        expect(panel().hasAttribute('hidden')).toBe(false);
        expect(panel().querySelectorAll('.p-gantt-assignment-meta').length).toBeGreaterThan(0);
    });

    it('shows the id and the units of each assignment in the assignments view', async () => {
        fake.view.set('assignments');
        await settle();
        const crew = panel().querySelectorAll('section.p-gantt-resource-group')[0]!;
        const meta = [...crew.querySelectorAll('button.p-gantt-resource-task > span.p-gantt-assignment-meta')].map((item) => [...item.children].map((child) => child.textContent));
        expect(meta).toEqual([
            ['survey-crew', 'Units 1'],
            ['install-crew', 'Units 1']
        ]);
        const markers = panel().querySelectorAll('section.p-gantt-resource-group')[2]!;
        expect(markers.querySelector('.p-gantt-assignment-meta')?.textContent).toContain('2 kit');
    });

    it('selects the task of a line and tells the host', async () => {
        const buttons = panel().querySelectorAll<HTMLButtonElement>('button.p-gantt-resource-task');
        buttons[1]!.click();
        await settle();
        expect(fake.selectCalls.at(-1)).toEqual([{ projectId: 'field', taskId: 'install' }]);
        const after = panel().querySelectorAll('button.p-gantt-resource-task');
        expect([...after].map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false', 'false']);
        expect(fake.clicks.at(-1)?.resource.id).toBe('crew');
        expect(fake.clicks.at(-1)?.view).toBe('resources');
        expect(fake.clicks.at(-1)?.el).toBe(buttons[1]);
    });

    it('selects the tasks of a resource from its name', async () => {
        panel().querySelector<HTMLButtonElement>('button.p-gantt-resource-name')!.click();
        await settle();
        expect(fake.selectCalls.at(-1)).toEqual([
            { projectId: 'field', taskId: 'survey' },
            { projectId: 'field', taskId: 'install' }
        ]);
        expect(fake.clicks.at(-1)?.resource.name).toBe('Field crew');
        // The survey task also sits under the markers: a selection is shared by every line of the task.
        expect(panel().querySelectorAll('button.p-gantt-resource-task[aria-pressed=true]').length).toBe(3);
    });

    it('renders a resource definition beside the name with the payload and the context', async () => {
        fixture.componentInstance.withDefs.set(true);
        await settle();
        const heading = panel().querySelectorAll('section.p-gantt-resource-group')[0]!.querySelector('header')!;
        expect([...heading.children].map((child) => child.tagName.toLowerCase())).toEqual(['h4', 'span']);
        const chip = heading.querySelector('.work-chip')!;
        expect(chip.textContent).toContain('Field crew 1');
        expect(chip.querySelector('.from-context')?.textContent).toBe('Field crew');
        const second = panel().querySelectorAll('section.p-gantt-resource-group')[1]!.querySelector('.work-chip')!;
        expect(second.textContent).toContain('Inspection crew 0');
        expect(panel().querySelectorAll('section.p-gantt-resource-group')[2]!.querySelector('.material-chip')?.textContent).toBe('per kit');
    });

    it('lists no resources as the empty message', async () => {
        fake.projectId.set('missing');
        await settle();
        expect(panel().querySelector('p.p-gantt-resource-empty')?.textContent).toBe('No resources');
        expect(panel().querySelectorAll('section.p-gantt-resource-group').length).toBe(0);
    });
});
