interface RestartActivity {
    id: string;
    name: string;
    hours: number;
}

interface RestartLink {
    from: string;
    to: string;
    type?: 'SS' | 'FF' | 'SF';
    workingLagHours?: number;
}

export const restartProject = {
    id: 'line-4',
    start: '2027-01-11T08:00:00Z',
    deadline: '2027-01-15T12:00:00Z',
    shift: { start: '08:00:00', end: '16:00:00' },
    weekdays: [1, 2, 3, 4, 5]
} as const;

export const restartGate = 'line-restart';
export const acceptanceTest = 'acceptance-test';
export const forecastHours = 16;
export const recoveryHours = 8;

export const signedPlans = [
    { id: 'commissioning-signoff', name: 'Commissioning sign-off', at: '2027-01-07T16:00:00Z', acceptanceHours: 4 },
    { id: 'quality-signoff', name: 'Quality sign-off', at: '2027-01-08T16:00:00Z', acceptanceHours: 8 }
] as const;

export const restartActivities: readonly RestartActivity[] = [
    { id: restartGate, name: 'Restart line 4', hours: 0 },
    { id: acceptanceTest, name: 'Acceptance test', hours: forecastHours },
    { id: 'quality-release', name: 'Quality release', hours: 2 },
    { id: 'washdown', name: 'Line washdown', hours: 2 },
    { id: 'interlock-validation', name: 'Validate interlocks', hours: 2 },
    { id: 'checkweigher', name: 'Calibrate checkweigher', hours: 2 },
    { id: 'isolate', name: 'Isolate line power', hours: 2 },
    { id: 'lockout', name: 'Check lockout points', hours: 2 },
    { id: 'strip', name: 'Remove old conveyor', hours: 4 },
    { id: 'frame', name: 'Fit conveyor frame', hours: 4 },
    { id: 'conduit', name: 'Route conduit', hours: 2 },
    { id: 'belt', name: 'Align transfer belts', hours: 2 },
    { id: 'guards', name: 'Fit safety guards', hours: 2 },
    { id: 'wiring', name: 'Wire field devices', hours: 4 },
    { id: 'panel-dressing', name: 'Dress control panel', hours: 2 },
    { id: 'plc', name: 'Load PLC recipe', hours: 3 },
    { id: 'interlock-watch', name: 'Staff temporary watch', hours: 2 },
    { id: 'drive', name: 'Tune conveyor drive', hours: 2 },
    { id: 'sensor-check', name: 'Check infeed sensors', hours: 1 },
    { id: 'labels', name: 'Load label stock', hours: 1 },
    { id: 'label-scan', name: 'Verify barcode read', hours: 1 },
    { id: 'samples', name: 'Stage sample cartons', hours: 2 },
    { id: 'spares', name: 'Audit changeover spares', hours: 3 },
    { id: 'brief', name: 'Brief shift operators', hours: 1 }
];

export const restartLinks: readonly RestartLink[] = [
    { from: 'isolate', to: 'lockout' },
    { from: 'lockout', to: 'strip' },
    { from: 'strip', to: 'frame' },
    { from: 'frame', to: 'conduit', type: 'SS' },
    { from: 'frame', to: 'belt' },
    { from: 'belt', to: 'guards' },
    { from: 'conduit', to: 'wiring' },
    { from: 'wiring', to: 'panel-dressing', type: 'FF' },
    { from: 'panel-dressing', to: 'plc' },
    { from: 'guards', to: 'interlock-validation' },
    { from: 'plc', to: 'interlock-validation' },
    { from: 'lockout', to: 'interlock-watch' },
    { from: 'interlock-validation', to: 'interlock-watch', type: 'SF' },
    { from: 'belt', to: 'drive' },
    { from: 'plc', to: 'sensor-check' },
    { from: 'drive', to: 'checkweigher' },
    { from: 'sensor-check', to: 'checkweigher' },
    { from: 'lockout', to: 'labels' },
    { from: 'labels', to: 'label-scan' },
    { from: 'plc', to: 'label-scan' },
    { from: 'guards', to: 'washdown' },
    { from: 'washdown', to: acceptanceTest, workingLagHours: 2 },
    { from: 'interlock-validation', to: acceptanceTest },
    { from: 'checkweigher', to: acceptanceTest },
    { from: 'label-scan', to: acceptanceTest },
    { from: 'samples', to: acceptanceTest },
    { from: acceptanceTest, to: 'quality-release' },
    { from: 'spares', to: 'brief' },
    { from: 'interlock-watch', to: 'brief' },
    { from: 'quality-release', to: restartGate },
    { from: 'brief', to: restartGate }
];
