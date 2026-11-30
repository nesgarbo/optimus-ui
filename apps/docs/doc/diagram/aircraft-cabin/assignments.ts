import { PASSENGERS, SEATS, type Cabin, type Preference, type Seat } from '@/doc/diagram/aircraft-cabin/fixture';

export type Assignments = Readonly<Partial<Record<string, string>>>;
export type AssignmentResult = { ok: true; assignments: Assignments; message: string } | { ok: false; assignments: Assignments; message: string };

export function matches(seat: Seat, preference: Preference): boolean {
    return preference === 'any' || (preference === 'extra' ? seat.extra : seat.position === preference);
}

export function passengerAt(assignments: Assignments, seatId: string): string | undefined {
    return Object.keys(assignments).find((id) => assignments[id] === seatId);
}

export function assign(assignments: Assignments, passenger: string, seatId: string, partySize: number, preference: Preference = 'any'): AssignmentResult {
    const person = PASSENGERS.slice(0, partySize).find((p) => p.id === passenger),
        seat = SEATS.find((s) => s.id === seatId);
    const reject = (message: string): AssignmentResult => ({ ok: false, assignments, message });

    if (!Number.isInteger(partySize) || partySize < 1 || partySize > 4 || !person || !seat) return reject('Choose a passenger and a named seat.');

    if (!seat.available) return reject(seat.id + ' is unavailable. Choose another seat.');

    if (!matches(seat, preference)) return reject(seat.id + ' does not match the preference. Choose another seat or Any seat.');

    const owner = passengerAt(assignments, seat.id);

    if (owner && owner !== passenger) return reject(seat.id + ' belongs to ' + PASSENGERS.find((p) => p.id === owner)!.name + '. Choose a different seat.');

    const previous = assignments[passenger];

    return { ok: true, assignments: { ...assignments, [passenger]: seat.id }, message: person.name + ' → ' + seat.id + (previous && previous !== seat.id ? ' · ' + previous + ' released.' : '.') };
}

export function retainParty(assignments: Assignments, size: number): Assignments {
    return Object.fromEntries(PASSENGERS.slice(0, Math.max(1, Math.min(4, size))).flatMap((p) => (assignments[p.id] ? [[p.id, assignments[p.id]]] : [])));
}

export function unassign(assignments: Assignments, passenger: string): Assignments {
    return Object.fromEntries(Object.entries(assignments).filter(([id]) => id !== passenger));
}

export function totalFee(assignments: Assignments): number {
    return Object.values(assignments).reduce((sum, id) => sum + (SEATS.find((s) => s.id === id)?.fee ?? 0), 0);
}

export function money(minorUnits: number): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(minorUnits / 100);
}

export function together(assignments: Assignments, size: number, cabin: Cabin, preference: Preference): { seats: string[]; message: string } {
    if (!Number.isInteger(size) || size < 1 || size > 4) return { seats: [], message: 'Choose one to four passengers.' };

    if (size > 3) return { seats: [], message: 'Each side has three seats. Four passengers cannot sit together in one row; choose seats individually.' };

    const party = new Set(PASSENGERS.slice(0, size).map((p) => p.id));
    const rows = [...new Set(SEATS.filter((s) => s.cabin === cabin).map((s) => s.row))];

    for (const row of rows)
        for (const side of ['left', 'right'] as const) {
            const group = SEATS.filter((s) => s.row === row && s.side === side);

            for (let start = 0; start + size <= group.length; start++) {
                const candidate = group.slice(start, start + size);

                if (candidate.every((s) => s.available && matches(s, preference) && (!passengerAt(assignments, s.id) || party.has(passengerAt(assignments, s.id)!))))
                    return { seats: candidate.map((s) => s.id), message: 'Together in row ' + row + ': ' + candidate.map((s) => s.id).join(', ') + '. Review the seats before confirming.' };
            }
        }

    return { seats: [], message: 'No adjacent group matches this section and preference. Try Any seat, another section or individual seats.' };
}

export function applyTogether(assignments: Assignments, size: number, ids: readonly string[]): AssignmentResult {
    const seats = ids.map((id) => SEATS.find((s) => s.id === id));

    if (ids.length !== size || new Set(ids).size !== size || size < 1 || size > 3 || seats.some((s) => !s || !s.available)) return { ok: false, assignments, message: 'Find a valid group before applying.' };

    const first = seats[0]!;

    if (seats.some((s) => s!.row !== first.row || s!.side !== first.side || s!.cabin !== first.cabin) || seats.some((s, i) => i > 0 && s!.letter.charCodeAt(0) !== seats[i - 1]!.letter.charCodeAt(0) + 1))
        return { ok: false, assignments, message: 'Together seats must be adjacent on one side of one row.' };

    const next = { ...retainParty(assignments, size) };

    PASSENGERS.slice(0, size).forEach((p) => delete next[p.id]);

    for (let i = 0; i < size; i++) {
        const result = assign(next, PASSENGERS[i].id, ids[i], size);

        if (result.ok === false) return { ok: false, assignments, message: result.message };

        Object.assign(next, result.assignments);
    }

    return { ok: true, assignments: next, message: 'Party assigned together: ' + ids.join(', ') + '.' };
}

export type BookingRequest = { kind: 'seat'; passenger: string; seatId: string } | { kind: 'group'; seats: readonly string[] };
export interface BookingReview {
    readonly request: BookingRequest;
    readonly partySize: number;
    readonly preference: Preference;
    readonly previous: Assignments;
    readonly proposed: Assignments;
}
export type BookingReviewResult = { ok: true; review: BookingReview } | { ok: false; message: string };

export function reviewBooking(current: Assignments, request: BookingRequest, partySize: number, preference: Preference): BookingReviewResult {
    const result = request.kind === 'seat' ? assign(current, request.passenger, request.seatId, partySize, preference) : applyTogether(current, partySize, request.seats);

    if (result.ok === false) return { ok: false, message: result.message };

    if (
        request.kind === 'group' &&
        request.seats.some(
            (id) =>
                !matches(
                    SEATS.find((s) => s.id === id)!,
                    preference
                )
        )
    )
        return { ok: false, message: 'These seats no longer match the preference. Find seats together again.' };

    const copiedRequest: BookingRequest = request.kind === 'seat' ? { ...request } : { kind: 'group', seats: [...request.seats] };

    return { ok: true, review: { request: copiedRequest, partySize, preference, previous: { ...current }, proposed: result.assignments } };
}

export function confirmBookingReview(current: Assignments, review: BookingReview, partySize: number, preference: Preference): AssignmentResult {
    const keys = new Set([...Object.keys(current), ...Object.keys(review.previous)]);

    if (partySize !== review.partySize || preference !== review.preference || [...keys].some((id) => current[id] !== review.previous[id]))
        return { ok: false, assignments: current, message: 'Your party or seats changed. Close this review and choose your seats again.' };

    const fresh = reviewBooking(current, review.request, partySize, preference);

    return fresh.ok === false ? { ok: false, assignments: current, message: fresh.message } : { ok: true, assignments: fresh.review.proposed, message: 'Seat selection confirmed.' };
}
