import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { GanttAssignmentRecord, GanttEditorContext, GanttReadonly, GanttResourceRecord, GanttResourceRef, GanttTaskRecord } from '@openng/optimus-ui/types/gantt';
import { GANTT_EDITOR_CONTEXT, GANTT_ROOT } from './gantt-context';
import { GanttResourceEditorModel } from './gantt-form-resource';
import { createFakeRoot, type FakeRoot } from './gantt-resource-fixture';

@Component({ selector: 'test-resource-model', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush, template: '' })
class ModelHost extends GanttResourceEditorModel {}

const crew: GanttResourceRef = { projectId: 'field', resourceId: 'crew', scope: 'project' };
const markers: GanttResourceRef = { projectId: 'field', resourceId: 'markers', scope: 'project' };

describe('GanttResourceEditorModel', () => {
    let fake: FakeRoot;
    let fixture: ComponentFixture<ModelHost>;
    let model: ModelHost;
    const settle = async (): Promise<void> => {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    };
    const open = async (ref: GanttResourceRef | undefined): Promise<void> => {
        fixture.componentRef.setInput('resource', ref);
        await settle();
    };
    const resourceOf = (id: string): GanttReadonly<GanttResourceRecord> => fake.store.getSnapshot().model.resources.find((item) => item.id === id)!;
    const assignmentOf = (id: string): GanttReadonly<GanttAssignmentRecord> => fake.store.getSnapshot().model.assignments.find((item) => item.id === id)!;

    const mount = (extra: object[] = []): void => {
        TestBed.configureTestingModule({ imports: [ModelHost], providers: [provideZonelessChangeDetection(), { provide: GANTT_ROOT, useValue: fake.api }, ...extra] });
        fixture = TestBed.createComponent(ModelHost);
        model = fixture.componentInstance;
    };

    beforeEach(async () => {
        fake = await createFakeRoot();
        mount();
        await open(crew);
    });

    it('drafts the resource, its capacity and its assignments', () => {
        expect(model.record()?.name).toBe('Field crew');
        expect(model.draft()).toEqual({ calendarId: 'standard', capacity: '1', materialUnit: '', name: 'Field crew', periods: [], zone: 'UTC' });
        expect(model.assignments().map((item) => item.record.id)).toEqual(['survey-crew', 'install-crew']);
        expect(model.assignments()[0]).toMatchObject({ contour: 'flat', units: '1', reason: '' });
        expect(model.assignments()[0]!.work).toEqual({ basis: 'working', unit: 'hour', value: '' });
        expect(model.calendars().map(({ id }) => id)).toContain('standard');
        expect(model.tasks().map((task) => task.id)).toEqual(['survey', 'install', 'inspect']);
        expect(model.units).toEqual(['second', 'minute', 'hour', 'day', 'week']);
        expect(model.resourceName(crew)).toBe('Field crew');
        expect(model.taskName({ projectId: 'field', taskId: 'survey' })).toBe('Survey site');
        expect(model.taskName({ projectId: 'field', taskId: 'nope' })).toBe('nope');
        expect(model.enabled()).toBe(true);
        expect(model.editorAssignments()).toEqual([]);
    });

    it('has no record without a resource', async () => {
        await open(undefined);
        expect(model.record()).toBeUndefined();
        expect(model.assignments()).toEqual([]);
        expect(await model.save()).toBeNull();
    });

    it('saves the details through one transaction', async () => {
        model.field('name', '  Survey crew ');
        model.field('capacity', '2');
        model.field('zone', '');
        const result = await model.save();
        expect(result?.status).toBe('committed');
        expect(resourceOf('crew')).toMatchObject({ calendarId: 'standard', name: 'Survey crew', capacity: { defaultUnits: '2', periods: [] } });
        expect(resourceOf('crew').zone).toBeUndefined();
        await settle();
        expect(model.draft().name).toBe('Survey crew');
    });

    it('keeps the draft and says why when the name is empty or the units are not a number', async () => {
        model.field('name', ' ');
        expect(await model.save()).toBeNull();
        expect(model.invalid('name')).toBe(true);
        expect(model.messages().length).toBeGreaterThan(0);
        model.field('name', 'Crew');
        model.field('capacity', 'many');
        expect(await model.save()).toBeNull();
        expect(model.invalid('capacity')).toBe(true);
        expect(resourceOf('crew').name).toBe('Field crew');
    });

    it('edits capacity periods in the zone of the entries', async () => {
        model.addCapacity();
        expect(model.draft().periods).toEqual([{ end: '', start: '', units: '' }]);
        model.capacityPeriod(0, 'start', '2026-11-17T08:00');
        model.capacityPeriod(0, 'end', '2026-11-17T17:00');
        model.capacityPeriod(0, 'units', '2');
        const result = await model.save();
        expect(result?.status).toBe('committed');
        expect(resourceOf('crew').capacity?.periods).toEqual([{ range: { end: '2026-11-17T17:00:00.000Z', start: '2026-11-17T08:00:00.000Z' }, units: '2' }]);
        await settle();
        expect(model.draft().periods).toEqual([{ end: '2026-11-17T17:00:00.000', start: '2026-11-17T08:00:00.000', units: '2' }]);
        model.removeCapacity(0);
        expect(model.draft().periods).toEqual([]);
    });

    it('refuses a period that is empty, reversed or typed badly', async () => {
        model.addCapacity();
        expect(await model.save()).toBeNull();
        expect(model.invalid('capacity')).toBe(true);
        model.capacityPeriod(0, 'start', '2026-11-17T17:00');
        model.capacityPeriod(0, 'end', '2026-11-17T08:00');
        model.capacityPeriod(0, 'units', '2');
        expect(await model.save()).toBeNull();
        expect(model.messages().join(' ')).toMatch(/precede|before/);
        model.capacityPeriod(0, 'end', 'tomorrow');
        expect(await model.save()).toBeNull();
        expect(model.issues().length).toBeGreaterThan(0);
    });

    it('assigns the resource to a task', async () => {
        expect(await model.assign()).toBeNull();
        expect(model.messages().length).toBeGreaterThan(0);
        model.selectTask({ projectId: 'field', taskId: 'inspect' });
        model.setNew('units', '0.5');
        const result = await model.assign();
        expect(result?.status).toBe('committed');
        const created = fake.store.getSnapshot().model.assignments.find((item) => item.task.taskId === 'inspect' && item.resource.resourceId === 'crew')!;
        expect(created).toMatchObject({ contour: { kind: 'flat' }, kind: 'work', participation: 'driving', projectId: 'field', units: '0.5' });
        expect(model.selectedTask()).toBeNull();
        await settle();
        expect(model.assignments().length).toBe(3);
    });

    it('assigns a quantity of a material', async () => {
        await open(markers);
        model.selectTask({ projectId: 'field', taskId: 'install' });
        model.setNew('quantity', '3');
        expect((await model.assign())?.status).toBe('committed');
        const created = fake.store.getSnapshot().model.assignments.find((item) => item.task.taskId === 'install' && item.resource.resourceId === 'markers')!;
        expect(created).toMatchObject({ kind: 'material', material: { quantity: '3', unit: 'kit' }, participation: 'report-only' });
    });

    it('saves the units, the work and the contour of an assignment', async () => {
        model.setAssignment(0, 'units', '0.5');
        model.assignmentQuantity(0, 'remainingWork', 'value', '3');
        model.assignmentQuantity(0, 'remainingWork', 'unit', 'hour');
        const result = await model.saveAssignment(0);
        expect(result?.status).toBe('committed');
        expect(assignmentOf('survey-crew')).toMatchObject({ units: '0.5', remainingWork: { unit: 'second', value: '10800' } });
        expect(assignmentOf('survey-crew').work).toBeUndefined();
        await settle();
        model.setAssignment(0, 'contour', 'units');
        model.addPeriod(0, 'units');
        model.setPeriod(0, 'units', 0, 'start', '2026-11-16T08:00');
        model.setPeriod(0, 'units', 0, 'end', '2026-11-16T12:00');
        model.setPeriod(0, 'units', 0, 'units', '1');
        expect((await model.saveAssignment(0))?.status).toBe('committed');
        expect(assignmentOf('survey-crew').contour).toEqual({ kind: 'units', periods: [{ range: { end: '2026-11-16T12:00:00.000Z', start: '2026-11-16T08:00:00.000Z' }, units: '1' }] });
        await settle();
        model.removePeriod(0, 'units', 0);
        model.setAssignment(0, 'contour', 'flat');
        expect((await model.saveAssignment(0))?.status).toBe('committed');
        expect(assignmentOf('survey-crew').contour).toEqual({ kind: 'flat' });
    });

    it('keeps the stored precision of the fields the user did not touch', async () => {
        const before = assignmentOf('survey-crew');
        model.setAssignment(0, 'reason', 'just looking');
        const result = await model.saveAssignment(0);
        expect(result?.status === 'noop' || result?.status === 'committed').toBe(true);
        expect(assignmentOf('survey-crew').work).toEqual(before.work);
    });

    it('commits a change of actuals as a correction with its reason', async () => {
        model.assignmentQuantity(0, 'actualWork', 'value', '4');
        expect(await model.saveAssignment(0)).toBeNull();
        expect(model.invalid('actual')).toBe(true);
        model.setAssignment(0, 'reason', 'Timesheets arrived');
        const commits: string[] = [];
        fake.store.subscribeCommits((commit) => void commits.push(JSON.stringify(commit).includes('Timesheets arrived') ? 'reason' : 'other'));
        const result = await model.saveAssignment(0);
        expect(result?.status).toBe('committed');
        expect(assignmentOf('survey-crew').actualWork).toEqual({ unit: 'second', value: '14400' });
        expect(commits.length).toBe(1);
    });

    it('edits the actual periods of an assignment', async () => {
        model.addPeriod(0, 'actual');
        model.setPeriod(0, 'actual', 0, 'start', '2026-11-16T08:00');
        model.setPeriod(0, 'actual', 0, 'end', '2026-11-16T10:00');
        model.setPeriod(0, 'actual', 0, 'work', '2');
        model.setPeriod(0, 'actual', 0, 'workUnit', 'hour');
        model.setPeriod(0, 'actual', 0, 'protected', true);
        model.setAssignment(0, 'reason', 'Recorded on site');
        expect(model.assignments()[0]!.actualPeriods[0]!.protected).toBe(true);
        const result = await model.saveAssignment(0);
        expect(result?.status).toBe('committed');
        expect(assignmentOf('survey-crew').actualPeriods).toEqual([{ protected: true, range: { end: '2026-11-16T10:00:00.000Z', start: '2026-11-16T08:00:00.000Z' }, work: { unit: 'second', value: '7200' } }]);
    });

    it('removes an assignment', async () => {
        expect((await model.removeAssignment(1))?.status).toBe('committed');
        expect(fake.store.getSnapshot().model.assignments.some((item) => item.id === 'install-crew')).toBe(false);
        await settle();
        expect(model.assignments().map((item) => item.record.id)).toEqual(['survey-crew']);
        expect(await model.removeAssignment(7)).toBeNull();
    });

    it('does not submit in a read-only plan', async () => {
        fake.readOnly.set(true);
        expect(model.enabled()).toBe(false);
        model.field('name', 'Crew');
        expect(await model.save()).toBeNull();
        expect(await model.removeAssignment(0)).toBeNull();
        expect(resourceOf('crew').name).toBe('Field crew');
    });
});

describe('GanttResourceEditorModel in the editor', () => {
    it('falls back to the resource of the chosen assignment of the edited task', async () => {
        const fake = await createFakeRoot();
        const task = signal<GanttReadonly<GanttTaskRecord>>(fake.store.getSnapshot().model.tasks.find(({ id }) => id === 'survey')!);
        const editor = { task } as unknown as GanttEditorContext;
        TestBed.configureTestingModule({ imports: [ModelHost], providers: [provideZonelessChangeDetection(), { provide: GANTT_ROOT, useValue: fake.api }, { provide: GANTT_EDITOR_CONTEXT, useValue: editor }] });
        const fixture = TestBed.createComponent(ModelHost);
        const model = fixture.componentInstance;
        fixture.detectChanges();
        await fixture.whenStable();
        expect(model.editorAssignments().map((item) => item.id)).toEqual(['survey-crew', 'survey-markers']);
        expect(model.record()).toBeUndefined();
        model.chooseAssignment({ assignmentId: 'survey-markers', projectId: 'field' });
        fixture.detectChanges();
        expect(model.chosenAssignment()).toEqual({ assignmentId: 'survey-markers', projectId: 'field' });
        expect(model.record()?.name).toBe('Lane markers');
        fixture.componentRef.setInput('resource', { projectId: 'field', resourceId: 'crew', scope: 'project' });
        fixture.detectChanges();
        expect(model.record()?.name).toBe('Field crew');
    });
});

describe('GanttResourceEditorModel in another zone', () => {
    it('reads the entries in the display zone and asks which instant a repeated time means', async () => {
        const fake = await createFakeRoot({ zone: 'Europe/Madrid' });
        TestBed.configureTestingModule({ imports: [ModelHost], providers: [provideZonelessChangeDetection(), { provide: GANTT_ROOT, useValue: fake.api }] });
        const fixture = TestBed.createComponent(ModelHost);
        const model = fixture.componentInstance;
        fixture.componentRef.setInput('resource', crew);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(model.zone()).toBe('Europe/Madrid');
        model.addCapacity();
        model.capacityPeriod(0, 'start', '2026-10-25T02:30');
        model.capacityPeriod(0, 'end', '2026-10-25T04:00');
        model.capacityPeriod(0, 'units', '2');
        expect(model.civilChoices('periods.0.start').map((option) => option.choice)).toEqual([{ occurrence: 'earlier' }, { occurrence: 'later' }]);
        expect(await model.save()).toBeNull();
        expect(model.issues().length).toBeGreaterThan(0);
        model.chooseCivil('periods.0.start', { occurrence: 'later' });
        expect(model.civilChoices('periods.0.start').map((option) => option.selected)).toEqual([false, true]);
        expect((await model.save())?.status).toBe('committed');
        const stored = fake.store.getSnapshot().model.resources.find(({ id }) => id === 'crew')!;
        expect(stored.capacity?.periods[0]?.range).toEqual({ end: '2026-10-25T03:00:00.000Z', start: '2026-10-25T01:30:00.000Z' });
        model.capacityPeriod(0, 'start', '2026-10-25T03:00');
        expect(model.civilChoices('periods.0.start')).toEqual([]);
    });
});
