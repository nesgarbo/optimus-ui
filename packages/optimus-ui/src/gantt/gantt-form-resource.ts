import { computed, Directive, effect, inject, input, signal, untracked, type Signal } from '@angular/core';
import type {
    AssignmentQuantity,
    GanttAssignmentFormDraft,
    GanttAssignmentPeriodDraft,
    GanttAssignmentRecord,
    GanttAssignmentRef,
    GanttCommand,
    GanttDiagnostic,
    GanttQuantityDraft,
    GanttReadonly,
    GanttResourceFormDraft,
    GanttResourceRecord,
    GanttResourceRef,
    GanttTaskRecord,
    GanttTaskRef,
    GanttTimeUnit,
    GanttTransactionResult,
    GanttWork,
    PeriodKind
} from '@openng/optimus-ui/types/gantt';
import { diagnostic } from './core/diagnostics';
import { newGanttId } from './gantt-commands';
import { GANTT_EDITOR_CONTEXT } from './gantt-context';
import { GanttFormModel } from './gantt-form';
import { GANTT_TIME_UNITS } from './gantt-form-logic';
import { assignmentDraftOf, capacityOfDraft, decimalEntry, draftImage, emptyPeriod, rangeOfEntry, resourceDraftOf, workOfEntry, type BuildContext } from './gantt-form-resource-logic';
import { assignmentsOf, resourceKey, resourceOf, resourceRefOf } from './gantt-resource-shared';

/** The text of a correction that names no reason: the form asks for one. */
const REASON_REQUIRED = 'Enter a reason for correcting the recorded actuals.';

const emptyResource = (): GanttResourceFormDraft => ({ calendarId: '', capacity: '', materialUnit: '', name: '', periods: [], zone: '' });

/**
 * State and commands of the resource editor: the details and the capacity of one resource, and its assignments (units, quantity, contour, work and actuals). Inside
 * `p-gantt-editor` it falls back to the resource of the chosen assignment of the edited task. Every save is one transaction through the root actions; a change of actuals is
 * committed as a `correct-actuals` command with the reason the user entered.
 *
 * @group Models
 */
@Directive()
export class GanttResourceEditorModel extends GanttFormModel {
    /**
     * Resource to edit. Inside `p-gantt-editor` it falls back to the resource of the chosen assignment of the edited task.
     * @group Props
     */
    readonly resource = input<GanttResourceRef | undefined>(undefined);

    private readonly editorContext = inject(GANTT_EDITOR_CONTEXT, { optional: true });
    private readonly chosen = signal<GanttAssignmentRef | null>(null);
    private readonly draftState = signal<GanttResourceFormDraft>(emptyResource());
    private readonly assignmentState = signal<readonly GanttAssignmentFormDraft[]>([]);
    private readonly taskState = signal<GanttTaskRef | null>(null);
    private readonly unitsState = signal('1');
    private readonly quantityState = signal('1');
    private openKey = '';
    private openImage = '';
    private readonly assignmentImages = new Map<string, string>();

    /** Time units a work quantity can use. */
    readonly units: readonly GanttTimeUnit[] = GANTT_TIME_UNITS;
    /** Assignment of the edited task chosen to find its resource. */
    readonly chosenAssignment: Signal<GanttAssignmentRef | null> = this.chosen.asReadonly();
    /** Resource details and capacity as the user entered them. */
    readonly draft: Signal<GanttResourceFormDraft> = this.draftState.asReadonly();
    /** Assignment drafts of the resource. */
    readonly assignments: Signal<readonly GanttAssignmentFormDraft[]> = this.assignmentState.asReadonly();
    /** Task chosen for a new assignment. */
    readonly selectedTask: Signal<GanttTaskRef | null> = this.taskState.asReadonly();
    /** Units of a new work assignment. */
    readonly newUnits: Signal<string> = this.unitsState.asReadonly();
    /** Quantity of a new material assignment. */
    readonly newQuantity: Signal<string> = this.quantityState.asReadonly();

    /** Assignments of the task in the enclosing `p-gantt-editor`. Empty outside an editor. */
    readonly editorAssignments: Signal<readonly GanttReadonly<GanttAssignmentRecord>[]> = computed(() => {
        const task = this.editorContext?.task();
        if (!task) return [];
        return this.context.snapshot().model.assignments.filter((assignment) => assignment.projectId === task.projectId && assignment.task.taskId === task.id);
    });

    /** The reference of the resource being edited: the input, else the resource of the chosen assignment of the edited task. */
    private readonly target = computed<GanttResourceRef | undefined>(() => {
        const own = this.resource();
        if (own) return own;
        const chosen = this.chosen();
        if (!chosen) return undefined;
        return this.editorAssignments().find((assignment) => assignment.id === chosen.assignmentId && assignment.projectId === chosen.projectId)?.resource as GanttResourceRef | undefined;
    });

    /** Resource being edited, or undefined. */
    readonly record: Signal<GanttReadonly<GanttResourceRecord> | undefined> = computed(() => resourceOf(this.context.snapshot().model, this.target()));

    /** Calendars of the plan. Add your own option for no explicit calendar. */
    readonly calendars: Signal<readonly { id: string; name: string }[]> = computed(() => this.context.snapshot().model.calendars.map(({ id, name }) => ({ id, name })));

    /** Tasks the resource can be assigned to: the tasks of its project that are not summaries. */
    readonly tasks: Signal<readonly GanttReadonly<GanttTaskRecord>[]> = computed(() => {
        const record = this.record();
        if (!record) return [];
        const model = this.context.snapshot().model;
        const projectId = this.root.projectId();
        return model.tasks.filter((task) => (record.scope.kind === 'project' ? task.projectId === record.scope.projectId : task.projectId === projectId) && task.kind !== 'summary' && task.kind !== 'extension');
    });

    constructor() {
        super();
        // A resource that opens, or whose record changes, becomes a fresh draft; a commit that touches something else keeps what the user typed.
        effect(() => {
            const record = this.record();
            this.zone();
            untracked(() => {
                if (!record) {
                    this.openKey = '';
                    this.openImage = '';
                    this.draftState.set(emptyResource());
                    return;
                }
                const key = resourceKey(resourceRefOf(record));
                if (key !== this.openKey) {
                    this.openKey = key;
                    this.openImage = '';
                    this.pinZone();
                    this.resetCivil();
                    this.setIssues([]);
                    this.taskState.set(null);
                }
                const image = resourceDraftOf(record, this.zone());
                const text = JSON.stringify(image);
                if (text === this.openImage) return;
                this.openImage = text;
                this.draftState.set(image);
            });
        });
        effect(() => {
            const record = this.record();
            const model = this.context.snapshot().model;
            const zone = this.zone();
            untracked(() => {
                const previous = new Map(this.assignmentState().map((draft) => [`${draft.record.projectId}\u0000${draft.record.id}`, draft]));
                const next: GanttAssignmentFormDraft[] = [];
                const seen = new Set<string>();
                for (const assignment of record ? assignmentsOf(model, resourceRefOf(record)) : []) {
                    const id = `${assignment.projectId}\u0000${assignment.id}`;
                    const settings = model.projects.find((project) => project.id === assignment.projectId)?.settings;
                    const fresh = assignmentDraftOf(assignment, zone, settings);
                    const image = draftImage(fresh);
                    const kept = previous.get(id);
                    seen.add(id);
                    if (kept && this.assignmentImages.get(id) === image && kept.record === assignment) next.push(kept);
                    else {
                        this.assignmentImages.set(id, image);
                        next.push(fresh);
                    }
                }
                for (const id of [...this.assignmentImages.keys()]) if (!seen.has(id)) this.assignmentImages.delete(id);
                this.assignmentState.set(next);
            });
        });
    }

    /** The date entry at a draft path (`periods.0.start`, `assignments.1.actualPeriods.0.end`), so the civil choices can ask what it means. */
    protected override entryAt(path: string): string {
        const parts = path.split('.');
        const side = parts.pop();
        if (side !== 'start' && side !== 'end') return '';
        if (parts[0] === 'periods') return this.draftState().periods[Number(parts[1])]?.[side] ?? '';
        if (parts[0] === 'assignments') {
            const list = parts[2] === 'actualPeriods' ? this.assignmentState()[Number(parts[1])]?.actualPeriods : this.assignmentState()[Number(parts[1])]?.periods;
            return list?.[Number(parts[3])]?.[side] ?? '';
        }
        return '';
    }

    // ------------------------------------------------------------------------------------------------------------------------------------------
    // Chosen assignment and names
    // ------------------------------------------------------------------------------------------------------------------------------------------

    /** Chooses an assignment of the edited task to edit its resource. */
    chooseAssignment(ref: GanttAssignmentRef | null): void {
        this.chosen.set(ref);
    }

    /** Name of a resource, or its id. */
    resourceName(ref: GanttResourceRef): string {
        return resourceOf(this.context.snapshot().model, ref)?.name ?? ref.resourceId;
    }

    /** Name of a task, or its id. */
    taskName(task: GanttTaskRef): string {
        return this.context.snapshot().model.tasks.find((item) => item.id === task.taskId && item.projectId === task.projectId)?.name ?? task.taskId;
    }

    // ------------------------------------------------------------------------------------------------------------------------------------------
    // Details and capacity
    // ------------------------------------------------------------------------------------------------------------------------------------------

    /** Sets one resource field. */
    field<K extends 'calendarId' | 'name' | 'zone' | 'capacity' | 'materialUnit'>(field: K, value: GanttResourceFormDraft[K]): void {
        this.draftState.update((draft) => ({ ...draft, [field]: value }));
    }

    /** Adds an empty capacity period. */
    addCapacity(): void {
        this.draftState.update((draft) => ({ ...draft, periods: [...draft.periods, { end: '', start: '', units: '' }] }));
    }

    /** Removes a capacity period. */
    removeCapacity(index: number): void {
        this.draftState.update((draft) => ({ ...draft, periods: draft.periods.filter((_, at) => at !== index) }));
        this.resetCivil();
    }

    /** Sets one field of a capacity period. */
    capacityPeriod(index: number, field: 'start' | 'end' | 'units', value: string): void {
        if (field !== 'units') this.clearCivil(`periods.${index}.${field}`);
        this.draftState.update((draft) => ({ ...draft, periods: draft.periods.map((period, at) => (at === index ? { ...period, [field]: value } : period)) }));
    }

    /** Saves the resource details and capacity. Resolves null when nothing was submitted. */
    async save(): Promise<GanttTransactionResult | null> {
        const record = this.record();
        if (!record || !this.enabled()) return null;
        const draft = this.draftState();
        const text = this.text();
        const issues: GanttDiagnostic[] = [];
        const name = draft.name.trim();
        if (name === '') issues.push(diagnostic('invalid-input', text.invalidDraftIdentity, { category: 'format', path: '$.draft.name' }));
        const capacity = record.kind === 'work' ? capacityOfDraft(draft, this.buildContext(), issues) : undefined;
        if (issues.length) {
            this.setIssues(issues);
            return null;
        }
        const next: Record<string, unknown> = { ...record, name };
        this.setOrDrop(next, 'calendarId', draft.calendarId.trim());
        this.setOrDrop(next, 'zone', draft.zone.trim());
        if (record.kind === 'material') this.setOrDrop(next, 'materialUnit', draft.materialUnit.trim());
        if (record.kind === 'work') {
            if (capacity) next['capacity'] = capacity;
            else delete next['capacity'];
        }
        return this.submit([{ collection: 'resources', kind: 'put', record: next as unknown as GanttResourceRecord }]);
    }

    // ------------------------------------------------------------------------------------------------------------------------------------------
    // New assignment
    // ------------------------------------------------------------------------------------------------------------------------------------------

    /** Chooses the task of a new assignment. */
    selectTask(task: GanttTaskRef | null): void {
        this.taskState.set(task);
    }

    /** Sets the units or quantity of a new assignment. */
    setNew(field: 'units' | 'quantity', value: string): void {
        (field === 'units' ? this.unitsState : this.quantityState).set(value);
    }

    /** Assigns the resource to the selected task. Resolves null when nothing was submitted. */
    async assign(): Promise<GanttTransactionResult | null> {
        const record = this.record();
        const task = this.taskState();
        if (!record || !this.enabled()) return null;
        const text = this.text();
        const issues: GanttDiagnostic[] = [];
        if (!task) issues.push(diagnostic('invalid-input', text.taskNotAdded, { category: 'format', path: '$.draft.task' }));
        if (record.kind !== 'work' && record.kind !== 'material') issues.push(diagnostic('unsupported-command', text.actionsUnavailable, { category: 'structure', path: '$.draft.task' }));
        const ref = resourceRefOf(record);
        let units: string | null = '';
        let quantity: string | null = '';
        if (record.kind === 'work') {
            units = decimalEntry(this.unitsState(), 'units', text, issues);
            if (units === '') issues.push(diagnostic('invalid-input', text.invalidDecimal, { category: 'format', path: '$.draft.units' }));
        } else if (record.kind === 'material') {
            quantity = decimalEntry(this.quantityState(), 'units', text, issues);
            if (quantity === '') issues.push(diagnostic('invalid-input', text.invalidDecimal, { category: 'format', path: '$.draft.units' }));
            if (!(record.materialUnit ?? '').trim()) issues.push(diagnostic('invalid-input', text.invalidDecimal, { category: 'format', path: '$.draft.units' }));
        }
        if (issues.length || !task) {
            this.setIssues(issues);
            return null;
        }
        const base = { contour: { kind: 'flat' as const }, id: newGanttId(), projectId: task.projectId, resource: ref, task: { projectId: task.projectId, taskId: task.taskId } };
        const created =
            record.kind === 'work'
                ? { ...base, kind: 'work' as const, participation: 'driving' as const, units: units as string }
                : { ...base, kind: 'material' as const, material: { quantity: quantity as string, unit: (record.materialUnit ?? '').trim() }, participation: 'report-only' as const };
        const result = await this.submit([{ collection: 'assignments', kind: 'put', record: created as unknown as GanttAssignmentRecord }]);
        if (result && (result.status === 'committed' || result.status === 'pending')) this.taskState.set(null);
        return result;
    }

    // ------------------------------------------------------------------------------------------------------------------------------------------
    // Assignment drafts
    // ------------------------------------------------------------------------------------------------------------------------------------------

    /** Sets one plain field of an assignment draft. */
    setAssignment<K extends 'units' | 'materialUnit' | 'reason' | 'contour' | 'quantity'>(index: number, field: K, value: GanttAssignmentFormDraft[K]): void {
        this.patchAssignment(index, (draft) => ({ ...draft, [field]: value }));
    }

    /** Sets the value or unit of an assignment work quantity. */
    assignmentQuantity<K extends 'value' | 'unit' | 'basis'>(index: number, field: AssignmentQuantity, key: K, value: GanttQuantityDraft[K]): void {
        this.patchAssignment(index, (draft) => ({ ...draft, [field]: { ...draft[field], [key]: value } }));
    }

    /** Adds an empty contour or actual period. */
    addPeriod(owner: number, kind: PeriodKind): void {
        if (kind === 'capacity') return this.addCapacity();
        const list = kind === 'actual' ? 'actualPeriods' : 'periods';
        this.patchAssignment(owner, (draft) => ({ ...draft, [list]: [...draft[list], emptyPeriod()] }));
    }

    /** Removes a contour or actual period. */
    removePeriod(owner: number, kind: PeriodKind, index: number): void {
        if (kind === 'capacity') return this.removeCapacity(index);
        const list = kind === 'actual' ? 'actualPeriods' : 'periods';
        this.patchAssignment(owner, (draft) => ({ ...draft, [list]: draft[list].filter((_, at) => at !== index) }));
        this.resetCivil();
    }

    /** Sets one field of a contour or actual period. `workUnit` sets the unit of its work. */
    setPeriod(owner: number, kind: PeriodKind, index: number, field: 'start' | 'end' | 'units' | 'work' | 'workUnit' | 'protected', value: string | boolean): void {
        if (kind === 'capacity') {
            if (field === 'start' || field === 'end' || field === 'units') this.capacityPeriod(index, field, String(value));
            return;
        }
        const list = kind === 'actual' ? 'actualPeriods' : 'periods';
        if (field === 'start' || field === 'end') this.clearCivil(`assignments.${owner}.${list}.${index}.${field}`);
        this.patchAssignment(owner, (draft) => ({
            ...draft,
            [list]: draft[list].map((period, at) => (at === index ? this.patchPeriod(period, field, value) : period))
        }));
    }

    /** Saves one assignment. Actual changes commit as a correction with the entered reason. Resolves null when nothing was submitted. */
    async saveAssignment(index: number): Promise<GanttTransactionResult | null> {
        const draft = this.assignmentState()[index];
        if (!draft || !this.enabled()) return null;
        const model = this.context.snapshot().model;
        const base = draft.record;
        const settings = model.projects.find((project) => project.id === base.projectId)?.settings;
        const initial = assignmentDraftOf(base, this.zone(), settings);
        const dirty = <K extends keyof GanttAssignmentFormDraft>(key: K): boolean => JSON.stringify(draft[key]) !== JSON.stringify(initial[key]);
        const text = this.text();
        const ctx = this.buildContext();
        const issues: GanttDiagnostic[] = [];
        const next: Record<string, unknown> = { ...base };

        if (base.kind === 'work' && dirty('units')) {
            const units = decimalEntry(draft.units, 'units', text, issues);
            if (units === '') delete next['units'];
            else if (units !== null) next['units'] = units;
        }
        if (base.kind === 'material' && (dirty('quantity') || dirty('materialUnit'))) {
            const quantity = decimalEntry(draft.quantity, 'units', text, issues);
            if (quantity === '' || (quantity !== null && !draft.materialUnit.trim())) issues.push(diagnostic('invalid-input', text.invalidDecimal, { category: 'format', path: '$.draft.units' }));
            else if (quantity !== null) next['material'] = { quantity, unit: draft.materialUnit.trim() };
        }
        for (const key of ['work', 'remainingWork'] as const) {
            if (!dirty(key)) continue;
            const value = workOfEntry(draft[key], key, key, ctx, issues);
            if (value === undefined) delete next[key];
            else if (value !== null) next[key] = value;
        }
        if (dirty('contour') || dirty('periods')) this.applyContour(index, draft, next, ctx, issues);

        const actualsChanged = dirty('actualWork') || dirty('actualPeriods');
        if (actualsChanged) {
            const actualWork = workOfEntry(draft.actualWork, 'actualWork', 'actualWork', ctx, issues);
            if (actualWork === undefined) delete next['actualWork'];
            else if (actualWork !== null) next['actualWork'] = actualWork;
            const periods = draft.actualPeriods.map((period, at) => {
                const range = rangeOfEntry(period, `assignments.${index}.actualPeriods.${at}`, 'actualPeriods', ctx, issues);
                const work = workOfEntry(period.work, `actualPeriods.${at}.work`, 'actualPeriods', ctx, issues);
                if (work === undefined) issues.push(diagnostic('invalid-input', text.invalidDecimal, { category: 'format', path: '$.draft.actualPeriods' }));
                return range && work ? { protected: period.protected, range, work } : null;
            });
            if (periods.every((period) => period !== null)) {
                if (periods.length) next['actualPeriods'] = periods;
                else delete next['actualPeriods'];
            }
            if (draft.reason.trim() === '') issues.push(diagnostic('invalid-input', REASON_REQUIRED, { category: 'format', path: '$.draft.actualPeriods' }));
        }
        if (issues.length) {
            this.setIssues(issues);
            return null;
        }
        const record = next as unknown as GanttAssignmentRecord;
        if (!actualsChanged) return this.submit([{ collection: 'assignments', kind: 'put', record }]);
        const task = model.tasks.find((item) => item.id === base.task.taskId && item.projectId === base.task.projectId);
        const command: GanttCommand = { actuals: task?.actuals ?? { segments: [] }, assignments: [record], kind: 'correct-actuals', reason: draft.reason.trim(), task: { projectId: base.task.projectId, taskId: base.task.taskId } };
        return this.submit([command]);
    }

    /** Removes one assignment. Resolves null when nothing was submitted. */
    async removeAssignment(index: number): Promise<GanttTransactionResult | null> {
        const draft = this.assignmentState()[index];
        if (!draft) return null;
        return this.submit([{ collection: 'assignments', key: { id: draft.record.id, kind: 'entity', projectId: draft.record.projectId }, kind: 'remove' }]);
    }

    // ------------------------------------------------------------------------------------------------------------------------------------------

    private buildContext(): BuildContext {
        return { choiceAt: (path) => this.choiceAt(path), text: this.text(), zone: this.zone() };
    }

    private setOrDrop(target: Record<string, unknown>, key: string, value: string): void {
        if (value === '') delete target[key];
        else target[key] = value;
    }

    private patchAssignment(index: number, change: (draft: GanttAssignmentFormDraft) => GanttAssignmentFormDraft): void {
        this.assignmentState.update((list) => list.map((draft, at) => (at === index ? change(draft) : draft)));
    }

    private patchPeriod(period: GanttAssignmentPeriodDraft, field: 'start' | 'end' | 'units' | 'work' | 'workUnit' | 'protected', value: string | boolean): GanttAssignmentPeriodDraft {
        switch (field) {
            case 'work':
                return { ...period, work: { ...period.work, value: String(value) } };
            case 'workUnit':
                return { ...period, work: { ...period.work, unit: value as GanttTimeUnit } };
            case 'protected':
                return { ...period, protected: value === true };
            default:
                return { ...period, [field]: String(value) };
        }
    }

    /** The contour (or the material periods) of an assignment from its draft. */
    private applyContour(index: number, draft: GanttAssignmentFormDraft, next: Record<string, unknown>, ctx: BuildContext, issues: GanttDiagnostic[]): void {
        const text = this.text();
        const base = draft.record;
        const ranges = draft.periods.map((period, at) => rangeOfEntry(period, `assignments.${index}.periods.${at}`, base.kind === 'material' || draft.contour === 'units' ? 'units' : 'work', ctx, issues));
        if (base.kind === 'material') {
            const periods = draft.periods.map((period, at) => {
                const quantity = decimalEntry(period.units, 'units', text, issues);
                if (quantity === '') issues.push(diagnostic('invalid-input', text.invalidDecimal, { category: 'format', path: '$.draft.units' }));
                const range = ranges[at];
                return range && quantity ? { range, value: { quantity, unit: (draft.materialUnit || base.material?.unit || '').trim() } } : null;
            });
            if (periods.every((period) => period !== null)) {
                if (periods.length) next['materialPeriods'] = periods;
                else delete next['materialPeriods'];
            }
            return;
        }
        if (draft.contour === 'flat') next['contour'] = { kind: 'flat' };
        else if (draft.contour === 'units') {
            const periods = draft.periods.map((period, at) => {
                const units = decimalEntry(period.units, 'units', text, issues);
                if (units === '') issues.push(diagnostic('invalid-input', text.invalidDecimal, { category: 'format', path: '$.draft.units' }));
                return ranges[at] && units ? { range: ranges[at], units } : null;
            });
            if (periods.every((period) => period !== null)) next['contour'] = { kind: 'units', periods };
        } else if (draft.contour === 'work') {
            const periods = draft.periods.map((period, at) => {
                const work: GanttWork | undefined | null = workOfEntry(period.work, `periods.${at}.work`, 'work', ctx, issues);
                if (work === undefined) issues.push(diagnostic('invalid-input', text.invalidDecimal, { category: 'format', path: '$.draft.work' }));
                return ranges[at] && work ? { range: ranges[at], work } : null;
            });
            if (periods.every((period) => period !== null)) next['contour'] = { kind: 'work', periods };
        } else next['contour'] = base.contour;
    }
}
