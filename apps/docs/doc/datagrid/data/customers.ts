import { seededRandom } from './random';

/** The customers of the filtering demos: the PrimeNG sample customers, a name, a country, an agent, a balance, a date and a status. */
export interface Customer {
    activity: number;
    balance: number;
    company: string;
    country: { code: string; name: string };
    date: Date;
    id: number;
    name: string;
    representative: { image: string; name: string };
    status: string;
    verified: boolean;
}

export const customerStatuses = ['unqualified', 'qualified', 'new', 'negotiation', 'renewal', 'proposal'] as const;

export const representativeNames = ['Amy Elsner', 'Anna Fali', 'Asiya Javayant', 'Bernardo Dominic', 'Elwin Sharvill', 'Ioni Bowcher', 'Ivan Magalhaes', 'Onyama Limba', 'Stephen Shaw', 'XuXue Feng'];

const NAMES = [
    'Donette Foller',
    'Art Venere',
    'Leota Dilliard',
    'Mitsue Tollner',
    'Fletcher Flosi',
    'Simona Morasca',
    'Abel Maclead',
    'James Butt',
    'Josephine Darakjy',
    'Lenna Paprocki',
    'Sage Wieser',
    'Kris Marrier',
    'Minna Amigon',
    'Kiley Caldarera',
    'Graciela Ruta',
    'Cammy Albares',
    'Mattie Poquette',
    'Meaghan Garufi',
    'Gladys Rim',
    'Yuki Whobrey',
    'Fletcher Flosi',
    'Bette Nicka',
    'Veronika Inouye',
    'Willard Kolmetz',
    'Maryann Royster',
    'Alisha Slusarski',
    'Allene Iturbide',
    'Chanel Caudy',
    'Ezekiel Chui',
    'Willow Kusko'
];

const COMPANIES = [
    'Benton, John B Jr',
    'Chanay, Jeffrey A Esq',
    'Chemel, James L Cpa',
    'Feltz Printing Service',
    'Printing Dimensions',
    'Berry, Joseph F Esq',
    'Stanley, Michael J Esq',
    'Brooks Brothers',
    'Rousseaux, Michael Esq',
    'Dickey, Irvin J Esq'
];

const COUNTRIES = [
    { code: 'us', name: 'United States' },
    { code: 'au', name: 'Australia' },
    { code: 'br', name: 'Brazil' },
    { code: 'de', name: 'Germany' },
    { code: 'es', name: 'Spain' },
    { code: 'fr', name: 'France' },
    { code: 'in', name: 'India' },
    { code: 'it', name: 'Italy' },
    { code: 'jp', name: 'Japan' },
    { code: 'ru', name: 'Russia' }
];

/** The first rows are the ones the original page shows; the rest come from a seeded generator. */
const FIRST: ReadonlyArray<{ balance: number; date: [number, number, number]; status: string; verified: boolean }> = [
    { balance: 715.21, date: [2023, 1, 24], status: 'proposal', verified: true },
    { balance: 359.3, date: [2023, 6, 17], status: 'negotiation', verified: true },
    { balance: 126.81, date: [2023, 9, 19], status: 'renewal', verified: false },
    { balance: 361.48, date: [2023, 1, 6], status: 'proposal', verified: true },
    { balance: 31.86, date: [2024, 6, 20], status: 'unqualified', verified: false },
    { balance: 725.48, date: [2024, 10, 15], status: 'qualified', verified: true },
    { balance: 455.46, date: [2024, 2, 26], status: 'qualified', verified: false },
    { balance: 279.65, date: [2024, 2, 1], status: 'proposal', verified: false }
];

export function createCustomers(count: number, seed = 7): Customer[] {
    const random = seededRandom(seed);
    const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)] as T;
    return Array.from({ length: count }, (_, index) => {
        const first = FIRST[index];
        const date = first ? new Date(first.date[0], first.date[1], first.date[2]) : new Date(2023, Math.floor(random() * 24), 1 + Math.floor(random() * 28));
        const representative = pick(representativeNames);
        return {
            activity: Math.round(random() * 100),
            balance: first ? first.balance : Math.round(random() * 100000) / 100,
            company: pick(COMPANIES),
            country: pick(COUNTRIES),
            date,
            id: 1000 + index,
            name: NAMES[index % NAMES.length] as string,
            representative: { image: `${representative.toLowerCase().replace(/ /g, '')}.png`, name: representative },
            status: first ? first.status : pick(customerStatuses),
            verified: first ? first.verified : random() > 0.5
        };
    });
}
