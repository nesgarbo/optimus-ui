import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramExampleExport } from '@/doc/diagram/shared/diagram-example-export';
import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, signal, untracked, viewChild, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiagramCommandButton, DiagramModule, DiagramRoot, createDiagramStore, createDiagramSymbolRegistry } from '@openng/optimus-ui/diagram';
import type { DiagramConnectionCommand, DiagramEditCommand } from '@openng/optimus-ui/types/diagram';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectModule } from '@openng/optimus-ui/select';
import { CheckboxModule } from '@openng/optimus-ui/checkbox';
import { FURNITURE, type FurnitureKind } from '@/doc/diagram/workspace-planner/symbols';
import { capacity, EQUIPMENT_LOCKS, furniture, STUDIO_DOOR_PATH, STUDIO_WALL_PATH, studioDocument, studioPolicy, zoneAt, ZONES } from '@/doc/diagram/workspace-planner/studio';
import { plannerStyles } from '@/doc/diagram/workspace-planner/styles';

@Component({
    selector: 'diagram-workspace-planner-make-room-for-the-next-project-doc',
    imports: [AppCode, AppDocSectionText, DiagramExampleExport, DiagramModule, DiagramCommandButton, ButtonDirective, InputText, FormsModule, SelectModule, CheckboxModule],
    template: `
        <app-docsectiontext>
            <p>
                Workspace Planner is a fictional creative studio with 21 furniture and equipment items. Editing desks, a recording booth, meeting tables and a lounge share one authored floor plan. Add a desk, move it into place and watch the sample
                seat total change. The walls stay fixed and the furniture stays free to move between zones.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <section class="workspace-planner">
                @for (current of instances(); track current.generation) {
                    <p-diagram-root
                        #diagram="pDiagramRoot"
                        [store]="current.store"
                        pageId="studio"
                        [symbols]="symbols"
                        [editingOptions]="policy()"
                        [aidOptions]="{ snap: snapping(), gridSize: 10, geometry: true, grid: false }"
                        [navigationOptions]="{ fitMaxZoom: 1 }"
                        [showDefaultDiagnostics]="false"
                        (commit)="committed()"
                    >
                        <diagram-example-export filename="workspace-planner" />
                        <header class="planner-header">
                            <div>
                                <h3>Northlight studio</h3>
                                <p>Make room for the next creative project.</p>
                            </div>
                            <div class="planner-palette" role="group" aria-label="Add furniture">
                                <button pButton type="button" (click)="insert('desk')" [disabled]="!canInsert('desk')"><i class="pi pi-plus diagram-demo-icon" aria-hidden="true"></i> Add desk</button>
                                <button pButton type="button" severity="secondary" [outlined]="true" (click)="insert('table')" [disabled]="!canInsert('table')">Table</button>
                                <button pButton type="button" severity="secondary" [outlined]="true" (click)="insert('cart')" [disabled]="!canInsert('cart')">Cart</button>
                                <button pButton type="button" severity="secondary" [text]="true" (click)="restart()" aria-label="Restart studio" title="Restore the original studio">
                                    <i class="pi pi-refresh diagram-demo-icon" aria-hidden="true"></i>
                                </button>
                            </div>
                        </header>
                        <div class="planner-options">
                            <div class="planner-object-choice">
                                <label for="workspace-furniture">Select object</label>
                                <p-select
                                    inputId="workspace-furniture"
                                    ariaLabel="Select furniture"
                                    [options]="objectOptions()"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="selected()?.id ?? null"
                                    (ngModelChange)="choose($event)"
                                    [disabled]="!furnitureVisible()"
                                    placeholder="Choose furniture"
                                    appendTo="body"
                                />
                            </div>
                            <div class="planner-display" role="group" aria-label="Plan display and editing policy">
                                <div class="planner-toggle"><p-checkbox inputId="workspace-zones" [binary]="true" [ngModel]="zoneLabels()" (ngModelChange)="zoneLabels.set($event)" /><label for="workspace-zones">Zones</label></div>
                                <div class="planner-toggle"><p-checkbox inputId="workspace-snap" [binary]="true" [ngModel]="snapping()" (ngModelChange)="snapping.set($event)" /><label for="workspace-snap">Snap</label></div>
                                <div class="planner-toggle"><p-checkbox inputId="workspace-lock" [binary]="true" [ngModel]="lockEquipment()" (ngModelChange)="toggleLocks($event)" /><label for="workspace-lock">Lock equipment</label></div>
                                <div class="planner-toggle"><p-checkbox inputId="workspace-read-only" [binary]="true" [ngModel]="readOnly()" (ngModelChange)="toggleReadOnly($event)" /><label for="workspace-read-only">Read-only</label></div>
                            </div>
                            <button pButton type="button" severity="secondary" [text]="true" (click)="toggleFurniture()" [disabled]="readOnly()">
                                @if (furnitureVisible()) {
                                    <i class="pi pi-eye-slash diagram-demo-icon" aria-hidden="true"></i>
                                } @else {
                                    <i class="pi pi-eye diagram-demo-icon" aria-hidden="true"></i>
                                }
                                {{ furnitureVisible() ? 'Hide furniture' : 'Show furniture' }}
                            </button>
                        </div>
                        <div class="planner-feedback">
                            <span role="status" aria-live="polite"
                                >{{ feedback() }} <strong>{{ seats().total }} sample seats.</strong></span
                            ><button #inspectorToggle pButton type="button" severity="secondary" [text]="true" [attr.aria-expanded]="inspectorOpen()" aria-controls="studio-inspector" (click)="toggleInspector()">
                                <i class="pi pi-sliders-h diagram-demo-icon" aria-hidden="true"></i> {{ inspectorOpen() ? 'Close inspector' : 'Object inspector' }}
                            </button>
                        </div>
                        <div class="planner-workbench" [class.planner-inspecting]="inspectorOpen()">
                            <div class="planner-canvas">
                                <p-diagram-viewport label="Northlight studio floor plan" [autoFit]="true" [virtualization]="{ overviewZoom: 0 }">
                                    @for (label of objectLabels(); track label.id) {
                                        <span class="planner-object-label" [class.planner-label-selected]="selectedIds().includes(label.id)" [style.left.px]="label.x" [style.top.px]="label.y" [style.transform]="labelTransform()" aria-hidden="true">
                                            @if (lockEquipment() && equipmentLocks.has(label.id)) {
                                                <i class="pi pi-lock diagram-demo-icon" aria-hidden="true"></i>
                                            }
                                            {{ label.title }}</span
                                        >
                                    }
                                </p-diagram-viewport>
                                <div class="planner-tools" role="group" aria-label="Canvas and selection tools">
                                    <button
                                        pButton
                                        type="button"
                                        severity="secondary"
                                        [text]="true"
                                        [attr.aria-pressed]="diagram.interaction().activeTool === 'select'"
                                        pDiagramCommand="select"
                                        aria-label="Select furniture tool"
                                        title="Select and transform furniture"
                                    >
                                        <i class="pi pi-arrow-up-left diagram-demo-icon" aria-hidden="true"></i>
                                    </button>
                                    <button pButton type="button" severity="secondary" [text]="true" [attr.aria-pressed]="diagram.interaction().activeTool === 'pan'" pDiagramCommand="pan" aria-label="Pan studio" title="Pan studio">
                                        <i class="pi pi-arrows-alt diagram-demo-icon" aria-hidden="true"></i>
                                    </button>
                                    <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="zoom-out" aria-label="Zoom out" title="Zoom out"><i class="pi pi-minus diagram-demo-icon" aria-hidden="true"></i></button>
                                    <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="zoom-in" aria-label="Zoom in" title="Zoom in"><i class="pi pi-plus diagram-demo-icon" aria-hidden="true"></i></button>
                                    <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="fit" aria-label="Fit studio" title="Fit studio"><i class="pi pi-expand diagram-demo-icon" aria-hidden="true"></i></button>
                                    <span class="planner-tool-divider" aria-hidden="true"></span>
                                    <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="undo" aria-label="Undo" title="Undo"><i class="pi pi-undo diagram-demo-icon" aria-hidden="true"></i></button>
                                    <button pButton type="button" severity="secondary" [text]="true" pDiagramCommand="redo" aria-label="Redo" title="Redo"><i class="pi pi-refresh diagram-demo-icon" aria-hidden="true"></i></button>
                                    <button
                                        pButton
                                        type="button"
                                        severity="secondary"
                                        [text]="true"
                                        [disabled]="!can(rotateCommand)"
                                        (click)="edit(rotateCommand, 'Turned selection 15°.')"
                                        aria-label="Rotate selection 15 degrees"
                                        title="Rotate selection 15°"
                                    >
                                        <i class="pi pi-replay diagram-demo-icon" aria-hidden="true"></i>
                                    </button>
                                    <button pButton type="button" severity="secondary" [text]="true" [disabled]="!can(deleteCommand)" (click)="edit(deleteCommand, 'Removed selection.')" aria-label="Delete selection" title="Delete selection">
                                        <i class="pi pi-trash diagram-demo-icon" aria-hidden="true"></i>
                                    </button>
                                </div>
                            </div>
                            @if (inspectorOpen()) {
                                <aside class="planner-inspector" id="studio-inspector" aria-label="Furniture inspector" (keydown.escape)="closeInspector()">
                                    <div class="planner-inspector-heading">
                                        <h4>{{ selectionName() }}</h4>
                                        <button pButton type="button" severity="secondary" [text]="true" aria-label="Close object inspector" (click)="closeInspector()"><i class="pi pi-times diagram-demo-icon" aria-hidden="true"></i></button>
                                    </div>
                                    <p class="planner-policy">{{ availabilityText() }}</p>
                                    <form (submit)="$event.preventDefault(); applyPosition()">
                                        <div class="planner-field-row">
                                            <label>X · cm<input #firstField pInputText type="number" aria-label="X position in centimeters" [value]="draftX()" (input)="draftX.set(value($event))" [disabled]="!singleMovable()" /></label
                                            ><label>Y · cm<input pInputText type="number" aria-label="Y position in centimeters" [value]="draftY()" (input)="draftY.set(value($event))" [disabled]="!singleMovable()" /></label>
                                        </div>
                                        <button pButton type="submit" severity="secondary" [outlined]="true" [disabled]="!singleMovable()">Apply position</button>
                                    </form>
                                    <div class="planner-nudge" role="group" aria-label="Move selection 10 centimeters">
                                        <span>Move 10 cm</span
                                        ><button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!can(moveCommand)" (click)="nudge(-10, 0)" aria-label="Move left 10 centimeters">
                                            <i class="pi pi-arrow-left diagram-demo-icon" aria-hidden="true"></i></button
                                        ><button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!can(moveCommand)" (click)="nudge(0, -10)" aria-label="Move up 10 centimeters">
                                            <i class="pi pi-arrow-up diagram-demo-icon" aria-hidden="true"></i></button
                                        ><button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!can(moveCommand)" (click)="nudge(0, 10)" aria-label="Move down 10 centimeters">
                                            <i class="pi pi-arrow-down diagram-demo-icon" aria-hidden="true"></i></button
                                        ><button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!can(moveCommand)" (click)="nudge(10, 0)" aria-label="Move right 10 centimeters">
                                            <i class="pi pi-arrow-right diagram-demo-icon" aria-hidden="true"></i>
                                        </button>
                                    </div>
                                    <form (submit)="$event.preventDefault(); applyAngle()">
                                        <label class="planner-angle">Angle · °<input pInputText type="number" aria-label="Angle in degrees" [value]="draftAngle()" (input)="draftAngle.set(value($event))" [disabled]="!singleRotatable()" /></label
                                        ><button pButton type="submit" severity="secondary" [outlined]="true" [disabled]="!singleRotatable()">Apply angle</button>
                                    </form>
                                    <form (submit)="$event.preventDefault(); applySize()">
                                        <div class="planner-field-row">
                                            <label>Width · cm<input pInputText type="number" aria-label="Width in centimeters" [value]="draftWidth()" (input)="draftWidth.set(value($event))" [disabled]="!singleResizable()" /></label
                                            ><label>Depth · cm<input pInputText type="number" aria-label="Depth in centimeters" [value]="draftHeight()" (input)="draftHeight.set(value($event))" [disabled]="!singleResizable()" /></label>
                                        </div>
                                        <button pButton type="submit" severity="secondary" [outlined]="true" [disabled]="!singleResizable()">Apply table size</button>
                                        <p>Only meeting tables resize. Seat counts stay fixed.</p>
                                    </form>
                                    <div class="planner-arrange">
                                        <button pButton type="button" severity="secondary" [text]="true" (click)="selectDeskRow()" [disabled]="!furnitureVisible()">Select desk row</button
                                        ><button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!can(alignCommand)" (click)="edit(alignCommand, 'Aligned selection tops.')">Align tops</button>
                                    </div>
                                    <p class="planner-inspector-note">Shift-click to select more. Drag in Select mode; Escape cancels a gesture. Walls stay fixed.</p>
                                </aside>
                            }
                        </div>
                        <svg *pDiagramNodeDef="'studio-floor'" class="planner-floor" viewBox="0 0 1040 700" aria-hidden="true">
                            <rect class="planner-floor-ground" x="10" y="10" width="1020" height="680" rx="12" />
                            @for (zone of zones; track zone.name) {
                                <rect class="planner-zone" [attr.x]="zone.bounds.x" [attr.y]="zone.bounds.y" [attr.width]="zone.bounds.width" [attr.height]="zone.bounds.height" rx="8" />
                                @if (zoneLabels()) {
                                    <text class="planner-zone-name" [attr.x]="zone.bounds.x + 16" [attr.y]="zone.bounds.y + 28">{{ zone.name }}</text>
                                }
                            }
                            <path class="planner-walls" [attr.d]="wallPath" />
                            <path class="planner-door" [attr.d]="doorPath" />
                            <path class="planner-window" d="M55 10H250M345 10H535M750 10H960M1030 80V255" />
                            <text class="planner-scale" x="435" y="431">10.4 × 7 m · sample plan</text>
                        </svg>
                        <footer class="planner-summary">
                            <div>
                                <strong>{{ selectionName() }}</strong
                                ><span>{{ selectionZone() }} · {{ availabilityText() }}</span>
                            </div>
                            <p>
                                {{ seats().total }} sample seats = {{ seats().work }} workstation + {{ seats().meeting }} meeting + {{ seats().lounge }} lounge<br /><span
                                    >{{ seats().items }} furniture/equipment items · hidden and locked items included</span
                                >
                            </p>
                        </footer>
                    </p-diagram-root>
                }
            </section>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p><b>1.</b> Choose <b>Add desk</b>. The new desk is selected and the capacity rises by one.</p>
            <p><b>2.</b> Drag its body in <b>Select</b> mode. Drag a corner rotation handle to turn it, holding Shift for 15 degree snapping; the floating rotation button also turns it by 15 degrees.</p>
            <p><b>3.</b> Choose <b>Meeting 6</b> in <b>Select object</b>. Drag a resize corner, or open <b>Object inspector</b> and apply a width and a depth. Tables resize while desks and equipment keep their authored size.</p>
            <p><b>4.</b> Shift-click two or more objects. In the inspector, <b>Select desk row</b> chooses the first three desks and <b>Align tops</b> aligns the selection in one operation.</p>
            <p><b>5.</b> Delete selected furniture, then use <b>Undo</b> and <b>Redo</b>; the capacity follows insertion, deletion and history. <b>Restart studio</b> restores the plan, the history and the display choices.</p>
            <p>
                The named object selector, the insertion buttons, the exact position, angle and size fields and the 10 cm move buttons are keyboard alternatives to dragging. The rotation and resize handles take focus, and Enter or Space turns by 15
                degrees or grows an allowed selection by 10%. Escape cancels an unfinished gesture, an accepted release adds one Undo step, and previews save no intermediate positions.
            </p>
        </app-docsectiontext>
    `,
    styles: [
        `
            .workspace-planner .diagram-demo-icon {
                width: 1em;
                height: 1em;
                flex-shrink: 0;
                display: inline-block;
                vertical-align: middle;
            }
        `,
        plannerStyles
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class WorkspacePlannerMakeRoomForTheNextProjectDoc {
    readonly symbols = createDiagramSymbolRegistry();
    readonly zones = ZONES;
    readonly wallPath = STUDIO_WALL_PATH;
    readonly doorPath = STUDIO_DOOR_PATH;
    readonly equipmentLocks = EQUIPMENT_LOCKS;
    readonly store = signal(this.createStore());
    readonly generation = signal(0);
    readonly instances = computed(() => [{ store: this.store(), generation: this.generation() }]);
    readonly model = signal(this.store().getSnapshot());
    readonly root = viewChild(DiagramRoot);
    readonly inspectorToggle = viewChild<ElementRef<HTMLButtonElement>>('inspectorToggle');
    readonly firstField = viewChild<ElementRef<HTMLInputElement>>('firstField');
    readonly inspectorOpen = signal(false);
    readonly zoneLabels = signal(true);
    readonly snapping = signal(true);
    readonly lockEquipment = signal(false);
    readonly readOnly = signal(false);
    readonly feedback = signal('Add a desk, then drag it or open its inspector.');
    readonly policy = computed(() => ({ readOnly: this.readOnly(), constraints: studioPolicy(this.model(), this.lockEquipment()) }));
    readonly items = computed(() => this.model().nodes.filter((node) => node.layerId === 'furniture'));
    readonly objectOptions = computed(() => this.items().map((node) => ({ label: String(node.data?.['title'] ?? node.id), value: node.id })));
    readonly seats = computed(() => capacity(this.model()));
    readonly furnitureVisible = computed(() => this.model().layers.find((layer) => layer.id === 'furniture')?.visible !== false);
    readonly selectedIds = computed(() => this.root()?.interaction().selectedIds ?? []);
    readonly selected = computed(() => (this.selectedIds().length === 1 ? this.model().nodes.find((node) => node.id === this.selectedIds()[0]) : undefined));
    readonly selectionName = computed(() => (this.selectedIds().length > 1 ? this.selectedIds().length + ' selected objects' : String(this.selected()?.data?.['title'] ?? 'No object selected')));
    readonly selectionZone = computed(() => {
        const node = this.root()
            ?.scene()
            ?.nodes.find((node) => node.id === this.selected()?.id);

        return node ? zoneAt(node.worldBounds) : 'Choose furniture to inspect';
    });
    readonly objectLabels = computed(() => {
        const titles = new Map(this.items().map((item) => [item.id, String(item.data?.['title'] ?? item.id)]));
        const zoom = this.root()?.interaction().viewport.zoom ?? 1;

        return (
            this.root()
                ?.scene()
                ?.nodes.filter((node) => !node.hidden && titles.has(node.id) && (zoom >= 0.45 || this.selectedIds().includes(node.id)))
                .map((node) => ({ id: node.id, title: titles.get(node.id)!, x: node.worldBounds.x + node.worldBounds.width / 2, y: node.worldBounds.y + node.worldBounds.height + 6 / zoom })) ?? []
        );
    });
    readonly labelTransform = computed(() => 'translateX(-50%) scale(' + 1 / (this.root()?.interaction().viewport.zoom ?? 1) + ')');
    readonly moveCommand = { kind: 'move', delta: { x: 10, y: 0 } } satisfies DiagramEditCommand;
    readonly rotateCommand = { kind: 'rotate', degrees: 15 } satisfies DiagramEditCommand;
    readonly resizeCommand = { kind: 'resize', scaleX: 1, scaleY: 1, anchor: 'center' } satisfies DiagramEditCommand;
    readonly alignCommand = { kind: 'align', axis: 'y', edge: 'start' } satisfies DiagramEditCommand;
    readonly deleteCommand = { kind: 'delete' } satisfies DiagramEditCommand;
    readonly singleMovable = computed(() => !!this.selected() && this.can(this.moveCommand));
    readonly singleRotatable = computed(() => !!this.selected() && this.can(this.rotateCommand));
    readonly singleResizable = computed(() => !!this.selected() && this.can(this.resizeCommand));
    readonly draftX = signal('');
    readonly draftY = signal('');
    readonly draftAngle = signal('');
    readonly draftWidth = signal('');
    readonly draftHeight = signal('');
    private sequence = 0;
    private focusInspector = false;

    private createStore() {
        const result = createDiagramStore(studioDocument());

        if (result.ok === false) throw new Error('Invalid Workspace Planner fixture.');

        return result.value;
    }
    committed(): void {
        this.model.set(this.store().getSnapshot());
        this.feedback.set('Studio updated. Undo restores the previous edit.');
    }
    can(command: DiagramEditCommand): boolean {
        this.policy();
        this.model();
        this.selectedIds();
        const root = this.root();

        root?.interaction();

        return root?.session().availability(command).available ?? false;
    }
    availabilityText(): string {
        this.policy();
        this.model();
        this.selectedIds();
        const root = this.root();

        root?.interaction();
        if (this.readOnly()) return 'Read-only · viewing and selection available';

        if (!this.furnitureVisible()) return 'Furniture hidden · show it to edit';

        if (!this.selectedIds().length) return 'Select an object to move or rotate';

        const allowed = root?.session().availability(this.moveCommand);

        return allowed?.available ? 'Movable · turn with the corner handle' : 'Locked · ' + (allowed?.diagnostics[0]?.message ?? 'fixed architecture');
    }
    private insertion(kind: FurnitureKind, id: string): DiagramConnectionCommand {
        const offset = (this.sequence % 4) * 20;
        const node = furniture(kind, id, kind === 'desk' ? 'New desk' : kind === 'table' ? 'New table' : 'New cart', 435 + offset, 365 + offset);

        return { kind: 'composite', operation: 'paste', nodes: [node], connectors: [], selectedIds: [node.id] };
    }
    canInsert(kind: FurnitureKind): boolean {
        this.policy();
        this.model();
        const root = this.root();

        root?.interaction();

        return root?.session().connections.availability(this.insertion(kind, 'next-studio-item')).available ?? false;
    }
    insert(kind: FurnitureKind): void {
        const root = this.root();

        if (!root) return;

        const id = 'added-' + ++this.sequence;
        const result = root.session().connections.execute(this.insertion(kind, id));

        this.model.set(this.store().getSnapshot());
        this.feedback.set(
            result.diagnostics[0]?.message ?? (result.status === 'committed' ? 'Added ' + (kind === 'desk' ? 'a desk' : kind === 'table' ? 'a table' : 'an equipment cart') + '. Move it into place.' : 'Insertion ' + result.status + '.')
        );
        if (result.status === 'committed') this.reveal(id);
    }
    private reveal(id: string): void {
        const root = this.root();

        if (!root) return;

        if (root.interaction().size.width < 500 && root.interaction().viewport.zoom < 0.85) root.session().zoomAt(0.95);

        root.session().reveal(id);
    }
    choose(id: string | null): void {
        const root = this.root();

        if (!root || !this.furnitureVisible()) return;

        root.session().select(id ? [id] : []);

        if (id) {
            root.session().focus(id);
            this.reveal(id);
        }
    }
    edit(command: DiagramEditCommand, message: string): void {
        const result = this.root()?.session().edit(command);

        if (result) this.feedback.set(result.diagnostics[0]?.message ?? (result.status === 'committed' ? message : 'No furniture changed.'));
    }
    nudge(x: number, y: number): void {
        this.edit({ kind: 'move', delta: { x, y } }, 'Moved selection 10 cm.');
    }
    value(event: Event): string {
        return (event.target as HTMLInputElement).value;
    }
    private numbers(values: string[]): number[] | null {
        if (values.some((value) => !value.trim() || !Number.isFinite(Number(value)))) {
            this.feedback.set('Enter a finite number in each field, then apply again.');

            return null;
        }

        return values.map(Number);
    }
    applyPosition(): void {
        const values = this.numbers([this.draftX(), this.draftY()]),
            node = this.selected();

        if (values && node) this.edit({ kind: 'move', delta: { x: values[0] - node.bounds.x, y: values[1] - node.bounds.y } }, 'Applied position.');
    }
    applyAngle(): void {
        const values = this.numbers([this.draftAngle()]),
            node = this.selected();

        if (values && node) this.edit({ kind: 'rotate', degrees: values[0] - node.rotation }, 'Applied angle.');
    }
    applySize(): void {
        const values = this.numbers([this.draftWidth(), this.draftHeight()]),
            node = this.selected();

        if (!values || !node) return;

        if (values.some((value) => value <= 0)) {
            this.feedback.set('Table dimensions must be positive. Enter a width and depth, then apply again.');

            return;
        }

        this.edit({ kind: 'resize', scaleX: values[0] / node.bounds.width, scaleY: values[1] / node.bounds.height, anchor: 'center' }, 'Resized the table; its authored seat count is unchanged.');
    }
    selectDeskRow(): void {
        const ids = ['desk-01', 'desk-02', 'desk-03'].filter((id) => this.items().some((node) => node.id === id));

        this.root()?.session().select(ids);
        this.feedback.set('Desk row selected. Align tops or move the group.');
    }
    toggleFurniture(): void {
        const result = this.root()
            ?.session()
            .structure.execute({ kind: 'layer-update', id: 'furniture', changes: { visible: !this.furnitureVisible() } });

        if (result) this.feedback.set(result.diagnostics[0]?.message ?? (this.furnitureVisible() ? 'Furniture shown.' : 'Furniture hidden; capacity still counts saved seats.'));
    }
    toggleLocks(locked: boolean): void {
        this.lockEquipment.set(locked);
        this.feedback.set(this.lockEquipment() ? 'Console, camera and two racks are selectable but locked.' : 'Equipment movement is available again.');
    }
    toggleReadOnly(readOnly: boolean): void {
        this.readOnly.set(readOnly);
        this.feedback.set(this.readOnly() ? 'Read-only: inspect, select and navigate the studio.' : 'Editing is available again.');
    }
    toggleInspector(): void {
        if (this.inspectorOpen()) this.closeInspector();
        else {
            this.focusInspector = true;
            this.inspectorOpen.set(true);
        }
    }
    closeInspector(): void {
        this.inspectorOpen.set(false);
        this.inspectorToggle()?.nativeElement.focus({ preventScroll: true });
    }
    restart(): void {
        const previous = this.store(),
            next = this.createStore();

        this.generation.update((value) => value + 1);
        this.store.set(next);
        this.model.set(next.getSnapshot());
        previous.dispose();
        this.zoneLabels.set(true);
        this.snapping.set(true);
        this.lockEquipment.set(false);
        this.readOnly.set(false);
        this.inspectorOpen.set(false);
        this.focusInspector = false;
        this.sequence = 0;
        this.feedback.set('Original studio, history and display choices restored.');
    }
    constructor() {
        Object.values(FURNITURE).forEach((definition) => this.symbols.register(definition));
        let initialized: DiagramRoot | undefined,
            framed: DiagramRoot | undefined,
            selectedKey = '';

        afterRenderEffect(() => {
            const root = this.root();

            if (!root) return;

            if (initialized !== root) {
                initialized = root;
                untracked(() => root.session().select(['desk-01']));
            }

            const size = root.interaction().size;

            if (framed !== root && size.width > 0 && size.height > 0) {
                framed = root;
                if (size.width < 500)
                    untracked(() => {
                        root.session().zoomAt(0.95);
                        root.session().reveal('desk-01');
                    });
            }

            const node = this.selected(),
                key = node ? JSON.stringify([node.id, node.bounds, node.rotation]) : '';

            if (selectedKey !== key) {
                selectedKey = key;
                untracked(() => {
                    this.draftX.set(node ? String(Math.round(node.bounds.x * 10) / 10) : '');
                    this.draftY.set(node ? String(Math.round(node.bounds.y * 10) / 10) : '');
                    this.draftAngle.set(node ? String(Math.round(node.rotation * 10) / 10) : '');
                    this.draftWidth.set(node ? String(Math.round(node.bounds.width * 10) / 10) : '');
                    this.draftHeight.set(node ? String(Math.round(node.bounds.height * 10) / 10) : '');
                });
            }

            const field = this.firstField();

            if (field && this.focusInspector) {
                this.focusInspector = false;
                untracked(() => {
                    if (!field.nativeElement.disabled) field.nativeElement.focus({ preventScroll: true });
                    else this.inspectorToggle()?.nativeElement.focus({ preventScroll: true });
                });
            }
        });
        inject(DestroyRef).onDestroy(() => {
            this.symbols.dispose();
            this.store().dispose();
        });
    }
}
