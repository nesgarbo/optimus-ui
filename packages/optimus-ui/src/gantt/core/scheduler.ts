/**
 * The scheduling engine: a calendar-aware critical path calculation over one project of a `GanttModel`.
 *
 * Passes, in order: effort resolution (duration, work and units per task), a forward pass for early dates, a backward pass for late dates, final
 * placement (ASAP tasks take their early dates, ALAP tasks are pushed as late as their placed successors and the project bound allow), summary
 * rollup, then analysis (slack, critical classification, deadline slack), dependency status, assignment periods and overloads, and diagnostics.
 *
 * Direction: a forward project treats its `anchor` as a start bound; a backward project treats it as a finish bound. A backward project needs
 * `analysisStart` for the forward pass (early dates, slack and critical analysis); without it every automatic task is placed as late as
 * possible and the analysis is unavailable. Pure TypeScript: no Angular, no DOM.
 */
import type {
    GanttAssignmentRecord,
    GanttCalculationContext,
    GanttDependencyRecord,
    GanttDiagnostic,
    GanttDuration,
    GanttModel,
    GanttProjectRecord,
    GanttReadonly,
    GanttSchedule,
    GanttTaskRecord,
    GanttTaskSchedule,
    GanttVersionContext
} from '@openng/optimus-ui/types/gantt';
import { IntersectionCalendar, WorkCalendar, buildCalendars, type Interval } from './calendar';
import { DECIMAL_ONE, decimalDivide, decimalMultiply, decimalToMilliseconds, formatDecimal, millisecondsToDecimal, parseDecimal } from './decimal';
import { diagnostic, taskEntity, type DiagnosticEntity } from './diagnostics';
import { canonicalDuration, canonicalWork } from './quantity';
import { MS_DAY, formatInstant, parseInstant } from './time';

export const CALCULATION_VERSION = 'primeui-gantt-engine-1';

type Model = GanttReadonly<GanttModel>;
type Task = GanttReadonly<GanttTaskRecord>;
type Dependency = GanttReadonly<GanttDependencyRecord>;
type Assignment = GanttReadonly<GanttAssignmentRecord>;

/** The context a calculation of `scope` produces results under. */
export function calculationContext(model: Model, scope: GanttCalculationContext['scope'], source: GanttVersionContext, identity: { epoch: number; instanceId: string; requestId: string }): GanttCalculationContext {
    const project = scope.kind === 'project' ? model.projects.find(({ id }) => id === scope.projectId) : undefined;
    const rules = project?.settings.timezoneRules ?? { pinned: false, provider: 'host-intl', version: 'host-unspecified' };
    return { calculationVersion: CALCULATION_VERSION, epoch: identity.epoch, instanceId: identity.instanceId, requestId: identity.requestId, scope, source, timezoneRules: { pinned: rules.pinned, provider: rules.provider, version: rules.version } };
}

interface Placed {
    finish: number;
    segments?: { finish: number; id: string; start: number }[];
    start: number;
}

interface Node {
    /** Milliseconds after which remaining work may start: the end of the latest actual interval. */
    actualFloor: number | null;
    /** The recorded actual start of a task that is partly done; it moves the reported start back without moving the remaining work. */
    actualStart: number | null;
    actualsFixed: boolean;
    assignments: Assignment[];
    basis: 'working' | 'elapsed';
    calendar: WorkCalendar;
    children: Node[];
    critical: GanttTaskSchedule['critical'];
    drivingDeps: string[];
    durationMs: number | null;
    early: { finish: number; start: number } | null;
    fixed: boolean;
    in: Edge[];
    index: number;
    key: string;
    late: { finish: number; start: number } | null;
    leaf: boolean;
    out: Edge[];
    parent: Node | null;
    placed: Placed | null;
    reasons: string[];
    status: GanttTaskSchedule['status'];
    task: Task;
    /** The full duration of a task that is partly done: `durationMs` then holds only the remaining part that is placed. */
    totalMs: number | null;
    unitsTotal: bigint;
    workSeconds: bigint | null;
    unscheduledReason?: string;
}

interface Edge {
    boundary?: number;
    dep: Dependency;
    lagCalendar: WorkCalendar;
    pred: Node | null;
    succ: Node;
}

type Concerned = { id: string; projectId: string };

/** A scheduling diagnostic: the entities are tasks, then dependencies; the path is `$.dependencies` when dependencies are named and `$.tasks` otherwise; the one recovery inspects the rules. */
function at(code: string, message: string, tasks: readonly Concerned[] = [], dependencies: readonly Concerned[] = [], category: GanttDiagnostic['category'] = 'schedule', severity: GanttDiagnostic['severity'] = 'error'): GanttDiagnostic {
    return diagnostic(code, message, {
        category,
        entities: [...tasks.map(({ id, projectId }) => ({ id, kind: 'task', projectId })), ...dependencies.map(({ id, projectId }) => ({ id, kind: 'dependency', projectId }))],
        path: dependencies.length ? '$.dependencies' : '$.tasks',
        recoveries: [{ action: 'inspect', id: 'inspect', label: 'Inspect the affected scheduling rules' }],
        severity
    });
}

const key = (projectId: string, taskId: string): string => `${projectId}\u0000${taskId}`;

class Calculation {
    readonly diagnostics: GanttDiagnostic[] = [];
    readonly nodes = new Map<string, Node>();
    readonly ordered: Node[] = [];
    readonly calendars: Map<string, WorkCalendar>;
    readonly project: GanttReadonly<GanttProjectRecord>;
    readonly projectCalendar: WorkCalendar;
    readonly edges: Edge[] = [];
    readonly dependencyStatus = new Map<string, GanttSchedule['dependencies'][number]>();
    earlyAvailable: boolean;
    projectBound: number | null = null;
    topo: Node[] = [];
    unsupported = false;
    partial = false;
    cycle = new Set<Node>();
    readonly anchor: number;
    readonly backward: boolean;
    readonly intersections = new Map<string, IntersectionCalendar>();

    constructor(
        readonly model: Model,
        project: GanttReadonly<GanttProjectRecord>
    ) {
        this.project = project;
        this.calendars = buildCalendars(model.calendars as GanttModel['calendars']);
        this.projectCalendar = this.calendars.get(project.calendarId)!;
        this.anchor = parseInstant(project.anchor)!;
        this.backward = project.direction === 'backward';
        this.earlyAvailable = !this.backward || project.analysisStart !== undefined;
    }

    ref(task: Task): { projectId: string; taskId: string } {
        return { projectId: task.projectId, taskId: task.id };
    }

    entityOf(task: Task): DiagnosticEntity {
        return taskEntity(this.ref(task));
    }

    taskPath(node: Node, field = ''): string {
        return `$.tasks[${this.model.tasks.indexOf(node.task as never)}]${field}`;
    }

    // -------------------------------------------------------------------------------------------------------------------------------
    // Structure, effort and edges
    // -------------------------------------------------------------------------------------------------------------------------------

    build(): void {
        const tasks = this.model.tasks.filter((task) => task.projectId === this.project.id);
        tasks.forEach((task, index) => {
            const node: Node = {
                actualFloor: null,
                actualStart: null,
                actualsFixed: false,
                assignments: [],
                basis: task.duration?.basis === 'elapsed' ? 'elapsed' : 'working',
                calendar: this.projectCalendar,
                children: [],
                critical: 'unavailable',
                drivingDeps: [],
                durationMs: null,
                early: null,
                fixed: false,
                in: [],
                index,
                key: key(task.projectId, task.id),
                late: null,
                leaf: task.kind !== 'summary',
                out: [],
                parent: null,
                placed: null,
                reasons: [],
                status: 'scheduled',
                task,
                totalMs: null,
                unitsTotal: 0n,
                workSeconds: null
            };
            this.nodes.set(node.key, node);
        });
        for (const node of this.nodes.values()) {
            if (node.task.parentId !== null) {
                const parent = this.nodes.get(key(node.task.projectId, node.task.parentId));
                if (parent) {
                    node.parent = parent;
                    parent.children.push(node);
                }
            }
        }
        for (const node of this.nodes.values()) node.children.sort((a, b) => a.task.order - b.task.order || a.index - b.index);
        for (const assignment of this.model.assignments) {
            const node = this.nodes.get(key(assignment.task.projectId, assignment.task.taskId));
            if (node && assignment.kind === 'work') node.assignments.push(assignment);
        }
        for (const node of this.nodes.values()) this.resolveCalendar(node);
        for (const node of this.nodes.values()) if (node.leaf) this.resolveEffort(node);
        this.buildEdges();
    }

    calendarFor(task: Task): WorkCalendar {
        return (task.calendarId !== undefined ? this.calendars.get(task.calendarId) : undefined) ?? this.projectCalendar;
    }

    private resolveCalendar(node: Node): void {
        const own = this.calendarFor(node.task);
        node.calendar = own;
        const settings = this.project.settings;
        const participation = node.task.participation ?? settings.participation;
        const policy = node.task.resourceCalendars ?? settings.resourceCalendars;
        if (policy !== 'intersect') return;
        const driving = node.assignments.filter((assignment) => assignment.participation === 'driving');
        // Effort-driven work (fixed work or fixed units) accrues only while the task calendar and the assigned resource calendar are both open: with a
        // single driving resource the task runs on their intersection, exactly as a crew does.
        const effortDriven = node.leaf && node.task.mode !== 'manual' && node.task.effortMode !== 'fixed-duration' && driving.length === 1 && (node.task.work !== undefined || driving[0].work !== undefined);
        if (participation !== 'crew' && !effortDriven) return;
        const cals: WorkCalendar[] = [];
        for (const assignment of node.assignments) {
            if (assignment.participation !== 'driving') continue;
            const resource = this.model.resources.find(
                (candidate) =>
                    candidate.id === assignment.resource.resourceId &&
                    (assignment.resource.scope === 'document' ? candidate.scope.kind === 'document' : candidate.scope.kind === 'project' && candidate.scope.projectId === assignment.resource.projectId)
            );
            const calendar = resource?.calendarId ? this.calendars.get(resource.calendarId) : undefined;
            if (calendar && calendar !== own && !cals.includes(calendar)) cals.push(calendar);
        }
        if (!cals.length) return;
        const id = [own.id, ...cals.map((calendar) => calendar.id)].join('&');
        let shared = this.intersections.get(id);
        if (!shared) this.intersections.set(id, (shared = new IntersectionCalendar(own, cals)));
        node.calendar = shared;
    }

    private resolveEffort(node: Node): void {
        const task = node.task;
        const settings = this.project.settings;
        void settings;
        const seconds = (value: { value: unknown } | undefined): bigint | null => (value ? parseDecimal(value.value) : null);
        let authoredDuration = seconds(task.duration);
        const authoredWork = seconds(task.work);
        if (task.segments.length) {
            const total = task.segments.reduce((sum, segment) => sum + (parseDecimal(segment.duration.value) ?? 0n), 0n);
            authoredDuration = total;
            node.basis = task.segments[0].duration.basis === 'elapsed' ? 'elapsed' : 'working';
        }
        const driving = node.assignments.filter((assignment) => assignment.participation === 'driving');
        let units = 0n;
        for (const assignment of driving) units += assignment.units === undefined ? DECIMAL_ONE : (parseDecimal(assignment.units) ?? 0n);
        node.unitsTotal = units;
        if (task.kind === 'milestone') {
            node.durationMs = 0;
            node.workSeconds = authoredWork;
            return;
        }
        const actuals = task.actuals;
        const done = seconds(actuals?.duration);
        const remainingDuration = seconds(actuals?.remainingDuration);
        const remainingWork = seconds(actuals?.remainingWork) ?? (authoredWork !== null && actuals?.work ? authoredWork - (parseDecimal(actuals.work.value) ?? 0n) : null);
        if (!driving.length || units <= 0n || task.segments.length) {
            node.durationMs = authoredDuration === null ? null : decimalToMilliseconds(authoredDuration);
            node.workSeconds = authoredWork;
            this.applyActuals(node, authoredDuration, done, remainingDuration);
            return;
        }
        switch (task.effortMode) {
            case 'fixed-duration':
                if (authoredDuration !== null) {
                    node.durationMs = decimalToMilliseconds(authoredDuration);
                    node.workSeconds = decimalMultiply(authoredDuration, units);
                }
                this.applyActuals(node, authoredDuration, done, remainingDuration);
                break;
            case 'fixed-work':
            case 'fixed-units':
                if (authoredWork !== null) {
                    node.workSeconds = authoredWork;
                    node.durationMs = decimalToMilliseconds(decimalDivide(authoredWork, units));
                    // Remaining work places only what is left: the recorded duration is history, the work still to do sets the length.
                    if (remainingWork !== null && remainingWork >= 0n && remainingWork < authoredWork && remainingDuration === null) {
                        node.totalMs = node.durationMs;
                        node.durationMs = decimalToMilliseconds(decimalDivide(remainingWork, units));
                        this.markActuals(node);
                    } else this.applyActuals(node, decimalDivide(authoredWork, units), done, remainingDuration);
                } else if (authoredDuration !== null) {
                    node.durationMs = decimalToMilliseconds(authoredDuration);
                    node.workSeconds = decimalMultiply(authoredDuration, units);
                    this.applyActuals(node, authoredDuration, done, remainingDuration);
                }
                break;
        }
    }

    /** Records the recorded start and the end of the latest actual interval of a task that is partly done. */
    private markActuals(node: Node): void {
        const actuals = node.task.actuals;
        if (!actuals) return;
        if (actuals.start) node.actualStart = parseInstant(actuals.start);
        for (const segment of actuals.segments) {
            const end = parseInstant(segment.range.end);
            if (end !== null && (node.actualFloor === null || end > node.actualFloor)) node.actualFloor = end;
        }
    }

    /**
     * Partial progress: a task with recorded duration places only the remaining duration (`actuals.remainingDuration`, else the planned
     * duration minus the recorded one), after the recorded intervals; the full duration is still reported.
     */
    private applyActuals(node: Node, authored: bigint | null, done: bigint | null, remaining: bigint | null): void {
        const actuals = node.task.actuals;
        if (!actuals || node.task.kind === 'milestone' || node.task.segments.length || node.task.mode === 'manual' || (actuals.start && actuals.finish)) return;
        const total = authored ?? (done !== null && remaining !== null ? done + remaining : null);
        const left = remaining ?? (done !== null && total !== null ? (total > done ? total - done : 0n) : null);
        if (total === null || left === null) return;
        node.totalMs = decimalToMilliseconds(total);
        node.durationMs = decimalToMilliseconds(left);
        this.markActuals(node);
    }

    private lagCalendarOf(dep: Dependency, pred: Node | null, succ: Node): WorkCalendar {
        const lag = dep.lag;
        const calendar = 'calendar' in lag ? lag.calendar : { kind: this.project.settings.lagCalendar };
        switch (calendar.kind) {
            case 'predecessor':
                return pred?.calendar ?? succ.calendar;
            case 'project':
                return this.projectCalendar;
            case 'named':
                return this.calendars.get(calendar.calendarId) ?? succ.calendar;
            default:
                return succ.calendar;
        }
    }

    private leavesOf(node: Node): Node[] {
        if (node.leaf) return [node];
        return node.children.flatMap((child) => this.leavesOf(child));
    }

    private buildEdges(): void {
        for (const dep of this.model.dependencies) {
            if (dep.projectId !== this.project.id) continue;
            const succNode = this.nodes.get(key(dep.to.projectId, dep.to.taskId));
            const predNode = this.nodes.get(key(dep.from.projectId, dep.from.taskId)) ?? null;
            if (!succNode) continue;
            if (!predNode) {
                const boundary = dep.externalBoundary;
                if (!boundary || boundary.endpoint !== 'from') {
                    this.dependencyStatus.set(dep.id, { dependencyId: dep.id, diagnostics: [], driving: false, projectId: dep.projectId, status: 'inactive' });
                    continue;
                }
                for (const leaf of this.leavesOf(succNode)) this.addEdge({ boundary: parseInstant(boundary.at)!, dep, lagCalendar: this.lagCalendarOf(dep, null, leaf), pred: null, succ: leaf });
                continue;
            }
            for (const leaf of this.leavesOf(succNode)) this.addEdge({ dep, lagCalendar: this.lagCalendarOf(dep, predNode, leaf), pred: predNode, succ: leaf });
        }
    }

    private addEdge(edge: Edge): void {
        this.edges.push(edge);
        edge.succ.in.push(edge);
        edge.pred?.out.push(edge);
    }

    // -------------------------------------------------------------------------------------------------------------------------------
    // Time helpers
    // -------------------------------------------------------------------------------------------------------------------------------

    snapMilestone(cal: WorkCalendar, at: number): number {
        if (cal.isWorking(at) || cal.isWorkingEnd(at)) return at;
        return cal.nextWorkStart(at) ?? at;
    }

    /** The earliest placement of a task whose start is not before `from`. */
    placeFrom(node: Node, from: number): Placed | null {
        const task = node.task;
        const cal = node.calendar;
        if (node.actualFloor !== null && from < node.actualFloor) from = node.actualFloor;
        if (task.segments.length) return this.placeSegments(node, from);
        const duration = node.durationMs ?? 0;
        if (node.basis === 'elapsed') return { finish: from + duration, start: from };
        if (duration === 0) {
            const at = this.snapMilestone(cal, from);
            return { finish: at, start: at };
        }
        const start = cal.nextWorkStart(from);
        if (start === null) return null;
        const finish = cal.addWorking(start, duration);
        return finish === null ? null : { finish, start };
    }

    /**
     * Places the splits in order. A locked split keeps its authored endpoints (both: the window as given; one: the duration measured from
     * it). An unlocked split starts at the cursor, not before its own authored start, and keeps the authored gap to the next split.
     */
    private placeSegments(node: Node, from: number): Placed | null {
        const cal = node.calendar;
        const segments = [...node.task.segments].sort((a, b) => a.order - b.order);
        const window = (duration: number, elapsed: boolean, at: number, direction: 1 | -1): { finish: number; start: number } | null => {
            if (elapsed) return direction === 1 ? { finish: at + duration, start: at } : { finish: at, start: at - duration };
            if (direction === 1) {
                const first = cal.nextWorkStart(at);
                if (first === null) return null;
                const end = cal.addWorking(first, duration);
                return end === null ? null : { finish: end, start: first };
            }
            const begin = cal.subtractWorking(at, duration);
            return begin === null ? null : { finish: at, start: begin };
        };
        let cursor = from;
        const out: NonNullable<Placed['segments']> = [];
        for (let index = 0; index < segments.length; index++) {
            const segment = segments[index];
            const next = segments[index + 1];
            const duration = decimalToMilliseconds(parseDecimal(segment.duration.value) ?? 0n);
            const elapsed = segment.duration.basis === 'elapsed';
            const authoredStart = segment.start === undefined ? undefined : parseInstant(segment.start)!;
            const authoredFinish = segment.finish === undefined ? undefined : parseInstant(segment.finish)!;
            let placed: { finish: number; start: number } | null;
            if (segment.locked && authoredStart !== undefined && authoredFinish !== undefined) placed = { finish: authoredFinish, start: authoredStart };
            else if (segment.locked && authoredStart !== undefined) placed = window(duration, elapsed, authoredStart, 1);
            else if (segment.locked && authoredFinish !== undefined) placed = window(duration, elapsed, authoredFinish, -1);
            else {
                if (authoredStart !== undefined) cursor = Math.max(cursor, authoredStart);
                placed = window(duration, elapsed, cursor, 1);
            }
            if (!placed) return null;
            const nextStart = next?.start === undefined ? undefined : parseInstant(next.start)!;
            const gap = segment.locked ? (nextStart === undefined ? 0 : nextStart - placed.finish) : authoredFinish !== undefined && nextStart !== undefined ? nextStart - authoredFinish : 0;
            cursor = placed.finish + Math.max(0, gap);
            out.push({ finish: placed.finish, id: segment.id, start: placed.start });
        }
        if (!out.length) return null;
        return { finish: Math.max(...out.map((s) => s.finish)), segments: out, start: Math.min(...out.map((s) => s.start)) };
    }

    /**
     * Places the splits backward from a finish: the last split ends at `to` and each earlier one ends where the later one starts less the authored gap,
     * so a task pushed by a finish bound moves rigidly (every split and every authored gap survive) instead of collapsing into one block.
     */
    private placeSegmentsBackward(node: Node, to: number): number | null {
        const cal = node.calendar;
        const segments = [...node.task.segments].sort((a, b) => a.order - b.order);
        const window = (duration: number, elapsed: boolean, at: number, direction: 1 | -1): { finish: number; start: number } | null => {
            if (elapsed) return direction === 1 ? { finish: at + duration, start: at } : { finish: at, start: at - duration };
            if (direction === 1) {
                const first = cal.nextWorkStart(at);
                if (first === null) return null;
                const end = cal.addWorking(first, duration);
                return end === null ? null : { finish: end, start: first };
            }
            const begin = cal.subtractWorking(at, duration);
            return begin === null ? null : { finish: at, start: begin };
        };
        let cursor = to;
        let earliest = Infinity;
        for (let index = segments.length - 1; index >= 0; index--) {
            const segment = segments[index];
            const previous = segments[index - 1];
            const duration = decimalToMilliseconds(parseDecimal(segment.duration.value) ?? 0n);
            const elapsed = segment.duration.basis === 'elapsed';
            const authoredStart = segment.start === undefined ? undefined : parseInstant(segment.start)!;
            const authoredFinish = segment.finish === undefined ? undefined : parseInstant(segment.finish)!;
            const previousFinish = previous?.finish === undefined ? undefined : parseInstant(previous.finish)!;
            let placed: { finish: number; start: number } | null;
            if (segment.locked && authoredStart !== undefined && authoredFinish !== undefined) placed = { finish: authoredFinish, start: authoredStart };
            else if (segment.locked && authoredStart !== undefined) placed = window(duration, elapsed, authoredStart, 1);
            else if (segment.locked && authoredFinish !== undefined) placed = window(duration, elapsed, authoredFinish, -1);
            else placed = window(duration, elapsed, cursor, -1);
            if (!placed) return null;
            const gap = segment.locked ? (previousFinish === undefined ? 0 : placed.start - previousFinish) : authoredStart !== undefined && previousFinish !== undefined ? authoredStart - previousFinish : 0;
            cursor = placed.start - Math.max(0, gap);
            earliest = Math.min(earliest, placed.start);
        }
        return Number.isFinite(earliest) ? earliest : null;
    }

    /** The earliest placement whose finish is not before `to`. */
    placeBy(node: Node, to: number): Placed | null {
        const cal = node.calendar;
        const duration = node.durationMs ?? 0;
        if (node.task.segments.length) {
            let guess = this.placeSegmentsBackward(node, to) ?? (node.basis === 'elapsed' ? to - duration : (cal.subtractWorking(to, duration) ?? to));
            let placed = this.placeFrom(node, guess);
            for (let guard = 0; placed && placed.finish < to && guard < 12; guard++) {
                guess += to - placed.finish;
                placed = this.placeFrom(node, guess);
            }
            return placed;
        }
        if (node.basis === 'elapsed') return { finish: to, start: to - duration };
        if (duration === 0) {
            const at = this.snapMilestone(cal, to);
            return { finish: at, start: at };
        }
        let start = cal.subtractWorking(to, duration);
        if (start === null) return null;
        let finish = cal.addWorking(start, duration);
        for (let guard = 0; finish !== null && finish < to && guard < 6; guard++) {
            const next = cal.nextWorkStart(start + 1);
            if (next === null) return null;
            start = next;
            finish = cal.addWorking(start, duration);
        }
        return finish === null ? null : { finish, start };
    }

    /** The latest placement whose finish is not after `to` (ALAP). */
    placeLatest(node: Node, to: number): Placed | null {
        const cal = node.calendar;
        const duration = node.durationMs ?? 0;
        if (node.task.segments.length) {
            let placed = this.placeBy(node, to);
            for (let guard = 0; placed && placed.finish > to && guard < 12; guard++) placed = this.placeFrom(node, placed.start - (placed.finish - to));
            return placed;
        }
        if (node.basis === 'elapsed') return { finish: to, start: to - duration };
        if (duration === 0) {
            const at = cal.isWorking(to) || cal.isWorkingEnd(to) ? to : (cal.prevWorkEnd(to) ?? to);
            return { finish: at, start: at };
        }
        const start = cal.subtractWorking(to, duration);
        if (start === null) return null;
        const finish = cal.addWorking(start, duration);
        return finish === null ? null : { finish, start };
    }

    // -------------------------------------------------------------------------------------------------------------------------------
    // Fixed dates (manual tasks and tasks with finished actuals)
    // -------------------------------------------------------------------------------------------------------------------------------

    private fixedPlacement(node: Node): Placed | null {
        const task = node.task;
        const start = task.start === undefined ? null : parseInstant(task.start);
        const finish = task.finish === undefined ? null : parseInstant(task.finish);
        const cal = node.calendar;
        const duration = node.durationMs;
        if (start !== null && finish !== null) return { finish, start };
        if (start !== null) {
            if (task.kind === 'milestone' || duration === 0) return { finish: start, start };
            if (duration === null) return null;
            const end = node.basis === 'elapsed' ? start + duration : cal.addWorking(start, duration);
            return end === null ? null : { finish: end, start };
        }
        if (finish !== null) {
            if (task.kind === 'milestone' || duration === 0) return { finish, start: finish };
            if (duration === null) return null;
            const begin = node.basis === 'elapsed' ? finish - duration : cal.subtractWorking(finish, duration);
            return begin === null ? null : { finish, start: begin };
        }
        return null;
    }

    private actualsPlacement(node: Node): Placed | null {
        const actuals = node.task.actuals;
        if (!actuals?.start || !actuals.finish) return null;
        return { finish: parseInstant(actuals.finish)!, start: parseInstant(actuals.start)! };
    }

    // -------------------------------------------------------------------------------------------------------------------------------
    // Ordering
    // -------------------------------------------------------------------------------------------------------------------------------

    order(): void {
        // Nodes: every task. Edges: dependencies (expanded to leaves) and child -> summary.
        const indegree = new Map<Node, number>();
        const adjacency = new Map<Node, Node[]>();
        for (const node of this.nodes.values()) {
            indegree.set(node, 0);
            adjacency.set(node, []);
        }
        const link = (from: Node, to: Node): void => {
            adjacency.get(from)!.push(to);
            indegree.set(to, indegree.get(to)! + 1);
        };
        for (const edge of this.edges) if (edge.pred && edge.pred !== edge.succ) link(edge.pred, edge.succ);
        for (const node of this.nodes.values()) if (node.parent) link(node, node.parent);
        const ready = [...this.nodes.values()].filter((node) => indegree.get(node) === 0).sort((a, b) => a.index - b.index);
        const result: Node[] = [];
        while (ready.length) {
            const node = ready.shift()!;
            result.push(node);
            for (const next of adjacency.get(node)!) {
                const remaining = indegree.get(next)! - 1;
                indegree.set(next, remaining);
                if (remaining === 0) {
                    // Keep authored order among tasks that become ready together.
                    let at = ready.length;
                    while (at > 0 && ready[at - 1].index > next.index) at--;
                    ready.splice(at, 0, next);
                }
            }
        }
        this.topo = result;
        if (result.length !== this.nodes.size) {
            for (const node of this.nodes.values()) if (!result.includes(node)) this.cycle.add(node);
        }
    }

    // -------------------------------------------------------------------------------------------------------------------------------
    // Forward pass
    // -------------------------------------------------------------------------------------------------------------------------------

    private lagMs(edge: Edge): { basis: 'working' | 'elapsed'; ms: number; sign: 1 | -1 } {
        const lag = edge.dep.lag;
        if (lag.kind === 'duration') return { basis: lag.value.basis === 'elapsed' ? 'elapsed' : 'working', ms: decimalToMilliseconds(parseDecimal(lag.value.value) ?? 0n), sign: lag.sign };
        if (lag.kind === 'ratio') {
            const ratio = parseDecimal(lag.ratio) ?? 0n;
            const base = edge.pred?.durationMs ?? 0;
            const abs = ratio < 0n ? -ratio : ratio;
            return { basis: 'working', ms: decimalToMilliseconds(decimalMultiply(millisecondsToDecimal(base), abs)), sign: ratio < 0n ? -1 : 1 };
        }
        return { basis: 'working', ms: 0, sign: 1 };
    }

    /** The date a successor endpoint is bound to: the predecessor endpoint plus the lag (minus it for a lead). */
    boundOf(edge: Edge, predDates: { finish: number; start: number }): number {
        const base = edge.boundary ?? (edge.dep.type === 'FS' || edge.dep.type === 'FF' ? predDates.finish : predDates.start);
        const { basis, ms, sign } = this.lagMs(edge);
        if (ms === 0) return base;
        if (basis === 'elapsed') return base + sign * ms;
        const moved = sign > 0 ? edge.lagCalendar.addWorking(base, ms) : edge.lagCalendar.subtractWorking(base, ms);
        return moved ?? base;
    }

    /** Inverse of `boundOf`: the predecessor endpoint that a successor endpoint allows. */
    private allowedPred(edge: Edge, succEndpoint: number): number {
        const { basis, ms, sign } = this.lagMs(edge);
        if (ms === 0) return succEndpoint;
        if (basis === 'elapsed') return succEndpoint - sign * ms;
        const moved = sign > 0 ? edge.lagCalendar.subtractWorking(succEndpoint, ms) : edge.lagCalendar.addWorking(succEndpoint, ms);
        return moved ?? succEndpoint;
    }

    private constraintBounds(node: Node): { finishBound?: number; finishMax?: number; startBound?: number; startMax?: number; fixedFinish?: number; fixedStart?: number } {
        const constraint = node.task.constraint;
        if (!('at' in constraint)) return {};
        const at = parseInstant(constraint.at)!;
        switch (constraint.kind) {
            case 'must-start':
                return { fixedStart: at };
            case 'must-finish':
                return { fixedFinish: at };
            case 'start-not-before':
                return { startBound: at };
            case 'start-not-after':
                return { startMax: at };
            case 'finish-not-before':
                return { finishBound: at };
            default:
                return { finishMax: at };
        }
    }

    forward(): void {
        for (const node of this.topo) {
            if (this.cycle.has(node)) continue;
            if (!node.leaf) {
                this.rollup(node, 'early');
                continue;
            }
            const task = node.task;
            if (!task.active) {
                node.status = 'inactive';
                continue;
            }
            if (task.placement === 'unscheduled') {
                node.status = 'unscheduled';
                node.unscheduledReason = 'placement-unscheduled';
                continue;
            }
            if (node.fixed) {
                const placed = node.actualsFixed ? this.actualsPlacement(node) : this.fixedPlacement(node);
                if (placed) {
                    node.early = { finish: placed.finish, start: placed.start };
                    node.placed = placed;
                } else this.markUnscheduled(node, node.actualsFixed ? 'actuals-incomplete' : 'manual-dates-missing');
                continue;
            }
            if (node.durationMs === null) {
                this.markUnscheduled(node, 'duration-missing');
                continue;
            }
            if (!this.earlyAvailable) continue;
            const early = this.forwardPlace(node);
            if (early) {
                node.early = { finish: early.finish, start: early.start };
                node.placed = early;
            }
        }
    }

    markUnscheduled(node: Node, reason: string): void {
        node.status = 'unscheduled';
        node.unscheduledReason = reason;
        node.reasons.push(reason);
        this.partial = true;
    }

    private forwardPlace(node: Node): Placed | null {
        let startBound: number | undefined = this.backward ? parseInstant(this.project.analysisStart!)! : this.anchor;
        let finishBound: number | undefined;
        const reasons = new Set<string>([this.backward ? 'analysis-start' : 'project-anchor']);
        for (const edge of node.in) {
            if (edge.pred && (edge.pred.early === null || !edge.pred.task.active)) continue;
            const bound = this.boundOf(edge, edge.pred ? edge.pred.early! : { finish: edge.boundary!, start: edge.boundary! });
            if (edge.dep.type === 'FS' || edge.dep.type === 'SS') {
                if (startBound === undefined || bound > startBound) startBound = bound;
            } else if (finishBound === undefined || bound > finishBound) finishBound = bound;
            reasons.add('dependency');
        }
        const constraints = this.constraintBounds(node);
        if (constraints.startBound !== undefined) {
            if (startBound === undefined || constraints.startBound > startBound) reasons.add('constraint');
            startBound = Math.max(startBound ?? constraints.startBound, constraints.startBound);
        }
        if (constraints.finishBound !== undefined) {
            if (finishBound === undefined || constraints.finishBound > finishBound) reasons.add('constraint');
            finishBound = Math.max(finishBound ?? constraints.finishBound, constraints.finishBound);
        }
        let placed: Placed | null;
        if (constraints.fixedStart !== undefined) {
            placed = this.placeAt(node, constraints.fixedStart, 'start');
            reasons.add('constraint');
        } else if (constraints.fixedFinish !== undefined) {
            placed = this.placeAt(node, constraints.fixedFinish, 'finish');
            reasons.add('constraint');
        } else {
            placed = startBound === undefined ? null : this.placeFrom(node, startBound);
            if (finishBound !== undefined) {
                const byFinish = this.placeBy(node, finishBound);
                if (!placed) placed = byFinish;
                else if (byFinish && byFinish.finish > placed.finish) placed = this.placeFrom(node, Math.max(byFinish.start, startBound ?? byFinish.start));
            }
        }
        if (!placed) {
            this.markUnscheduled(node, 'no-working-time');
            this.diagnostics.push(at('empty-calendar', 'The selected calendars have no effective working intersection inside the finite horizon.', [node.task]));
            return null;
        }
        node.reasons.push(...reasons);
        return placed;
    }

    /** Placement that pins one endpoint at `at`, without moving it to working time (a fixed endpoint is validated, not snapped). */
    private placeAt(node: Node, at: number, endpoint: 'start' | 'finish'): Placed | null {
        const duration = node.durationMs ?? 0;
        if (endpoint === 'start') {
            if (duration === 0) return { finish: at, start: at };
            const finish = node.basis === 'elapsed' ? at + duration : node.calendar.addWorking(at, duration);
            return finish === null ? null : { finish, start: at };
        }
        if (duration === 0) return { finish: at, start: at };
        const start = node.basis === 'elapsed' ? at - duration : node.calendar.subtractWorking(at, duration);
        return start === null ? null : { finish: at, start };
    }

    rollup(node: Node, kind: 'early' | 'final' | 'late'): void {
        let start: number | null = null;
        let finish: number | null = null;
        for (const child of node.children) {
            if (!child.task.active) continue;
            const dates = kind === 'early' ? child.early : kind === 'late' ? child.late : child.placed;
            if (!dates) continue;
            if (start === null || dates.start < start) start = dates.start;
            if (finish === null || dates.finish > finish) finish = dates.finish;
        }
        if (start === null || finish === null) return;
        const dates = { finish, start };
        if (kind === 'early') node.early = dates;
        else if (kind === 'late') node.late = dates;
        else node.placed = dates;
    }

    // -------------------------------------------------------------------------------------------------------------------------------
    // Backward pass and final placement
    // -------------------------------------------------------------------------------------------------------------------------------

    finishBound(): number | null {
        if (this.backward) return this.anchor;
        if (this.project.target) return parseInstant(this.project.target.at)!;
        let latest: number | null = null;
        for (const node of this.nodes.values()) if (node.leaf && node.early && node.task.active && (latest === null || node.early.finish > latest)) latest = node.early.finish;
        return latest;
    }

    backwardPass(): void {
        this.projectBound = this.finishBound();
        for (const node of [...this.topo].reverse()) {
            if (this.cycle.has(node) || !node.task.active) continue;
            if (!node.leaf) {
                this.rollup(node, 'late');
                continue;
            }
            if (node.fixed) {
                const dates = node.placed ?? node.early;
                if (dates) node.late = { finish: dates.finish, start: dates.start };
                continue;
            }
            if (node.durationMs === null || node.status === 'unscheduled' || this.projectBound === null) continue;
            const bound = this.lateBound(node, (succ) => succ.late);
            if (bound === null) continue;
            const placed = this.placeLatest(node, bound);
            if (placed) node.late = { finish: placed.finish, start: placed.start };
        }
    }

    /** The latest finish a task may have: the project bound, its constraints and what its successors allow (from `datesOf`). */
    private lateBound(node: Node, datesOf: (succ: Node) => { finish: number; start: number } | null): number | null {
        let bound = this.projectBound;
        const constraints = this.constraintBounds(node);
        const duration = node.durationMs ?? 0;
        for (const edge of node.out) {
            if (!edge.succ.task.active || (edge.succ.placed === null && edge.succ.late === null && datesOf(edge.succ) === null)) continue;
            const dates = datesOf(edge.succ);
            if (!dates) continue;
            const endpoint = edge.dep.type === 'FS' || edge.dep.type === 'SS' ? dates.start : dates.finish;
            const allowed = this.allowedPred(edge, endpoint);
            // FS/FF bound the predecessor's finish; SS/SF bound its start, which also bounds its finish by its duration.
            const finish = edge.dep.type === 'FS' || edge.dep.type === 'FF' ? allowed : node.basis === 'elapsed' ? allowed + duration : (node.calendar.addWorking(allowed, duration) ?? allowed + duration);
            if (bound === null || finish < bound) bound = finish;
        }
        for (const value of [constraints.finishMax, constraints.fixedFinish]) if (value !== undefined && (bound === null || value < bound)) bound = value;
        for (const value of [constraints.startMax, constraints.fixedStart]) {
            if (value === undefined) continue;
            const finish = node.basis === 'elapsed' ? value + duration : (node.calendar.addWorking(value, duration) ?? value + duration);
            if (bound === null || finish < bound) bound = finish;
        }
        return bound;
    }

    place(): void {
        // ASAP tasks keep their early dates.
        for (const node of this.topo) {
            if (!node.leaf || !node.task.active || node.status === 'unscheduled') continue;
            if (node.early && !node.placed) node.placed = node.early;
        }
        // ALAP tasks (every automatic task of a backward project without analysisStart) are pushed to the latest date their successors allow.
        for (const node of [...this.topo].reverse()) {
            if (!node.leaf || this.cycle.has(node) || !node.task.active || node.fixed || node.status === 'unscheduled' || node.durationMs === null) continue;
            const alap = node.task.constraint.kind === 'alap' || (!this.earlyAvailable && node.early === null);
            if (!alap) continue;
            const bound = this.projectBound ?? this.finishBound();
            this.projectBound = bound;
            const limit = this.lateBound(node, (succ) => succ.placed);
            if (limit === null) continue;
            const placed = this.placeLatest(node, limit);
            if (!placed) {
                this.markUnscheduled(node, 'no-working-time');
                continue;
            }
            const floor = this.floorOf(node);
            if (floor !== null && placed.start < floor) {
                const again = this.placeFrom(node, floor);
                if (again) {
                    node.placed = again;
                    node.reasons.push('alap-limited');
                    continue;
                }
            }
            node.placed = placed;
            node.reasons.push('alap');
        }
        // A task that is partly done reports the recorded start, before the remaining work.
        for (const node of this.topo) {
            if (node.leaf && node.actualStart !== null && node.placed && node.actualStart < node.placed.start) node.placed = { ...node.placed, start: node.actualStart };
        }
        for (const node of this.topo) if (!node.leaf) this.rollup(node, 'final');
    }

    /** The earliest start an ALAP task may take: the early start from the forward pass, or its own bounds when there is none. */
    private floorOf(node: Node): number | null {
        if (node.early) return node.early.start;
        let floor: number | null = null;
        const constraints = this.constraintBounds(node);
        if (constraints.startBound !== undefined) floor = constraints.startBound;
        for (const edge of node.in) {
            if (edge.pred?.placed && edge.dep.type !== 'FF' && edge.dep.type !== 'SF') {
                const bound = this.boundOf(edge, edge.pred.placed);
                if (floor === null || bound > floor) floor = bound;
            }
        }
        return floor;
    }
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------------------------------------------------------------

type Mutable<T> = { -readonly [K in keyof T]: T[K] extends readonly (infer U)[] ? U[] : T[K] };

const instant = (at: number): string => formatInstant(at);

function emptySchedule(context: GanttCalculationContext, diagnostics: readonly GanttDiagnostic[], status: GanttSchedule['status']): GanttSchedule {
    return { assignments: [], context, dependencies: [], diagnostics, overloads: [], status, tasks: [] };
}

/**
 * Why a model cannot be calculated: version 1 schedules one complete project. Clusters, extension scopes, multi-project documents,
 * cross-project and external-boundary dependencies, applied leveling decisions and extension semantics produce `unsupported`
 * diagnostics (with the model left inspectable) instead of a guess.
 */
export function unsupportedCalculation(model: Model, scope: GanttCalculationContext['scope']): GanttDiagnostic[] {
    if (scope.kind !== 'project' || model.projects.length !== 1 || model.projects[0].id !== scope.projectId) {
        return [at('unsupported-calculation-scope', 'V1 calculates one complete project. Clusters, extension scopes and multi-project documents require inspection.', [], [], 'capability')];
    }
    const out: GanttDiagnostic[] = [];
    const active = model.tasks.filter((task) => task.active && task.placement === 'scheduled');
    const activeKeys = new Map(active.map((task) => [key(task.projectId, task.id), task]));
    const inactive = new Set(model.tasks.filter((task) => !task.active || task.placement === 'unscheduled').map((task) => key(task.projectId, task.id)));
    const dependencies = model.dependencies.filter((dep) => !inactive.has(key(dep.from.projectId, dep.from.taskId)) && !inactive.has(key(dep.to.projectId, dep.to.taskId)));
    for (const dep of dependencies) {
        if (dep.from.projectId !== dep.to.projectId || dep.externalBoundary) out.push(at('unsupported-calculation-scope', 'An active cross-project or external-boundary dependency cannot produce a V1 complete schedule.', [], [dep], 'capability'));
    }
    for (const decision of model.levelingDecisions) {
        const task = activeKeys.get(key(decision.task.projectId, decision.task.taskId));
        if (decision.state === 'applied' && task) out.push(at('unsupported-leveling-state', 'V1 preserves applied leveling decisions but cannot replay their scheduling semantics.', [task], [], 'capability'));
    }
    const assignments = model.assignments.filter((assignment) => activeKeys.has(key(assignment.task.projectId, assignment.task.taskId)));
    for (const assignment of assignments) {
        if (assignment.kind === 'extension' || assignment.contour.kind === 'extension') out.push(at('unsupported-semantics', 'Active assignment or contour extension semantics require an implementation.', [], [], 'capability'));
    }
    for (const task of active) {
        if (task.segments.some((segment) => segment.origin.kind === 'leveling')) out.push(at('unsupported-leveling-state', 'Active leveling-origin segments require reserved V2 replay semantics.', [task], [], 'capability'));
    }
    const required = (value: { requiredForCalculation?: boolean } | undefined): boolean => value?.requiredForCalculation === true;
    const resources = new Set(assignments.map((assignment) => `${assignment.resource.scope}\u0000${assignment.resource.scope === 'project' ? assignment.resource.projectId : ''}\u0000${assignment.resource.resourceId}`));
    const needed =
        model.extensions.some(required) ||
        assignments.some((assignment) => required(assignment.extension)) ||
        model.resources.some((resource) => resources.has(`${resource.scope.kind}\u0000${resource.scope.kind === 'project' ? resource.scope.projectId : ''}\u0000${resource.id}`) && required(resource.extension)) ||
        active.some((task) => required(task.extension) || (task.constraint.kind === 'extension' && required(task.constraint.value))) ||
        dependencies.some((dep) => dep.lag.kind === 'extension' && required(dep.lag.value));
    if (needed) out.push(at('unsupported-semantics', 'A required calculation extension has no enabled V1 implementation.', [], [], 'capability'));
    for (const task of active) {
        if (task.kind === 'extension' || task.constraint.kind === 'extension') out.push(at('unsupported-semantics', 'Active extension task or constraint semantics require an implementation.', [task], [], 'capability'));
    }
    for (const dep of dependencies) if (dep.lag.kind === 'extension') out.push(at('unsupported-semantics', 'Extension lag semantics require an implementation.', [], [dep], 'capability'));
    if (model.calendars.some((calendar) => calendar.overrides.some((override) => override.rule.kind === 'extension'))) {
        out.push(diagnostic('unsupported-semantics', 'Calendar extension rules require an unavailable calculation capability.', { category: 'capability', path: '$.calendars.overrides' }));
    }
    return out;
}

/** Calculates the schedule of the project in `context.scope`. Never throws for a valid model; problems become diagnostics. */
export function calculateSchedule(model: Model, context: GanttCalculationContext): GanttSchedule {
    const unsupported = unsupportedCalculation(model, context.scope);
    if (unsupported.length) return emptySchedule(context, unsupported, 'unsupported');
    const project = model.projects[0];
    const calc = new Calculation(model, project);
    calc.build();
    // Fixed tasks: manual dates, or finished actuals.
    for (const node of calc.nodes.values()) {
        if (!node.leaf) continue;
        const actuals = node.task.actuals;
        if (actuals?.start && actuals.finish) {
            node.fixed = true;
            node.actualsFixed = true;
        } else if (node.task.mode === 'manual') node.fixed = true;
    }
    calc.order();
    calc.forward();
    calc.backwardPass();
    calc.place();
    return analyse(calc, context);
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Analysis
// ---------------------------------------------------------------------------------------------------------------------------------

function workingBetween(cal: WorkCalendar, basis: 'working' | 'elapsed', from: number, to: number): number {
    return basis === 'elapsed' ? to - from : cal.workingBetween(from, to);
}

function signedDuration(ms: number, basis: 'working' | 'elapsed' = 'working'): { sign: 1 | -1; value: GanttDuration } {
    return { sign: ms < 0 ? -1 : 1, value: canonicalDuration(millisecondsToDecimal(Math.abs(ms)), basis) };
}

function analyse(calc: Calculation, context: GanttCalculationContext): GanttSchedule {
    const { diagnostics } = calc;
    const model = calc.model;
    const project = calc.project;
    const statusOfDeps: GanttSchedule['dependencies'][number][] = [];
    // Cycle diagnostics.
    if (calc.cycle.size) {
        diagnostics.push(
            at(
                'dependency-cycle',
                'Dependency and summary implications form a cycle.',
                [...calc.cycle].map((node) => node.task),
                [],
                'structure'
            )
        );
        for (const node of calc.cycle) {
            node.status = 'conflicted';
            node.reasons.push('dependency-cycle');
        }
    }
    const conflictedNodes = new Set<Node>();
    const flagConflict = (node: Node, code: string, message: string, extra: { field?: string; range?: { end: string; start: string } } = {}): void => {
        conflictedNodes.add(node);
        void extra;
        diagnostics.push(at(code, message, [node.task], [], 'conflict'));
    };
    // Fixed endpoints and constraint checks.
    for (const node of calc.nodes.values()) {
        if (!node.leaf || !node.task.active || !node.placed || node.status === 'unscheduled') continue;
        const { start, finish } = node.placed;
        const task = node.task;
        const cal = node.calendar;
        const checkAvailability = node.basis === 'working' && (node.durationMs ?? 0) > 0 && !node.actualsFixed;
        if (node.fixed && !node.actualsFixed && checkAvailability) {
            const startOk = cal.isWorking(start);
            const finishOk = cal.isWorking(finish) || cal.isWorkingEnd(finish);
            if (!startOk || !finishOk) diagnostics.push(at('manual-availability', 'A fixed endpoint lies outside its permitted working intervals.', [task], [], 'conflict', 'warning'));
        }
        if (node.fixed && !node.actualsFixed && node.task.duration && node.basis === 'working') {
            const calculated = workingBetween(cal, 'working', start, finish);
            const authored = node.durationMs ?? 0;
            if (Math.abs(calculated - authored) > 1 && task.start !== undefined && task.finish !== undefined) {
                diagnostics.push(at('manual-duration-mismatch', 'Manual endpoints are preserved; their measured duration differs from the authored quantity.', [task], [], 'schedule', 'warning'));
            }
        }
        const constraint = task.constraint;
        if ('at' in constraint && !node.fixed) {
            const at = parseInstant(constraint.at)!;
            const wrong =
                (constraint.kind === 'must-start' && (start !== at || (checkAvailability && !cal.isWorking(at)))) ||
                (constraint.kind === 'must-finish' && (finish !== at || (checkAvailability && !cal.isWorking(at) && !cal.isWorkingEnd(at)))) ||
                (constraint.kind === 'start-not-after' && start > at) ||
                (constraint.kind === 'finish-not-after' && finish > at) ||
                (constraint.kind === 'start-not-before' && start < at) ||
                (constraint.kind === 'finish-not-before' && finish < at);
            if (wrong) {
                const outside = (constraint.kind === 'must-start' || constraint.kind === 'must-finish') && checkAvailability && !cal.isWorking(at) && !(constraint.kind === 'must-finish' && cal.isWorkingEnd(at));
                flagConflict(node, 'constraint-conflict', outside ? 'A fixed endpoint lies outside its permitted working intervals.' : `Task "${task.name}" cannot satisfy its ${constraint.kind} constraint at ${constraint.at}.`);
            }
        }
    }
    // Dependency status and driving relationships.
    const rawStatus = new Map<string, GanttSchedule['dependencies'][number]>();
    for (const dep of model.dependencies) {
        if (dep.projectId !== project.id) continue;
        const existing = calc.dependencyStatus.get(dep.id);
        if (existing) {
            rawStatus.set(dep.id, existing);
            continue;
        }
        const succ = calc.nodes.get(key(dep.to.projectId, dep.to.taskId))!;
        const pred = calc.nodes.get(key(dep.from.projectId, dep.from.taskId))!;
        let status: GanttSchedule['dependencies'][number]['status'] = 'satisfied';
        let driving = false;
        const depDiagnostics: GanttDiagnostic[] = [];
        if (!pred.task.active || !succ.task.active) status = 'inactive';
        else if (calc.cycle.has(pred) || calc.cycle.has(succ) || !pred.placed || !succ.placed) status = 'unresolved';
        else {
            const edges = calc.edges.filter((edge) => edge.dep === (dep as never));
            let violated = false;
            for (const edge of edges) {
                const succDates = edge.succ.placed;
                if (!succDates) continue;
                const bound = calc.boundOf(edge, pred.placed);
                const endpoint = dep.type === 'FS' || dep.type === 'SS' ? succDates.start : succDates.finish;
                if (endpoint < bound) violated = true;
                else {
                    const snapped = dep.type === 'FS' || dep.type === 'SS' ? calc.placeFrom(edge.succ, bound)?.start : calc.placeBy(edge.succ, bound)?.finish;
                    if (snapped === endpoint && !edge.succ.fixed) driving = true;
                    else if (endpoint === bound) driving = true;
                }
            }
            if (violated) {
                status = 'violated';
                driving = false;
                const to = dep.type === 'FS' || dep.type === 'SS' ? 'start' : 'finish';
                const edge = edges.find((candidate) => candidate.succ.placed && (to === 'start' ? candidate.succ.placed.start : candidate.succ.placed.finish) < calc.boundOf(candidate, pred.placed!))!;
                const required = calc.boundOf(edge, pred.placed);
                const found = to === 'start' ? edge.succ.placed!.start : edge.succ.placed!.finish;
                const item = at('constraint-conflict', `${dep.type} requires ${succ.task.id}.${to} >= ${instant(required)}; found ${instant(found)}.`, [pred.task, succ.task], [dep], 'conflict');
                depDiagnostics.push(item);
                diagnostics.push(item);
                if (pred.task.actuals || succ.task.actuals) diagnostics.push(at('actuals-conflict', 'The dependency contradicts protected historical task facts.', [pred.task, succ.task], [dep], 'conflict'));
                conflictedNodes.add(succ);
            }
        }
        if (driving) for (const edge of calc.edges.filter((candidate) => candidate.dep === (dep as never))) if (!edge.succ.drivingDeps.includes(dep.id)) edge.succ.drivingDeps.push(dep.id);
        // A summary successor exposes the driving relationship on the summary too.
        if (driving && !succ.leaf && !succ.drivingDeps.includes(dep.id)) succ.drivingDeps.push(dep.id);
        const entry = { dependencyId: dep.id, diagnostics: depDiagnostics, driving, projectId: dep.projectId, status };
        rawStatus.set(dep.id, entry);
    }
    for (const dep of model.dependencies) if (dep.projectId === project.id) statusOfDeps.push(rawStatus.get(dep.id)!);

    // Per-task analysis.
    const tasks: GanttTaskSchedule[] = [];
    const finishBound = calc.projectBound;
    const hardTargetMissed = new Set<Node>();
    for (const node of calc.nodes.values()) {
        const task = node.task;
        const result = analyseTask(calc, node, finishBound, conflictedNodes);
        if (result.deadlineDiagnostic) diagnostics.push(result.deadlineDiagnostic);
        if (project.target?.binding === 'hard' && node.leaf && node.placed && node.task.active && node.placed.finish > parseInstant(project.target.at)!) hardTargetMissed.add(node);
        tasks.push(result.schedule);
        void task;
    }
    for (const node of hardTargetMissed) {
        diagnostics.push(
            diagnostic('project-target-missed', `Task "${node.task.name}" finishes at ${instant(node.placed!.finish)}, after the project's hard target ${project.target!.at}.`, {
                category: 'schedule',
                entities: [calc.entityOf(node.task)],
                path: '$.projects',
                severity: 'error'
            })
        );
    }
    // Horizon.
    const horizonStart = parseInstant(project.settings.horizon.start)!;
    const horizonEnd = parseInstant(project.settings.horizon.end)!;
    for (const node of calc.nodes.values()) {
        if (!node.leaf || !node.placed || !node.task.active) continue;
        if (node.placed.start < horizonStart || node.placed.finish > horizonEnd) {
            diagnostics.push(at('horizon-exhausted', 'Available working time cannot fit the duration inside the finite horizon.', [node.task], [], 'schedule', 'warning'));
        }
    }
    // Assignments, overloads.
    const { assignments, overloads } = allocate(calc);
    for (const overload of overloads) {
        diagnostics.push({
            ...at('capacity-overload', 'Demand exceeds resource capacity; no leveling was applied.', [], [], 'capacity', 'warning'),
            entities: [overload.resource.scope === 'project' ? { id: overload.resource.resourceId, kind: 'resource', projectId: overload.resource.projectId } : { id: overload.resource.resourceId, kind: 'resource' }],
            range: overload.range
        });
    }
    // Timezone provenance comes first.
    if (!project.settings.timezoneRules.pinned) {
        diagnostics.unshift({ ...at('unpinned-timezone-rules', 'Dates follow this device\u2019s timezone rules and may change after a timezone update.', [], [], 'capability', 'warning'), path: '$.projects[0].settings.timezoneRules' });
    }
    const hasError = diagnostics.some((item) => item.severity === 'error' || item.severity === 'fatal');
    const status: GanttSchedule['status'] = hasError ? 'conflicted' : calc.partial ? 'partial' : 'complete';
    return { assignments, context, dependencies: statusOfDeps, diagnostics, overloads, status, tasks };
}

function analyseTask(calc: Calculation, node: Node, finishBound: number | null, conflicted: ReadonlySet<Node>): { deadlineDiagnostic?: GanttDiagnostic; schedule: GanttTaskSchedule } {
    const task = node.task;
    const ref = calc.ref(task);
    const base: GanttTaskSchedule = { critical: 'unavailable', drivingDependencyIds: [...node.drivingDeps], reasons: [...new Set(node.reasons)], segments: [], status: node.status, task: ref };
    const schedule = base as unknown as Mutable<GanttTaskSchedule>;
    if (!task.active) return { schedule: { ...schedule, status: 'inactive' } };
    if (node.status === 'unscheduled' || !node.placed) {
        if (calc.cycle.has(node)) schedule.status = 'conflicted';
        else if (node.status !== 'conflicted') schedule.status = 'unscheduled';
        return { schedule };
    }
    const placed = node.placed;
    schedule.start = instant(placed.start);
    schedule.finish = instant(placed.finish);
    const cal = node.calendar;
    const calendarBasis = node.leaf ? node.basis : 'working';
    const duration = node.leaf && node.durationMs !== null && !node.fixed && !task.segments.length ? (node.totalMs ?? node.durationMs) : workingBetween(cal, calendarBasis, placed.start, placed.finish);
    const segmentsWork = task.segments.length ? task.segments.reduce((sum, segment) => sum + decimalToMilliseconds(parseDecimal(segment.duration.value) ?? 0n), 0) : null;
    schedule.duration = canonicalDuration(millisecondsToDecimal(segmentsWork ?? (node.leaf && node.fixed ? workingBetween(cal, calendarBasis, placed.start, placed.finish) : duration)), calendarBasis);
    if (node.leaf) {
        if (node.workSeconds !== null) schedule.work = canonicalWork(node.workSeconds);
    } else {
        let total = 0n;
        let any = false;
        const walk = (current: Node): void => {
            for (const child of current.children) {
                if (!child.task.active) continue;
                if (child.leaf) {
                    if (child.workSeconds !== null) {
                        total += child.workSeconds;
                        any = true;
                    }
                } else walk(child);
            }
        };
        walk(node);
        if (any) schedule.work = canonicalWork(total);
    }
    if (placed.segments) schedule.segments = placed.segments.map((segment) => ({ range: { end: instant(segment.finish), start: instant(segment.start) }, segmentId: segment.id }));
    else if (task.segments.length) schedule.segments = [];
    if (node.early) schedule.early = { finish: instant(node.early.finish), start: instant(node.early.start) };
    if (node.late && calc.earlyAvailable) schedule.late = { finish: instant(node.late.finish), start: instant(node.late.start) };
    // Slack and critical classification need both passes.
    const analysisAvailable = node.early !== null && node.late !== null && calc.earlyAvailable && finishBound !== null;
    if (analysisAvailable && node.leaf) {
        const totalMs = node.late!.start >= node.early!.start ? workingBetween(cal, calendarBasis, node.early!.start, node.late!.start) : -workingBetween(cal, calendarBasis, node.late!.start, node.early!.start);
        let freeMs: number | null = null;
        for (const edge of node.out) {
            if (!edge.succ.early || !edge.succ.task.active) continue;
            const endpoint = edge.dep.type === 'FS' || edge.dep.type === 'SS' ? edge.succ.early.start : edge.succ.early.finish;
            const allowedPred = calc['allowedPred' as never] as unknown;
            void allowedPred;
            const allowed = inverseBound(calc, edge, endpoint);
            const from = edge.dep.type === 'FS' || edge.dep.type === 'FF' ? node.early!.finish : node.early!.start;
            const room = allowed >= from ? workingBetween(cal, calendarBasis, from, allowed) : -workingBetween(cal, calendarBasis, allowed, from);
            if (freeMs === null || room < freeMs) freeMs = room;
        }
        const projectRoom = finishBound >= node.early!.finish ? workingBetween(cal, calendarBasis, node.early!.finish, finishBound) : -workingBetween(cal, calendarBasis, finishBound, node.early!.finish);
        if (freeMs === null || (node.out.length === 0 && projectRoom < freeMs) || node.out.length === 0) freeMs = freeMs === null ? projectRoom : Math.min(freeMs, projectRoom);
        schedule.slack = {
            bound: instant(finishBound),
            calendarId: cal.id,
            free: canonicalDuration(millisecondsToDecimal(Math.abs(freeMs)), calendarBasis),
            freeSign: freeMs < 0 ? -1 : 1,
            total: canonicalDuration(millisecondsToDecimal(Math.abs(totalMs)), calendarBasis),
            totalSign: totalMs < 0 ? -1 : 1
        };
        if (node.fixed || node.task.constraint.kind.startsWith('must-')) schedule.critical = 'constrained';
        else schedule.critical = totalMs <= 0 ? 'driving' : 'none';
    } else if (!node.leaf && calc.earlyAvailable) {
        schedule.critical = 'none';
    }
    // Deadline and target slack.
    let deadlineDiagnostic: GanttDiagnostic | undefined;
    const target = task.deadline !== undefined ? { at: parseInstant(task.deadline)!, source: 'deadline' as const } : calc.project.target ? { at: parseInstant(calc.project.target.at)!, source: 'project-target' as const } : null;
    if (target) {
        const room = placed.finish <= target.at ? workingBetween(cal, calendarBasis, placed.finish, target.at) : -workingBetween(cal, calendarBasis, target.at, placed.finish);
        schedule.targetSlack = { bound: instant(target.at), calendarId: cal.id, duration: signedDuration(room, calendarBasis), source: target.source };
    }
    if (task.deadline !== undefined && node.leaf && placed.finish > parseInstant(task.deadline)!) {
        deadlineDiagnostic = at('deadline-missed', 'The scheduled task misses the selected soft target.', [task], [], 'schedule', 'warning');
    }
    if (task.deadline === undefined && target?.source === 'project-target' && calc.project.target?.binding !== 'hard' && node.leaf && placed.finish > target.at) {
        deadlineDiagnostic = at('project-target-missed', 'The scheduled task misses the selected soft target.', [task], [], 'schedule', 'warning');
    }
    if (node.fixed) schedule.status = node.actualsFixed ? 'scheduled' : 'manual';
    else schedule.status = 'scheduled';
    if (conflicted.has(node)) schedule.status = 'conflicted';
    if (node.fixed && !schedule.reasons.includes(node.actualsFixed ? 'actuals' : 'manual-dates')) schedule.reasons.push(node.actualsFixed ? 'actuals' : 'manual-dates');
    return { deadlineDiagnostic, schedule };
}

function inverseBound(calc: Calculation, edge: Edge, endpoint: number): number {
    const lag = edge.dep.lag;
    let ms = 0;
    let sign: 1 | -1 = 1;
    let basis: 'working' | 'elapsed' = 'working';
    if (lag.kind === 'duration') {
        ms = decimalToMilliseconds(parseDecimal(lag.value.value) ?? 0n);
        sign = lag.sign;
        basis = lag.value.basis === 'elapsed' ? 'elapsed' : 'working';
    } else if (lag.kind === 'ratio') {
        const ratio = parseDecimal(lag.ratio) ?? 0n;
        ms = decimalToMilliseconds(decimalMultiply(millisecondsToDecimal(edge.pred?.durationMs ?? 0), ratio < 0n ? -ratio : ratio));
        sign = ratio < 0n ? -1 : 1;
    }
    void calc;
    if (ms === 0) return endpoint;
    if (basis === 'elapsed') return endpoint - sign * ms;
    const moved = sign > 0 ? edge.lagCalendar.subtractWorking(endpoint, ms) : edge.lagCalendar.addWorking(endpoint, ms);
    return moved ?? endpoint;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Assignments and overloads
// ---------------------------------------------------------------------------------------------------------------------------------

type Period = { range: { end: string; start: string }; units: string; work: { unit: 'second'; value: string } };

function resourceKey(ref: { projectId?: string; resourceId: string; scope: 'document' | 'project' }): string {
    return `${ref.scope}\u0000${ref.projectId ?? ''}\u0000${ref.resourceId}`;
}

function allocate(calc: Calculation): { assignments: GanttSchedule['assignments']; overloads: GanttSchedule['overloads'] } {
    const model = calc.model;
    const out: Mutable<GanttSchedule>['assignments'] = [];
    const demand = new Map<string, { interval: Interval; units: bigint }[]>();
    for (const assignment of model.assignments) {
        if (assignment.projectId !== calc.project.id || assignment.kind !== 'work') continue;
        const node = calc.nodes.get(key(assignment.task.projectId, assignment.task.taskId));
        if (!node || !node.placed || !node.task.active || !node.leaf) continue;
        const resource = model.resources.find(
            (candidate) =>
                candidate.id === assignment.resource.resourceId && (assignment.resource.scope === 'document' ? candidate.scope.kind === 'document' : candidate.scope.kind === 'project' && candidate.scope.projectId === assignment.resource.projectId)
        );
        const placed = node.placed;
        const task = node.task;
        let windows: Interval[];
        // An elapsed task still draws its assigned resources only while its calendar is open (the original builds every assignment profile from calendar intervals).
        if (node.basis === 'elapsed') windows = placed.segments ? placed.segments.flatMap((segment) => node.calendar.piecesBetween(segment.start, segment.finish)) : node.calendar.piecesBetween(placed.start, placed.finish);
        else if (placed.segments) windows = placed.segments.flatMap((segment) => node.calendar.piecesBetween(segment.start, segment.finish));
        else if (placed.finish === placed.start) windows = [];
        else windows = node.calendar.piecesBetween(placed.start, placed.finish);
        const policy = task.resourceCalendars ?? calc.project.settings.resourceCalendars;
        const resourceCalendar = resource?.calendarId ? calc.calendars.get(resource.calendarId) : undefined;
        if (policy === 'intersect' && resourceCalendar && resourceCalendar !== node.calendar) {
            const next: Interval[] = [];
            for (const window of windows) next.push(...resourceCalendar.piecesBetween(window.start, window.end));
            windows = next;
        }
        const baseUnits = assignment.units === undefined ? DECIMAL_ONE : (parseDecimal(assignment.units) ?? 0n);
        const periods: Period[] = [];
        const contour = assignment.contour;
        const push = (start: number, end: number, units: bigint, work?: bigint): void => {
            if (end <= start) return;
            const seconds = work ?? decimalMultiply(units, millisecondsToDecimal(end - start));
            periods.push({ range: { end: instant(end), start: instant(start) }, units: formatDecimal(units), work: { unit: 'second', value: formatDecimal(seconds) } });
            if (!demand.has(resourceKey(assignment.resource))) demand.set(resourceKey(assignment.resource), []);
            demand.get(resourceKey(assignment.resource))!.push({ interval: { end, start }, units });
        };
        if (contour.kind === 'units') {
            for (const period of contour.periods) {
                const range = { end: parseInstant(period.range.end)!, start: parseInstant(period.range.start)! };
                for (const window of windows) {
                    const start = Math.max(window.start, range.start);
                    const end = Math.min(window.end, range.end);
                    push(start, end, parseDecimal(period.units) ?? 0n);
                }
            }
        } else if (contour.kind === 'work') {
            for (const period of contour.periods) {
                const start = parseInstant(period.range.start)!;
                const end = parseInstant(period.range.end)!;
                const work = parseDecimal(period.work.value) ?? 0n;
                const covered = windows.reduce((sum, window) => sum + Math.max(0, Math.min(window.end, end) - Math.max(window.start, start)), 0) || end - start;
                const units = covered > 0 ? decimalDivide(work, millisecondsToDecimal(covered)) : 0n;
                push(start, end, units, work);
            }
        } else {
            for (const window of windows) push(window.start, window.end, baseUnits);
        }
        out.push({ assignment: { assignmentId: assignment.id, projectId: assignment.projectId }, periods });
    }
    return { assignments: out, overloads: overloadsOf(calc, demand) };
}

/** Capacity units of a resource at an instant: its calendar gates availability and capacity periods override the default. */
export function capacityAt(calc: { calendars: Map<string, WorkCalendar>; projectCalendar: WorkCalendar }, resource: GanttReadonly<GanttModel['resources'][number]> | undefined, at: number): bigint {
    if (!resource) return DECIMAL_ONE;
    const calendar = (resource.calendarId ? calc.calendars.get(resource.calendarId) : undefined) ?? calc.projectCalendar;
    if (!calendar.isWorking(at)) return 0n;
    const capacity = resource.capacity;
    if (!capacity) return DECIMAL_ONE;
    for (const period of capacity.periods) if (at >= parseInstant(period.range.start)! && at < parseInstant(period.range.end)!) return parseDecimal(period.units) ?? 0n;
    return parseDecimal(capacity.defaultUnits) ?? DECIMAL_ONE;
}

function overloadsOf(calc: Calculation, demand: Map<string, { interval: Interval; units: bigint }[]>): GanttSchedule['overloads'] {
    const overloads: GanttSchedule['overloads'][number][] = [];
    for (const [resourceId, entries] of demand) {
        const [scope, projectId, id] = resourceId.split('\u0000');
        const resource = calc.model.resources.find((candidate) => candidate.id === id && (scope === 'document' ? candidate.scope.kind === 'document' : candidate.scope.kind === 'project' && candidate.scope.projectId === projectId));
        if (!resource) continue;
        const points = new Set<number>();
        for (const { interval } of entries) {
            points.add(interval.start);
            points.add(interval.end);
        }
        const lo = Math.min(...points);
        const hi = Math.max(...points);
        for (const period of resource.capacity?.periods ?? []) {
            for (const at of [parseInstant(period.range.start)!, parseInstant(period.range.end)!]) if (at > lo && at < hi) points.add(at);
        }
        const calendar = (resource.calendarId ? calc.calendars.get(resource.calendarId) : undefined) ?? calc.projectCalendar;
        for (const piece of calendar.piecesBetween(lo, hi)) {
            points.add(piece.start);
            points.add(piece.end);
        }
        const sorted = [...points].filter((at) => at >= lo && at <= hi).sort((a, b) => a - b);
        const ref = (
            resource.scope.kind === 'document' ? { resourceId: resource.id, scope: 'document' as const } : { projectId: resource.scope.projectId, resourceId: resource.id, scope: 'project' as const }
        ) as GanttSchedule['overloads'][number]['resource'];
        let current = null as GanttSchedule['overloads'][number] | null;
        for (let index = 0; index + 1 < sorted.length; index++) {
            const a = sorted[index];
            const b = sorted[index + 1];
            const middle = Math.floor((a + b) / 2);
            let units = 0n;
            for (const entry of entries) if (entry.interval.start <= middle && entry.interval.end > middle) units += entry.units;
            const capacity = capacityAt(calc, resource, middle);
            if (units > capacity) {
                const candidate = { capacityUnits: formatDecimal(capacity), demandUnits: formatDecimal(units), range: { end: instant(b), start: instant(a) }, resource: ref };
                if (current && current.range.end === candidate.range.start && current.capacityUnits === candidate.capacityUnits && current.demandUnits === candidate.demandUnits) {
                    current = { ...current, range: { end: candidate.range.end, start: current.range.start } };
                    overloads[overloads.length - 1] = current;
                } else {
                    current = candidate;
                    overloads.push(candidate);
                }
            } else current = null;
        }
    }
    return overloads.sort((a, b) => a.range.start.localeCompare(b.range.start));
}

export { MS_DAY };
