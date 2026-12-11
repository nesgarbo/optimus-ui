/**
 * Test support of the resource parts: a plan with two work resources and a material, a store over it and a minimal `GANTT_ROOT`. Only the tests import it.
 */
import { signal, type Signal, type WritableSignal } from '@angular/core';
import type { GanttActions, GanttContext, GanttModel, GanttReadonly, GanttResourceInteractionEvent, GanttSnapshot, GanttStore, GanttTaskRef, GanttTextOverrides, GanttView } from '@openng/optimus-ui/types/gantt';
import { createGanttModel } from './core/model';
import { createGanttStore } from './core/store';
import { resolveGanttText } from './core/text';
import { GanttDefinitions, type GanttRootApi } from './gantt-context';
import { GanttClasses } from './style/ganttstyle';

/** The text of the original where the engine defaults differ (the formatters of the workload table). */
export const ORIGINAL_TEXT: GanttTextOverrides = {
    formatOverload: (overload, _count, formatted) => `${overload} (${formatted})`,
    formatOverloadLabel: (overload, _count, formatted, resource) => `${overload} (${formatted}), select contributing tasks for ${resource}`,
    formatResourceTimeline: (resources, timeline) => `${resources} / ${timeline}`,
    formatWorkCapacity: (work, capacity) => `${work} / ${capacity}`
};

/** The classes of the part `key`: what the style class of the root answers to `cx`. */
export function classOf(key: string): string | undefined {
    const name = key as keyof typeof GanttClasses;
    return GanttClasses[name];
}

/** The plan of the resource workload page: Survey and Install both use the Field crew on the first day, Inspect uses the Inspection crew on the second. */
export function resourcePlan(): GanttModel {
    const scope = { kind: 'project', projectId: 'field' } as const;
    const resource = (resourceId: string) => ({ projectId: 'field', resourceId, scope: 'project' as const });
    const created = createGanttModel({
        assignments: [
            { contour: { kind: 'flat' }, id: 'survey-crew', kind: 'work', participation: 'driving', projectId: 'field', resource: resource('crew'), task: { projectId: 'field', taskId: 'survey' }, units: '1' },
            { contour: { kind: 'flat' }, id: 'install-crew', kind: 'work', participation: 'driving', projectId: 'field', resource: resource('crew'), task: { projectId: 'field', taskId: 'install' }, units: '1' },
            { contour: { kind: 'flat' }, id: 'inspect-inspection', kind: 'work', participation: 'driving', projectId: 'field', resource: resource('inspection'), task: { projectId: 'field', taskId: 'inspect' }, units: '1' },
            {
                contour: { kind: 'flat' },
                id: 'survey-markers',
                kind: 'material',
                material: { quantity: '2', unit: 'kit' },
                participation: 'report-only',
                projectId: 'field',
                resource: resource('markers'),
                task: { projectId: 'field', taskId: 'survey' }
            }
        ],
        calendars: [{ id: 'standard', name: 'Standard', week: ([1, 2, 3, 4, 5] as const).map((day) => ({ day, shifts: [{ end: '17:00:00', endDay: 0 as const, start: '08:00:00' }] })), zone: 'UTC' }],
        id: 'resource-workload',
        projects: [{ anchor: '2026-11-16T08:00:00Z', calendarId: 'standard', id: 'field', name: 'Field work', settings: { horizon: { end: '2026-11-19T00:00:00Z', start: '2026-11-16T00:00:00Z' } }, zone: 'UTC' }],
        resources: [
            { calendarId: 'standard', capacity: { defaultUnits: '1', periods: [] }, id: 'crew', kind: 'work', name: 'Field crew', scope, zone: 'UTC' },
            { calendarId: 'standard', capacity: { defaultUnits: '1', periods: [] }, id: 'inspection', kind: 'work', name: 'Inspection crew', scope, zone: 'UTC' },
            { id: 'markers', kind: 'material', materialUnit: 'kit', name: 'Lane markers', scope }
        ],
        tasks: [
            { duration: { unit: 'hour', value: 8 }, id: 'survey', name: 'Survey site' },
            { duration: { unit: 'hour', value: 8 }, id: 'install', name: 'Install equipment' },
            { constraint: { at: '2026-11-17T08:00:00Z', kind: 'start-not-before' }, duration: { unit: 'hour', value: 4 }, id: 'inspect', name: 'Inspect equipment' }
        ]
    } as never);
    if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));
    return created.value;
}

/** A fake root over a real store: the signals of the context follow the store, the actions run commands through it. */
export interface FakeRoot {
    readonly api: GanttRootApi;
    readonly store: GanttStore;
    readonly view: WritableSignal<GanttView>;
    readonly selection: WritableSignal<readonly GanttTaskRef[]>;
    readonly readOnly: WritableSignal<boolean>;
    readonly projectId: WritableSignal<string>;
    readonly announcements: string[];
    readonly clicks: GanttResourceInteractionEvent[];
    readonly reports: unknown[];
    readonly selectCalls: (readonly GanttTaskRef[])[];
    readonly snapshot: Signal<GanttReadonly<GanttSnapshot>>;
}

/** Opens a store over `model`, calculates it and builds the root around it. */
export async function createFakeRoot(options: { calculate?: boolean; model?: GanttModel; projectId?: string; text?: GanttTextOverrides; view?: GanttView; zone?: string } = {}): Promise<FakeRoot> {
    const projectId = options.projectId ?? 'field';
    const created = createGanttStore(options.model ?? resourcePlan(), { calculation: { kind: 'project', projectId } });
    if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));
    const store = created.value;
    if (options.calculate !== false) await store.calculate({});
    const snapshot = signal<GanttReadonly<GanttSnapshot>>(store.getSnapshot());
    store.subscribe(() => snapshot.set(store.getSnapshot()));
    const view = signal<GanttView>(options.view ?? 'resources');
    const selection = signal<readonly GanttTaskRef[]>([]);
    const readOnly = signal(false);
    const project = signal(projectId);
    const announcements: string[] = [];
    const clicks: GanttResourceInteractionEvent[] = [];
    const reports: unknown[] = [];
    const selectCalls: (readonly GanttTaskRef[])[] = [];
    const text = signal(resolveGanttText(options.text ?? ORIGINAL_TEXT));
    let counter = 0;
    const actions: Pick<GanttActions, 'execute' | 'select' | 'settled'> = {
        execute: async (commands, execution) =>
            store.transact({ base: store.getVersionContext(), calculationPolicy: execution?.calculationPolicy, commands, id: execution?.id ?? `fake-${++counter}`, origin: execution?.origin ?? { kind: 'api' } } as never),
        select: (tasks) => {
            selectCalls.push(tasks);
            selection.set(tasks);
            return { diagnostics: [], ok: true, value: undefined };
        },
        settled: async (result) => result
    };
    const context: GanttContext = {
        actions: actions as GanttActions,
        displayZone: signal(options.zone ?? 'UTC'),
        locale: signal('en-US'),
        projection: signal({}) as never,
        selection,
        snapshot,
        store: signal(store),
        text,
        view
    };
    const api: GanttRootApi = {
        announce: (message) => void announcements.push(message),
        context,
        cx: (key) => classOf(key),
        defs: new GanttDefinitions(),
        direction: signal<'ltr' | 'rtl'>('ltr'),
        editor: { close: () => undefined, open: () => undefined, task: signal(null) },
        emitResourceClick: (event) => void clicks.push(event),
        focusTask: () => undefined,
        hostElement: document.createElement('div'),
        projectId: project,
        readOnly,
        report: (diagnostics) => void reports.push(diagnostics),
        rows: signal([]),
        snapshot: () => snapshot(),
        timeDirection: signal<'forward' | 'reverse'>('forward'),
        uid: 'test'
    };
    return { announcements, api, clicks, projectId: project, readOnly, reports, selectCalls, selection, snapshot, store, view };
}
