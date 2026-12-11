interface PermitActivity {
    id: string;
    name: string;
    hours: number;
}

interface PermitLink {
    from: string;
    to: string;
    lag?: { hours: number; basis: 'working' | 'elapsed' };
}

export const permitProject = {
    id: 'occupancy-permit',
    start: '2027-02-01T08:00:00Z',
    statutoryFinish: '2027-02-12T16:00:00Z',
    office: { start: '08:00:00', end: '16:00:00' },
    weekdays: [1, 2, 3, 4, 5],
    closures: [
        { id: 'regional-training', date: '2027-02-03', reason: 'Inspector training' },
        { id: 'civic-closure', date: '2027-02-09', reason: 'Permit office closed' }
    ]
} as const;

export const handover = 'handover';
export const fireInspection = 'fire-inspection';
export const publicNotice = 'public-notice';
export const noticeLink = fireInspection + ':' + publicNotice;
export const lateInspection = { start: '2027-02-12T14:00:00Z', finish: '2027-02-12T16:00:00Z' };

export const permitActivities: readonly PermitActivity[] = [
    { id: handover, name: 'Permit handover', hours: 0 },
    { id: fireInspection, name: 'Fire inspection', hours: 2 },
    { id: publicNotice, name: 'Publish notice', hours: 2 },
    { id: 'access-check', name: 'Inspect access routes', hours: 3 },
    { id: 'photo-log', name: 'File access photos', hours: 1 },
    { id: 'app-intake', name: 'Log application', hours: 4 },
    { id: 'plan-review', name: 'Review marked plans', hours: 8 },
    { id: 'alarm-test', name: 'Test fire alarm', hours: 6 },
    { id: 'pump-test', name: 'Test fire pumps', hours: 5 },
    { id: 'fire-dossier', name: 'Compile fire dossier', hours: 6 },
    { id: 'door-test', name: 'Test accessible doors', hours: 4 },
    { id: 'vent-test', name: 'Inspect ventilation', hours: 4 },
    { id: 'sign-exits', name: 'Check exit signage', hours: 4 },
    { id: 'clear-list', name: 'Clear punch list', hours: 5 },
    { id: 'prepare-permit', name: 'Prepare permit', hours: 4 },
    { id: 'counter-check', name: 'Check clerk packet', hours: 2 }
];

export const permitLinks: readonly PermitLink[] = [
    { from: 'app-intake', to: 'plan-review' },
    { from: 'plan-review', to: 'alarm-test' },
    { from: 'plan-review', to: 'pump-test' },
    { from: 'alarm-test', to: 'fire-dossier' },
    { from: 'pump-test', to: 'fire-dossier' },
    { from: 'fire-dossier', to: fireInspection },
    { from: fireInspection, to: publicNotice, lag: { hours: 24, basis: 'elapsed' } },
    { from: publicNotice, to: handover, lag: { hours: 4, basis: 'working' } },
    { from: 'plan-review', to: 'door-test' },
    { from: 'plan-review', to: 'photo-log' },
    { from: 'door-test', to: 'access-check' },
    { from: 'photo-log', to: 'access-check' },
    { from: 'plan-review', to: 'vent-test' },
    { from: 'plan-review', to: 'sign-exits' },
    { from: 'access-check', to: 'clear-list' },
    { from: 'vent-test', to: 'clear-list' },
    { from: 'sign-exits', to: 'clear-list' },
    { from: 'clear-list', to: 'prepare-permit' },
    { from: 'prepare-permit', to: 'counter-check' },
    { from: 'counter-check', to: handover }
];
