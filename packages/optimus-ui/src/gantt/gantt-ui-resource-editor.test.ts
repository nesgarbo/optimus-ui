import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { GanttResourceRef } from '@openng/optimus-ui/types/gantt';
import { GANTT_ROOT } from './gantt-context';
import { createFakeRoot, type FakeRoot } from './gantt-resource-fixture';
import { GanttResourceEditorUI } from './gantt-ui-resource-editor';

@Component({
    standalone: true,
    imports: [GanttResourceEditorUI],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<gantt-resource-editor-ui [resource]="resource()" />`
})
class Host {
    readonly resource = signal<GanttResourceRef | undefined>({ projectId: 'field', resourceId: 'crew', scope: 'project' });
}

describe('gantt-resource-editor-ui', () => {
    let fake: FakeRoot;
    let fixture: ComponentFixture<Host>;
    const editor = (): HTMLElement => fixture.nativeElement.querySelector('gantt-resource-editor-ui');
    const settle = async (): Promise<void> => {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
        await fixture.whenStable();
    };
    const tab = (name: string): HTMLElement => [...editor().querySelectorAll<HTMLElement>('[role=tab]')].find((item) => item.textContent?.trim() === name)!;
    const open = async (name: string): Promise<void> => {
        tab(name).click();
        await settle();
    };
    const type = async (input: HTMLInputElement, value: string): Promise<void> => {
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await settle();
    };
    const save = (): HTMLButtonElement => editor().querySelector<HTMLButtonElement>('.gantt-editor-actions > button.gantt-editor-action')!;

    beforeEach(async () => {
        fake = await createFakeRoot();
        TestBed.configureTestingModule({ imports: [Host], providers: [provideZonelessChangeDetection(), { provide: GANTT_ROOT, useValue: fake.api }] });
        fixture = TestBed.createComponent(Host);
        await settle();
    });

    it('writes the tabs, the details and the footer of the original', () => {
        const host = editor();
        expect(host.firstElementChild?.tagName.toLowerCase()).toBe('gantt-editor-styles-ui');
        expect(host.firstElementChild?.hasAttribute('hidden')).toBe(true);
        const tabs = host.querySelector(':scope > p-tabs')!;
        expect(tabs.classList.contains('gantt-resource-editor')).toBe(true);
        expect(tabs.classList.contains('gantt-resource-editor-tabs')).toBe(true);
        expect(tabs.classList.contains('p-tabs')).toBe(true);
        expect(tabs.querySelector('[role=tablist]')?.getAttribute('aria-label')).toBe('Resource editor sections');
        const names = [...tabs.querySelectorAll('p-tab')].map((item) => item.textContent?.trim());
        expect(names).toEqual(['Details', 'Capacity', 'Assignments']);
        expect([...tabs.querySelectorAll('p-tab')].every((item) => item.classList.contains('gantt-resource-editor-tab'))).toBe(true);
        expect(tab('Details').getAttribute('aria-selected')).toBe('true');
        expect(tab('Capacity').getAttribute('aria-selected')).toBe('false');
        const panels = tabs.querySelector('p-tabpanels')!;
        expect(panels.className).toContain('gantt-resource-editor-panels');
        const [details, capacity, assignments] = [...panels.querySelectorAll('p-tabpanel')];
        for (const panel of [details!, capacity!, assignments!]) {
            expect(panel.classList.contains('gantt-resource-editor-panel')).toBe(true);
            expect(panel.classList.contains('gantt-resource-content')).toBe(true);
            expect(panel.getAttribute('role')).toBe('tabpanel');
        }
        expect(capacity!.hasAttribute('hidden')).toBe(true);
        expect(capacity!.children.length).toBe(0);
        const heading = details!.querySelector(':scope > h2')!;
        expect(heading.textContent).toBe('Details');
        expect(heading.hasAttribute('data-resource-heading')).toBe(true);
        expect(heading.getAttribute('tabindex')).toBe('-1');
        expect(heading.className).toBe('gantt-resource-editor-heading');
        const fieldset = details!.querySelector(':scope > fieldset.gantt-editor-fieldset')!;
        expect(fieldset.getAttribute('aria-label')).toBe('Resource details');
        const labels = [...fieldset.querySelectorAll('label.gantt-editor-field')].map((label) => label.firstChild?.textContent?.trim());
        expect(labels).toEqual(['Resource name', 'Resource calendar', 'IANA timezone']);
        const name = fieldset.querySelector<HTMLInputElement>(':scope > label > input.gantt-editor-control')!;
        expect(name.value).toBe('Field crew');
        expect(fieldset.querySelector('.gantt-editor-fields.gantt-editor-fields-paired > label > p-select')?.getAttribute('ariaLabel') ?? fieldset.querySelector('p-select [role=combobox]')?.getAttribute('aria-label')).toBe('Resource calendar');
        expect(fieldset.querySelectorAll('input.gantt-editor-control')[1]?.getAttribute('value') ?? (fieldset.querySelectorAll('input.gantt-editor-control')[1] as HTMLInputElement).value).toBe('UTC');
        const footer = tabs.querySelector(':scope > div.gantt-resource-footer.gantt-resource-editor-footer')!;
        expect(footer.querySelector(':scope > div.gantt-editor-actions > button.gantt-editor-action')?.textContent?.trim()).toBe('Save resource');
        expect(host.querySelector('p-message')).toBeNull();
    });

    it('saves the details of the resource', async () => {
        await type(editor().querySelector<HTMLInputElement>('fieldset input.gantt-editor-control')!, 'Survey crew');
        save().click();
        await settle();
        expect(fake.store.getSnapshot().model.resources.find(({ id }) => id === 'crew')?.name).toBe('Survey crew');
        expect(editor().querySelector('p-message')).toBeNull();
    });

    it('shows what a refused save says and marks the field', async () => {
        await type(editor().querySelector<HTMLInputElement>('fieldset input.gantt-editor-control')!, '');
        save().click();
        await settle();
        const message = editor().querySelector('p-message.gantt-editor-message')!;
        expect(message.querySelector('ul.gantt-editor-message-list li')).not.toBeNull();
        expect(save().getAttribute('aria-describedby')).toBe(message.id);
        expect(editor().querySelector('fieldset input.gantt-editor-control')?.getAttribute('aria-invalid')).toBe('true');
    });

    it('edits the capacity and its periods', async () => {
        await open('Capacity');
        const panel = editor().querySelector('p-tabpanel#' + CSS.escape(tab('Capacity').getAttribute('aria-controls')!))!;
        expect(panel.querySelector('h2')?.textContent).toBe('Capacity');
        const units = panel.querySelector<HTMLInputElement>('fieldset[aria-label="Resource capacity"] input')!;
        expect(units.value).toBe('1');
        await type(units, '3');
        panel.querySelector<HTMLButtonElement>('button.gantt-resource-add-period')!.click();
        await settle();
        const period = panel.querySelector('fieldset.gantt-resource-record-fields')!;
        expect(period.getAttribute('aria-label')).toBe('Capacity period 1');
        expect(period.querySelectorAll('gantt-date-picker-ui').length).toBe(2);
        expect(period.textContent).toContain('Start (UTC)');
        expect(period.textContent).toContain('End (UTC)');
        expect(fake.store.getSnapshot().model.resources.find(({ id }) => id === 'crew')?.capacity?.defaultUnits).toBe('1');
        save().click();
        await settle();
        expect(editor().querySelector('p-message')).not.toBeNull();
    });

    it('lists the assignments, opens one and saves it', async () => {
        await open('Assignments');
        const panel = editor().querySelector('p-tabpanel#' + CSS.escape(tab('Assignments').getAttribute('aria-controls')!))!;
        const records = [...panel.querySelectorAll<HTMLButtonElement>('ul.gantt-editor-records > li > button.gantt-resource-record')];
        expect(records.map((button) => button.querySelector('.gantt-resource-record-name')?.textContent?.replace(/\s+/g, ' ').trim())).toEqual(['Survey site · Units 1', 'Install equipment · Units 1']);
        expect(records[0]!.classList.contains('p-button')).toBe(true);
        expect(records[0]!.getAttribute('aria-expanded')).toBe('false');
        records[0]!.click();
        await settle();
        expect(records[0]!.getAttribute('aria-expanded')).toBe('true');
        expect(records[0]!.querySelector('svg.gantt-assignment-chevron')?.classList.contains('gantt-assignment-expanded')).toBe(true);
        const fields = panel.querySelector('li > .gantt-resource-record-fields')!;
        expect(fields.querySelectorAll('section.gantt-assignment-section > h3').length).toBeGreaterThanOrEqual(3);
        const units = fields.querySelector<HTMLInputElement>('input[inputmode=decimal]')!;
        expect(units.value).toBe('1');
        await type(units, '0.5');
        fields.querySelector<HTMLButtonElement>('.gantt-resource-assignment-actions > button.gantt-resource-update')!.click();
        await settle();
        expect(fake.store.getSnapshot().model.assignments.find(({ id }) => id === 'survey-crew')?.units).toBe('0.5');
        await settle();
        const rm = panel.querySelector<HTMLButtonElement>('li > .gantt-resource-record-fields .gantt-resource-assignment-actions > button:last-child')!;
        rm.click();
        await settle();
        expect(fake.store.getSnapshot().model.assignments.some(({ id }) => id === 'survey-crew')).toBe(false);
    });

    it('assigns the resource to a task from the form', async () => {
        await open('Assignments');
        const panel = editor().querySelector('p-tabpanel#' + CSS.escape(tab('Assignments').getAttribute('aria-controls')!))!;
        expect(panel.querySelector('h3.gantt-resource-subheading')?.textContent).toBe('Add assignment');
        const model = fixture.debugElement.children[0]!.componentInstance as GanttResourceEditorUI;
        model.selectTask({ projectId: 'field', taskId: 'inspect' });
        await settle();
        const assign = [...panel.querySelectorAll<HTMLButtonElement>('.gantt-resource-assignment-actions > button')].find((button) => button.textContent?.trim() === 'Assign')!;
        assign.click();
        await settle();
        expect(fake.store.getSnapshot().model.assignments.some(({ task, resource }) => task.taskId === 'inspect' && resource.resourceId === 'crew')).toBe(true);
    });

    it('asks for a resource when none is given', async () => {
        fixture.componentInstance.resource.set(undefined);
        await settle();
        expect(editor().querySelector('p-tabs')).toBeNull();
        expect(editor().querySelector('p.gantt-editor-hint')?.textContent).toBe('No resource to edit.');
    });
});
