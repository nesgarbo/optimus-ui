import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import type { GanttActions, GanttEditorContext, GanttExportOptions, GanttModel, GanttTaskRef } from '@openng/optimus-ui/types/gantt';
import { afterEach, describe, expect, it } from 'vitest';
import { createGanttModel } from './core/model';
import { GANTT_EDITOR_CONTEXT, GANTT_ROOT } from './gantt-context';
import { createFakeRoot, type FakeRoot } from './gantt-resource-fixture';
import { GanttUIModule } from './gantt-ui-module';

const plan = (): GanttModel => {
    const created = createGanttModel({
        id: 'widgets',
        projects: [{ anchor: '2026-11-16T08:00:00Z', id: 'plan', name: 'Plan', zone: 'UTC' }],
        tasks: [
            { id: 'a', name: 'Alpha', duration: { unit: 'day', value: 1 } },
            { id: 'b', name: 'Beta', duration: { unit: 'day', value: 1 } }
        ],
        dependencies: [{ from: { projectId: 'plan', taskId: 'a' }, id: 'a-b', projectId: 'plan', to: { projectId: 'plan', taskId: 'b' }, type: 'FS' }]
    } as never);
    if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));
    return created.value;
};

async function setup(withEditor = false): Promise<FakeRoot> {
    const fake = await createFakeRoot({ model: plan(), projectId: 'plan', view: 'tasks' });
    const actions = fake.api.context.actions as GanttActions & Record<string, unknown>;
    actions['edit'] = () => ({ diagnostics: [], ok: true, value: undefined });
    const providers: unknown[] = [provideZonelessChangeDetection(), provideOptimus({ theme: { preset: {} } }), { provide: GANTT_ROOT, useValue: fake.api }];
    if (withEditor) {
        const task = signal(fake.snapshot().model.tasks.find(({ id }) => id === 'b')!);
        providers.push({ provide: GANTT_EDITOR_CONTEXT, useValue: { cancel: () => undefined, task } as unknown as GanttEditorContext });
    }
    TestBed.configureTestingModule({ providers: providers as never[] });
    return fake;
}

@Component({ imports: [GanttUIModule], standalone: true, template: `<gantt-toolbar-ui [commandIds]="ids()" />` })
class ToolbarHost {
    readonly ids = signal<readonly never[] | undefined>(undefined);
}

@Component({ imports: [GanttUIModule], standalone: true, template: `<gantt-task-editor-ui [showCalendar]="false"><span ganttDependencyNote class="note">note</span></gantt-task-editor-ui>` })
class TaskEditorHost {}

@Component({ imports: [GanttUIModule], standalone: true, template: `<gantt-dependency-editor-ui />` })
class DependencyHost {}

@Component({ imports: [GanttUIModule], standalone: true, template: `<gantt-conflict-ui /><gantt-output-ui [options]="options" />` })
class OutputHost {
    readonly options: GanttExportOptions = { format: 'svg' } as GanttExportOptions;
}

const strip = (el: Element, selector: string) => Array.from(el.querySelectorAll(selector));

afterEach(() => TestBed.resetTestingModule());

describe('the copied widgets', () => {
    it('renders the toolbar of the contract and drops the authoring controls in a read-only root', async () => {
        const fake = await setup();
        fake.selection.set([{ projectId: 'plan', taskId: 'a' } as GanttTaskRef]);
        const fixture = TestBed.createComponent(ToolbarHost);
        fixture.detectChanges();
        await fixture.whenStable();
        const host = fixture.nativeElement.querySelector('gantt-toolbar-ui') as HTMLElement;
        const group = host.querySelector('div.gantt-primeone-toolbar') as HTMLElement;
        expect(group.getAttribute('role')).toBe('group');
        expect(group.getAttribute('aria-label')).toBe('Plan authoring');
        expect(strip(host, 'button[data-command-id]').map((button) => button.getAttribute('data-command-id'))).toEqual(['undo', 'redo', 'add-task', 'edit']);
        expect(host.querySelector('p-select.gantt-toolbar-view-select')).not.toBeNull();
        expect(host.querySelector('button.gantt-toolbar-more')?.getAttribute('aria-haspopup')).toBe('menu');
        expect((host.querySelector('[data-command-id=undo]') as HTMLButtonElement).disabled).toBe(true);
        expect(host.querySelector('.gantt-toolbar-feedback [role=status]')).not.toBeNull();
        expect(host.querySelector('.gantt-toolbar-feedback [aria-live=assertive]')).not.toBeNull();
        expect(host.querySelectorAll('button[tabindex="0"]').length).toBe(1);
        fake.readOnly.set(true);
        fixture.detectChanges();
        expect(strip(host, 'button[data-command-id]')).toEqual([]);
        expect(host.querySelector('p-select.gantt-toolbar-view-select')).not.toBeNull();
    });

    it('renders only the controls of commandIds', async () => {
        await setup();
        const fixture = TestBed.createComponent(ToolbarHost);
        fixture.componentInstance.ids.set(['edit', 'view'] as never);
        fixture.detectChanges();
        await fixture.whenStable();
        const host = fixture.nativeElement.querySelector('gantt-toolbar-ui') as HTMLElement;
        expect(strip(host, '[data-command-id]').map((el) => el.getAttribute('data-command-id'))).toEqual(['edit', 'view']);
        expect(host.querySelector('.gantt-toolbar-more')).toBeNull();
    });

    it('renders the task editor tabs and the general form', async () => {
        await setup(true);
        const fixture = TestBed.createComponent(TaskEditorHost);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        const host = fixture.nativeElement.querySelector('gantt-task-editor-ui') as HTMLElement;
        expect(host.querySelector('gantt-editor-styles-ui')?.hasAttribute('hidden')).toBe(true);
        const tabs = strip(host, '.gantt-task-editor-tabs > p-tablist p-tab').map((tab) => tab.textContent?.trim());
        expect(tabs).toEqual(['General', 'Advanced scheduling', 'Dependencies']);
        const form = host.querySelector('form') as HTMLFormElement;
        expect(form.id.endsWith('-task')).toBe(true);
        expect((host.querySelector('input[data-gantt-task-name]') as HTMLInputElement).value).toBe('Beta');
        const save = host.querySelector('.gantt-editor-footer .gantt-editor-actions button[type=submit]') as HTMLButtonElement;
        expect(save.textContent?.trim()).toBe('Save task');
        expect(save.getAttribute('form')).toBe(form.id);
        expect(host.querySelector('.gantt-editor-footer .gantt-editor-actions button[type=button]')?.textContent?.trim()).toBe('Cancel');
    });

    it('renders the dependency editor with its links and a hidden add form', async () => {
        await setup(true);
        const fixture = TestBed.createComponent(DependencyHost);
        fixture.detectChanges();
        await fixture.whenStable();
        const host = fixture.nativeElement.querySelector('gantt-dependency-editor-ui') as HTMLElement;
        const section = host.querySelector('section.gantt-dependency-editor') as HTMLElement;
        expect(section.getAttribute('aria-label')).toBe('Task dependencies');
        expect(host.querySelector('.gantt-dependency-count')?.textContent).toBe('1');
        expect(host.querySelector('.gantt-dependency-summary')?.textContent).toBe('Beta');
        const link = host.querySelector('ul.gantt-editor-records.gantt-dependency-links > li.gantt-dependency-link') as HTMLElement;
        expect(link.querySelector('.gantt-dependency-name')?.textContent).toContain('Alpha');
        expect(link.querySelector('.gantt-editor-hint')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Predecessor · Finish to start (FS)');
        expect(link.querySelector('button[data-gantt-remove-dependency]')?.getAttribute('aria-label')).toBe('Remove dependency with Alpha (Plan)');
        const add = host.querySelector('button[data-gantt-add-dependency]') as HTMLButtonElement;
        const form = host.querySelector(`#${add.getAttribute('aria-controls')}`) as HTMLElement;
        expect(form.hidden).toBe(true);
        add.click();
        fixture.detectChanges();
        expect(form.hidden).toBe(false);
        expect((host.querySelector('button[data-gantt-create-dependency]') as HTMLButtonElement).disabled).toBe(true);
    });

    it('renders no conflict, and an output widget whose Create waits for a review', async () => {
        await setup();
        const fixture = TestBed.createComponent(OutputHost);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(fixture.nativeElement.querySelector('gantt-conflict-ui')?.children.length).toBe(0);
        const group = fixture.nativeElement.querySelector('gantt-output-ui.gantt-output-host > div.gantt-output-controls') as HTMLElement;
        expect(group.getAttribute('role')).toBe('group');
        expect(group.getAttribute('aria-label')).toBe('Plan output');
        expect(group.getAttribute('tabindex')).toBe('-1');
        const buttons = group.querySelectorAll('button');
        expect(buttons[0]?.textContent?.trim()).toBe('Review output');
        expect(buttons[1]?.textContent?.trim()).toBe('Create SVG');
        expect((buttons[1] as HTMLButtonElement).disabled).toBe(true);
        expect(buttons[1]?.getAttribute('title')).toBe('Review output and accept every required conversion first');
    });
});
