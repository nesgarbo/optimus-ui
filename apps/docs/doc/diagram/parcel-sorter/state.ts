export type Bay = 'A' | 'B' | 'C';
export type FirstGate = 'marked' | 'A' | 'onward';
export type SecondGate = 'marked' | 'B' | 'C' | 'reject';
export type Place = 'intake' | 'first' | 'second' | Bay | 'reject';
export type RouteId = 'intake-first' | 'first-A' | 'first-second' | 'second-B' | 'second-C' | 'second-reject';
export interface Parcel {
    id: string;
    mark: Bay;
    place: Place;
    status: 'queued' | 'ready' | 'moving' | 'held' | 'delivered' | 'rejected';
    route?: RouteId;
    progress: number;
    hold?: string;
    cleared?: boolean;
}
export interface SorterState {
    parcels: Parcel[];
    first: FirstGate;
    second: SecondGate;
    blocked: Record<Bay, boolean>;
    occupied: Record<Bay, number>;
}
export const CAPACITY = 3;
export const BAYS: Bay[] = ['A', 'B', 'C'];
export const MARKS: Bay[] = ['A', 'B', 'C', 'A', 'B', 'C', 'A'];
export const FIRST_OPTIONS = [
    { value: 'marked', label: 'Follow mark' },
    { value: 'A', label: 'All to A' },
    { value: 'onward', label: 'All onward' }
];
export const SECOND_OPTIONS = [
    { value: 'marked', label: 'Follow mark' },
    { value: 'B', label: 'All to B' },
    { value: 'C', label: 'All to C' },
    { value: 'reject', label: 'Reject' }
];

export function initialState(marks: Bay[] = MARKS): SorterState {
    return { parcels: marks.map((mark, index) => ({ id: 'parcel-' + (index + 1), mark, place: 'intake', status: 'queued', progress: 0 })), first: 'marked', second: 'marked', blocked: { A: false, B: false, C: false }, occupied: { A: 0, B: 0, C: 0 } };
}

export const activeParcel = (s: SorterState) => s.parcels.find((p) => p.status !== 'delivered' && p.status !== 'rejected');

export function nextPlace(s: SorterState, p: Parcel): Place {
    if (p.place === 'intake') return 'first';

    if (p.place === 'first') return s.first === 'A' || (s.first === 'marked' && p.mark === 'A') ? 'A' : 'second';

    if (p.place === 'second') return s.second === 'marked' ? (p.mark === 'A' ? 'reject' : p.mark) : s.second;

    return p.place;
}

function replace(s: SorterState, p: Parcel): SorterState {
    return { ...s, parcels: s.parcels.map((old) => (old.id === p.id ? p : old)) };
}

export function beginTransfer(s: SorterState): SorterState {
    const p = activeParcel(s);

    if (!p || p.status === 'moving') return s;

    const target = nextPlace(s, p);

    if (BAYS.includes(target as Bay)) {
        const bay = target as Bay;

        if (s.blocked[bay] || s.occupied[bay] >= CAPACITY) return replace(s, { ...p, status: 'held', hold: 'Bay ' + bay + (s.blocked[bay] ? ' is blocked' : ' is full'), route: undefined, progress: 0 });
    }

    return replace(s, { ...p, status: 'moving', route: (p.place + '-' + target) as RouteId, progress: 0, hold: undefined });
}

export function progressTransfer(s: SorterState, value: number): SorterState {
    const p = activeParcel(s);

    return p?.status === 'moving' ? replace(s, { ...p, progress: Math.max(0, Math.min(1, value)) }) : s;
}

export function finishTransfer(s: SorterState): SorterState {
    const p = activeParcel(s);

    if (!p?.route || p.status !== 'moving') return s;

    const place = p.route.split('-')[1] as Place;
    const terminal = BAYS.includes(place as Bay);
    const next = replace(s, { ...p, place, progress: 0, route: undefined, status: terminal ? 'delivered' : place === 'reject' ? 'rejected' : 'ready' });

    return terminal ? { ...next, occupied: { ...s.occupied, [place]: s.occupied[place as Bay] + 1 } } : next;
}

export function stepTransfer(s: SorterState): SorterState {
    return finishTransfer(beginTransfer(s));
}

export function totals(s: SorterState) {
    const count = (status: Parcel['status']) => s.parcels.filter((p) => p.status === status).length;

    return { delivered: count('delivered'), rejected: count('rejected'), held: count('held'), remaining: s.parcels.filter((p) => !['delivered', 'rejected', 'held'].includes(p.status)).length };
}

export function parcelDescription(s: SorterState, p: Parcel): string {
    if (p.status === 'delivered') return 'Collected in Bay ' + p.place + (p.place !== p.mark ? ' · differs from mark ' + p.mark : ' · mark matched');

    if (p.status === 'rejected') return 'In the reject pocket';

    if (p.status === 'held') return p.hold + '. Unblock, clear the bay or change this junction’s diverter, then Step or Route batch.';

    if (p.status === 'moving') return 'Moving to ' + p.route!.split('-')[1] + ' · destination reserved';

    return (p.status === 'queued' ? 'Waiting at intake' : 'At ' + p.place + ' diverter') + ' · next: ' + nextPlace(s, p);
}

export function clearBay(s: SorterState, bay: Bay): SorterState {
    return { ...s, occupied: { ...s.occupied, [bay]: 0 }, parcels: s.parcels.map((p) => (p.status === 'delivered' && p.place === bay ? { ...p, cleared: true } : p)) };
}
