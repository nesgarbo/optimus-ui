import { seededRandom } from './random';

export type Presence = 'Online' | 'In a meeting' | 'Away' | 'Off';
export type Kind = 'department' | 'team' | 'person';

export interface OrgNode {
    id: number;
    parent: number | null;
    kind: Kind;
    name: string;
    role: string;
    location: string;
    presence: Presence | null;
    headcount: number;
    budget: number;
    velocity: Float32Array;
}

const DEPARTMENTS: Record<string, readonly string[]> = {
    Platform: ['Runtime', 'Data Infrastructure', 'Developer Experience'],
    Product: ['Checkout', 'Search', 'Mobile Apps'],
    'Machine Learning': ['Ranking', 'Language Models', 'Evaluation'],
    Security: ['Identity', 'Detection']
};
const FIRST = ['Ada', 'Bram', 'Chen', 'Dara', 'Ethan', 'Farah', 'Goran', 'Hana', 'Ivo', 'Jun', 'Kai', 'Lea', 'Mateo', 'Nora', 'Omar', 'Pia', 'Quinn', 'Rosa', 'Sven', 'Tara', 'Uma', 'Vera', 'Wes', 'Yara', 'Zoe'];
const LAST = ['Arslan', 'Becker', 'Costa', 'Dubois', 'Eriksen', 'Fontaine', 'Gupta', 'Haddad', 'Ito', 'Jansen', 'Kowalski', 'Lindqvist', 'Moreau', 'Novak', 'Okafor', 'Petrov', 'Rossi', 'Sato', 'Tan', 'Varga'];
const ROLES = ['Staff Engineer', 'Senior Engineer', 'Engineer', 'Engineer', 'Senior Engineer', 'Designer', 'Data Scientist'];
const LOCATIONS = ['London', 'Berlin', 'Lisbon', 'Toronto', 'Singapore', 'Remote'];
const PRESENCE: readonly Presence[] = ['Online', 'Online', 'In a meeting', 'Away', 'Off'];
const WEEKS = 12;

export function createOrg(seed = 31): OrgNode[] {
    const random = seededRandom(seed);
    const nodes: OrgNode[] = [];
    let id = 1;
    const person = () => `${FIRST[Math.floor(random() * FIRST.length)]} ${LAST[Math.floor(random() * LAST.length)]}`;

    for (const [department, teams] of Object.entries(DEPARTMENTS)) {
        const deptId = id++;
        const dept: OrgNode = { id: deptId, parent: null, kind: 'department', name: department, role: `Led by ${person()}`, location: '', presence: null, headcount: 0, budget: 0, velocity: new Float32Array(WEEKS) };

        nodes.push(dept);

        for (const team of teams) {
            const teamId = id++;
            const node: OrgNode = {
                id: teamId,
                parent: deptId,
                kind: 'team',
                name: team,
                role: `Managed by ${person()}`,
                location: LOCATIONS[Math.floor(random() * LOCATIONS.length)],
                presence: null,
                headcount: 0,
                budget: 0,
                velocity: new Float32Array(WEEKS)
            };

            nodes.push(node);

            const size = 4 + Math.floor(random() * 6);

            for (let p = 0; p < size; p++) {
                const velocity = new Float32Array(WEEKS);
                let pace = 3 + random() * 6;

                for (let w = 0; w < WEEKS; w++) {
                    pace = Math.max(0, pace + (random() - 0.45) * 2);
                    velocity[w] = Math.round(pace);
                    node.velocity[w] += velocity[w];
                    dept.velocity[w] += velocity[w];
                }

                const budget = Math.round((95 + random() * 110) * 1000);

                nodes.push({
                    id: id++,
                    parent: teamId,
                    kind: 'person',
                    name: person(),
                    role: ROLES[Math.floor(random() * ROLES.length)],
                    location: LOCATIONS[Math.floor(random() * LOCATIONS.length)],
                    presence: PRESENCE[Math.floor(random() * PRESENCE.length)],
                    headcount: 1,
                    budget,
                    velocity
                });
                node.headcount++;
                node.budget += budget;
            }

            dept.headcount += node.headcount;
            dept.budget += node.budget;
        }
    }

    return nodes;
}
