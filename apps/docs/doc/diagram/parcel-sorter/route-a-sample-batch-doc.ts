import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramExampleExport } from '@/doc/diagram/shared/diagram-example-export';
import { DOCUMENT } from '@angular/common';
import { afterNextRender, afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, signal, untracked, viewChild, viewChildren, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiagramCommandButton, DiagramModule, DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { SelectModule } from '@openng/optimus-ui/select';
import { Checkbox, CheckboxModule } from '@openng/optimus-ui/checkbox';
import { activeParcel, BAYS, CAPACITY, clearBay, FIRST_OPTIONS, SECOND_OPTIONS, initialState, parcelDescription, totals, type Bay, type FirstGate, type SecondGate } from '@/doc/diagram/parcel-sorter/state';
import { FIXED, sorterDocument, TRACKS } from '@/doc/diagram/parcel-sorter/scene';
import { SorterClock } from '@/doc/diagram/parcel-sorter/clock';
import { SorterIcon } from '@/doc/diagram/parcel-sorter/sorter-icon';
import { sorterStyles } from '@/doc/diagram/parcel-sorter/styles';

@Component({
    selector: 'diagram-parcel-sorter-route-a-sample-batch-doc',
    imports: [AppCode, AppDocSectionText, DiagramExampleExport, FormsModule, DiagramModule, DiagramCommandButton, ButtonDirective, SelectModule, CheckboxModule, SorterIcon],
    template: `
        <app-docsectiontext>
            <p>
                Seven fictional parcels carry the destination marks A, B and C. Two diverters feed three collection bays and a reject pocket. <b>Route batch</b> runs the finite sample, <b>Pause</b> holds the current transfer and
                <b>Step transfer</b> completes one transfer from departure to arrival. Nothing here is connected to a real sorting line.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <section class="parcel-sorter">
                <p-diagram-root #diagram="pDiagramRoot" [store]="store" pageId="sorter" [editingOptions]="editing" [navigationOptions]="{ fitMaxZoom: 1.2, minZoom: 0.2 }" [showDefaultDiagnostics]="false">
                    <diagram-example-export filename="parcel-sorter" />
                    <header class="sorter-heading">
                        <div>
                            <h3>Parcel Sorter · route a sample batch</h3>
                            <p>Seven fictional parcels · two diverters · three collection bays</p>
                        </div>
                        <div class="sorter-actions">
                            <button #runAction pButton type="button" (click)="toggle()" [disabled]="complete()">{{ playing() ? 'Pause' : 'Route batch' }}</button
                            ><button pButton type="button" severity="secondary" [outlined]="true" (click)="step($event)" [disabled]="complete()">Step transfer</button
                            ><button #resetAction pButton type="button" severity="secondary" [text]="true" (click)="reset()">Reset</button>
                        </div>
                    </header>
                    <div class="sorter-gates">
                        <div class="sorter-field">
                            <label for="sorter-first">First diverter</label
                            ><p-select inputId="sorter-first" ariaLabel="First diverter" [options]="firstOptions" optionLabel="label" optionValue="value" [ngModel]="state().first" (ngModelChange)="first($event)" appendTo="body" />
                        </div>
                        <div class="sorter-field">
                            <label for="sorter-second">Second diverter</label
                            ><p-select inputId="sorter-second" ariaLabel="Second diverter" [options]="secondOptions" optionLabel="label" optionValue="value" [ngModel]="state().second" (ngModelChange)="second($event)" appendTo="body" />
                        </div>
                        <div class="sorter-field">
                            <label for="sorter-inspect">Inspect parcel</label
                            ><p-select inputId="sorter-inspect" ariaLabel="Inspect parcel" [options]="parcelOptions()" optionLabel="label" optionValue="value" [ngModel]="selected().id" (ngModelChange)="inspect($event)" appendTo="body" />
                        </div>
                    </div>
                    <div class="sorter-detail">
                        <strong>Parcel {{ selected().id.split('-')[1] }} · mark {{ selected().mark }}</strong
                        ><span>{{ description() }}</span>
                    </div>
                    <div class="sorter-stage">
                        <p-diagram-viewport label="Sample conveyor with two diverters and three collection bays" [autoFit]="false" [virtualization]="{ overviewZoom: 0 }">
                            <svg class="sorter-tracks" aria-hidden="true">
                                @for (track of tracks; track track.id) {
                                    <g>
                                        <line class="sorter-belt-edge" [attr.x1]="track.start.x" [attr.y1]="track.start.y" [attr.x2]="track.end.x" [attr.y2]="track.end.y" />
                                        <line class="sorter-belt" [attr.x1]="track.start.x" [attr.y1]="track.start.y" [attr.x2]="track.end.x" [attr.y2]="track.end.y" />
                                        @for (roller of rollers(track); track roller.id) {
                                            <line class="sorter-rollers" [attr.x1]="roller.x1" [attr.y1]="roller.y1" [attr.x2]="roller.x2" [attr.y2]="roller.y2" />
                                        }
                                    </g>
                                }
                                <text x="790" y="370" fill="var(--p-text-muted-color)" font-size="12">Cleared collections</text>
                            </svg>
                        </p-diagram-viewport>
                        <div class="sorter-tools" role="group" aria-label="Conveyor navigation">
                            <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="pan" aria-label="Pan conveyor"><sorter-icon name="pan" /></button
                            ><button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="zoom-out" aria-label="Zoom out"><sorter-icon name="minus" /></button
                            ><button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="zoom-in" aria-label="Zoom in"><sorter-icon name="plus" /></button
                            ><button pButton type="button" severity="secondary" [text]="true" (click)="fit()" aria-label="Fit line"><sorter-icon /></button><span>{{ (diagram.interaction().viewport.zoom * 100).toFixed(0) }}%</span>
                        </div>
                    </div>
                    <div class="sorter-bays">
                        @for (bay of bays; track bay) {
                            <div class="sorter-bay-control">
                                <p-checkbox [inputId]="'sorter-block-' + bay" [ariaLabel]="'Block Bay ' + bay" [binary]="true" [ngModel]="state().blocked[bay]" (ngModelChange)="block(bay, $event)" /><label [for]="'sorter-block-' + bay"
                                    >Block Bay {{ bay }}</label
                                ><span>{{ state().occupied[bay] }} / {{ capacity }} present</span
                                ><button pButton type="button" severity="secondary" [text]="true" (click)="clear(bay, $event)" [attr.aria-label]="'Clear Bay ' + bay" [disabled]="state().occupied[bay] === 0">Clear</button>
                            </div>
                        }
                    </div>
                    <footer class="sorter-footer">
                        <p class="sorter-totals">{{ counts().delivered }} delivered · {{ counts().held }} held · {{ counts().rejected }} rejected · {{ counts().remaining }} remaining</p>
                        <p role="status" aria-live="polite">{{ feedback() }}</p>
                        <span class="sorter-mode">{{ reduced() ? 'Reduced motion · static transfers' : 'Moving parcels' }} · gate changes apply at the next departure</span>
                    </footer>
                    <ng-template pDiagramNodeDef="sorter-frame"><span></span></ng-template>
                    <ng-template pDiagramNodeDef="sorter-intake"
                        ><div class="sorter-equipment sorter-intake"><span class="sorter-equipment-label">Intake</span></div></ng-template
                    >
                    <ng-template pDiagramNodeDef="sorter-bay" let-node="node"
                        ><div class="sorter-equipment sorter-bay" [class.is-blocked]="state().blocked[bayOf(node.data?.['bay'])]">
                            <span class="sorter-equipment-label">Bay {{ node.data?.['bay'] }} · {{ state().occupied[bayOf(node.data?.['bay'])] }} / {{ capacity }}</span>
                            @if (state().blocked[bayOf(node.data?.['bay'])]) {
                                <span class="sorter-block-label">Blocked</span>
                            }
                        </div></ng-template
                    >
                    <ng-template pDiagramNodeDef="sorter-reject"
                        ><div class="sorter-equipment sorter-reject"><span class="sorter-equipment-label">Reject</span></div></ng-template
                    >
                    <ng-template pDiagramNodeDef="sorter-diverter" let-node="node"
                        ><div class="sorter-gate-layout">
                            <div class="sorter-gate" [style.--sorter-gate-angle]="gateAngle(node.data?.['gate'])"></div>
                            <div class="sorter-scene-control" (pointerdown)="$event.stopPropagation()" (keydown)="$event.stopPropagation()">
                                <button pButton type="button" tabindex="-1" [attr.aria-label]="'Switch ' + node.data?.['gate'] + ' diverter'" (click)="cycle(node.data?.['gate'])">Switch {{ node.data?.['gate'] }}</button
                                ><span>{{ gateLabel(node.data?.['gate']) }}</span>
                            </div>
                        </div></ng-template
                    >
                    <ng-template pDiagramNodeDef="sorter-parcel" let-node="node"
                        ><button
                            pButton
                            type="button"
                            class="sorter-parcel"
                            tabindex="-1"
                            [class.is-selected]="node.id === selected().id"
                            [class.is-held]="node.data?.['status'] === 'held'"
                            [attr.aria-label]="'Inspect parcel ' + node.data?.['number'] + ', mark ' + node.data?.['mark']"
                            (pointerdown)="$event.stopPropagation()"
                            (keydown)="$event.stopPropagation()"
                            (click)="inspect(node.id)"
                        >
                            <span>{{ node.data?.['mark'] }}</span
                            ><small>{{ node.data?.['number'] }}</small>
                        </button></ng-template
                    >
                </p-diagram-root>
            </section>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p><b>1.</b> Leave both diverters on <b>Follow mark</b> and press <b>Route batch</b>. The sample ends with seven delivered parcels: three in Bay A, two in Bay B and two in Bay C.</p>
            <p><b>2.</b> Press <b>Reset</b> and block Bay A. Step twice: Parcel 1 reaches the first diverter and is held there. Unblock the bay, or choose <b>All onward</b> and then <b>Reject</b> at the second diverter, to recover it.</p>
            <p><b>3.</b> Switch a gate with its button in the scene or with its named selector. A change affects departures from that junction only. It never reroutes a parcel that is already on a conveyor segment.</p>
            <p><b>4.</b> Inspect a parcel by its marked shape or with <b>Inspect parcel</b>. Forced routing can collect a parcel in a bay that differs from its mark, and the readout says so.</p>
            <p><b>5.</b> Each bay holds three parcels. <b>Clear</b> frees a bay and keeps every delivery total. <b>Reset</b> restores the original sample.</p>
        </app-docsectiontext>
    `,
    styles: [sorterStyles],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class ParcelSorterRouteASampleBatchDoc {
    readonly root = viewChild(DiagramRoot);
    readonly resetAction = viewChild<ElementRef<HTMLButtonElement>>('resetAction');
    readonly runAction = viewChild<ElementRef<HTMLButtonElement>>('runAction');
    readonly blockActions = viewChildren(Checkbox);
    readonly state = signal(initialState());
    readonly playing = signal(false);
    readonly reduced = signal(false);
    readonly feedback = signal('Route the batch or Step one transfer. Block a bay to hold a parcel at its diverter.');
    readonly bays = BAYS;
    readonly capacity = CAPACITY;
    readonly firstOptions = FIRST_OPTIONS;
    readonly secondOptions = SECOND_OPTIONS;
    readonly tracks = TRACKS;
    readonly counts = computed(() => totals(this.state()));
    readonly complete = computed(() => !activeParcel(this.state()));
    readonly parcelOptions = computed(() => this.state().parcels.map((p) => ({ value: p.id, label: 'Parcel ' + p.id.split('-')[1] + ' · ' + p.mark })));
    readonly selected = computed(() => this.state().parcels.find((p) => this.root()?.interaction().selectedIds.includes(p.id)) ?? this.state().parcels[0]);
    readonly description = computed(() => parcelDescription(this.state(), this.selected()));
    readonly store = this.createStore();
    readonly editing = { constraints: new Map(this.store.getSnapshot().nodes.map((n) => [n.id, FIXED])), shortcuts: [] };
    private revision = 0;
    private framed = false;
    readonly clock = new SorterClock(
        { now: () => performance.now(), request: (fn) => requestAnimationFrame(fn), cancel: (id) => cancelAnimationFrame(id) },
        (state, playing) => {
            const run = this.runAction()?.nativeElement;

            if (!activeParcel(state) && run && run.ownerDocument.activeElement === run) this.resetAction()?.nativeElement.focus();

            const result = this.store.synchronize(sorterDocument(state), ++this.revision, 'transfer-' + this.revision);

            if (result.status !== 'committed' && result.status !== 'noop') throw Error('Parcel scene could not synchronize.');

            this.state.set(state);
            this.playing.set(playing);
            const p = activeParcel(state);

            if (!p) this.feedback.set('Batch complete. Inspect each outcome or Reset for another sample.');
            else if (p.status === 'held') this.feedback.set('Parcel ' + p.id.split('-')[1] + ' held: ' + parcelDescription(state, p));
        },
        () => this.reduced(),
        initialState()
    );
    constructor() {
        const destroy = inject(DestroyRef),
            doc = inject(DOCUMENT);

        destroy.onDestroy(() => {
            this.clock.dispose();
            this.store.dispose();
        });
        afterNextRender(() => {
            const media = doc.defaultView?.matchMedia('(prefers-reduced-motion: reduce)');

            if (!media) return;

            this.reduced.set(media.matches);

            const preference = () => {
                this.clock.pause();
                this.reduced.set(media.matches);
            };

            const visibility = () => {
                if (doc.hidden && this.playing()) {
                    this.clock.visibility(true);
                    this.feedback.set('Batch paused while the page is hidden. Resume when ready.');
                }
            };

            media.addEventListener('change', preference);
            doc.addEventListener('visibilitychange', visibility);
            destroy.onDestroy(() => {
                media.removeEventListener('change', preference);
                doc.removeEventListener('visibilitychange', visibility);
            });
        });
        afterRenderEffect(() => {
            const root = this.root();

            if (!root?.interaction().size.width || this.framed) return;

            this.framed = true;
            untracked(() => {
                this.frameInitial();
                this.inspect('parcel-1');
            });
        });
    }
    private createStore() {
        const made = createDiagramStore(sorterDocument(this.state()), { mode: 'controlled' });

        if (made.ok === false) throw Error('Invalid sorter sample.');

        return made.value;
    }
    fit() {
        this.root()?.session().fit(['framing'], 18);
    }
    private frameInitial() {
        const root = this.root();

        if (!root) return;

        if (root.interaction().size.width >= 600) {
            this.fit();

            return;
        }

        const session = root.session();

        session.fit(['diverter-first'], 16);
        session.zoomAt(0.7);
        session.panBy(98, 20);
    }
    gateAngle(gate: unknown) {
        return gate === 'first'
            ? this.state().first === 'A'
                ? '0deg'
                : this.state().first === 'onward'
                  ? '90deg'
                  : '35deg'
            : this.state().second === 'B'
              ? '0deg'
              : this.state().second === 'C'
                ? '180deg'
                : this.state().second === 'reject'
                  ? '90deg'
                  : '35deg';
    }
    inspect(id: unknown) {
        if (typeof id !== 'string' || !this.state().parcels.some((p) => p.id === id)) return;

        this.root()?.session().select([id]);
        this.root()?.session().focus(id);
    }
    bayOf(value: unknown): Bay {
        return BAYS.includes(value as Bay) ? (value as Bay) : 'A';
    }
    first(value: FirstGate) {
        if (!FIRST_OPTIONS.some((o) => o.value === value)) return;

        this.clock.update((s) => ({ ...s, first: value }));
        this.feedback.set('First diverter: ' + this.gateLabel('first') + '. Changes apply at its next departure.');
    }
    second(value: SecondGate) {
        if (!SECOND_OPTIONS.some((o) => o.value === value)) return;

        this.clock.update((s) => ({ ...s, second: value }));
        this.feedback.set('Second diverter: ' + this.gateLabel('second') + '. Changes apply at its next departure.');
    }
    cycle(gate: unknown) {
        if (gate === 'first') this.first(FIRST_OPTIONS[(FIRST_OPTIONS.findIndex((o) => o.value === this.state().first) + 1) % FIRST_OPTIONS.length].value as FirstGate);
        else this.second(SECOND_OPTIONS[(SECOND_OPTIONS.findIndex((o) => o.value === this.state().second) + 1) % SECOND_OPTIONS.length].value as SecondGate);
    }
    gateLabel(gate: unknown) {
        return gate === 'first' ? FIRST_OPTIONS.find((o) => o.value === this.state().first)!.label : SECOND_OPTIONS.find((o) => o.value === this.state().second)!.label;
    }
    block(bay: Bay, value: boolean) {
        this.clock.update((s) => ({ ...s, blocked: { ...s.blocked, [bay]: value } }));
        this.feedback.set(
            this.complete()
                ? 'Bay ' + bay + (value ? ' blocked.' : ' reopened.') + ' Batch complete. Inspect each outcome or Reset for another sample.'
                : 'Bay ' + bay + (value ? ' blocked for new transfers. Reserved parcels still arrive.' : ' reopened. Step or Route batch to continue.')
        );
    }
    clear(bay: Bay, event: Event) {
        const trigger = event.currentTarget as HTMLButtonElement | null;

        if (trigger && trigger.ownerDocument.activeElement === trigger)
            this.blockActions()
                .find((c) => c.inputId() === 'sorter-block-' + bay)
                ?.focus();

        this.clock.update((s) => clearBay(s, bay));
        this.feedback.set('Bay ' + bay + ' cleared to outgoing collections. Delivery totals kept. ' + (this.complete() ? 'Batch complete. Inspect each outcome or Reset for another sample.' : 'Step or Route batch to continue.'));
    }
    toggle() {
        if (this.playing()) {
            this.clock.pause();
            this.feedback.set('Paused. Step completes the current transfer or Route batch resumes.');
        } else {
            this.clock.play();
            if (this.playing()) this.feedback.set('Routing the sample. Pause to inspect or change a diverter.');
        }
    }
    step(event: Event) {
        this.clock.step();
        const trigger = event.currentTarget as HTMLButtonElement | null;

        if (this.complete() && trigger && trigger.ownerDocument.activeElement === trigger) this.resetAction()?.nativeElement.focus();

        if (!this.complete() && activeParcel(this.state())?.status !== 'held') this.feedback.set('One transfer completed. Step again or Route batch to continue.');
    }
    reset() {
        this.clock.reset();
        this.inspect('parcel-1');
        this.frameInitial();
        this.feedback.set('Sample reset. Gates follow marks, bays are open and empty.');
    }
    rollers(track: (typeof TRACKS)[number]) {
        const dx = track.end.x - track.start.x,
            dy = track.end.y - track.start.y,
            length = Math.hypot(dx, dy);

        return Array.from({ length: Math.floor(length / 16) }, (_, i) => {
            const f = ((i + 0.5) * 16) / length,
                x = track.start.x + dx * f,
                y = track.start.y + dy * f;

            return { id: `${track.id}:roller-at:${(i + 0.5) * 16}`, x1: x - (dy / length) * 19, y1: y + (dx / length) * 19, x2: x + (dy / length) * 19, y2: y - (dx / length) * 19 };
        });
    }
}
