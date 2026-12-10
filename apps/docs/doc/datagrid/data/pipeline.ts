import { seededRandom } from './random';

export type Stage = 'Lead' | 'Qualified' | 'Proposal' | 'Negotiation' | 'Won';

export interface Deal {
    id: number;
    company: string;
    industry: string;
    region: string;
    owner: string;
    stage: Stage;
    amount: number;
    probability: number;
    weighted: number;
    close: Date;
}

const REGIONS: Record<string, readonly string[]> = {
    'North America': ['Avery Lane', 'Marcus Webb', 'Priya Nair'],
    Europe: ['Lena Fischer', 'Tomás Ortega', 'Sophie Martin'],
    'Asia Pacific': ['Hiro Tanaka', 'Mei Lin', 'Arjun Rao'],
    'Latin America': ['Camila Rocha', 'Diego Ruiz']
};
const PREFIX = [
    'Alder',
    'Atlas',
    'Beacon',
    'Bramble',
    'Cedar',
    'Cobalt',
    'Delta',
    'Dune',
    'Elm',
    'Ember',
    'Falcon',
    'Fjord',
    'Glacier',
    'Granite',
    'Harbor',
    'Heron',
    'Indigo',
    'Iris',
    'Jasper',
    'Juniper',
    'Kestrel',
    'Keystone',
    'Lattice',
    'Linden',
    'Meridian',
    'Mosaic',
    'Nimbus',
    'Northwind',
    'Onyx',
    'Orbit',
    'Pinecrest',
    'Prism',
    'Quarry',
    'Quill',
    'Redwood',
    'Ridge',
    'Sable',
    'Summit',
    'Tidewater',
    'Tundra',
    'Umber',
    'Vantage'
];
const SUFFIX = ['Logistics', 'Health', 'Analytics', 'Foods', 'Energy', 'Bank', 'Retail', 'Robotics', 'Media', 'Labs'];
const INDUSTRY: Record<string, string> = { Logistics: 'Transport', Health: 'Healthcare', Analytics: 'Software', Foods: 'Consumer', Energy: 'Utilities', Bank: 'Finance', Retail: 'Retail', Robotics: 'Manufacturing', Media: 'Media', Labs: 'Biotech' };
const STAGES: readonly Stage[] = ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won'];
const CHANCE: Record<Stage, number> = { Lead: 10, Qualified: 25, Proposal: 50, Negotiation: 75, Won: 100 };

export function createDeals(count = 420, seed = 21): Deal[] {
    const random = seededRandom(seed);
    const regions = Object.keys(REGIONS);
    const deals: Deal[] = [];
    const names = PREFIX.flatMap((prefix) => SUFFIX.map((suffix) => [prefix, suffix] as const));

    for (let i = names.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));

        [names[i], names[j]] = [names[j], names[i]];
    }

    for (let i = 0; i < count; i++) {
        const region = regions[Math.floor(random() * regions.length)];
        const owners = REGIONS[region];
        const [prefix, suffix] = names[i % names.length];
        const stage = STAGES[Math.min(STAGES.length - 1, Math.floor(random() ** 1.4 * STAGES.length))];
        const amount = Math.round((8 + random() ** 2 * 240) * 1000);
        const probability = Math.min(100, Math.max(5, CHANCE[stage] + Math.round((random() - 0.5) * 20)));

        deals.push({
            id: i + 1,
            company: `${prefix} ${suffix}`,
            industry: INDUSTRY[suffix],
            region,
            owner: owners[Math.floor(random() * owners.length)],
            stage,
            amount,
            probability,
            weighted: Math.round((amount * probability) / 100),
            close: new Date(Date.UTC(2026, 10 + Math.floor(random() * 5), 1 + Math.floor(random() * 27)))
        });
    }

    return deals;
}
