import {
    createGanttModel,
    type GanttCalendarInput,
    type GanttDependencyRecord,
    type GanttModel,
    type GanttModelInput,
    type GanttReadonly,
    type GanttRootPayload,
    type GanttTaskInput,
    type GanttTaskRecord,
    type GanttText
} from '@openng/optimus-ui/gantt';

/*
 * Not printed in the docs; ported from the original bundle (the `ProductSchedule` module of the Museum installation, Venue readiness, Episode
 * delivery, Rail possessions, Store rollout and Service migration demos). The original declares no calendar and relies on a built-in
 * `standard` calendar (Monday to Friday, 08:00-17:00 UTC); the library has none (see DOC-BUGS.md), so `productWeek` is declared here.
 */

const productWeek: GanttCalendarInput = {
    id: 'product-week',
    name: 'Product week',
    zone: 'UTC',
    week: ([1, 2, 3, 4, 5] as const).map((day) => ({ day, shifts: [{ start: '08:00:00', end: '17:00:00', endDay: 0 as const }] }))
};

/** An ISO instant on `day` November 2026 at `hour` UTC (08:00 by default). */
export const novemberDate = (day: number, hour = 8): string => `2026-11-${String(day).padStart(2, '0')}T${String(hour).padStart(2, '0')}:00:00Z`;

export interface ProductModelOptions {
    readonly calendars?: readonly GanttCalendarInput[];
    readonly customFields?: GanttModelInput['customFields'];
    readonly dependencies?: readonly GanttDependencyRecord[];
    readonly tasks: readonly GanttTaskInput[];
}

/** One project, anchored at `anchor` in UTC, on the first calendar of the options (or the Monday to Friday product week). */
export function productModel(projectId: string, name: string, anchor: string, options: ProductModelOptions): GanttModel {
    const calendars = options.calendars?.length ? options.calendars : [productWeek];
    const created = createGanttModel({
        id: projectId,
        calendars,
        projects: [{ id: projectId, name, anchor, zone: 'UTC', calendarId: calendars[0].id }],
        customFields: options.customFields,
        tasks: options.tasks,
        dependencies: options.dependencies
    });

    if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));

    return created.value;
}

/** Finish-to-start dependencies without lag between the listed task pairs. */
export function handoffs(projectId: string, pairs: readonly (readonly [string, string])[]): GanttDependencyRecord[] {
    return pairs.map(([from, to]) => ({
        id: `${from}-${to}`,
        projectId,
        from: { projectId, taskId: from },
        to: { projectId, taskId: to },
        type: 'FS',
        lag: { kind: 'duration', value: { basis: 'working', value: '0', unit: 'second' }, sign: 1, calendar: { kind: 'successor' } }
    }));
}

const dayFormat = new Intl.DateTimeFormat('en', { day: 'numeric', timeZone: 'UTC' });
const fullFormat = new Intl.DateTimeFormat('en', { dateStyle: 'full', timeZone: 'UTC' });
const weekdayFormat = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' });
const windowFormat = new Intl.DateTimeFormat('en-GB', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
const shortDateFormat = new Intl.DateTimeFormat('en-GB', { month: 'short', day: 'numeric', timeZone: 'UTC' });

/** The day of the month of an instant, as shown in the timeline header. */
export const scheduleDay = (value: string): string => dayFormat.format(new Date(value));

/** Full spoken date of an instant, for `aria-label`. */
export const scheduleDateLabel = (value: string): string => fullFormat.format(new Date(value));

/** Short weekday of an instant. */
export const scheduleWeekday = (value: string): string => weekdayFormat.format(new Date(value));

/** Day and short month of an instant. */
export const scheduleShortDate = (value: string): string => shortDateFormat.format(new Date(value));

/** `16 Nov, 08:00 – 17 Nov, 15:00 UTC` for a scheduled task (`18 Nov, 08:00–16:00 UTC` within one day), a single stamp for a milestone, nothing without a schedule. */
export const scheduleWindow = (schedule: { readonly start?: string; readonly finish?: string } | null | undefined): string | undefined =>
    schedule?.start && schedule.finish ? `${windowFormat.formatRange(new Date(schedule.start), new Date(schedule.finish))} UTC` : undefined;

/** Physical completion of a task as a whole percentage. */
export const completionPercent = (task: GanttReadonly<GanttTaskRecord>): number => Math.round(Number(task.completion?.physical ?? 0) * 100);

/** The name of the first selected task of a toolbar context. */
export function selectedTaskName(toolbar: GanttReadonly<GanttRootPayload>): string | undefined {
    const [selected] = toolbar.selection;

    return selected && toolbar.snapshot.model.tasks.find(({ id, projectId }) => id === selected.taskId && projectId === selected.projectId)?.name;
}

/**
 * The accessible task descriptions of a plan: `detail` adds the owner or note of a task, `labels` name the summary and milestone rows.
 * When `completion` is given it receives the `N% complete` text of every summary and every task with physical completion, for the tooltips.
 */
export function taskText(detail: (id: string) => string | undefined | null | false | 0 | '', labels: { summary: string; milestone: string }, completion?: Map<string, string>): Partial<GanttText> {
    return {
        formatTaskLabel: (task, schedule, label) => {
            const extra = detail(task.id);
            const kind = task.kind === 'summary' || task.kind === 'milestone' ? labels[task.kind] : undefined;
            const window = scheduleWindow(schedule);
            const progress = task.kind === 'summary' || (task.kind === 'task' && task.completion?.physical !== undefined) ? `${label.formattedProgress} complete` : undefined;

            if (progress) completion?.set(task.id, progress);
            else completion?.delete(task.id);

            return [task.name, kind, extra, window, progress].filter(Boolean).join('. ');
        }
    };
}

/** Shared look of the product plans: one palette, header bands, bar art, tooltips and toolbar parts. */
export const productScheduleStyles = `
    .product-plan:not(.show-working-window) {
      --p-gantt-nonworking-background: transparent;
    }
    .product-plan {
      --p-gantt-header-tier-height: 34px;
      --scenario-ink: var(--p-text-color, var(--text-color));
      --scenario-muted: light-dark(
        var(--p-surface-700, var(--scenario-ink)),
        var(--p-surface-300, var(--scenario-ink))
      );
      --scenario-surface: var(--p-content-background, var(--card-background));
      --scenario-hover: var(--p-content-hover-background, var(--card-background));
      --scenario-border: var(--p-content-border-color, var(--border-color));
    }
    p-gantt-workspace {
      flex: none;
      max-block-size: 28rem;
    }
    p-gantt-toolbar {
      padding: 0;
    }
    p-toolbar {
      --p-toolbar-padding: 1rem;
      --p-toolbar-gap: 0.5rem;
      --p-toolbar-border-radius: 0;
      --p-toolbar-border-color: transparent;
      --p-toolbar-background: var(--scenario-surface);
      inline-size: 100%;
    }
    .toolbar-actions,
    .toolbar-switch {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
    }
    .toolbar-switch,
    .toolbar-note {
      font-size: 0.75rem;
    }
    .toolbar-note {
      color: var(--scenario-muted);
    }
    .toolbar-note strong {
      color: var(--scenario-ink);
    }
    .work-name,
    .card-title {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      min-inline-size: 0;
    }
    .work-name {
      font-weight: 650;
    }
    .row-detail {
      display: grid;
      min-inline-size: 0;
      gap: 0.2rem;
      line-height: 1.15;
    }
    .row-detail > strong {
      font-size: 0.8125rem;
    }
    .row-detail small {
      color: var(--scenario-muted);
      font-size: 0.6875rem;
    }
    .row-detail > * {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .phase-band {
      display: grid;
      justify-items: center;
      gap: 0.1rem;
      color: var(--scenario-ink);
      font-size: 0.6875rem;
      line-height: 1.15;
      inline-size: 100%;
      min-inline-size: 0;
    }
    .phase-band time {
      font-variant-numeric: tabular-nums;
      color: var(--scenario-muted);
    }
    .phase-band .phase-date {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
    .phase-band strong {
      max-inline-size: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .phase-band.featured strong {
      text-decoration: underline;
      text-decoration-color: var(--p-primary-color, var(--primary-color));
      text-underline-offset: 0.2em;
    }
    .bar-art {
      position: relative;
      box-sizing: border-box;
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      place-items: center;
      inline-size: 100%;
      block-size: 100%;
      min-inline-size: 0;
      pointer-events: none;
    }
    .bar-caption {
      display: flex;
      align-items: center;
      gap: 0.375rem;
      max-inline-size: 100%;
      min-inline-size: 0;
      font-size: 0.6875rem;
      line-height: 1.1;
    }
    .bar-caption .row-detail > strong {
      font-size: inherit;
    }
    .phase-caption {
      display: inline-flex;
      align-items: center;
      color: var(--scenario-ink);
      font-size: 0.6875rem;
      font-weight: 650;
    }
    .code-chip {
      display: inline-block;
      color: var(--scenario-ink);
      background: var(--scenario-hover);
      border: 1px solid var(--scenario-border);
      border-radius: 0.25rem;
      padding: 0.125rem 0.25rem;
      font-family: ui-monospace, monospace;
      font-size: 0.6875rem;
      font-weight: 700;
      white-space: nowrap;
    }
    :host ::ng-deep .product-plan .p-gantt-tooltip {
      pointer-events: none;
    }
    .schedule-tooltip {
      display: grid;
      gap: 0.25rem;
      max-inline-size: min(16rem, calc(100vw - 2rem));
      color: var(--scenario-ink);
      font-size: 0.75rem;
      line-height: 1.35;
    }
    .schedule-tooltip > strong {
      font-size: 0.875rem;
    }
    .tooltip-detail {
      color: var(--scenario-muted);
    }
    .tooltip-foot {
      padding-block-start: 0.35rem;
      border-block-start: 1px solid var(--scenario-border);
      font-weight: 600;
    }
    @container (inline-size < 32px) {
      .phase-band strong {
        display: none;
      }
    }
    @container (inline-size < 20px) {
      .phase-band time {
        visibility: hidden;
      }
    }
`;
