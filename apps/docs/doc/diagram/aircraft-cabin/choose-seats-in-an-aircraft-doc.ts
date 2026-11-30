import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramExampleExport } from '@/doc/diagram/shared/diagram-example-export';
import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, signal, untracked, viewChild, viewChildren, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiagramCommandButton, DiagramModule, DiagramRoot, createDiagramStore, createDiagramSymbolRegistry } from '@openng/optimus-ui/diagram';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Select } from '@openng/optimus-ui/select';
import { AIRCRAFT_BODY, AIRCRAFT_COCKPIT, AIRCRAFT_VIEWBOX, CABINS, CABIN_POLICY, cabinDocument, PASSENGERS, PREFERENCES, ROW_NUMBERS, SEATS, SEAT_SYMBOL, SERVICE_AREAS, type Cabin, type Preference } from '@/doc/diagram/aircraft-cabin/fixture';
import { confirmBookingReview, reviewBooking, matches, money, passengerAt, retainParty, together, totalFee, unassign, type Assignments, type BookingRequest, type BookingReview } from '@/doc/diagram/aircraft-cabin/assignments';
import { CabinIcon } from '@/doc/diagram/aircraft-cabin/cabin-icon';
import { cabinStyles } from '@/doc/diagram/aircraft-cabin/styles';

@Component({
    selector: 'diagram-aircraft-cabin-choose-seats-doc',
    imports: [AppCode, AppDocSectionText, DiagramExampleExport, FormsModule, DiagramModule, DiagramCommandButton, ButtonDirective, Select, Dialog, CabinIcon],
    template: `
        <app-docsectiontext>
            <p>
                Aster 120 is an original, fictional single-aisle cabin. Choose a cabin section to enlarge its seats, or a named row for a close view. Every seat is a fixed symbol node of one Diagram store, and the application owns the
                passenger-to-seat assignments.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <section class="aircraft-cabin">
                <p-diagram-root #diagram="pDiagramRoot" [store]="store" pageId="cabin" [symbols]="symbols" [editingOptions]="editing" [navigationOptions]="{ fitMaxZoom: 1.1, minZoom: 0.1 }" [showDefaultDiagnostics]="false">
                    <diagram-example-export filename="aircraft-cabin" />
                    <header class="cabin-heading">
                        <div>
                            <h3>Aster 120 · choose your seats</h3>
                            <p>Choose a seat. Review the details. Confirm for your party.</p>
                        </div>
                        <button pButton type="button" severity="secondary" [text]="true" (click)="reset()" aria-label="Reset cabin" title="Reset party, preferences and assignments"><cabin-icon name="refresh" /></button>
                    </header>
                    <div class="cabin-party" role="group" aria-label="Travel party">
                        <div class="cabin-field">
                            <label for="cabin-size">Passengers</label
                            ><p-select inputId="cabin-size" ariaLabel="Party size" [options]="sizes" optionLabel="label" optionValue="value" [ngModel]="partySize()" (ngModelChange)="changeParty($event)" appendTo="body" />
                        </div>
                        @for (person of party(); track person.id) {
                            <button
                                #passengerButton
                                pButton
                                type="button"
                                severity="secondary"
                                [text]="active() !== person.id"
                                [outlined]="active() === person.id"
                                [attr.aria-pressed]="active() === person.id"
                                [attr.aria-label]="person.name + ' · ' + (assignments()[person.id] ?? 'No seat')"
                                (click)="activate(person.id)"
                            >
                                <span class="cabin-avatar">{{ person.initials }}</span
                                ><span class="cabin-passenger"
                                    ><strong>{{ person.name }}</strong
                                    ><small
                                        >{{ assignments()[person.id] ?? 'Choose a seat' }}
                                        @if (assignments()[person.id]) {
                                            · {{ fee(assignments()[person.id]) }}
                                        }
                                    </small></span
                                >
                            </button>
                        }
                    </div>
                    <div class="cabin-navigation">
                        <div class="cabin-field">
                            <label for="cabin-section">Cabin section</label
                            ><p-select inputId="cabin-section" ariaLabel="Cabin section" [options]="cabins" optionLabel="label" optionValue="value" [ngModel]="sectionView()" (ngModelChange)="chooseCabin($event)" appendTo="body" />
                        </div>
                        <div class="cabin-field">
                            <label for="cabin-row">Show row</label><p-select inputId="cabin-row" ariaLabel="Show row" [options]="rows()" optionLabel="label" optionValue="value" [ngModel]="row()" (ngModelChange)="chooseRow($event)" appendTo="body" />
                        </div>
                        <div class="cabin-field">
                            <label for="cabin-preference">Seat preference</label
                            ><p-select inputId="cabin-preference" ariaLabel="Seat preference" [options]="preferences" optionLabel="label" optionValue="value" [ngModel]="preference()" (ngModelChange)="changePreference($event)" appendTo="body" />
                        </div>
                    </div>
                    <span class="cabin-view-label">{{ viewLabel() }}</span>
                    <div class="cabin-stage">
                        <p-diagram-viewport label="Aster 120 aircraft seat plan" [autoFit]="false" [virtualization]="{ overviewZoom: 0 }" />
                        <div class="cabin-tools" role="group" aria-label="Aircraft navigation">
                            <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="pan" [attr.aria-pressed]="diagram.interaction().activeTool === 'pan'" aria-label="Pan aircraft" title="Pan aircraft">
                                <cabin-icon name="pan" />
                            </button>
                            <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="zoom-out" aria-label="Zoom out" title="Zoom out"><cabin-icon name="minus" /></button>
                            <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="zoom-in" aria-label="Zoom in" title="Zoom in"><cabin-icon name="plus" /></button>
                            <button pButton type="button" severity="secondary" [text]="true" (click)="fitAircraft()" aria-label="Full aircraft" title="Full aircraft"><cabin-icon /></button>
                            <span>{{ (diagram.interaction().viewport.zoom * 100).toFixed(0) }}%</span>
                        </div>
                    </div>
                    <div class="cabin-legend">
                        <span><i aria-hidden="true"></i>Available</span><span><i class="cabin-assigned-key" aria-hidden="true"></i>Assigned · initials</span><span><i class="cabin-unavailable-key" aria-hidden="true"></i>Unavailable · crossed ID</span
                        ><span>A / F · window &nbsp; C / D · aisle</span>
                    </div>
                    <div class="cabin-actions">
                        <div class="cabin-field">
                            <label for="cabin-seat">Seat for {{ activeName() }}</label
                            ><p-select
                                inputId="cabin-seat"
                                ariaLabel="Choose seat"
                                [options]="seatOptions()"
                                optionLabel="label"
                                optionValue="value"
                                [ngModel]="chosenSeat()"
                                (ngModelChange)="inspectSeat($event)"
                                placeholder="Choose a seat"
                                appendTo="body"
                            />
                        </div>
                        <button
                            #reviewButton
                            pButton
                            type="button"
                            (click)="reviewSeat(chosenSeat(), $event)"
                            [disabled]="!chosenSeat()"
                            aria-haspopup="dialog"
                            [attr.aria-expanded]="bookingVisible()"
                            [attr.aria-controls]="bookingVisible() ? 'cabin-booking' : null"
                        >
                            Review seat
                        </button>
                        <button #togetherButton pButton type="button" severity="secondary" [outlined]="true" (click)="findTogether()">Find seats together</button>
                        <button pButton type="button" severity="secondary" [text]="true" (click)="removeActive()" [disabled]="!assignments()[active()]">Unassign</button>
                        <button pButton type="button" severity="secondary" [text]="true" (click)="clear()" [disabled]="!assignedCount()">Clear all</button>
                    </div>
                    @if (suggestion().length) {
                        <div class="cabin-group">
                            <span>{{ suggestion().join(' + ') }} · {{ suggestedFee() }} illustrative total</span
                            ><button
                                pButton
                                type="button"
                                severity="secondary"
                                [outlined]="true"
                                (click)="reviewGroup($event)"
                                aria-haspopup="dialog"
                                [attr.aria-expanded]="bookingVisible()"
                                [attr.aria-controls]="bookingVisible() ? 'cabin-booking' : null"
                            >
                                Review group
                            </button>
                        </div>
                    }
                    <footer class="cabin-summary">
                        <p class="cabin-feedback" [class.cabin-feedback-error]="error()" role="status" aria-live="polite">{{ feedback() }}</p>
                        <p class="cabin-total">
                            <strong>{{ total() }}</strong> · {{ assignedCount() }} / {{ partySize() }} assigned<small>Illustrative USD fees · local sample</small>
                        </p>
                    </footer>
                    <svg *pDiagramNodeDef="'cabin-aircraft'" class="cabin-aircraft" [attr.viewBox]="aircraftViewBox" aria-hidden="true">
                        <path class="cabin-body" [attr.d]="aircraftBody" />
                        <path class="cabin-windows" [attr.d]="aircraftCockpit" />
                        <rect class="cabin-aisle" x="215" y="249" width="1450" height="57" rx="12" />
                        <text x="90" y="285">Nose</text>
                        <text x="420" y="283" class="cabin-section-name">Forward</text>
                        <text x="1160" y="283" class="cabin-section-name">Main</text>
                        @for (area of serviceAreas; track area.id) {
                            <rect class="cabin-service" [attr.x]="area.x" [attr.y]="area.y" [attr.width]="area.width" [attr.height]="area.height" rx="5" />
                        }
                        <text x="217" y="170" text-anchor="middle" transform="rotate(-90 217 170)">Galley</text>
                        <text x="217" y="394" text-anchor="middle" transform="rotate(-90 217 394)">Service</text>
                        <text x="1682" y="168" text-anchor="middle" transform="rotate(-90 1682 168)">Galley</text>
                        <text x="1682" y="394" text-anchor="middle" transform="rotate(-90 1682 394)">Service</text>
                        <path class="cabin-exit" d="M205 75H240V86H205ZM780 75H835V86H780ZM1630 75H1670V86H1630ZM205 474H240V485H205ZM780 474H835V485H780ZM1630 474H1670V485H1630Z" />
                        <text x="807" y="108" text-anchor="middle">Exit</text>
                        <text x="807" y="463" text-anchor="middle">Exit</text>
                        @for (r of rowNumbers; track r) {
                            <text [attr.x]="rowX(r) + 25" y="65" text-anchor="middle">{{ r }}</text>
                            <text [attr.x]="rowX(r) + 25" y="505" text-anchor="middle">{{ r }}</text>
                            <rect class="cabin-windows" [attr.x]="rowX(r) + 14" y="77" width="22" height="8" rx="3" />
                            <rect class="cabin-windows" [attr.x]="rowX(r) + 14" y="475" width="22" height="8" rx="3" />
                        }
                    </svg>
                    <button
                        *pDiagramNodeDef="'cabin-seat'; let node = node"
                        pButton
                        type="button"
                        severity="secondary"
                        [text]="true"
                        class="cabin-seat"
                        [class.cabin-seat-assigned]="!!owner(node.id)"
                        [class.cabin-seat-unavailable]="!seat(node.id)?.available"
                        [class.cabin-seat-filtered]="!matchesPreference(node.id)"
                        [attr.aria-label]="seatLabel(node.id)"
                        [attr.title]="seatLabel(node.id)"
                        tabindex="-1"
                        (pointerdown)="$event.stopPropagation()"
                        (keydown)="$event.stopPropagation()"
                        aria-haspopup="dialog"
                        [attr.aria-expanded]="bookingVisible() && booking()?.request?.kind === 'seat' && chosenSeat() === node.id"
                        [attr.aria-controls]="bookingVisible() ? 'cabin-booking' : null"
                        (click)="reviewSeat(node.id, $event)"
                    >
                        <span class="cabin-seat-label">
                            @if (owner(node.id); as person) {
                                <strong>{{ person.initials }}</strong
                                ><small>{{ node.id }}</small>
                            } @else {
                                {{ node.id }}
                            }
                        </span>
                    </button>
                </p-diagram-root>
                <p-dialog
                    [pt]="{ root: { id: 'cabin-booking' } }"
                    [visible]="bookingVisible()"
                    (visibleChange)="bookingVisible.set($event)"
                    (onHide)="bookingClosed()"
                    [header]="bookingConfirmed() ? 'Seat selection confirmed' : booking()?.request?.kind === 'group' ? 'Review your party’s seats' : 'Review your seat'"
                    [modal]="true"
                    [draggable]="false"
                    [resizable]="false"
                    [blockScroll]="true"
                    [dismissableMask]="false"
                    [closeOnEscape]="true"
                    closeAriaLabel="Close seat review"
                    appendTo="body"
                    styleClass="cabin-booking-dialog"
                    [style]="{ width: '32rem', maxWidth: 'calc(100vw - 2rem)' }"
                >
                    @if (booking(); as review) {
                        <p class="cabin-booking-intro" role="status">
                            {{
                                bookingConfirmed()
                                    ? nextPassenger()
                                        ? 'Seat saved. Continue with the next passenger when you’re ready.'
                                        : 'Everyone in your party has a seat. You can still change your selection.'
                                    : 'Aster 120 · Check your selection before confirming.'
                            }}
                        </p>
                        <div class="cabin-booking-seats">
                            @for (item of bookingRows(); track item.person.id) {
                                <div class="cabin-booking-seat">
                                    <div class="cabin-booking-seat-id">
                                        <span>Seat</span><strong>{{ item.seat.id }}</strong>
                                    </div>
                                    <div class="cabin-booking-person">
                                        <strong>{{ item.person.name }}</strong
                                        ><span>{{ item.seat.cabin === 'forward' ? 'Forward' : 'Main' }} · {{ item.seat.position }}{{ item.seat.extra ? ' · extra space' : '' }}</span>
                                        @if (item.previous && item.previous !== item.seat.id) {
                                            <small>{{ bookingConfirmed() ? 'Replaced seat ' : 'Replaces seat ' }}{{ item.previous }}</small>
                                        }
                                    </div>
                                    <strong class="cabin-booking-fee">{{ fee(item.seat.id) }}</strong>
                                </div>
                            }
                        </div>
                        <div class="cabin-booking-totals">
                            @if (!bookingConfirmed() && bookingPreviousTotal() !== bookingTotal()) {
                                <p>
                                    <span>Current party total</span><span>{{ bookingPreviousTotal() }}</span>
                                </p>
                            }
                            <p class="cabin-booking-total">
                                <strong>{{ bookingConfirmed() ? 'Party seat total' : 'Party total after confirmation' }}</strong
                                ><strong>{{ bookingTotal() }}</strong>
                            </p>
                            <p>
                                <span>{{ bookingCount() }} of {{ review.partySize }} passengers {{ bookingConfirmed() ? 'seated' : 'seated after confirmation' }}</span>
                            </p>
                        </div>
                        @if (bookingError()) {
                            <p class="cabin-booking-error" role="alert">{{ bookingError() }}</p>
                        }
                        <p class="cabin-booking-note">Demo booking · Illustrative USD seat fees. No payment or reservation is made.</p>
                    }
                    <ng-template #footer>
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="bookingVisible.set(false)">{{ bookingConfirmed() ? 'Back to cabin' : 'Cancel' }}</button>
                        <button pButton type="button" [disabled]="!!bookingError()" (click)="bookingConfirmed() ? continueBooking() : confirmBooking()">
                            {{ bookingConfirmed() ? (nextPassenger() ? 'Choose seat for ' + nextPassenger()!.name.split(' ')[0] : 'Done') : booking()?.request?.kind === 'group' ? 'Confirm seats' : 'Confirm seat' }}
                        </button>
                    </ng-template>
                </p-dialog>
            </section>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <ol class="list-decimal pl-6 grid gap-2">
                <li>
                    Choose <b>Forward</b> in <i>Cabin section</i>. Its eight rows enlarge. On a narrow screen the first row is centered at a readable size and <i>Show row</i> reaches every other row. <b>Full aircraft</b> restores the orientation
                    view.
                </li>
                <li>
                    Keep Mira active and choose <b>Row 2</b>. Click seat 2A, or pick it in <i>Choose seat</i> and press <b>Review seat</b>. A dialog shows Mira, seat 2A, its window position and the illustrative $15.00 fee. <b>Cancel</b>, Close or
                    Escape leaves the assignments unchanged; <b>Confirm seat</b> saves it and the seat and the party strip show MV / 2A. Continue with <b>Choose seat for Owen</b> or go back to the cabin.
                </li>
                <li>Activate Owen and try 2A. The visible message says it belongs to Mira and nothing changes. Try 2D for the unavailable case, then review and confirm 2B. The party total is exactly <b>$25.00</b>.</li>
                <li>
                    Activate Mira and review 3A. The dialog names the seat it replaces and the resulting party total; confirm to release 2A, cancel to keep it. Choosing a passenger with a seat selects that seat and centers its row. Switching
                    passengers keeps every other assignment.
                </li>
                <li>
                    Choose <b>Window</b>, <b>Aisle</b> or <b>Extra space</b>. Seats that do not match fade on the canvas and the named seat choices filter. Existing assignments stay. A pointer choice that does not match explains how to pick another
                    seat or return to <i>Any seat</i>.
                </li>
                <li>
                    Choose <b>Find seats together</b>. The sample finds adjacent seats on one side of one row in the current section and shows the group and its fee before applying. <b>Review group</b> opens one dialog that lists every passenger,
                    seat and fee; <b>Confirm seats</b> moves the whole party atomically and cancel keeps the previous seats. Four passengers cannot share a three-seat side, and a two-person Window or Aisle preference has no adjacent matching group;
                    the message offers individual selection.
                </li>
                <li>
                    <b>Unassign</b> releases the active passenger's seat. <b>Clear all</b> releases the whole party and keeps the party, preference and navigation. The reset button restores two passengers, Mira active, <i>Any seat</i>, no assignments
                    and the full-aircraft view.
                </li>
            </ol>
        </app-docsectiontext>
    `,
    styles: [cabinStyles],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class AircraftCabinChooseSeatsDoc {
    readonly symbols = createDiagramSymbolRegistry();
    readonly aircraftViewBox = AIRCRAFT_VIEWBOX;
    readonly aircraftBody = AIRCRAFT_BODY;
    readonly aircraftCockpit = AIRCRAFT_COCKPIT;
    readonly serviceAreas = SERVICE_AREAS;
    readonly store = this.createStore();
    readonly root = viewChild(DiagramRoot);
    readonly passengerButtons = viewChildren<ElementRef<HTMLButtonElement>>('passengerButton');
    private bookingTrigger: HTMLElement | null = null;
    readonly togetherButton = viewChild<ElementRef<HTMLButtonElement>>('togetherButton');
    readonly policy = CABIN_POLICY;
    readonly editing = { constraints: new Map(cabinDocument().nodes.map((node) => [node.id, CABIN_POLICY])) };
    readonly cabins = [{ value: 'full', label: 'Full aircraft' }, ...CABINS];
    readonly sectionView = signal<'full' | Cabin>('full');
    readonly preferences = PREFERENCES;
    readonly rowNumbers = ROW_NUMBERS;
    readonly sizes = [1, 2, 3, 4].map((value) => ({ value, label: value + ' passenger' + (value > 1 ? 's' : '') }));
    readonly partySize = signal(2);
    readonly party = computed(() => PASSENGERS.slice(0, this.partySize()));
    readonly active = signal('mira');
    readonly activeName = computed(() => this.party().find((p) => p.id === this.active())!.name);
    readonly assignments = signal<Assignments>({});
    readonly cabin = signal<Cabin>('forward');
    readonly row = signal(1);
    readonly preference = signal<Preference>('any');
    readonly chosenSeat = signal('');
    readonly suggestion = signal<string[]>([]);
    readonly booking = signal<BookingReview | null>(null);
    readonly bookingVisible = signal(false);
    readonly bookingConfirmed = signal(false);
    readonly bookingError = signal('');
    readonly nextPassenger = computed(() => this.party().find((p) => !this.assignments()[p.id]));
    readonly bookingRows = computed(() => {
        const review = this.booking();

        if (!review) return [];

        const request = review.request;
        const people = request.kind === 'seat' ? PASSENGERS.filter((p) => p.id === request.passenger) : PASSENGERS.slice(0, review.partySize);

        return people.map((person) => ({ person, seat: this.seat(review.proposed[person.id])!, previous: review.previous[person.id] }));
    });
    readonly bookingTotal = computed(() => money(totalFee(this.booking()?.proposed ?? {})));
    readonly bookingPreviousTotal = computed(() => money(totalFee(this.booking()?.previous ?? {})));
    readonly bookingCount = computed(() => Object.keys(this.booking()?.proposed ?? {}).length);
    readonly feedback = signal('Choose a section to enlarge the seats. Select a passenger, then review a seat.');
    readonly error = signal(false);
    readonly viewLabel = signal('Full aircraft · select a section for readable seats');
    readonly rows = computed(() => ROW_NUMBERS.filter((r) => (r <= 8 ? 'forward' : 'main') === this.cabin()).map((value) => ({ value, label: 'Row ' + value })));
    readonly seatOptions = computed(() =>
        SEATS.filter((s) => s.row === this.row() && matches(s, this.preference())).map((s) => ({
            value: s.id,
            label: s.id + ' · ' + s.position + (s.extra ? ' · extra' : '') + ' · ' + money(s.fee) + (s.available ? (passengerAt(this.assignments(), s.id) ? ' · assigned' : '') : ' · unavailable')
        }))
    );
    readonly assignedCount = computed(() => Object.keys(this.assignments()).length);
    readonly total = computed(() => money(totalFee(this.assignments())));
    readonly suggestedFee = computed(() => money(this.suggestion().reduce((sum, id) => sum + this.seat(id)!.fee, 0)));
    seat(id: string | undefined) {
        return SEATS.find((s) => s.id === id);
    }
    owner(id: string) {
        const passenger = passengerAt(this.assignments(), id);

        return PASSENGERS.find((p) => p.id === passenger);
    }
    fee(id: string | undefined) {
        return money(this.seat(id)?.fee ?? 0);
    }
    rowX(row: number) {
        return 250 + (row - 1) * 64 + (row >= 9 ? 120 : 0);
    }
    matchesPreference(id: string) {
        const seat = this.seat(id);

        return !!seat && matches(seat, this.preference());
    }
    seatLabel(id: string) {
        const seat = this.seat(id);

        return seat ? 'Seat ' + id + ' · ' + seat.position + (seat.extra ? ' · extra space' : '') + ' · ' + money(seat.fee) + ' · ' + (!seat.available ? 'unavailable' : (this.owner(id)?.name ?? 'available')) : id;
    }
    private announce(message: string, error = false) {
        this.feedback.set(message);
        this.error.set(error);
    }
    private select(id: string) {
        this.root()?.session().select([id]);
        this.root()?.session().focus(id);
    }
    private fitRow(row: number) {
        this.root()
            ?.session()
            .fit(
                SEATS.filter((s) => s.row === row).map((s) => s.id),
                12
            );
        this.viewLabel.set('Row ' + row + ' · ' + (row <= 8 ? 'Forward' : 'Main') + ' · nose to the left');
    }
    fitAircraft() {
        this.sectionView.set('full');
        this.root()?.session().fit(['aircraft'], 24);
        this.viewLabel.set('Full aircraft · select a section for readable seats');
    }
    chooseCabin(value: Cabin | 'full') {
        if (value === 'full') {
            this.fitAircraft();

            return;
        }

        this.sectionView.set(value);
        if (!CABINS.some((c) => c.value === value)) return;

        this.cabin.set(value);
        this.row.set(this.rows()[0]?.value ?? (value === 'forward' ? 1 : 9));
        this.chosenSeat.set('');
        this.suggestion.set([]);
        const ids = SEATS.filter((s) => s.cabin === value).map((s) => s.id),
            root = this.root();

        if (root && ids.length) {
            if (root.interaction().size.width < 600) this.fitRow(this.row());
            else {
                root.session().fit(ids, 12);
                this.viewLabel.set((value === 'forward' ? 'Forward' : 'Main') + ' section · choose a row for a closer view');
            }
        }
    }
    chooseRow(value: number) {
        if (!this.rows().some((r) => r.value === value)) return;

        this.sectionView.set(this.cabin());
        this.row.set(value);
        this.chosenSeat.set('');
        this.suggestion.set([]);
        this.fitRow(value);
    }
    inspectSeat(id: string) {
        if (!this.seat(id)) return;

        this.chosenSeat.set(id);
        this.select(id);
    }
    activate(id: string) {
        if (!this.party().some((p) => p.id === id)) return;

        this.active.set(id);
        this.suggestion.set([]);
        const seat = this.seat(this.assignments()[id]);

        if (seat) {
            this.cabin.set(seat.cabin);
            this.sectionView.set(seat.cabin);
            this.row.set(seat.row);
            this.chosenSeat.set(matches(seat, this.preference()) ? seat.id : '');
            this.select(seat.id);
            this.fitRow(seat.row);
        } else this.chosenSeat.set('');
    }
    changeParty(size: number) {
        if (!this.sizes.some((s) => s.value === size)) return;

        this.partySize.set(size);
        this.assignments.update((a) => retainParty(a, size));
        if (!this.party().some((p) => p.id === this.active())) this.active.set(this.party()[0].id);

        this.suggestion.set([]);
        this.announce(size + ' passengers. Choose the active passenger before assigning.');
    }
    changePreference(value: Preference) {
        if (!PREFERENCES.some((p) => p.value === value)) return;

        this.preference.set(value);
        this.chosenSeat.set('');
        this.suggestion.set([]);
        this.announce('Preference updated. Existing assignments are retained.');
    }
    reviewSeat(id: string, event: Event) {
        const seat = this.seat(id);

        if (!seat) return;

        this.select(id);
        this.cabin.set(seat.cabin);
        this.row.set(seat.row);
        this.chosenSeat.set(matches(seat, this.preference()) ? id : '');

        if (this.assignments()[this.active()] === id) {
            this.announce(this.activeName() + ' already has seat ' + id + '. Choose another seat to change it.');

            return;
        }

        this.openBooking({ kind: 'seat', passenger: this.active(), seatId: id }, event);
    }
    private openBooking(request: BookingRequest, event: Event) {
        const result = reviewBooking(this.assignments(), request, this.partySize(), this.preference());

        if (result.ok === false) {
            this.announce(result.message, true);

            return;
        }

        this.bookingTrigger = event.currentTarget as HTMLElement | null;
        this.booking.set(result.review);
        this.bookingConfirmed.set(false);
        this.bookingError.set('');
        this.bookingVisible.set(true);
    }
    confirmBooking() {
        const review = this.booking();

        if (!review || this.bookingConfirmed()) return;

        const result = confirmBookingReview(this.assignments(), review, this.partySize(), this.preference());

        if (result.ok === false) {
            this.bookingError.set(result.message);

            return;
        }

        this.assignments.set(result.assignments);
        this.suggestion.set([]);
        this.select(result.assignments[this.active()]!);
        this.bookingConfirmed.set(true);
        this.announce(
            'Confirmed: ' +
                this.bookingRows()
                    .map((item) => item.person.name + ' · ' + item.seat.id)
                    .join(', ') +
                '. Party seat total ' +
                this.total() +
                '.'
        );
    }
    continueBooking() {
        const next = this.nextPassenger();

        if (next) {
            this.activate(next.id);
            this.bookingTrigger = this.passengerButtons()[this.party().findIndex((p) => p.id === next.id)]?.nativeElement ?? null;
            this.announce('Choose a seat for ' + next.name + '. Confirmed seats are saved.');
        }

        this.bookingVisible.set(false);
    }
    bookingClosed() {
        if (!this.bookingConfirmed()) this.announce('Review canceled. Your confirmed seats are unchanged.');

        const trigger = this.bookingTrigger;

        if (trigger?.isConnected) trigger.focus();
        else this.togetherButton()?.nativeElement.focus();

        this.booking.set(null);
        this.bookingTrigger = null;
    }
    findTogether() {
        const result = together(this.assignments(), this.partySize(), this.cabin(), this.preference());

        this.suggestion.set(result.seats);
        this.announce(result.message, !result.seats.length);

        if (result.seats.length) {
            this.row.set(this.seat(result.seats[0])!.row);
            this.chosenSeat.set('');
            this.fitRow(this.row());
        }
    }
    reviewGroup(event: Event) {
        const fresh = together(this.assignments(), this.partySize(), this.cabin(), this.preference());

        if (fresh.seats.join() !== this.suggestion().join()) {
            this.suggestion.set([]);
            this.announce('The group changed. Find seats together again.', true);

            return;
        }

        this.openBooking({ kind: 'group', seats: this.suggestion() }, event);
    }
    removeActive() {
        const previous = this.assignments()[this.active()];

        this.assignments.update((a) => unassign(a, this.active()));
        this.suggestion.set([]);
        this.announce(this.activeName() + ' unassigned' + (previous ? ' · ' + previous + ' released.' : '.'));
    }
    clear() {
        this.assignments.set({});
        this.suggestion.set([]);
        this.announce('All assignments cleared. Seats and preferences retained.');
    }
    reset() {
        this.assignments.set({});
        this.partySize.set(2);
        this.active.set('mira');
        this.cabin.set('forward');
        this.row.set(1);
        this.preference.set('any');
        this.chosenSeat.set('');
        this.suggestion.set([]);
        this.root()?.session().select([]);
        this.fitAircraft();
        this.announce('Cabin reset. Choose a section to enlarge the seats.');
    }
    private createStore() {
        const result = createDiagramStore(cabinDocument());

        if (result.ok === false) throw new Error(JSON.stringify(result.diagnostics));

        return result.value;
    }
    constructor() {
        this.symbols.register(SEAT_SYMBOL);
        let framed = false;

        afterRenderEffect(() => {
            const root = this.root(),
                size = root?.interaction().size;

            if (root && !framed && size && size.width > 0 && size.height > 0) {
                framed = true;
                untracked(() => this.fitAircraft());
            }
        });
        inject(DestroyRef).onDestroy(() => this.store.dispose());
    }
}
