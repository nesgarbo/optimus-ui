import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, contentChild, DestroyRef, Directive, effect, ElementRef, inject, input, signal, TemplateRef, untracked, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Message } from '@openng/optimus-ui/message';
import { Select } from '@openng/optimus-ui/select';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import type {
    DiagramPaletteCategoryChoice,
    DiagramPaletteCategoryOption,
    DiagramPaletteCollection,
    DiagramPaletteController,
    DiagramPaletteFeedback,
    DiagramPaletteItem,
    DiagramPalettePagination,
    DiagramPalettePlacementState,
    DiagramPaletteRow,
    DiagramPaletteSnapshot,
    DiagramPaletteTarget as DiagramPaletteDestination,
    DiagramPoint,
    DiagramReadonly,
    DiagramSymbolRegistry
} from '@openng/optimus-ui/types/diagram';
import { DIAGRAM_CONTEXT } from '../context';
import { transactThroughApproval } from '../core/notation-approval';
import { createDiagramPaletteModel, prepareDiagramPaletteItem } from '../core/palette';
import { diagramSymbolPlacements } from '../core/symbols-scene';
import { DiagramContextPart, DiagramUIPart } from './ui-base';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DiagramThumbnail, type DiagramThumbnailSource } from './ui-thumbnail';

// Target

/**
 * Turns a viewport into the destination of a palette: where a click inserts (the visible center) and where a drag can be dropped.
 * Place it on the viewport of the same root: `<p-diagram-viewport pDiagramPaletteTarget #target="pDiagramPaletteTarget" [layerId]="layer()">`.
 * It reads the root's session and the bounding rectangle of its element, so pan, zoom and a CSS scale of the viewport are accounted for.
 * @group Directives
 */
@Directive({
    selector: '[pDiagramPaletteTarget]',
    exportAs: 'pDiagramPaletteTarget',
    standalone: true
})
export class DiagramPaletteTarget {
    private readonly diagram = inject(DIAGRAM_CONTEXT);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

    /**
     * The layer insertions go to. Without a usable one, the first visible unlocked layer of the page.
     * @group Props
     */
    readonly layerId = input<string>('');
    /**
     * A container node the insertions go into.
     * @group Props
     */
    readonly parentId = input<string | undefined>(undefined);

    /** The destination of an insertion, read at each insertion. */
    destination(): DiagramPaletteDestination {
        const pageId = this.diagram.interaction().pageId;
        const layers = this.diagram.model().layers.filter((layer) => layer.pageId === pageId);
        const wanted = this.layerId();
        const layer = layers.find((candidate) => candidate.id === wanted) ?? layers.find((candidate) => candidate.visible !== false && !candidate.locked) ?? layers[0];
        const parentId = this.parentId();

        return { pageId, layerId: layer?.id ?? wanted, ...(parentId ? { parentId } : {}) };
    }

    /** The world point at the center of the visible viewport. */
    center(): DiagramPoint {
        const { width, height } = this.diagram.interaction().size;

        return this.diagram.session().screenToWorld({ x: width / 2, y: height / 2 });
    }

    /** Whether a client point is over the viewport. */
    contains(clientX: number, clientY: number): boolean {
        const rect = this.host.nativeElement.getBoundingClientRect();

        return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
    }

    /** The world point under a client point, or null when it is outside. */
    worldAt(clientX: number, clientY: number): DiagramPoint | null {
        if (!this.contains(clientX, clientY)) return null;

        const element = this.host.nativeElement;
        const rect = element.getBoundingClientRect();
        // A CSS transform scales the rectangle but not the layout size.
        const scaleX = element.offsetWidth ? rect.width / element.offsetWidth : 1;
        const scaleY = element.offsetHeight ? rect.height / element.offsetHeight : 1;

        return this.diagram.session().screenToWorld({ x: (clientX - rect.left) / (scaleX || 1), y: (clientY - rect.top) / (scaleY || 1) });
    }
}

// Templates

export interface DiagramPaletteItemProps {
    item: DiagramReadonly<DiagramPaletteItem>;
    scene: DiagramReadonly<DiagramPaletteRow['scene']>;
    disabled: boolean;
    reason: string;
    insert: () => void;
}

export interface DiagramPaletteEmptyContext {
    query: string;
    total: number;
}

/** Replaces the content of a palette item: `<ng-template pDiagramPaletteItemDef let-item="item" let-scene="scene" let-disabled="disabled" let-reason="reason" let-insert="insert">`. */
@Directive({ selector: 'ng-template[pDiagramPaletteItemDef]', standalone: true })
export class DiagramPaletteItemDef {
    readonly template = inject<TemplateRef<DiagramPaletteItemProps & { $implicit: DiagramPaletteItemProps; context: DiagramPaletteItemProps }>>(TemplateRef);
}

/** Replaces the empty state of the palette (`query` and `total` in its context). */
@Directive({ selector: 'ng-template[pDiagramPaletteEmptyDef]', standalone: true })
export class DiagramPaletteEmptyDef {
    readonly template = inject<TemplateRef<DiagramPaletteEmptyContext>>(TemplateRef);
}

/** Replaces the status line of the palette (`feedback` in its context). */
@Directive({ selector: 'ng-template[pDiagramPaletteStatusDef]', standalone: true })
export class DiagramPaletteStatusDef {
    readonly template = inject<TemplateRef<{ $implicit: DiagramPaletteFeedback; feedback: DiagramPaletteFeedback }>>(TemplateRef);
}

export interface DiagramPaletteRowView {
    item: DiagramReadonly<DiagramPaletteItem>;
    disabled: boolean;
    reason: string;
    scene: DiagramReadonly<DiagramPaletteRow['scene']>;
    thumbnail: DiagramThumbnailSource | null;
    insert: () => void;
    $implicit: DiagramPaletteItemProps;
    context: DiagramPaletteItemProps;
}

export interface DiagramPaletteGhost {
    x: number;
    y: number;
    /** Over the destination: the drop would insert. */
    inside: boolean;
    thumbnail: DiagramThumbnailSource | null;
}

const IDLE_SNAPSHOT: Pick<DiagramPaletteSnapshot, 'query' | 'category' | 'offset' | 'categories' | 'categoryChoices' | 'rows' | 'groups' | 'placement' | 'feedback'> & { pagination: DiagramPalettePagination } = {
    query: '',
    category: null,
    offset: 0,
    categories: [],
    categoryChoices: [],
    rows: [],
    groups: [],
    placement: { status: 'idle', reason: '' },
    feedback: { reasons: [], resultReason: '', state: { status: 'idle', reason: '' }, total: 0, message: '' },
    pagination: { page: 1, pageCount: 1, start: 0, end: 0, total: 0, canPrevious: false, canNext: false }
};

/**
 * The state and actions of a palette: search, category, paging, expansion, placement and feedback over the core palette controller.
 * It needs a collection, a symbol registry and a `DiagramPaletteTarget` under the same root. Placement by click (visible center) and by
 * pointer drag go through the controller: one atomic insertion, one undo step.
 * @group Directives
 */
@Directive({ selector: '[pDiagramPaletteRoot]', exportAs: 'pDiagramPaletteRoot', standalone: true })
export class DiagramPaletteRoot {
    private readonly diagram = inject(DIAGRAM_CONTEXT);
    private readonly destroyRef = inject(DestroyRef);
    private readonly controller = signal<DiagramPaletteController | null>(null);
    private readonly snapshot = signal<DiagramReadonly<DiagramPaletteSnapshot> | null>(null);
    private readonly prepared = new Map<string, { item: unknown; registry: unknown; placements: DiagramThumbnailSource['placements'] }>();
    private stopDrag: (() => void) | null = null;
    private justDragged = false;

    readonly collection = input.required<DiagramPaletteCollection>();
    readonly registry = input.required<DiagramSymbolRegistry>();
    readonly target = input.required<DiagramPaletteTarget>();
    readonly label = input('Shapes');
    readonly collapsedByDefault = input(false, { transform: booleanAttribute });
    readonly itemTemplate = contentChild(DiagramPaletteItemDef);
    readonly emptyTemplate = contentChild(DiagramPaletteEmptyDef);
    readonly statusTemplate = contentChild(DiagramPaletteStatusDef);

    /** The drag preview, in client coordinates, while an item is dragged. */
    readonly ghost = signal<DiagramPaletteGhost | null>(null);

    private readonly view = computed(() => this.snapshot() ?? IDLE_SNAPSHOT);
    readonly query = computed(() => this.view().query);
    readonly category = computed(() => this.view().category);
    readonly offset = computed(() => this.view().offset);
    readonly placementState = computed<DiagramReadonly<DiagramPalettePlacementState>>(() => this.view().placement);
    readonly placement = this.placementState;
    readonly result = computed(() => ({ query: this.view().query, category: this.view().category, offset: this.view().offset, total: this.view().pagination.total }));
    readonly categories = computed<readonly DiagramPaletteCategoryOption[]>(() => this.view().categories);
    readonly categoryChoices = computed<DiagramPaletteCategoryChoice[]>(() => [...this.view().categoryChoices]);
    readonly pagination = computed<DiagramPalettePagination>(() => this.view().pagination);
    readonly feedback = computed<DiagramPaletteFeedback>(() => this.view().feedback as DiagramPaletteFeedback);
    readonly rows = computed<DiagramPaletteRowView[]>(() => this.view().rows.map((row) => this.decorate(row)));
    readonly groups = computed(() => (this.view().groups as DiagramPaletteSnapshot['groups']).map((group) => ({ name: group.name, expanded: group.expanded, rows: group.rows.map((row) => this.decorate(row)) })));
    readonly emptyContext = computed<DiagramPaletteEmptyContext>(() => ({ query: this.view().query, total: this.view().pagination.total }));

    constructor() {
        // One controller per collection, registry, target and session; it is disposed when any of them is replaced.
        effect((onCleanup) => {
            const collection = this.collection();
            const registry = this.registry();
            const target = this.target();
            const session = this.diagram.session();
            const store = this.diagram.store();
            const collapsedByDefault = this.collapsedByDefault();

            const controller = createDiagramPaletteModel({
                collection,
                registry,
                store,
                collapsedByDefault,
                target: () => target.destination(),
                center: () => target.center(),
                gridSize: session.aidOptions.snap ? session.aidOptions.gridSize : undefined,
                transact: transactThroughApproval(store, () => session),
                onInserted: (plan) => session.select(plan.selectedIds)
            });
            const stop = controller.subscribe(() => this.snapshot.set(controller.getSnapshot()));

            untracked(() => {
                this.controller.set(controller);
                this.snapshot.set(controller.getSnapshot());
            });

            onCleanup(() => {
                stop();
                controller.dispose();
                untracked(() => {
                    if (this.controller() === controller) {
                        this.controller.set(null);
                        this.snapshot.set(null);
                    }
                });
            });
        });

        // Availability follows the model: a locked layer or a removed container changes what can be inserted.
        effect(() => {
            this.diagram.model();

            untracked(() => this.controller()?.refresh());
        });

        this.destroyRef.onDestroy(() => this.stopDrag?.());
    }

    setQuery = (value: string): void => this.controller()?.setQuery(value);
    setCategory = (value: string | null): void => this.controller()?.setCategory(value || null);
    isExpanded = (name: string): boolean => this.controller()?.isExpanded(name) ?? true;
    toggle = (name: string): void => this.controller()?.toggle(name);
    page = (delta: number): void => this.controller()?.page(delta);

    /** Inserts an item at the visible center of the target: one transaction, one undo step. */
    insert = (id: string, event?: MouseEvent): void => {
        event?.stopPropagation();

        // A drag that ends over its own button also produces a click: the drag already decided.
        if (this.justDragged) return;

        this.controller()?.insert(id);
    };

    /** Starts the pointer gesture of an item: a press that moves far enough drags a preview, and a release over the target inserts there. */
    beginPointer = (event: PointerEvent, id: string): void => {
        const controller = this.controller();
        const target = this.target();

        if (!controller || event.button !== 0 || event.isPrimary === false) return;

        this.stopDrag?.();

        const origin = { x: event.clientX, y: event.clientY };
        const thumbnail = this.thumbnailOf(this.view().rows.find((row) => row.item.id === id));
        let started = false;

        const finish = () => {
            document.removeEventListener('pointermove', move);
            document.removeEventListener('pointerup', up);
            document.removeEventListener('pointercancel', abort);
            document.removeEventListener('keydown', key, true);
            this.stopDrag = null;
            this.ghost.set(null);
        };
        const move = (e: PointerEvent) => {
            if (e.pointerId !== event.pointerId) return;

            if (!started) {
                if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) < 4) return;

                started = true;

                if (controller.beginPlacement(id).status !== 'preview') {
                    finish();

                    return;
                }
            }

            const world = target.worldAt(e.clientX, e.clientY);

            if (world) controller.updatePlacement(world);

            this.ghost.set({ x: e.clientX, y: e.clientY, inside: !!world, thumbnail });
        };
        const up = (e: PointerEvent) => {
            if (e.pointerId !== event.pointerId) return;

            const wasDrag = started;
            const world = wasDrag ? target.worldAt(e.clientX, e.clientY) : null;

            finish();

            if (!wasDrag) return;

            if (world) controller.finishPlacement(world);
            else controller.cancel('The item was released outside the diagram.');

            this.justDragged = true;
            setTimeout(() => (this.justDragged = false), 0);
        };
        const abort = () => {
            const wasDrag = started;

            finish();

            if (wasDrag) controller.cancel('The placement was cancelled.');
        };
        const key = (e: KeyboardEvent) => {
            if (e.key === 'Escape') abort();
        };

        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
        document.addEventListener('pointercancel', abort);
        document.addEventListener('keydown', key, true);
        this.stopDrag = finish;
    };

    /** Cancels a placement that is in progress. */
    cancel = (event?: Event): void => {
        event?.stopPropagation();
        this.stopDrag?.();
        this.controller()?.cancel('The placement was cancelled.');
    };

    private decorate(row: DiagramReadonly<DiagramPaletteRow>): DiagramPaletteRowView {
        const props: DiagramPaletteItemProps = { item: row.item, scene: row.scene, disabled: row.disabled, reason: row.reason, insert: () => this.insert(row.item.id) };

        return { item: row.item, disabled: row.disabled, reason: row.reason, scene: row.scene, thumbnail: this.thumbnailOf(row), insert: props.insert, $implicit: props, context: props };
    }

    /** The scene of a row and the symbol artwork its nodes use, cached per item and registry snapshot. */
    private thumbnailOf(row: DiagramReadonly<DiagramPaletteRow> | undefined): DiagramThumbnailSource | null {
        if (!row?.scene) return null;

        const registry = this.registry();
        const hit = this.prepared.get(row.item.id);

        if (hit && hit.item === row.item && hit.registry === registry.snapshot) return { scene: row.scene, placements: hit.placements };

        let placements: DiagramThumbnailSource['placements'] = [];

        try {
            const prepared = prepareDiagramPaletteItem(row.item, registry);

            placements = diagramSymbolPlacements(prepared.scene, prepared.fragment.document, registry.snapshot);
        } catch {
            // An item that cannot be drawn shows as unavailable; its thumbnail is just the boundaries.
        }

        this.prepared.set(row.item.id, { item: row.item, registry: registry.snapshot, placements });

        return { scene: row.scene, placements };
    }
}

// Parts

/**
 * Search and category of the palette.
 * @group Components
 */
@Component({
    selector: 'p-diagram-palette-filters-ui',
    exportAs: 'pDiagramPaletteFiltersUI',
    standalone: true,
    imports: [FormsModule, IconField, InputIcon, InputText, Select],
    template: `
        <p-iconfield class="p-diagram-palette-search">
            <p-inputicon class="pi pi-search" />
            <input
                pInputText
                type="search"
                class="p-inputtext-sm"
                maxlength="256"
                autocomplete="off"
                [attr.aria-label]="t().search"
                [placeholder]="t().search"
                [value]="palette.query()"
                (compositionstart)="composing = true"
                (compositionend)="composing = false; palette.setQuery($any($event.target).value)"
                (input)="composing || palette.setQuery($any($event.target).value)"
            />
        </p-iconfield>
        @if (palette.categoryChoices().length > 1) {
            <p-select size="small" appendTo="body" optionLabel="label" optionValue="value" [options]="choices()" [ngModel]="palette.category() ?? ''" [ariaLabel]="t().allCategories" (onChange)="palette.setCategory($event.value)" />
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-palette-filters-ui', 'data-scope': 'diagramui', 'data-part': 'palette-filters' }
})
export class DiagramPaletteFiltersUI extends DiagramUIPart {
    readonly palette = inject(DiagramPaletteRoot);
    composing = false;
    /** The first choice is "all categories": its label is the text of this part. */
    readonly choices = computed(() => this.palette.categoryChoices().map((choice) => (choice.value === '' ? { ...choice, label: this.t().allCategories } : choice)));
}

/**
 * The groups of items of the palette. Each item is a tile with a preview that inserts on click or Enter and drags onto the target.
 * @group Components
 */
@Component({
    selector: 'p-diagram-palette-items-ui',
    exportAs: 'pDiagramPaletteItemsUI',
    standalone: true,
    imports: [NgTemplateOutlet, ButtonModule, Tooltip, DiagramThumbnail],
    template: `
        @for (group of palette.groups(); track group.name) {
            <section class="p-diagram-palette-group" [attr.aria-label]="group.name">
                <p-button
                    class="p-diagram-palette-group-toggle"
                    severity="secondary"
                    size="small"
                    [text]="true"
                    [label]="group.name"
                    [icon]="group.expanded ? 'pi pi-chevron-down' : 'pi pi-chevron-right'"
                    [ariaLabel]="fill(group.expanded ? t().collapseGroup : t().expandGroup, { name: group.name })"
                    [attr.aria-expanded]="group.expanded"
                    (onClick)="palette.toggle(group.name)"
                />
                @if (group.expanded) {
                    <div class="p-diagram-palette-grid" role="list">
                        @for (row of group.rows; track row.item.id) {
                            <p-button
                                role="listitem"
                                class="p-diagram-palette-item"
                                [class.p-diagram-palette-item-unavailable]="row.disabled"
                                severity="secondary"
                                [text]="true"
                                [ariaLabel]="row.disabled ? fill(t().paletteUnavailable, { reason: row.reason }) : fill(t().insert, { name: row.item.name })"
                                [pTooltip]="row.disabled ? row.reason : row.item.description || row.item.name"
                                tooltipPosition="right"
                                (onClick)="palette.insert(row.item.id, $any($event))"
                                (pointerdown)="palette.beginPointer($event, row.item.id)"
                            >
                                @if (palette.itemTemplate(); as def) {
                                    <ng-container *ngTemplateOutlet="def.template; context: row" />
                                } @else {
                                    <svg class="p-diagram-palette-preview" [pDiagramThumbnail]="row.thumbnail" preserveAspectRatio="xMidYMid meet"></svg>
                                    <span class="p-diagram-palette-name">{{ row.item.name }}</span>
                                }
                            </p-button>
                        }
                    </div>
                }
            </section>
        } @empty {
            @if (palette.emptyTemplate(); as def) {
                <ng-container *ngTemplateOutlet="def.template; context: palette.emptyContext()" />
            } @else {
                <p class="p-diagram-palette-empty">{{ fill(t().paletteEmpty, { query: palette.query() }) }}</p>
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-palette-items-ui', 'data-scope': 'diagramui', 'data-part': 'palette-items' }
})
export class DiagramPaletteItemsUI extends DiagramUIPart {
    readonly palette = inject(DiagramPaletteRoot);
    /**
     * The heading of the group list for assistive technology.
     * @group Props
     */
    readonly title = input('Shapes');
}

/**
 * Previous and next page; it appears only when the result has more than one page.
 * @group Components
 */
@Component({
    selector: 'p-diagram-palette-pager-ui',
    exportAs: 'pDiagramPalettePagerUI',
    standalone: true,
    imports: [ButtonModule, Tooltip],
    template: `
        @if (palette.pagination().pageCount > 1) {
            <nav class="p-diagram-group" [attr.aria-label]="t().palette">
                <p-button
                    icon="pi pi-chevron-left"
                    severity="secondary"
                    size="small"
                    [text]="true"
                    [ariaLabel]="t().previousPage"
                    [pTooltip]="t().previousPage"
                    tooltipPosition="top"
                    [disabled]="!palette.pagination().canPrevious"
                    (onClick)="palette.page(-1)"
                />
                <span class="p-diagram-range" aria-live="polite">{{ fill(t().paginationRange, { start: palette.pagination().start, end: palette.pagination().end, total: palette.pagination().total }) }}</span>
                <p-button icon="pi pi-chevron-right" severity="secondary" size="small" [text]="true" [ariaLabel]="t().nextPage" [pTooltip]="t().nextPage" tooltipPosition="top" [disabled]="!palette.pagination().canNext" (onClick)="palette.page(1)" />
            </nav>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-palette-pager-ui', 'data-scope': 'diagramui', 'data-part': 'palette-pager' }
})
export class DiagramPalettePagerUI extends DiagramUIPart {
    readonly palette = inject(DiagramPaletteRoot);
}

/**
 * Availability and outcome of the palette: each distinct unavailable reason once, and the result of the last insertion.
 * @group Components
 */
@Component({
    selector: 'p-diagram-palette-feedback-ui',
    exportAs: 'pDiagramPaletteFeedbackUI',
    standalone: true,
    imports: [NgTemplateOutlet, Message],
    template: `
        <div role="status" aria-live="polite" class="p-diagram-live">
            @if (statusTemplate() ?? palette.statusTemplate(); as def) {
                <ng-container *ngTemplateOutlet="def.template; context: { $implicit: palette.feedback(), feedback: palette.feedback() }" />
            } @else if (palette.feedback().message) {
                <p-message size="small" variant="simple" [severity]="palette.feedback().reasons.length || palette.feedback().resultReason ? 'warn' : 'secondary'" [text]="palette.feedback().message" />
            }
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-palette-feedback-ui', 'data-scope': 'diagramui', 'data-part': 'palette-feedback' }
})
export class DiagramPaletteFeedbackUI extends DiagramUIPart {
    readonly palette = inject(DiagramPaletteRoot);
    readonly statusTemplate = input<DiagramPaletteStatusDef | undefined>(undefined);
}

/**
 * The complete palette: search, categories, paged items and feedback, under a palette root of its own.
 * @group Components
 */
@Component({
    selector: 'p-diagram-palette-ui',
    exportAs: 'pDiagramPaletteUI',
    standalone: true,
    imports: [DiagramPaletteFiltersUI, DiagramPaletteItemsUI, DiagramPalettePagerUI, DiagramPaletteFeedbackUI, DiagramThumbnail],
    template: `
        <div class="p-diagram-palette-body" role="group" [attr.aria-label]="palette.label() || t().palette">
            <p-diagram-palette-filters-ui [messages]="messages()" />
            <p-diagram-palette-items-ui [title]="title() ?? t().paletteTitle" [messages]="messages()" />
            <p-diagram-palette-pager-ui [messages]="messages()" />
            <p-diagram-palette-feedback-ui [messages]="messages()" />
            <ng-content />
        </div>
        @if (palette.ghost(); as ghost) {
            <div class="p-diagram-palette-ghost" [class.p-diagram-palette-ghost-inside]="ghost.inside" [style.left.px]="ghost.x" [style.top.px]="ghost.y" aria-hidden="true">
                <svg [pDiagramThumbnail]="ghost.thumbnail" preserveAspectRatio="xMidYMid meet"></svg>
            </div>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    hostDirectives: [{ directive: DiagramPaletteRoot, inputs: ['collection', 'registry', 'target', 'label', 'collapsedByDefault'] }],
    host: { class: 'p-diagram-palette-ui', 'data-scope': 'diagramui', 'data-part': 'palette' }
})
export class DiagramPaletteUI extends DiagramContextPart {
    readonly palette = inject(DiagramPaletteRoot, { self: true });
    /**
     * The heading of the palette.
     * @group Props
     */
    readonly title = input<string | undefined>(undefined);

    /** The category choices, for a template that needs them. */
    readonly categoryOptions = computed(() => this.palette.categoryChoices());
}
