import { createGanttModel, type GanttAssignmentRecord, type GanttCalendarInput, type GanttProposalReview, type GanttRange, type GanttResourceRef, type GanttSnapshot, type GanttTaskRef, type GanttWork } from '@openng/optimus-ui/gantt';
import { queryGanttLoad } from '@openng/optimus-ui/gantt';

export const projectId = 'utility-dispatch';
export const zone = 'UTC';
export const openingDay = '2026-11-23';
const holiday = '2026-11-25';
const workingCalendar = 'weekday-shift';
const hillsCalendar = 'hills-shift';

export const shifts = [
    { label: 'Mon 23 Nov', value: openingDay },
    { label: 'Tue 24 Nov', value: '2026-11-24' },
    { label: 'Wed 25 Nov · holiday', value: holiday },
    { label: 'Thu 26 Nov', value: '2026-11-26' },
    { label: 'Fri 27 Nov', value: '2026-11-27' }
];

export const crews = [
    { id: 'north', name: 'North crew', calendarId: workingCalendar },
    { id: 'river', name: 'River crew', calendarId: workingCalendar },
    { id: 'hills', name: 'Hills crew', calendarId: hillsCalendar }
] as const;

const vehicles = [
    { id: 'van-12', name: 'Van 12' },
    { id: 'truck-04', name: 'Truck 04' },
    { id: 'van-08', name: 'Van 08' }
] as const;

type CrewId = (typeof crews)[number]['id'];
type VehicleId = (typeof vehicles)[number]['id'];
type WorkOrder = {
    number: number;
    name: string;
    day: string;
    start: number;
    finish: number;
    skill: string;
    crew: CrewId;
    vehicle: VehicleId;
    contour?: 'work' | 'units';
};

const workOrders: readonly WorkOrder[] = [
    { number: 101, name: 'Replace hydrant valve', day: openingDay, start: 8, finish: 12, skill: 'Valve service', crew: 'north', vehicle: 'van-12' },
    { number: 102, name: 'Flush Birch main', day: openingDay, start: 8, finish: 12, skill: 'Main flushing', crew: 'north', vehicle: 'truck-04', contour: 'work' },
    { number: 103, name: 'Read zone meters', day: openingDay, start: 12, finish: 16, skill: 'Metering', crew: 'north', vehicle: 'van-08', contour: 'units' },
    { number: 104, name: 'Inspect lift station', day: openingDay, start: 12, finish: 14, skill: 'Pump inspection', crew: 'river', vehicle: 'truck-04' },
    { number: 105, name: 'Exercise Oak valves', day: '2026-11-24', start: 8, finish: 11, skill: 'Valve service', crew: 'north', vehicle: 'van-12' },
    { number: 106, name: 'Trace service lateral', day: '2026-11-24', start: 11, finish: 14, skill: 'Leak detection', crew: 'north', vehicle: 'van-12' },
    { number: 107, name: 'Clean wet well screen', day: '2026-11-24', start: 8, finish: 10, skill: 'Pump inspection', crew: 'river', vehicle: 'truck-04' },
    { number: 108, name: 'Test high water alarm', day: '2026-11-24', start: 10, finish: 13, skill: 'Controls', crew: 'river', vehicle: 'truck-04' },
    { number: 109, name: 'Survey Ridge pressure', day: '2026-11-24', start: 8, finish: 12, skill: 'Leak detection', crew: 'hills', vehicle: 'van-08' },
    { number: 110, name: 'Swap park meter', day: '2026-11-24', start: 12, finish: 14, skill: 'Metering', crew: 'hills', vehicle: 'van-08' },
    { number: 111, name: 'Log bridge crossing', day: '2026-11-24', start: 14, finish: 16, skill: 'Field survey', crew: 'hills', vehicle: 'van-08' },
    { number: 112, name: 'Repair Cedar hydrant', day: '2026-11-26', start: 8, finish: 12, skill: 'Valve service', crew: 'north', vehicle: 'van-12' },
    { number: 113, name: 'Verify meter seals', day: '2026-11-26', start: 12, finish: 15, skill: 'Metering', crew: 'north', vehicle: 'van-12' },
    { number: 114, name: 'Check standby pump', day: '2026-11-26', start: 8, finish: 11, skill: 'Pump inspection', crew: 'river', vehicle: 'truck-04' },
    { number: 115, name: 'Sample reservoir inlet', day: '2026-11-26', start: 11, finish: 14, skill: 'Water sampling', crew: 'river', vehicle: 'truck-04' },
    { number: 116, name: 'Survey school connection', day: '2026-11-26', start: 8, finish: 10, skill: 'Field survey', crew: 'hills', vehicle: 'van-08' },
    { number: 117, name: 'Log tank levels', day: '2026-11-26', start: 10, finish: 13, skill: 'Metering', crew: 'hills', vehicle: 'van-08' },
    { number: 118, name: 'Mark isolation points', day: '2026-11-26', start: 13, finish: 15, skill: 'Valve service', crew: 'hills', vehicle: 'van-08' },
    { number: 119, name: 'Flush Maple dead end', day: '2026-11-27', start: 8, finish: 11, skill: 'Main flushing', crew: 'north', vehicle: 'van-12' },
    { number: 120, name: 'Confirm hydrant pressure', day: '2026-11-27', start: 11, finish: 13, skill: 'Valve service', crew: 'north', vehicle: 'van-12' },
    { number: 121, name: 'Service grit pump', day: '2026-11-27', start: 8, finish: 12, skill: 'Pump inspection', crew: 'river', vehicle: 'truck-04' },
    { number: 122, name: 'Test West panel', day: '2026-11-27', start: 12, finish: 15, skill: 'Controls', crew: 'river', vehicle: 'truck-04' },
    { number: 123, name: 'Check backflow assembly', day: '2026-11-27', start: 8, finish: 12, skill: 'Valve service', crew: 'hills', vehicle: 'van-08' },
    { number: 124, name: 'Read district meters', day: '2026-11-27', start: 12, finish: 15, skill: 'Metering', crew: 'hills', vehicle: 'van-08' }
];

const closedShifts = [
    { day: holiday, calendarId: workingCalendar, reason: 'District holiday' },
    { day: openingDay, calendarId: hillsCalendar, reason: 'Crew training' }
];

const shiftAnomalies = (calendarId: string) => closedShifts.filter((entry) => entry.calendarId === calendarId).map(({ day, reason }) => ({ id: day, priority: 1, rule: { kind: 'dates' as const, start: day, end: day }, shifts: [], reason }));

const instant = (day: string, hour: number) => day + 'T' + String(hour).padStart(2, '0') + ':00:00Z';
const taskId = (order: WorkOrder) => 'wo-' + order.number;

export const ref = (id: string): GanttTaskRef => ({ projectId, taskId: id });
export const resource = (id: string): GanttResourceRef => ({ scope: 'document', resourceId: id });

const calendar: GanttCalendarInput = {
    id: workingCalendar,
    name: 'Dispatch shift',
    zone,
    week: ([1, 2, 3, 4, 5] as const).map((day) => ({ day, shifts: [{ start: '08:00:00', end: '16:00:00', endDay: 0 }] })),
    overrides: shiftAnomalies(workingCalendar)
};

function assignment(order: WorkOrder, equipment = false): GanttAssignmentRecord {
    const id = taskId(order);
    const range = { start: instant(order.day, order.start), end: instant(order.day, order.finish) };
    let contour: GanttAssignmentRecord['contour'] = { kind: 'flat' };

    if (!equipment && order.contour === 'work') contour = { kind: 'work', periods: [{ range, work: { value: order.finish - order.start, unit: 'hour' } }] };

    if (!equipment && order.contour === 'units') contour = { kind: 'units', periods: [{ range, units: '0.5' }] };

    return {
        id: id + (equipment ? '-vehicle' : '-crew'),
        projectId,
        task: ref(id),
        resource: resource(equipment ? order.vehicle : order.crew),
        kind: 'work',
        units: '1',
        contour,
        participation: 'report-only'
    };
}

const created = createGanttModel({
    id: projectId,
    projects: [
        {
            id: projectId,
            name: 'Utility dispatch',
            anchor: instant(openingDay, 8),
            zone,
            calendarId: workingCalendar,
            settings: { horizon: { start: instant(openingDay, 0), end: instant('2026-11-30', 0) } }
        }
    ],
    calendars: [calendar, { id: hillsCalendar, name: 'Hills shift', zone, baseId: workingCalendar, week: [], overrides: shiftAnomalies(hillsCalendar) }],
    customFields: [{ id: 'skill', namespace: 'dispatch', name: 'skill', owner: 'task', valueType: 'text', required: true }],
    tasks: workOrders.map((order) => ({
        id: taskId(order),
        name: 'WO-' + order.number + ' ' + order.name,
        mode: 'manual',
        start: instant(order.day, order.start),
        finish: instant(order.day, order.finish),
        data: { 'dispatch:skill': order.skill }
    })),
    resources: [
        ...crews.map((crew) => ({
            id: crew.id,
            name: crew.name,
            kind: 'work' as const,
            scope: { kind: 'document' as const },
            calendarId: crew.calendarId,
            zone,
            capacity: { defaultUnits: '1', periods: crew.id === 'north' ? [{ range: { start: instant(openingDay, 12), end: instant(openingDay, 16) }, units: '0.5' }] : [] }
        })),
        ...vehicles.map((vehicle) => ({ ...vehicle, kind: 'work' as const, scope: { kind: 'document' as const }, calendarId: workingCalendar, zone, capacity: { defaultUnits: '1', periods: [] } }))
    ],
    assignments: workOrders.flatMap((order) => [assignment(order), assignment(order, true)])
});

if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));

export const dispatchPlan = created.value;

export function closure(crewId: string, day: string): string | undefined {
    const crew = crews.find(({ id }) => id === crewId);

    return closedShifts.find((shift) => shift.day === day && (shift.calendarId === workingCalendar || shift.calendarId === crew?.calendarId))?.reason;
}

export function allowDispatch({ readProposal }: GanttProposalReview): boolean {
    const { candidate, transaction } = readProposal();

    if (transaction.commands.some((command) => command.kind === 'set-task-date')) return false;

    return !candidate.assignments.some(({ task, resource }) => {
        if (!crews.some(({ id }) => id === resource.resourceId)) return false;

        const order = candidate.tasks.find(({ id, projectId }) => id === task.taskId && projectId === task.projectId);

        return !!order?.start && !!closure(resource.resourceId, order.start.slice(0, 10));
    });
}

export function crewLoad(snapshot: GanttSnapshot, day: string) {
    return queryGanttLoad(snapshot, {
        zone,
        range: { start: instant(day, 0), end: new Date(Date.parse(instant(day, 0)) + 86_400_000).toISOString() },
        bucket: 'day',
        resources: crews.map(({ id }) => resource(id))
    });
}

export function overlap(a: GanttRange, b: GanttRange): boolean {
    return Date.parse(a.start) < Date.parse(b.end) && Date.parse(a.end) > Date.parse(b.start);
}

export function hours(work: GanttWork): number {
    return Number(work.value) / 3600;
}
