export type BudgetKind = 'department' | 'team' | 'line';
export type BudgetStatus = 'On track' | 'At risk' | 'Over';

/** One row of the budget tree: departments hold teams, and teams hold budget lines. */
export interface BudgetLine {
    id: string;
    parent: string | null;
    kind: BudgetKind;
    name: string;
    owner: string;
    status: BudgetStatus;
    planned: number;
    spent: number;
}

type Seed = [name: string, planned: number, spent: number];
type TeamSeed = [name: string, owner: string, lines: Seed[]];

const DEPARTMENTS: [name: string, owner: string, teams: TeamSeed[]][] = [
    [
        'Engineering',
        'Amy Elsner',
        [
            [
                'Platform',
                'Ivan Magalhaes',
                [
                    ['Salaries', 185_600, 110_000],
                    ['Software', 91_000, 99_500],
                    ['Travel', 45_000, 34_700],
                    ['Contractors', 110_100, 101_600]
                ]
            ],
            [
                'Web',
                'Xuxue Feng',
                [
                    ['Salaries', 41_700, 46_300],
                    ['Software', 91_200, 60_200],
                    ['Travel', 109_500, 78_600],
                    ['Contractors', 38_600, 38_000]
                ]
            ],
            [
                'Mobile',
                'Xuxue Feng',
                [
                    ['Salaries', 74_000, 42_000],
                    ['Software', 177_700, 117_800],
                    ['Travel', 170_100, 136_500],
                    ['Contractors', 53_500, 47_200]
                ]
            ]
        ]
    ],
    [
        'Marketing',
        'Asiya Javayant',
        [
            [
                'Brand',
                'Onyama Limba',
                [
                    ['Salaries', 160_400, 150_100],
                    ['Software', 68_900, 55_400],
                    ['Travel', 54_700, 61_900],
                    ['Contractors', 97_800, 88_200]
                ]
            ],
            [
                'Growth',
                'Ioni Bowcher',
                [
                    ['Salaries', 142_300, 128_500],
                    ['Software', 126_300, 107_700],
                    ['Travel', 87_000, 62_300],
                    ['Contractors', 75_300, 48_900]
                ]
            ],
            [
                'Partners',
                'Ioni Bowcher',
                [
                    ['Salaries', 134_500, 129_400],
                    ['Software', 108_900, 94_000],
                    ['Travel', 192_300, 141_500],
                    ['Contractors', 66_500, 61_800]
                ]
            ]
        ]
    ],
    [
        'Operations',
        'Walter White',
        [
            [
                'Support',
                'Stephen Shaw',
                [
                    ['Salaries', 210_000, 205_300],
                    ['Software', 58_400, 51_700],
                    ['Travel', 22_500, 14_900],
                    ['Contractors', 84_000, 92_100]
                ]
            ],
            [
                'Finance',
                'Elwin Sharvill',
                [
                    ['Salaries', 176_800, 171_000],
                    ['Software', 49_300, 44_800],
                    ['Travel', 18_200, 9_600],
                    ['Contractors', 63_100, 60_400]
                ]
            ]
        ]
    ]
];

function status(planned: number, spent: number): BudgetStatus {
    return spent > planned ? 'Over' : spent > planned * 0.9 ? 'At risk' : 'On track';
}

/** The budget as a flat list: a department, then its teams, each followed by its lines. Totals are the sum of what is under a row. */
export function createBudget(): BudgetLine[] {
    const rows: BudgetLine[] = [];
    DEPARTMENTS.forEach(([name, owner, teams], d) => {
        const departmentId = `d${d + 1}`;
        rows.push({ id: departmentId, kind: 'department', name, owner, parent: null, planned: 0, spent: 0, status: 'On track' });
        teams.forEach(([teamName, teamOwner, lines], t) => {
            const teamId = `${departmentId}-t${t + 1}`;
            rows.push({ id: teamId, kind: 'team', name: teamName, owner: teamOwner, parent: departmentId, planned: 0, spent: 0, status: 'On track' });
            lines.forEach(([lineName, planned, spent], l) => {
                rows.push({ id: `${teamId}-l${l + 1}`, kind: 'line', name: lineName, owner: teamOwner, parent: teamId, planned, spent, status: status(planned, spent) });
            });
        });
    });
    return rollUpBudget(rows);
}

/** Sets the planned and spent amounts of every team and department to the sum of its lines, and its status from them. */
export function rollUpBudget(rows: readonly BudgetLine[]): BudgetLine[] {
    const totals = new Map<string, { planned: number; spent: number }>();
    const parentOf = new Map(rows.map((row) => [row.id, row.parent]));
    for (const row of rows) {
        if (row.kind !== 'line') continue;
        let id = row.parent;
        while (id) {
            const total = totals.get(id) ?? { planned: 0, spent: 0 };
            total.planned += row.planned;
            total.spent += row.spent;
            totals.set(id, total);
            id = parentOf.get(id) ?? null;
        }
    }
    return rows.map((row) => {
        if (row.kind === 'line') return row;
        const total = totals.get(row.id) ?? { planned: 0, spent: 0 };
        return { ...row, planned: total.planned, spent: total.spent, status: status(total.planned, total.spent) };
    });
}
