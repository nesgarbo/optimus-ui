import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramExampleExport } from '@/doc/diagram/shared/diagram-example-export';
import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, signal, untracked, viewChild, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiagramCommandButton, DiagramModule, DiagramRoot, createDiagramStore, createDiagramSymbolRegistry } from '@openng/optimus-ui/diagram';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { SelectModule } from '@openng/optimus-ui/select';
import { CATALOG, CAPACITIES, RACKS, SYMBOLS, UNITS, rackDocument, moduleBounds, type RackId, type ModuleKind } from '@/doc/diagram/rack-builder/fixture';
import { candidate, mounted, placement, policy, totals, validPlacementDocument, slotAtWorld, candidateRevealDelta } from '@/doc/diagram/rack-builder/placement';
import { RackIcon } from '@/doc/diagram/rack-builder/rack-icon';
import { rackStyles } from '@/doc/diagram/rack-builder/styles';

@Component({
    selector: 'diagram-rack-builder-configure-two-hardware-racks-doc',
    imports: [AppCode, AppDocSectionText, DiagramExampleExport, FormsModule, DiagramModule, DiagramCommandButton, ButtonDirective, SelectModule, RackIcon],
    template: `
        <app-docsectiontext>
            <p>
                Two original 16U cabinets hold fictional hardware. Rack A starts with seven units occupied and 645 W of rated draw, and Rack B with three units and 390 W. Units are numbered from U1 at the bottom to U16 at the top. Choose a module and
                a starting unit with the numbered buttons above the canvas or on a cabinet rail, inspect the whole interval, then place it. You can also drag a catalog module, the active module handle or mounted hardware onto a unit.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <section class="rack-builder">
                <p-diagram-root #diagram="pDiagramRoot" [store]="store" pageId="racks" [symbols]="symbols" [editingOptions]="editing()" [navigationOptions]="{ fitMaxZoom: 1.2, minZoom: 0.2 }" [showDefaultDiagnostics]="false">
                    <diagram-example-export filename="rack-builder" />
                    <header class="rack-heading">
                        <div>
                            <h3>Two racks. Every unit counts.</h3>
                            <p>Fictional 16U hardware · choose a unit or drag to mount</p>
                        </div>
                        <button pButton type="button" severity="secondary" [text]="true" aria-label="Reset racks" (click)="reset()"><rack-icon name="refresh" /></button>
                    </header>
                    <div class="rack-palette" role="group" aria-label="Module catalog">
                        @for (item of catalog; track item.kind) {
                            <button
                                pButton
                                type="button"
                                severity="secondary"
                                [outlined]="true"
                                [class.rack-palette-active]="!selected() && kind() === item.kind"
                                [attr.aria-pressed]="!selected() && kind() === item.kind"
                                (pointerdown)="beginDrag($event, item.kind)"
                                (pointermove)="moveDrag($event)"
                                (pointerup)="endDrag($event)"
                                (pointercancel)="cancelDrag($event)"
                                (lostpointercapture)="cancelDrag($event)"
                                (click)="sourceClick($event, item.kind)"
                            >
                                <strong>{{ item.name }}</strong
                                ><span>{{ item.units }}U · {{ item.watts }} W</span>
                            </button>
                        }
                    </div>
                    <div class="rack-view-controls">
                        <div class="rack-field">
                            <label for="rack-view">View</label><p-select inputId="rack-view" ariaLabel="Rack view" [options]="views" optionLabel="label" optionValue="value" [ngModel]="view()" (ngModelChange)="fit($event)" appendTo="body" />
                        </div>
                        <div class="rack-field">
                            <label for="rack-capacity">Sample capacity</label
                            ><p-select inputId="rack-capacity" ariaLabel="Sample capacity" [options]="capacities" optionLabel="label" optionValue="value" [ngModel]="capacity()" (ngModelChange)="capacity.set($event)" appendTo="body" />
                        </div>

                        <div class="rack-history">
                            <button pButton type="button" severity="secondary" [text]="true" (click)="history('undo', $event)" [disabled]="!canUndo()">Undo</button
                            ><button pButton type="button" severity="secondary" [text]="true" (click)="history('redo', $event)" [disabled]="!canRedo()">Redo</button>
                        </div>
                    </div>
                    <div class="rack-readouts">
                        @for (r of racks; track r.id) {
                            <div [class.rack-over-budget]="summary(r.id).watts > capacity()">
                                <strong>{{ r.name }} · {{ summary(r.id).used }} / 16U used</strong><span>{{ summary(r.id).free }}U free · {{ summary(r.id).watts }} / {{ capacity() }} W</span>
                                @if (summary(r.id).watts > capacity()) {
                                    <small class="rack-capacity-warning">{{ summary(r.id).watts - capacity() }} W above sample budget · slot placement remains available</small>
                                }
                            </div>
                        }
                    </div>
                    <div class="rack-editor">
                        <div class="rack-edit-top">
                            <div class="rack-field rack-device-choice">
                                <label for="rack-device-choice">Mounted device</label
                                ><p-select
                                    inputId="rack-device-choice"
                                    ariaLabel="Mounted device"
                                    [options]="deviceOptions()"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="selected()?.id ?? ''"
                                    (ngModelChange)="chooseDevice($event)"
                                    appendTo="body"
                                />
                            </div>
                            <div class="rack-destination" role="group" aria-label="Destination rack">
                                @for (r of racks; track r.id) {
                                    <button pButton type="button" severity="secondary" [outlined]="true" [attr.aria-pressed]="destination() === r.id" (click)="chooseRack(r.id)">{{ r.name }}</button>
                                }
                            </div>
                            <div class="rack-actions">
                                <button pButton type="button" #placeAction (click)="place()">{{ selected() ? 'Move device' : 'Place module' }}</button
                                ><button pButton type="button" severity="secondary" [text]="true" (click)="cancel($event)" [disabled]="!previewing()">Cancel</button
                                ><button pButton type="button" severity="danger" [text]="true" (click)="remove($event)" [disabled]="!selected()">Remove</button>
                            </div>
                        </div>
                        <div class="rack-context">
                            <button
                                pButton
                                type="button"
                                severity="secondary"
                                [text]="true"
                                class="rack-active-handle"
                                [attr.aria-label]="'Drag active ' + (selected()?.id ?? 'new') + ' ' + item().name"
                                (pointerdown)="beginDrag($event, item().kind, selected()?.id)"
                                (pointermove)="moveDrag($event)"
                                (pointerup)="endDrag($event)"
                                (pointercancel)="cancelDrag($event)"
                                (lostpointercapture)="cancelDrag($event)"
                                (click)="sourceClick($event, item().kind, selected()?.id)"
                            >
                                <rack-icon name="pan" /><strong>{{ selected() ? selected()!.id + ' · ' + selected()!.name : 'New ' + item().name }}</strong></button
                            ><span>{{ item().units }}U · {{ item().watts }} W rated draw</span>
                        </div>
                        <div class="rack-unit-picker" role="group" [attr.aria-label]="'Starting unit in Rack ' + destination().toUpperCase()">
                            @for (u of units; track u.value) {
                                <button
                                    pButton
                                    type="button"
                                    severity="secondary"
                                    [text]="true"
                                    [attr.data-unit]="u.value"
                                    [attr.aria-label]="'Starting unit U' + u.value + ' in Rack ' + destination().toUpperCase()"
                                    [attr.aria-pressed]="unit() === u.value"
                                    [attr.tabindex]="unit() === u.value ? 0 : -1"
                                    [class.rack-unit-range]="inCandidate(u.value)"
                                    [class.rack-unit-invalid]="inCandidate(u.value) && !check().ok"
                                    (keydown)="unitKey($event, u.value)"
                                    (click)="chooseUnit(u.value)"
                                >
                                    {{ u.label }}
                                </button>
                            }
                        </div>
                        @if (previewing() || dragging()) {
                            <p class="rack-candidate" [class.rack-invalid]="previewing() && !check().ok" aria-live="polite">
                                {{ dragging() && !dragInside() ? 'Drag onto a numbered rack unit. Release outside to cancel.' : previewing() ? check().message : 'Pick a starting unit, then Place or Move. You can also drag a module into a rack.' }}
                            </p>
                        }
                        <div class="rack-bottom">
                            <p role="status" aria-live="polite" class="rack-feedback" [class.rack-invalid]="error()">{{ feedback() }}</p>
                        </div>
                    </div>
                    <div class="rack-stage" [class.rack-dragging]="dragging()">
                        <p-diagram-viewport #rackViewport label="Two 16U hardware cabinets" [autoFit]="false" [virtualization]="{ overviewZoom: 0 }" />
                        @if (previewing() && (!dragging() || dragInside())) {
                            <div
                                class="rack-slot-preview"
                                aria-hidden="true"
                                [class.rack-slot-invalid]="!check().ok"
                                [style.left.px]="previewBox().x"
                                [style.top.px]="previewBox().y"
                                [style.width.px]="previewBox().width"
                                [style.height.px]="previewBox().height"
                            >
                                <span [style.top.px]="previewBox().y < 28 ? 4 - previewBox().y : -24">{{ check().ok ? 'Fits' : 'Blocked' }} · U{{ unit() }}{{ item().units > 1 ? '–' + (unit() + item().units - 1) : '' }}</span>
                            </div>
                        }
                        <div class="rack-tools" role="group" aria-label="Rack navigation">
                            <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="pan" aria-label="Pan racks"><rack-icon name="pan" /></button
                            ><button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="zoom-out" aria-label="Zoom out"><rack-icon name="minus" /></button
                            ><button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="zoom-in" aria-label="Zoom in"><rack-icon name="plus" /></button
                            ><button pButton type="button" severity="secondary" [text]="true" aria-label="Fit current rack view" (click)="fit(view())"><rack-icon /></button><span>{{ (diagram.interaction().viewport.zoom * 100).toFixed(0) }}%</span>
                        </div>
                    </div>
                    <ng-template pDiagramNodeDef="rack-cabinet" let-node="node"
                        ><div class="rack-cabinet">
                            <svg viewBox="0 0 312 624" aria-hidden="true">
                                <rect x="1" y="1" width="310" height="622" rx="10" class="rack-shell" />
                                <rect x="28" y="58" width="256" height="520" rx="3" class="rack-interior" />
                                <path d="M30 62V574M282 62V574" class="rack-rail" />
                                @for (u of units; track u.value) {
                                    <path [attr.d]="'M28 ' + slotY(u.value) + 'H284'" class="rack-divider" />
                                    <circle cx="27" [attr.cy]="slotY(u.value) + 16" r="2" class="rack-bolt" />
                                    <circle cx="285" [attr.cy]="slotY(u.value) + 16" r="2" class="rack-bolt" />
                                }
                                <rect x="16" y="601" width="56" height="6" rx="2" class="rack-foot" />
                                <rect x="240" y="601" width="56" height="6" rx="2" class="rack-foot" />
                            </svg>
                            <div class="rack-cabinet-title">
                                <strong>{{ cabinetRack(node.id) === 'a' ? 'Rack A' : 'Rack B' }}</strong
                                ><span>{{ cabinetRack(node.id) === 'a' ? 'Edge' : 'Archive' }} · 16U</span>
                            </div>
                            @for (u of units; track u.value) {
                                <button
                                    pButton
                                    type="button"
                                    class="rack-unit-button"
                                    severity="secondary"
                                    [text]="true"
                                    [style.top.px]="slotY(u.value)"
                                    [attr.aria-label]="'Candidate ' + (cabinetRack(node.id) === 'a' ? 'Rack A' : 'Rack B') + ' U' + u.value"
                                    [class.rack-unit-range]="cabinetRack(node.id) === destination() && inCandidate(u.value)"
                                    [class.rack-unit-invalid]="cabinetRack(node.id) === destination() && inCandidate(u.value) && !check().ok"
                                    tabindex="-1"
                                    (pointerdown)="$event.stopPropagation()"
                                    (keydown)="$event.stopPropagation()"
                                    (click)="chooseSlot(cabinetRack(node.id), u.value)"
                                >
                                    {{ u.value }}
                                </button>
                            }
                        </div></ng-template
                    >
                    <ng-template pDiagramNodeDef="rack-module" let-node="node"
                        ><button
                            pButton
                            type="button"
                            class="rack-device"
                            severity="secondary"
                            [text]="true"
                            tabindex="-1"
                            [attr.aria-label]="deviceLabel(node.id)"
                            [class.rack-device-selected]="selected()?.id === node.id"
                            (pointerdown)="beginDrag($event, moduleKind(node.id), node.id)"
                            (pointermove)="moveDrag($event)"
                            (pointerup)="endDrag($event)"
                            (pointercancel)="cancelDrag($event)"
                            (lostpointercapture)="cancelDrag($event)"
                            (keydown)="$event.stopPropagation()"
                            (click)="sourceClick($event, moduleKind(node.id), node.id)"
                        >
                            <span class="rack-device-label"
                                ><strong>{{ node.id }}</strong
                                ><span>{{ moduleName(node.id) }}</span></span
                            >
                        </button></ng-template
                    >
                </p-diagram-root>
            </section>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p><b>1.</b> Choose <b>Compute sled</b> in the catalog (2U, 320 W), then <b>Rack B</b> and <b>U14</b>. The dashed candidate covers U14 and U15.</p>
            <p><b>2.</b> Press <b>Place module</b>. Rack B now uses 5U and 710 W, and the placement is one edit.</p>
            <p><b>3.</b> With that device selected choose <b>Rack A</b>, <b>U8</b> and <b>Move device</b>. Its ID stays the same, Rack A rises to 9U and 965 W, and Undo and Redo restore the metadata, the bounds and the totals together.</p>
            <p><b>4.</b> Try U2 in Rack A: the 4U Vault shelf occupies U1 to U4, so the error names the unit and the device and nothing changes. A 4U module at U14 explains the rack boundary instead.</p>
            <p><b>5.</b> Choose <b>600 W / rack</b> in <b>Sample capacity</b>. A reading above the budget names the excess, yet a physically valid slot stays placeable.</p>
            <p><b>6.</b> <b>Cancel</b> dismisses the preview without a write, <b>Remove</b> releases the units of the selected device, and <b>Reset racks</b> restores the five initial devices in one undoable edit.</p>
        </app-docsectiontext>
    `,
    styles: [rackStyles],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    host: { '(document:keydown.escape)': 'escapeDrag($event)' }
})
export class RackBuilderConfigureTwoHardwareRacksDoc {
    readonly symbols = createDiagramSymbolRegistry();
    readonly store = this.createStore();
    readonly model = signal(this.store.getSnapshot());
    readonly root = viewChild(DiagramRoot);
    readonly rackViewport = viewChild('rackViewport', { read: ElementRef<HTMLElement> });
    readonly dragging = signal(false);
    readonly dragInside = signal(false);
    readonly previewBox = computed(() => {
        const box = moduleBounds(this.destination(), this.unit(), this.item().units),
            v = this.root()?.interaction().viewport ?? { x: 0, y: 0, zoom: 1 };

        return { x: box.x * v.zoom + v.x, y: box.y * v.zoom + v.y, width: box.width * v.zoom, height: box.height * v.zoom };
    });
    readonly placeAction = viewChild<ElementRef<HTMLButtonElement>>('placeAction');
    readonly catalog = CATALOG;
    readonly racks = RACKS;
    readonly units = UNITS;
    readonly capacities = CAPACITIES;
    readonly rackOptions = RACKS.map((r) => ({ value: r.id, label: r.name }));
    readonly views = [{ value: 'both', label: 'Both racks' }, ...this.rackOptions];
    readonly view = signal<'both' | RackId>('both');
    readonly destination = signal<RackId>('a');
    readonly unit = signal(8);
    readonly kind = signal<ModuleKind>('compute');
    readonly previewing = signal(false);
    readonly capacity = signal(1200);
    readonly feedback = signal('Choose a module, a rack and a free starting unit.');
    readonly error = signal(false);
    readonly modules = computed(() => mounted(this.model()));
    readonly selected = computed(() => this.modules().find((m) => this.root()?.interaction().selectedIds.includes(m.id)));
    readonly deviceOptions = computed(() => [{ value: '', label: 'New module' }, ...this.modules().map((m) => ({ value: m.id, label: this.deviceLabel(m.id) }))]);
    readonly item = computed(() => CATALOG.find((m) => m.kind === (this.selected()?.kind ?? this.kind()))!);
    readonly check = computed(() => candidate(this.model(), this.item().kind, this.destination(), this.unit(), this.selected()?.id));
    readonly editing = computed(() => ({ constraints: policy(this.model()), shortcuts: [] }));
    readonly canUndo = signal(false);
    readonly canRedo = signal(false);
    private drag: { pointer: number; x: number; y: number; kind: ModuleKind; id?: string; source: HTMLElement; active: boolean } | null = null;
    private ignoredClickPointer: number | null = null;
    private sequence = 6;
    private transaction = 0;
    private initialized = false;
    constructor() {
        SYMBOLS.forEach((s) => this.symbols.register(s));
        afterRenderEffect(() => {
            const root = this.root();

            if (!root || !root.interaction().size.width || this.initialized) return;

            this.initialized = true;
            untracked(() => this.fit(root.interaction().size.width < 600 ? 'a' : 'both'));
        });
    }
    private createStore() {
        const made = createDiagramStore(rackDocument(), { beforeTransaction: (p) => validPlacementDocument(p.model) });

        if (made.ok === false) throw new Error('Rack fixture failed validation.');

        const store = made.value;
        const unsubscribe = store.subscribeCommits(() => {
            this.model.set(store.getSnapshot());
            this.canUndo.set(store.canUndo);
            this.canRedo.set(store.canRedo);
        });

        inject(DestroyRef).onDestroy(() => {
            this.clearDrag();
            unsubscribe();
            store.dispose();
        });

        return store;
    }
    private announce(message: string, error = false) {
        this.feedback.set(message);
        this.error.set(error);
    }
    summary(rack: RackId) {
        return totals(this.model(), rack);
    }
    slotY(unit: number) {
        return 62 + (16 - unit) * 32;
    }
    cabinetRack(id: string): RackId {
        return id === 'rack-a' ? 'a' : 'b';
    }
    moduleKind(id: string): ModuleKind {
        return this.modules().find((m) => m.id === id)?.kind ?? 'compute';
    }
    moduleName(id: string) {
        return this.modules().find((m) => m.id === id)?.name ?? 'Module';
    }
    deviceLabel(id: string) {
        const m = this.modules().find((n) => n.id === id);

        return m ? `${m.id} · ${m.name} · ${m.rack === 'a' ? 'Rack A' : 'Rack B'} U${m.unit} to U${m.unit + m.units - 1} · ${m.watts} W` : id;
    }
    fit(view: 'both' | RackId) {
        if (!['both', 'a', 'b'].includes(view)) return;

        this.view.set(view);
        this.root()
            ?.session()
            .fit(view === 'both' ? ['rack-a', 'rack-b'] : ['rack-' + view], 12);
    }
    newModule(kind: ModuleKind) {
        if (!CATALOG.some((m) => m.kind === kind)) return;

        this.root()?.session().select([]);
        this.kind.set(kind);
        this.previewing.set(true);
        this.announce('New ' + this.item().name + '. Choose a free starting unit.');
        this.revealCandidate();
    }
    chooseRack(rack: RackId) {
        if (!RACKS.some((r) => r.id === rack)) return;

        this.destination.set(rack);
        this.previewing.set(true);
        if ((this.root()?.interaction().size.width ?? 0) < 600) this.fit(rack);

        this.revealCandidate();
    }
    chooseUnit(unit: number) {
        if (!UNITS.some((u) => u.value === unit)) return;

        this.unit.set(unit);
        this.previewing.set(true);
        this.revealCandidate();
    }
    chooseSlot(rack: RackId, unit: number) {
        this.destination.set(rack);
        this.chooseUnit(unit);
    }
    select(id: string) {
        const m = this.modules().find((n) => n.id === id);

        if (!m) return;

        this.root()?.session().select([id]);
        this.root()?.session().focus(id);
        this.destination.set(m.rack);
        this.unit.set(m.unit);
        this.kind.set(m.kind);
        this.previewing.set(false);
        this.announce(this.deviceLabel(id) + '. Choose a destination to move, or Remove.');
    }
    chooseDevice(id: string) {
        if (!id) this.newModule(this.kind());
        else {
            this.select(id);
            const selected = this.selected();

            if (selected && (this.root()?.interaction().size.width ?? 0) < 600) this.fit(selected.rack);
        }
    }
    private revealCandidate() {
        const root = this.root();

        if (!root || this.drag?.active) return;

        const delta = candidateRevealDelta(this.previewBox(), root.interaction().size);

        if (delta.x || delta.y) root.session().panBy(delta.x, delta.y);
    }
    inCandidate(unit: number) {
        return this.previewing() && unit >= this.unit() && unit < this.unit() + this.item().units;
    }
    unitKey(event: KeyboardEvent, unit: number) {
        const change = ({ ArrowLeft: 1, ArrowUp: 1, ArrowRight: -1, ArrowDown: -1 } as Record<string, number>)[event.key];
        const next = event.key === 'Home' ? 16 : event.key === 'End' ? 1 : change ? Math.max(1, Math.min(16, unit + change)) : null;

        if (next === null) return;

        event.preventDefault();
        event.stopPropagation();
        this.chooseUnit(next);
        (event.currentTarget as HTMLElement).parentElement?.querySelector<HTMLButtonElement>('[data-unit="' + next + '"]')?.focus();
    }
    sourceClick(event: MouseEvent, kind: ModuleKind, id?: string) {
        if ('pointerId' in event && event.pointerId === this.ignoredClickPointer) {
            this.ignoredClickPointer = null;

            return;
        }

        this.ignoredClickPointer = null;
        if (id) this.select(id);
        else this.newModule(kind);
    }
    beginDrag(event: PointerEvent, kind: ModuleKind, id?: string) {
        event.stopPropagation();
        if (!event.isPrimary || event.button !== 0 || this.drag) return;

        this.ignoredClickPointer = null;
        const source = event.currentTarget as HTMLElement;

        this.drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY, kind, id, source, active: false };
        source.setPointerCapture(event.pointerId);
    }
    private pointerSlot(event: PointerEvent) {
        const host = this.rackViewport()?.nativeElement,
            session = this.root()?.session();

        if (!host || !session) return null;

        const box = host.getBoundingClientRect();

        if (event.clientX < box.left || event.clientX >= box.right || event.clientY < box.top || event.clientY >= box.bottom) return null;

        return slotAtWorld(session.screenToWorld({ x: ((event.clientX - box.left) * host.offsetWidth) / box.width - host.clientLeft, y: ((event.clientY - box.top) * host.offsetHeight) / box.height - host.clientTop }));
    }
    moveDrag(event: PointerEvent) {
        const drag = this.drag;

        if (!drag || drag.pointer !== event.pointerId) return;

        event.stopPropagation();

        if (!drag.active) {
            if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 5) return;

            drag.active = true;
            if (drag.id) this.select(drag.id);
            else this.newModule(drag.kind);

            this.dragging.set(true);
        }

        event.preventDefault();
        const slot = this.pointerSlot(event);

        this.dragInside.set(!!slot);
        this.previewing.set(true);

        if (slot) {
            this.destination.set(slot.rack);
            this.unit.set(slot.unit);
        }
    }
    endDrag(event: PointerEvent) {
        const drag = this.drag;

        if (!drag || drag.pointer !== event.pointerId) return;

        event.stopPropagation();

        if (drag.active) {
            this.moveDrag(event);
            this.ignoredClickPointer = event.pointerId;

            if (this.dragInside()) this.place();
            else {
                this.previewing.set(false);
                this.announce('Drop cancelled outside the rack. Mounted devices are unchanged.');
            }
        }

        this.clearDrag();
        if (drag.active && this.previewing()) this.revealCandidate();
    }
    cancelDrag(event: PointerEvent) {
        if (this.drag?.pointer === event.pointerId) {
            const active = this.drag.active;

            this.clearDrag();

            if (active) {
                this.previewing.set(false);
                this.announce('Drag cancelled. Mounted devices are unchanged.');
            }
        }
    }
    escapeDrag(event: Event) {
        if (!this.drag?.active) return;

        event.preventDefault();
        this.ignoredClickPointer = this.drag.pointer;
        this.clearDrag();
        this.previewing.set(false);
        this.announce('Drag cancelled. Mounted devices are unchanged.');
    }
    private clearDrag() {
        const drag = this.drag;

        this.drag = null;
        this.dragging.set(false);
        this.dragInside.set(false);
        if (drag?.source.hasPointerCapture(drag.pointer)) drag.source.releasePointerCapture(drag.pointer);
    }
    place() {
        const selected = this.selected(),
            id = selected?.id ?? 'M' + String(this.sequence).padStart(2, '0');
        const plan = placement(this.model(), id, this.item().kind, this.destination(), this.unit(), !!selected);

        if (plan.ok === false) {
            this.previewing.set(true);
            this.announce(plan.message, true);
            this.revealCandidate();

            return;
        }

        const result = this.store.transact({ id: 'rack-edit-' + ++this.transaction, origin: { kind: 'user' }, commands: plan.commands });

        if (result.status === 'committed') {
            if (!selected) this.sequence++;

            this.previewing.set(false);
            this.root()?.session().select([id]);
            this.root()?.session().focus(id);
            this.announce((selected ? 'Moved ' : 'Placed ') + this.deviceLabel(id) + '.' + (this.summary(this.destination()).watts > this.capacity() ? ' Above sample power budget; the selected slot fits.' : ''));
        } else this.announce(result.status === 'noop' ? 'Device is already in this slot. Nothing changed.' : 'Could not place the device. Its slot is unchanged. Choose another slot and try again.', result.status !== 'noop');
    }
    private focusAction(event: Event) {
        const trigger = event.currentTarget as HTMLButtonElement | null;

        if (trigger?.ownerDocument.activeElement === trigger) this.placeAction()?.nativeElement.focus();
    }
    cancel(event: Event) {
        this.focusAction(event);
        this.previewing.set(false);
        this.announce('Candidate dismissed. Mounted devices are unchanged.');
    }
    remove(event: Event) {
        const selected = this.selected();

        if (!selected) return;

        this.focusAction(event);
        const result = this.store.transact({ id: 'rack-edit-' + ++this.transaction, origin: { kind: 'user' }, commands: [{ kind: 'remove', collection: 'nodes', id: selected.id }] });

        if (result.status === 'committed') {
            this.root()?.session().select([]);
            this.previewing.set(false);
            this.announce('Removed ' + selected.id + '. Its units and rated draw were released.');
        }
    }
    history(direction: 'undo' | 'redo', event: Event) {
        const result = this.store[direction]('rack-history-' + ++this.transaction);

        if (direction === 'undo' ? !this.store.canUndo : !this.store.canRedo) this.focusAction(event);

        this.previewing.set(false);
        this.root()?.session().select([]);
        this.announce(
            result.status === 'committed'
                ? (direction === 'undo' ? 'Last rack change undone.' : 'Last rack change redone.') + ' Placements and totals restored.'
                : result.status === 'noop'
                  ? 'No rack change to ' + direction + '.'
                  : 'Could not ' + direction + ' the last rack change. Racks are unchanged.'
        );
    }
    reset() {
        this.clearDrag();
        const result = this.store.transact({ id: 'rack-reset-' + ++this.transaction, origin: { kind: 'user' }, commands: [{ kind: 'replace-model', model: rackDocument() }] });

        if (result.status === 'committed' || result.status === 'noop') {
            this.root()?.session().select([]);
            this.previewing.set(false);
            this.kind.set('compute');
            this.destination.set('a');
            this.unit.set(8);
            this.capacity.set(1200);
            this.fit((this.root()?.interaction().size.width ?? 0) < 600 ? 'a' : 'both');
            this.announce('Initial five devices restored. Rack controls reset to their defaults.');
        }
    }
}
