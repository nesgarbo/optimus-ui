export const FIRST_NAMES = [
    'Ada',
    'Bram',
    'Cleo',
    'Dario',
    'Elin',
    'Farid',
    'Greta',
    'Hugo',
    'Ines',
    'Jonah',
    'Kaia',
    'Leif',
    'Mara',
    'Nils',
    'Orla',
    'Pavel',
    'Quinn',
    'Rosa',
    'Soren',
    'Tess',
    'Umar',
    'Vera',
    'Wren',
    'Xavi',
    'Yara',
    'Zane',
    'Aline',
    'Bexley',
    'Corin',
    'Dagny',
    'Emeric',
    'Fenna',
    'Gideon',
    'Halle',
    'Ivo',
    'Juno',
    'Kieran',
    'Lotte',
    'Milo',
    'Nadia'
];

export const LAST_NAMES = [
    'Ashford',
    'Brennan',
    'Castellan',
    'Dunmore',
    'Everly',
    'Falk',
    'Garner',
    'Holloway',
    'Isgrove',
    'Jarvie',
    'Kellerman',
    'Lindqvist',
    'Marlowe',
    'Novak',
    'Okafor',
    'Pennington',
    'Quade',
    'Ravel',
    'Sandoval',
    'Thornbury',
    'Underhill',
    'Vance',
    'Whitlock',
    'Yeats',
    'Zimmer',
    'Abernathy',
    'Blackwood',
    'Calloway',
    'Delacroix',
    'Eastwood',
    'Fairbanks',
    'Greaves',
    'Hartigan',
    'Ingram',
    'Kowalczyk',
    'Lassiter',
    'Merriweather',
    'Nakamura',
    'Oduya',
    'Petrov'
];

export const COMPANIES = ['Norvale Freight', 'Brightline Foods', 'Kestrel Labs', 'Harbor & Vale', 'Lumen Works', 'Stillwater Energy', 'Orion Mobile', 'Cedar Marine', 'Tidewater Holdings', 'Juniper Health', 'Redfern Logistics', 'Meridian Steel'];

export const BANKS = ['Harbor Trust', 'Cobalt Bank', 'Meridian Savings', 'Northgate Credit', 'Silverline Bank', 'Ashworth & Co', 'Pine Street Bank', 'Vantage Financial'];

export const COUNTRIES = ['United States', 'Germany', 'United Kingdom', 'France', 'Netherlands', 'Spain', 'Italy', 'Sweden', 'Canada', 'Japan', 'Singapore', 'Australia', 'Brazil', 'India'];

export const CITIES = ['Portland', 'Hamburg', 'Leeds', 'Lyon', 'Utrecht', 'Valencia', 'Turin', 'Malmo', 'Calgary', 'Osaka', 'Jurong', 'Perth', 'Curitiba', 'Pune'];

export function personName(random: () => number): string {
    return `${FIRST_NAMES[Math.floor(random() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(random() * LAST_NAMES.length)]}`;
}

export function pick<T>(random: () => number, list: readonly T[]): T {
    return list[Math.floor(random() * list.length)];
}
