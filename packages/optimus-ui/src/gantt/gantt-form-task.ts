import { computed, Directive, effect, inject, signal, untracked, type Signal } from '@angular/core';
import type {
    GanttActualsFormDraft,
    GanttActuals,
    GanttActualSegment,
    GanttCommand,
    GanttConstraint,
    GanttConstraintKind,
    GanttDiagnostic,
    GanttDuration,
    GanttFormField,
    GanttInstant,
    GanttProjectSettings,
    GanttQuantityDraft,
    GanttReadonly,
    GanttSegment,
    GanttTaskEditorSection,
    GanttTaskFormDraft,
    GanttTaskRecord,
    GanttTaskRef,
    GanttTimeUnit,
    GanttTransactionResult,
    GanttWork,
    GanttZone
} from '@openng/optimus-ui/types/gantt';
import { diagnostic } from './core/diagnostics';
import { GANTT_EDITOR_CONTEXT } from './gantt-context';
import { GanttFormModel } from './gantt-form';
import { civilEntry, fieldOfDiagnostic, fractionOfPercent, GANTT_TIME_UNITS, percentEntry, quantityDraft, quantityOfDraft, resolveCivil } from './gantt-form-logic';

const EMPTY_QUANTITY = (basis: 'working' | 'elapsed' = 'working', unit: GanttTimeUnit = 'hour'): GanttQuantityDraft => ({ basis, unit, value: '' });

/** The sections of the task editor, in the order the tabs show them. */
export const GANTT_TASK_EDITOR_SECTIONS: readonly GanttTaskEditorSection[] = ['general', 'schedule', 'constraints', 'effort', 'actual-progress', 'remaining-time', 'protected', 'splits', 'advanced', 'dependencies', 'calendar'];

/** The section a form field belongs to. */
const SECTION_OF_FIELD: Partial<Record<GanttFormField, GanttTaskEditorSection>> = {
    task: 'general',
    name: 'general',
    kind: 'general',
    start: 'general',
    duration: 'general',
    physical: 'general',
    dates: 'schedule',
    finish: 'schedule',
    constraint: 'constraints',
    deadline: 'constraints',
    work: 'effort',
    units: 'effort',
    actual: 'actual-progress',
    actualWork: 'actual-progress',
    remainingDuration: 'remaining-time',
    remainingWork: 'remaining-time',
    splits: 'splits',
    dependency: 'dependencies',
    lag: 'dependencies',
    calendar: 'calendar'
};

const CONSTRAINT_KINDS: readonly GanttConstraintKind[] = ['asap', 'alap', 'must-start', 'must-finish', 'start-not-before', 'start-not-after', 'finish-not-before', 'finish-not-after'];

/**
 * Task editor state and commands. Extend it inside `p-gantt-editor`.
 *
 * It keeps the raw entries of the task (a draft whose dates are wall times in `zone()` and whose quantities are text), checks them when you save, and sends one transaction through the
 * root actions: the changed record, plus a date command for each edge you moved. A save closes the editor when the store commits it; a rejected save keeps the draft and its issues.
 *
 * @group Models
 */
@Directive()
export class GanttTaskEditorModel extends GanttFormModel {
    protected readonly editor = inject(GANTT_EDITOR_CONTEXT);

    private readonly draftState = signal<GanttTaskFormDraft>(this.blankDraft());
    private readonly actualState = signal<GanttActualsFormDraft>(this.blankActual());
    private readonly sectionState = signal<GanttTaskEditorSection>('general');
    /** The segments the draft will save: `null` leaves them as they are. */
    private readonly segmentsState = signal<readonly GanttSegment[] | null>(null);
    /** The stored actuals when the draft opened, to tell what a correction changes. */
    private baseline = '';
    private openedKey = '';

    /** Raw task fields as the user entered them. */
    readonly draft: Signal<GanttTaskFormDraft> = this.draftState.asReadonly();
    /** Raw actuals correction fields. */
    readonly actual: Signal<GanttActualsFormDraft> = this.actualState.asReadonly();
    /** Current editor section. */
    readonly section: Signal<GanttTaskEditorSection> = this.sectionState.asReadonly();
    /** Constraint kinds a task can author. */
    readonly constraintKinds: readonly GanttConstraintKind[] = CONSTRAINT_KINDS;
    /** Time units a quantity can use. */
    readonly units: readonly GanttTimeUnit[] = GANTT_TIME_UNITS;

    /** Calendars of the plan. Add your own option for the project calendar. */
    readonly calendars: Signal<readonly { id: string; name: string }[]> = computed(() => this.context.snapshot().model.calendars.map(({ id, name }) => ({ id, name })));
    /** Whether the task finish is authored. When false the editor offers duration first. */
    readonly authoredFinish: Signal<boolean> = computed(() => this.editor.task().finish !== undefined);
    /** Whether the drafted task kind has a duration. Milestones and summaries do not. */
    readonly hasDuration: Signal<boolean> = computed(() => this.draftState().kind === 'task');
    /** Start and finish to show: the entered value, or the task's current dates. */
    readonly dates: Signal<{ finish: string; start: string }> = computed(() => {
        const draft = this.draftState();
        const zone = this.zone();
        const task = this.editor.task();
        const schedule = this.scheduleOf(task);
        return { finish: draft.finish ?? civilEntry(schedule?.finish ?? task.finish, zone), start: draft.start ?? civilEntry(schedule?.start ?? task.start, zone) };
    });
    /** Duration to show: the entered value, or the calculated duration. */
    readonly displayDuration: Signal<GanttQuantityDraft> = computed(() => {
        const draft = this.draftState().duration;
        if (draft.value !== '') return draft;
        const task = this.editor.task();
        return quantityDraft(this.scheduleOf(task)?.duration ?? task.duration, this.settingsOf(task), draft.basis, draft.unit);
    });
    /** Work to show: the entered value, or the calculated work. */
    readonly displayWork: Signal<GanttQuantityDraft> = computed(() => {
        const draft = this.draftState().work;
        if (draft.value !== '') return draft;
        const task = this.editor.task();
        return quantityDraft(this.scheduleOf(task)?.work ?? task.work, this.settingsOf(task), 'working', draft.unit);
    });
    /** Physical completion to show, as a percentage. */
    readonly displayProgress: Signal<string> = computed(() => this.draftState().physical || '0');

    constructor() {
        super();
        this.open();
        effect(() => {
            // The task is gone (null) while the editor is closing: there is nothing to open then.
            const task = this.editor.task() as GanttReadonly<GanttTaskRecord> | null;
            if (!task) return;
            const key = `${task.projectId}\u0000${task.id}`;
            untracked(() => {
                if (key !== this.openedKey) this.open();
            });
        });
    }

    protected override entryAt(path: string): string {
        switch (path) {
            case 'start':
                return this.dates().start;
            case 'finish':
                return this.dates().finish;
            case 'deadline':
                return this.draftState().deadline;
            case 'constraintAt':
                return this.draftState().constraintAt;
            case 'actual.start':
                return this.actualState().start;
            case 'actual.finish':
                return this.actualState().finish;
            default: {
                const match = /^actual\.segments\.(\d+)\.range\.(start|end)$/.exec(path);
                const segment = match ? this.actualState().segments[Number(match[1])] : undefined;
                return segment && match ? segment.range[match[2] as 'start' | 'end'] : '';
            }
        }
    }

    /** Sets one plain task field. */
    set<
        K extends
            | 'calendarId'
            | 'name'
            | 'participation'
            | 'resourceCalendars'
            | 'kind'
            | 'wbs'
            | 'active'
            | 'placement'
            | 'mode'
            | 'effortMode'
            | 'start'
            | 'finish'
            | 'duration'
            | 'work'
            | 'deadline'
            | 'intent'
            | 'splitFirst'
            | 'splitSecond'
            | 'physical'
            | 'constraintKind'
            | 'constraintAt'
    >(field: K, value: GanttTaskFormDraft[K]): void {
        this.draftState.update((draft) => ({ ...draft, [field]: value }));
        if (field === 'start' || field === 'finish' || field === 'deadline' || field === 'constraintAt') this.clearCivil(field);
        if (field === 'kind' && value === 'milestone' && this.hasSegments()) this.addIssue('merge-splits-before-milestone', this.text().mergeSplitsBeforeMilestone, 'kind');
    }

    /** Toggles whether the task is active. */
    toggleActive(): void {
        this.draftState.update((draft) => ({ ...draft, active: !draft.active }));
    }

    /** Sets the value, unit or basis of a duration, work or split entry. */
    setQuantity<K extends 'value' | 'unit' | 'basis'>(field: 'duration' | 'work' | 'splitFirst' | 'splitSecond' | 'remainingDuration' | 'remainingWork', key: K, value: GanttQuantityDraft[K]): void {
        if (field === 'remainingDuration' || field === 'remainingWork') {
            this.setActualQuantity(field, key, value);
            return;
        }
        this.draftState.update((draft) => ({ ...draft, [field]: { ...draft[field], [key]: value } }));
    }

    /** Shows a section. */
    showSection(id: GanttTaskEditorSection): void {
        this.sectionState.set(id);
    }

    /** Whether a current issue belongs to a section. */
    sectionHasError(id: GanttTaskEditorSection): boolean {
        return this.issues().some((item) => {
            const field = fieldOfDiagnostic(item);
            return field !== null && SECTION_OF_FIELD[field] === id;
        });
    }

    /** Discards the draft and closes the editor. */
    cancel(): void {
        this.moveOn();
        this.editor.cancel();
    }

    // ------------------------------------------------------------------------------------------------------------------------------------------
    // Splits
    // ------------------------------------------------------------------------------------------------------------------------------------------

    /** Splits the drafted task into the two entered segments. */
    split(): void {
        const first = quantityOfDraft(this.draftState().splitFirst, 'duration', 'splitFirst', this.text());
        const second = quantityOfDraft(this.draftState().splitSecond, 'duration', 'splitSecond', this.text());
        const issues: GanttDiagnostic[] = [];
        if (first.ok === false) issues.push(this.splitIssue(first.diagnostic, 'splitFirst'));
        if (second.ok === false) issues.push(this.splitIssue(second.diagnostic, 'splitSecond'));
        if (first.ok && first.value === null) issues.push(diagnostic('invalid-input', this.text().invalidDuration, { path: '$.draft.splits.first' }));
        if (second.ok && second.value === null) issues.push(diagnostic('invalid-input', this.text().invalidDuration, { path: '$.draft.splits.second' }));
        if (issues.length || !first.ok || !second.ok || !first.value || !second.value) {
            this.setIssues(issues);
            return;
        }
        if (this.draftState().kind === 'milestone') {
            this.setIssues([diagnostic('invalid-input', this.text().mergeSplitsBeforeMilestone, { path: '$.draft.kind' })]);
            return;
        }
        const task = this.editor.task();
        const base = `${task.id}-part`;
        const make = (index: number, duration: GanttDuration): GanttSegment => ({ duration, id: `${base}-${index + 1}`, locked: false, order: index, origin: { kind: 'authored' } });
        this.segmentsState.set([make(0, first.value as GanttDuration), make(1, second.value as GanttDuration)]);
        this.setIssues([]);
    }

    /** Merges the drafted task segments. */
    merge(): void {
        this.segmentsState.set([]);
        this.draftState.update((draft) => ({ ...draft, splitFirst: EMPTY_QUANTITY(draft.duration.basis), splitSecond: EMPTY_QUANTITY(draft.duration.basis) }));
    }

    /** The segments of the drafted task: the ones the user entered, or the stored ones. */
    segments(): readonly GanttReadonly<GanttSegment>[] {
        return this.segmentsState() ?? this.editor.task().segments;
    }

    private hasSegments(): boolean {
        return this.segments().length > 0;
    }

    private splitIssue(source: GanttDiagnostic, field: string): GanttDiagnostic {
        return { ...source, path: `$.draft.splits.${field === 'splitFirst' ? 'first' : 'second'}` };
    }

    // ------------------------------------------------------------------------------------------------------------------------------------------
    // Actuals
    // ------------------------------------------------------------------------------------------------------------------------------------------

    /** Sets the actual start, actual finish or correction reason. */
    setActual(field: 'start' | 'finish' | 'reason', value: string): void {
        this.actualState.update((actual) => ({ ...actual, [field]: value }));
        if (field !== 'reason') this.clearCivil(`actual.${field}`);
    }

    /** Sets the value, unit or basis of an actual quantity. */
    setActualQuantity<K extends 'value' | 'unit' | 'basis'>(field: 'duration' | 'work' | 'remainingDuration' | 'remainingWork', key: K, value: GanttQuantityDraft[K]): void {
        this.actualState.update((actual) => ({ ...actual, [field]: { ...actual[field], [key]: value } }));
    }

    /** Sets one edge of a protected actual interval. */
    actualSegment(index: number, edge: 'start' | 'end', value: string): void {
        this.actualState.update((actual) => ({ ...actual, segments: actual.segments.map((segment, at) => (at === index ? { ...segment, range: { ...segment.range, [edge]: value } } : segment)) }));
        this.clearCivil(`actual.segments.${index}.range.${edge}`);
    }

    /** Adds a protected actual interval over the actual dates and returns its id. */
    addInterval(): string | null {
        const actual = this.actualState();
        if (actual.start.trim() === '' || actual.finish.trim() === '') return null;
        const used = new Set(actual.segments.map(({ id }) => id));
        let index = actual.segments.length + 1;
        while (used.has(`${this.editor.task().id}-actual-${index}`)) index++;
        const id = `${this.editor.task().id}-actual-${index}`;
        this.actualState.update((state) => ({ ...state, segments: [...state.segments, { id, protected: true, range: { end: state.finish, start: state.start } }] }));
        return id;
    }

    /** Whether a section has actuals changes that need a correction. */
    canCorrect(section: GanttTaskEditorSection): boolean {
        if (section !== 'actual-progress' && section !== 'remaining-time' && section !== 'protected') return false;
        const task = this.editor.task();
        const stored = this.actualOf(task);
        const now = this.actualState();
        const clean = (draft: GanttActualsFormDraft) => JSON.stringify({ ...draft, reason: '' });
        return clean(now) !== clean(stored);
    }

    /** Commits the actuals correction. Resolves null when the draft is stale or invalid before any transaction. */
    async correct(): Promise<GanttTransactionResult | null> {
        if (!this.enabled()) return null;
        this.setIssues([]);
        if (this.isStale()) return this.stale();
        const task = this.editor.task();
        const ref: GanttTaskRef = { projectId: task.projectId, taskId: task.id };
        const actual = this.actualState();
        const issues: GanttDiagnostic[] = [];
        const zone = this.zone();
        const instant = (path: string, entry: string): GanttInstant | undefined => {
            const resolved = resolveCivil(entry, zone, this.choiceAt(path), path);
            if (resolved.kind === 'invalid') issues.push(resolved.diagnostic);
            return resolved.kind === 'instant' ? resolved.at : undefined;
        };
        const duration = (field: 'duration' | 'remainingDuration') => {
            const parsed = quantityOfDraft(actual[field], 'duration', `actual.${field}`, this.text());
            if (parsed.ok === false) issues.push(parsed.diagnostic);
            return parsed.ok ? (parsed.value as GanttDuration | null) : null;
        };
        const work = (field: 'work' | 'remainingWork') => {
            const parsed = quantityOfDraft(actual[field], 'work', `actual.${field}`, this.text());
            if (parsed.ok === false) issues.push(parsed.diagnostic);
            return parsed.ok ? (parsed.value as GanttWork | null) : null;
        };
        const actuals: { -readonly [K in keyof GanttActuals]: GanttActuals[K] } = { segments: [] };
        const start = instant('actual.start', actual.start);
        const finish = instant('actual.finish', actual.finish);
        if (start) actuals.start = start;
        if (finish) actuals.finish = finish;
        const parts = { duration: duration('duration'), remainingDuration: duration('remainingDuration'), remainingWork: work('remainingWork'), work: work('work') };
        if (parts.duration) actuals.duration = parts.duration;
        if (parts.remainingDuration) actuals.remainingDuration = parts.remainingDuration;
        if (parts.remainingWork) actuals.remainingWork = parts.remainingWork;
        if (parts.work) actuals.work = parts.work;
        const segments: GanttActualSegment[] = [];
        actual.segments.forEach((segment, index) => {
            const at = instant(`actual.segments.${index}.range.start`, segment.range.start);
            const end = instant(`actual.segments.${index}.range.end`, segment.range.end);
            if (at && end) segments.push({ ...segment, range: { end, start: at } });
            else if (!issues.length) issues.push(diagnostic('invalid-input', this.text().invalidShift, { path: `$.draft.actual.segments.${index}.range` }));
        });
        actuals.segments = segments;
        if (actual.reason.trim() === '') issues.push(diagnostic('invalid-input', 'Enter a reason for the correction.', { path: '$.draft.actual.reason' }));
        if (issues.length) {
            this.setIssues(issues);
            return null;
        }
        const result = await this.submit([{ actuals, kind: 'correct-actuals', reason: actual.reason.trim(), task: ref }]);
        if (result && (result.status === 'committed' || result.status === 'noop')) this.open();
        return result;
    }

    // ------------------------------------------------------------------------------------------------------------------------------------------
    // Save
    // ------------------------------------------------------------------------------------------------------------------------------------------

    /** Validates and commits the draft. Resolves null when the draft is stale or invalid before any transaction. */
    async save(): Promise<GanttTransactionResult | null> {
        if (!this.enabled()) return null;
        this.setIssues([]);
        if (this.isStale()) return this.stale();
        const built = this.build();
        if (built === null) return null;
        const result = await this.submit(built);
        if (result && (result.status === 'committed' || result.status === 'noop')) this.root.editor.close();
        return result;
    }

    /** The commands that save the draft, or `null` after the issues were set. */
    private build(): readonly GanttCommand[] | null {
        const task = this.editor.task() as GanttTaskRecord;
        const draft = this.draftState();
        const zone = this.zone();
        const text = this.text();
        const settings = this.settingsOf(task);
        const issues: GanttDiagnostic[] = [];
        const instant = (path: string, entry: string): GanttInstant | null | undefined => {
            const resolved = resolveCivil(entry, zone, this.choiceAt(path), path);
            if (resolved.kind === 'invalid') {
                issues.push(resolved.diagnostic);
                return undefined;
            }
            return resolved.kind === 'instant' ? resolved.at : null;
        };
        const record: { -readonly [K in keyof GanttTaskRecord]: GanttTaskRecord[K] } = { ...task };
        record.name = draft.name.trim();
        record.kind = draft.kind;
        record.active = draft.active;
        record.placement = draft.placement;
        record.mode = draft.mode;
        record.effortMode = draft.effortMode;
        this.optional(record, 'wbs', draft.wbs.trim() === '' ? undefined : draft.wbs.trim());
        this.optional(record, 'calendarId', draft.calendarId === '' ? undefined : draft.calendarId);
        if (draft.participation !== (task.participation ?? settings?.participation ?? 'independent')) record.participation = draft.participation;
        if (draft.resourceCalendars !== (task.resourceCalendars ?? settings?.resourceCalendars ?? 'intersect')) record.resourceCalendars = draft.resourceCalendars;
        if (draft.kind === 'task') {
            const duration = quantityOfDraft(draft.duration, 'duration', 'duration', text);
            if (duration.ok === false) issues.push(duration.diagnostic);
            else this.optional(record, 'duration', (duration.value as GanttDuration | null) ?? undefined);
            const work = quantityOfDraft(draft.work, 'work', 'work', text);
            if (work.ok === false) issues.push(work.diagnostic);
            else this.optional(record, 'work', (work.value as GanttWork | null) ?? undefined);
        } else {
            delete record.duration;
            delete record.work;
        }
        const deadline = instant('deadline', draft.deadline);
        this.optional(record, 'deadline', deadline ?? undefined);
        record.constraint = this.constraintOf(draft, instant, issues, text.invalidDecimal);
        const percent = fractionOfPercent(draft.physical);
        if (percent.kind === 'invalid') issues.push(diagnostic('invalid-input', text.invalidPercent, { path: '$.draft.physical' }));
        else {
            const completion = { ...task.completion };
            if (percent.kind === 'fraction') completion.physical = percent.value;
            else delete completion.physical;
            if (Object.keys(completion).length) record.completion = completion;
            else delete record.completion;
        }
        const segments = this.segmentsState();
        if (segments !== null) record.segments = segments;
        if (record.kind === 'milestone' && record.segments.length) issues.push(diagnostic('invalid-input', text.mergeSplitsBeforeMilestone, { path: '$.draft.kind' }));

        const ref: GanttTaskRef = { projectId: task.projectId, taskId: task.id };
        const dates: GanttCommand[] = [];
        for (const edge of ['start', 'finish'] as const) {
            const entry = draft[edge];
            if (entry === null) continue;
            const at = instant(edge, entry);
            const current = this.scheduleOf(task)?.[edge] ?? task[edge];
            if (at && at !== current) dates.push({ at, edge, intent: draft.intent, kind: 'set-task-date', task: ref });
        }
        if (issues.length) {
            this.setIssues(issues);
            return null;
        }
        return [{ collection: 'tasks', kind: 'put', record: record as GanttTaskRecord }, ...dates];
    }

    private constraintOf(draft: GanttTaskFormDraft, instant: (path: string, entry: string) => GanttInstant | null | undefined, issues: GanttDiagnostic[], message: string): GanttConstraint {
        if (draft.constraintKind === 'asap' || draft.constraintKind === 'alap') return { kind: draft.constraintKind };
        if (draft.constraintKind === 'extension') return this.editor.task().constraint as GanttConstraint;
        const at = instant('constraintAt', draft.constraintAt);
        if (at === null) issues.push(diagnostic('invalid-input', message, { path: '$.draft.constraint.at' }));
        return { at: at ?? '', kind: draft.constraintKind };
    }

    private optional<K extends keyof GanttTaskRecord>(record: { -readonly [P in keyof GanttTaskRecord]: GanttTaskRecord[P] }, key: K, value: GanttTaskRecord[K] | undefined): void {
        if (value === undefined) delete record[key];
        else record[key] = value;
    }

    // ------------------------------------------------------------------------------------------------------------------------------------------
    // Draft lifecycle
    // ------------------------------------------------------------------------------------------------------------------------------------------

    private isStale(): boolean {
        const now = JSON.stringify(this.currentTask());
        return now !== this.baseline;
    }

    private stale(): null {
        this.setIssues([diagnostic('stale-draft', this.text().staleDraft, { category: 'conflict', path: '$.draft' })]);
        return null;
    }

    /** The task record in the accepted model (the editor context may hold the last one while the task is gone). */
    private currentTask(): GanttReadonly<GanttTaskRecord> {
        const task = this.editor.task();
        return this.context.snapshot().model.tasks.find((record) => record.projectId === task.projectId && record.id === task.id) ?? task;
    }

    private scheduleOf(task: GanttReadonly<GanttTaskRecord>) {
        return this.context.snapshot().schedule?.tasks.find((entry) => entry.task.projectId === task.projectId && entry.task.taskId === task.id) ?? null;
    }

    private settingsOf(task: GanttReadonly<GanttTaskRecord>): GanttReadonly<GanttProjectSettings> | undefined {
        return this.context.snapshot().model.projects.find((project) => project.id === task.projectId)?.settings;
    }

    /** Opens a fresh draft of the task of the editor. */
    private open(): void {
        const task = this.editor.task();
        this.openedKey = `${task.projectId}\u0000${task.id}`;
        this.moveOn();
        this.pinZone();
        this.resetCivil();
        this.setIssues([]);
        this.segmentsState.set(null);
        this.sectionState.set('general');
        this.baseline = JSON.stringify(this.currentTask());
        this.draftState.set(this.draftOf(task, this.zone()));
        this.actualState.set(this.actualOf(task));
    }

    private draftOf(task: GanttReadonly<GanttTaskRecord>, zone: GanttZone): GanttTaskFormDraft {
        const settings = this.settingsOf(task);
        const constraint = task.constraint;
        const basis = task.duration?.basis ?? 'working';
        return {
            active: task.active,
            calendarId: task.calendarId ?? '',
            constraintAt: civilEntry('at' in constraint ? constraint.at : undefined, zone),
            constraintKind: constraint.kind,
            deadline: civilEntry(task.deadline, zone),
            duration: quantityDraft(task.duration, settings, basis),
            effortMode: task.effortMode,
            finish: null,
            intent: 'bound',
            kind: task.kind,
            mode: task.mode,
            name: task.name,
            participation: task.participation ?? settings?.participation ?? 'independent',
            physical: percentEntry(task.completion?.physical),
            placement: task.placement,
            resourceCalendars: task.resourceCalendars ?? settings?.resourceCalendars ?? 'intersect',
            splitFirst: EMPTY_QUANTITY(basis),
            splitSecond: EMPTY_QUANTITY(basis),
            start: null,
            wbs: task.wbs ?? '',
            work: quantityDraft(task.work, settings, 'working')
        };
    }

    private actualOf(task: GanttReadonly<GanttTaskRecord>): GanttActualsFormDraft {
        const zone = this.zone();
        const settings = this.settingsOf(task);
        const actuals = task.actuals;
        return {
            duration: quantityDraft(actuals?.duration, settings, 'working'),
            finish: civilEntry(actuals?.finish, zone),
            reason: '',
            remainingDuration: quantityDraft(actuals?.remainingDuration, settings, 'working'),
            remainingWork: quantityDraft(actuals?.remainingWork, settings, 'working'),
            segments: (actuals?.segments ?? []).map((segment) => ({ ...segment, range: { end: civilEntry(segment.range.end, zone), start: civilEntry(segment.range.start, zone) } })) as GanttActualsFormDraft['segments'],
            start: civilEntry(actuals?.start, zone),
            work: quantityDraft(actuals?.work, settings, 'working')
        };
    }

    private blankDraft(): GanttTaskFormDraft {
        return {
            active: true,
            calendarId: '',
            constraintAt: '',
            constraintKind: 'asap',
            deadline: '',
            duration: EMPTY_QUANTITY(),
            effortMode: 'fixed-duration',
            finish: null,
            intent: 'bound',
            kind: 'task',
            mode: 'auto',
            name: '',
            participation: 'independent',
            physical: '',
            placement: 'scheduled',
            resourceCalendars: 'intersect',
            splitFirst: EMPTY_QUANTITY(),
            splitSecond: EMPTY_QUANTITY(),
            start: null,
            wbs: '',
            work: EMPTY_QUANTITY()
        };
    }

    private blankActual(): GanttActualsFormDraft {
        return { duration: EMPTY_QUANTITY(), finish: '', reason: '', remainingDuration: EMPTY_QUANTITY(), remainingWork: EMPTY_QUANTITY(), segments: [], start: '', work: EMPTY_QUANTITY() };
    }
}
