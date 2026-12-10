export type PlanKind = 'phase' | 'task' | 'milestone';
export type PlanStatus = 'Done' | 'On track' | 'At risk' | 'Late' | 'Planned';

export interface PlanRow {
    id: string;
    parent: string | null;
    kind: PlanKind;
    name: string;
    owner: string;
    start: Date;
    end: Date;
    days: number;
    progress: number;
    status: PlanStatus;
}

export const PLAN_WEEKS = 16;
export const PLAN_DAYS = PLAN_WEEKS * 7;

const DAY = 86_400_000;
const WEEKS_BEHIND = 7;

type Seed = [name: string, owner: string, from: number, length: number, done?: number];

const PHASES: [id: string, name: string, lead: string, tasks: Seed[]][] = [
    [
        'discovery',
        'Discovery',
        'Maya Okafor',
        [
            ['Interview twelve merchants', 'Maya Okafor', 0, 8],
            ['Audit the current checkout funnel', 'Jonas Weber', 2, 6],
            ['Map payment methods by market', 'Aiko Tanaka', 7, 5],
            ['Write the problem brief', 'Maya Okafor', 10, 4],
            ['Brief signed off', 'Maya Okafor', 14, 0]
        ]
    ],
    [
        'design',
        'Design',
        'Leila Haddad',
        [
            ['Flow for guests and returning buyers', 'Leila Haddad', 14, 7],
            ['Address and delivery step', 'Tomás Rivera', 18, 9],
            ['Payment step with saved cards', 'Leila Haddad', 23, 10],
            ['Error and empty states', 'Tomás Rivera', 30, 6],
            ['Usability test, two rounds', 'Maya Okafor', 33, 9, 70],
            ['Design handed to engineering', 'Leila Haddad', 42, 0]
        ]
    ],
    [
        'build',
        'Engineering',
        'Daniel Kim',
        [
            ['Cart service contract', 'Daniel Kim', 21, 8],
            ['Address validation service', 'Priya Nair', 28, 12],
            ['Payment provider adapters', 'Daniel Kim', 30, 21, 55],
            ['Saved cards vault', 'Sofia Rossi', 35, 16, 80],
            ['Checkout pages', 'Priya Nair', 42, 24],
            ['Tax and shipping quotes', 'Sofia Rossi', 49, 14],
            ['Order confirmation and receipts', 'Priya Nair', 63, 9],
            ['Feature complete', 'Daniel Kim', 72, 0]
        ]
    ],
    [
        'quality',
        'Quality',
        'Ines Carvalho',
        [
            ['Test plan and device matrix', 'Ines Carvalho', 35, 7],
            ['Payment sandbox scenarios', 'Omar Farouk', 44, 14, 35],
            ['Accessibility pass with a screen reader', 'Ines Carvalho', 58, 8],
            ['Load test at four times peak', 'Omar Farouk', 66, 7],
            ['Security review', 'Omar Farouk', 70, 9],
            ['Bug bash and fixes', 'Ines Carvalho', 77, 10]
        ]
    ],
    [
        'launch',
        'Launch',
        'Grace Mensah',
        [
            ['Pricing page and help articles', 'Grace Mensah', 56, 14],
            ['Merchant email sequence', 'Noah Lindqvist', 63, 10],
            ['Support playbook and training', 'Grace Mensah', 70, 12],
            ['Beta with forty merchants', 'Noah Lindqvist', 84, 10],
            ['Go or no-go review', 'Grace Mensah', 95, 0],
            ['Roll out by market', 'Noah Lindqvist', 96, 12],
            ['Retrospective', 'Maya Okafor', 108, 3]
        ]
    ]
];

export function startOfDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function dayDiff(from: Date, to: Date): number {
    return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY);
}

export function planStart(today = new Date()): Date {
    const day = startOfDay(today);
    const monday = addDays(day, -((day.getDay() + 6) % 7));

    return addDays(monday, -WEEKS_BEHIND * 7);
}

function expected(row: PlanRow, today: Date): number {
    if (today <= row.start) return 0;

    if (today >= row.end) return 100;

    return Math.round((dayDiff(row.start, today) / Math.max(1, row.days)) * 100);
}

export function statusOf(row: PlanRow, today: Date): PlanStatus {
    if (row.progress >= 100) return 'Done';

    if (dayDiff(row.end, today) > 0) return 'Late';

    if (today < row.start) return 'Planned';

    return expected(row, today) - row.progress > 20 ? 'At risk' : 'On track';
}

const WORST: PlanStatus[] = ['Late', 'At risk', 'On track', 'Planned', 'Done'];

export function rollUpPlan(rows: readonly PlanRow[], today = new Date()): PlanRow[] {
    const day = startOfDay(today);
    const leaves = rows
        .filter((row) => row.kind !== 'phase')
        .map((row) => {
            const days = row.kind === 'milestone' ? 0 : Math.max(1, dayDiff(row.start, row.end));
            const next = { ...row, days, end: row.kind === 'milestone' ? row.start : addDays(row.start, days), progress: Math.min(100, Math.max(0, Math.round(row.progress))) };

            return { ...next, status: statusOf(next, day) };
        });

    return rows.map((row) => {
        if (row.kind !== 'phase') return leaves.find((leaf) => leaf.id === row.id)!;

        const under = leaves.filter((leaf) => leaf.parent === row.id);
        const tasks = under.filter((leaf) => leaf.kind === 'task');
        const start = new Date(Math.min(...under.map((leaf) => leaf.start.getTime())));
        const end = new Date(Math.max(...under.map((leaf) => leaf.end.getTime())));
        const effort = tasks.reduce((sum, task) => sum + task.days, 0);
        const progress = effort ? Math.round(tasks.reduce((sum, task) => sum + task.days * task.progress, 0) / effort) : 0;

        return { ...row, start, end, days: dayDiff(start, end), progress, status: WORST.find((status) => under.some((leaf) => leaf.status === status)) ?? 'Planned' };
    });
}

export function createPlan(today = new Date()): PlanRow[] {
    const origin = planStart(today);
    const day = startOfDay(today);
    const rows: PlanRow[] = [];

    for (const [id, name, lead, tasks] of PHASES) {
        rows.push({ id, parent: null, kind: 'phase', name, owner: lead, start: origin, end: origin, days: 0, progress: 0, status: 'Planned' });

        tasks.forEach(([title, owner, from, length, done], index) => {
            const start = addDays(origin, from);
            const end = addDays(start, length);
            const kind: PlanKind = length === 0 ? 'milestone' : 'task';
            const elapsed = day <= start ? 0 : day >= end ? 100 : Math.round((dayDiff(start, day) / Math.max(1, length)) * 100);

            rows.push({ id: `${id}-${index + 1}`, parent: id, kind, name: title, owner, start, end, days: length, progress: done ?? (kind === 'milestone' ? (day > start ? 100 : 0) : elapsed), status: 'Planned' });
        });
    }

    return rollUpPlan(rows, today);
}
