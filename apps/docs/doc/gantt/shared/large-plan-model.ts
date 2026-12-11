import { createGanttModel, type GanttCalendarInput, type GanttModel, type GanttTaskInput } from '@openng/optimus-ui/gantt';

export interface LargePlanProfile {
    readonly label: string;
    readonly tasks: number;
    readonly calendars: number;
    readonly resources: number;
    readonly zones: readonly string[];
}

export const largePlanProfiles: readonly LargePlanProfile[] = [
    { label: 'Everyday · 1,000 tasks', tasks: 1000, calendars: 20, resources: 100, zones: ['UTC', 'Europe/Berlin', 'America/New_York'] },
    { label: 'Enterprise · 10,000 tasks', tasks: 10000, calendars: 100, resources: 1000, zones: ['UTC', 'Europe/Berlin', 'America/New_York', 'Asia/Tokyo', 'Australia/Sydney'] },
    { label: 'Large · 50,000 tasks', tasks: 50000, calendars: 500, resources: 5000, zones: ['UTC', 'Europe/Berlin', 'America/New_York', 'Asia/Tokyo', 'Australia/Sydney'] }
];

/** A plan of `profile.tasks` records: programmes of five nested group levels over 45 deliveries each, with calendars and resources spread over several time zones. */
export function buildLargePlan(profile: LargePlanProfile): GanttModel {
    const modelId = `integrated-${profile.tasks}`;
    const projectId = 'delivery';
    const instant = (day: number, hour = 8) => new Date(Date.UTC(2026, 0, 1 + day, hour)).toISOString();
    const formats = new Map(profile.zones.map((zone) => [zone, new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'longOffset' })]));
    const localInstant = (day: number, hour: number, zone: string) => {
        const utc = Date.UTC(2026, 0, 1 + day, hour);
        const name =
            formats
                .get(zone)!
                .formatToParts(utc)
                .find(({ type }) => type === 'timeZoneName')?.value ?? 'GMT';
        const match = /^GMT([+-])(\d{2}):(\d{2})$/.exec(name);
        const offset = match ? (match[1] === '-' ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3])) : 0;

        return new Date(utc - offset * 60000).toISOString();
    };
    const groups = profile.tasks / 50;
    const total = profile.tasks * 0.9;
    const milestones = total * 0.05;
    const tasks: GanttTaskInput[] = [];
    const ids: string[] = [];
    const starts = new Map<string, string>();
    let earliest = instant(0, 0);

    for (let group = 0; group < groups; group++) {
        for (let level = 0; level < 5; level++) {
            tasks.push({
                id: `group-${group}-${level}`,
                parentId: level ? `group-${group}-${level - 1}` : null,
                kind: 'summary',
                name: `Programme ${group + 1} · level ${level + 1}`,
                order: group,
                wbs: [group + 1, ...Array(level).fill(1)].join('.')
            } as GanttTaskInput);
        }

        for (let item = 0; item < 45; item++) {
            const index = group * 45 + item;
            const id = `task-${index}`;
            const milestone = index >= total - milestones;
            const manual = index < profile.tasks * 0.1;
            const segmented = index >= profile.tasks * 0.1 && index < profile.tasks * 0.2;
            let day = Math.floor((group * 1780) / groups);
            const weekday = new Date(instant(day)).getUTCDay();

            if (weekday === 6) day += 2;
            else if (weekday === 0) day++;

            const zone = profile.zones[(index % profile.calendars) % profile.zones.length];
            const start = localInstant(day, 8, zone);

            ids.push(id);
            starts.set(id, start);

            if (start < earliest) earliest = start;

            tasks.push({
                id,
                parentId: `group-${group}-4`,
                order: item,
                name: `Delivery ${String(index + 1).padStart(5, '0')}`,
                kind: milestone ? 'milestone' : 'task',
                wbs: [group + 1, 1, 1, 1, 1, item + 1].join('.'),
                mode: manual ? 'manual' : 'auto',
                calendarId: `calendar-${index % profile.calendars}`,
                duration: { value: milestone ? 0 : 4, unit: 'hour', basis: 'working' },
                constraint: { kind: 'start-not-before', at: start },
                ...(manual ? { start, finish: localInstant(day, 12, zone) } : {}),
                ...(segmented
                    ? {
                          segments: [
                              { id: `${id}-a`, order: 0, start, finish: localInstant(day, 10, zone), duration: { value: 2, unit: 'hour', basis: 'working' }, locked: false, origin: { kind: 'authored' } },
                              { id: `${id}-b`, order: 1, start: localInstant(day, 13, zone), finish: localInstant(day, 15, zone), duration: { value: 2, unit: 'hour', basis: 'working' }, locked: false, origin: { kind: 'authored' } }
                          ]
                      }
                    : {}),
                completion: { physical: index % 2 ? '0.25' : '0.75' },
                data: { 'field:team': index % 2 ? 'Product' : 'Engineering' }
            } as GanttTaskInput);
        }
    }

    const lag = { kind: 'duration' as const, sign: 1 as const, value: { value: 0, unit: 'hour' as const }, calendar: { kind: 'successor' as const } };
    const link = (from: number, to: number) => ({ id: `link-${from}-${to}`, projectId, from: { projectId, taskId: ids[from] }, to: { projectId, taskId: ids[to] }, type: 'SS' as const, lag });
    const dependencies = [];
    const limit = Math.round(total * 1.5);

    for (let to = profile.tasks * 0.1; to < total; to++) dependencies.push(link(Math.floor((to - 1) / 3), to));

    for (let to = profile.tasks * 0.1; dependencies.length < limit && to < total; to++) {
        const from = Math.floor((to - 1) / 3);

        if (from + 1 < to) dependencies.push(link(from + 1, to));
    }

    const assigned = ids.slice(0, total - milestones);
    const assignments = Array.from({ length: Math.round(assigned.length * 1.5) }, (_, index) => ({
        id: `assignment-${index}`,
        projectId,
        task: { projectId, taskId: assigned[index % assigned.length] },
        resource: { scope: 'document' as const, resourceId: `resource-${index % profile.resources}` },
        kind: 'work' as const,
        units: '1',
        contour: { kind: 'flat' as const },
        participation: 'report-only' as const
    }));
    const horizon = { start: `${earliest.slice(0, 10)}T00:00:00Z`, end: '2031-01-01T00:00:00Z' };
    const settings = {
        horizon,
        defaultTaskMode: 'auto',
        defaultEffortMode: 'fixed-duration',
        participation: 'independent',
        resourceCalendars: 'intersect',
        lagCalendar: 'successor',
        hoursPerDay: '8',
        hoursPerWeek: '40',
        physicalRollup: 'duration-weighted',
        timezoneRules: { provider: 'host-intl', version: 'host-unspecified', pinned: false }
    } as const;
    const calendars: GanttCalendarInput[] = Array.from({ length: profile.calendars }, (_, index) => ({
        id: `calendar-${index}`,
        name: `Working calendar ${index + 1}`,
        zone: profile.zones[index % profile.zones.length],
        week: ([1, 2, 3, 4, 5] as const).map((day) => ({ day, shifts: [{ start: '08:00:00', end: '17:00:00', endDay: 0 as const }] })),
        workweeks: [],
        overrides: [],
        dst: { gap: 'next-valid', fold: 'both' }
    }));
    const baselines = ['approved', 'forecast', 'review'].map((id, index) => ({
        id,
        name: ['Approved', 'Forecast', 'Review'][index],
        capturedAt: `2025-12-${15 + index}T08:00:00Z`,
        context: { documentId: modelId, editVersion: 1, editRevision: 0, settingsRevision: 0 },
        tasks: tasks.map((task) => {
            const start = starts.get(task.id);
            const segments = (task as unknown as { segments?: { finish: string }[] }).segments ?? [];

            return {
                task: { projectId, taskId: task.id },
                ...(start === undefined ? {} : { start, finish: segments.at(-1)?.finish ?? new Date(Date.parse(start) + (task.kind === 'milestone' ? 0 : 144e5)).toISOString() }),
                ...(task.duration === undefined ? {} : { duration: task.duration }),
                segments
            };
        }),
        assignments,
        calendars,
        projectSettings: [{ projectId, settings }],
        costs: []
    }));
    const created = createGanttModel({
        id: modelId,
        projects: [{ id: projectId, name: profile.label, anchor: horizon.start, zone: 'UTC', calendarId: 'calendar-0', settings }],
        tasks,
        dependencies,
        customFields: [{ id: 'team', namespace: 'field', name: 'team', owner: 'task', valueType: 'text', required: false }],
        calendars,
        resources: Array.from({ length: profile.resources }, (_, index) => ({
            id: `resource-${index}`,
            scope: { kind: 'document' as const },
            kind: 'work' as const,
            name: `Team member ${index + 1}`,
            calendarId: `calendar-${index % profile.calendars}`,
            zone: profile.zones[index % profile.zones.length],
            capacity: { defaultUnits: '1', periods: profile.tasks >= 10000 ? [{ range: { start: instant(180, 0), end: instant(182, 0) }, units: '0.5' }] : [] }
        })),
        assignments,
        baselines
    } as never);

    if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));

    return created.value;
}
