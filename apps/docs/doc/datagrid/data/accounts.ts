import { seededRandom } from './random';

export interface Account {
    id: number;
    name: string;
    owner: string;
    stage: string;
    industry: string;
    country: string;
    employees: number;
    revenue: number;
    health: number;
    lastContact: Date;
}

const PREFIXES = ['Norvale', 'Castellan', 'Farrowby', 'Tamsin', 'Wintrell', 'Aldmoor', 'Lindholt', 'Pembrey', 'Larkhill', 'Hollins', 'Ashcombe', 'Corbett', 'Marlow', 'Trevane', 'Westbrook'];
const SUFFIXES = ['Traders', 'Logistics', 'Systems', 'Foods', 'Energy', 'Health', 'Media', 'Partners', 'Labs', 'Retail'];
const OWNERS = ['Elena Marsh', 'Daniel Okafor', 'Priya Raman', 'Tomás Ruiz', 'Hannah Becker', 'Marcus Lee', 'Sofia Rossi', 'Kenji Watanabe'];
const STAGES = ['Prospect', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'];
const INDUSTRIES = ['Manufacturing', 'Retail', 'Healthcare', 'Finance', 'Education', 'Technology', 'Energy', 'Transport'];
const COUNTRIES = ['Germany', 'United Kingdom', 'United States', 'Japan', 'Brazil', 'Canada', 'France', 'Spain'];
const LEGAL: Readonly<Record<string, string>> = { Germany: 'GmbH', 'United Kingdom': 'plc', 'United States': 'Inc.', Japan: 'K.K.', Brazil: 'Ltda.', Canada: 'Ltd.', France: 'SAS', Spain: 'S.L.' };
const EPOCH = Date.UTC(2025, 0, 1);
const YEAR = 31536000000;

export function createAccounts(count: number, seed = 19): Account[] {
    const random = seededRandom(seed);
    const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)];
    const rows = new Array<Account>(count);

    for (let i = 0; i < count; i++) {
        const employees = Math.floor(10 + random() ** 2 * 5000);
        const company = `${pick(PREFIXES)} ${pick(SUFFIXES)}`;
        const owner = pick(OWNERS);
        const stage = pick(STAGES);
        const industry = pick(INDUSTRIES);
        const country = pick(COUNTRIES);

        rows[i] = {
            id: 1 + i,
            name: `${company} ${LEGAL[country]}`,
            owner,
            stage,
            industry,
            country,
            employees,
            revenue: Math.round(employees * (80 + random() * 240) * 1000),
            health: Math.floor(random() * 100),
            lastContact: new Date(EPOCH + Math.floor(random() * YEAR * 0.75))
        };
    }

    return rows;
}
