import { DiagramExampleExport } from '@/doc/diagram/shared/diagram-example-export';
import { afterRenderEffect, ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal, untracked, viewChild, ViewEncapsulation } from '@angular/core';
import { DiagramModule, DiagramRoot } from '@openng/optimus-ui/diagram';
import type { DiagramEditConstraints } from '@openng/optimus-ui/types/diagram';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { ShowcaseIcon } from '@/doc/diagram/workshop-board/showcase-icon';
import { ShowcaseEditor } from '@/doc/diagram/workshop-board/showcase-state';
import { DrawingBoardNode } from '@/doc/diagram/workshop-board/drawing-board-node';
import { defaultDrawingStyle, drawingBoardDocument, drawingInks, drawingRecipe, drawingShapes, type DrawingShape, type DrawingStyle } from '@/doc/diagram/workshop-board/drawing-board';
import { drawingBoardStyles } from '@/doc/diagram/workshop-board/drawing-board-styles';
import { DRAWING_BOARD_CONFIG, type DrawingBoardConfig } from '@/doc/diagram/workshop-board/drawing-board-config';
import { DrawingBoardArrange } from '@/doc/diagram/workshop-board/drawing-board-arrange';
@Component({
    selector: 'drawing-board-demo',
    imports: [DiagramExampleExport, DiagramModule, ButtonDirective, ShowcaseIcon, DrawingBoardNode, DrawingBoardArrange],
    template: `
        <p-diagram-root
            #root="pDiagramRoot"
            class="drawing-board"
            [class.drawing-board-workshop]="config.arrange"
            [class.drawing-board-style-open]="stylesOpen()"
            [store]="editor.store"
            pageId="page"
            connectionType="straight"
            [navigationOptions]="{ fitMaxZoom: 1 }"
            [editingOptions]="editingOptions()"
            [aidOptions]="{ grid: grid(), snap: snapping(), geometry: snapping(), ports: snapping(), gridSize: 20 }"
        >
            @if (config.exportFilename) {
                <diagram-example-export [filename]="config.exportFilename" notice="Use Fit drawing before exporting to include every card." />
            }
            <header class="drawing-board-header">
                <div>
                    <h3>{{ config.title }}</h3>
                    <p>{{ config.description }}</p>
                </div>
                <div class="drawing-board-actions">
                    <button pButton severity="secondary" [text]="true" type="button" (click)="clear(root)" [disabled]="!editor.snapshot().nodes.length">Clear</button>
                    <button pButton severity="secondary" [text]="true" type="button" (click)="reset(root)" aria-label="Reset drawing"><diagram-showcase-icon name="reset" /><span>Reset</span></button>
                </div>
            </header>
            <div class="drawing-board-tools" role="group" aria-label="Drawing tools">
                <div class="drawing-board-tool-group">
                    <button pButton severity="secondary" [text]="true" type="button" pDiagramCommand="select" [attr.aria-pressed]="root.interaction().activeTool === 'select'" aria-label="Select" title="Select">
                        <diagram-showcase-icon name="cursor" />
                    </button>
                    <button pButton severity="secondary" [text]="true" type="button" pDiagramCommand="pan" [attr.aria-pressed]="root.interaction().activeTool === 'pan'" aria-label="Pan" title="Pan"><diagram-showcase-icon name="hand" /></button>
                </div>
                <div class="drawing-board-tool-group">
                    @for (shape of shapes; track shape.type) {
                        <button pButton severity="secondary" [text]="true" type="button" [attr.aria-pressed]="isDrawing(shape.type)" [attr.aria-label]="'Draw ' + shape.label.toLowerCase()" [title]="shape.label" (click)="draw(root, shape.type)">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="shape.path" /></svg>
                        </button>
                    }
                    <button pButton severity="secondary" [text]="true" type="button" pDiagramCommand="connect" [attr.aria-pressed]="root.interaction().activeTool === 'connect'" aria-label="Connect shapes" title="Connect shapes">
                        <diagram-showcase-icon name="arrow" />
                    </button>
                </div>
                <div class="drawing-board-options">
                    @if (!config.arrange) {
                        <button class="drawing-board-style-toggle" pButton severity="secondary" [text]="true" type="button" aria-label="Drawing style panel" [attr.aria-expanded]="stylesOpen()" (click)="stylesOpen.set(!stylesOpen())">
                            <diagram-showcase-icon name="sliders" />Style
                        </button>
                    }
                    <button class="drawing-board-snap" pButton severity="secondary" [text]="true" type="button" aria-label="Snap & guides" [attr.aria-pressed]="snapping()" (click)="snapping.set(!snapping())">
                        Snap <span>{{ snapping() ? 'On' : 'Off' }}</span>
                    </button>
                    <button pButton severity="secondary" [text]="true" type="button" aria-label="Show grid" [attr.aria-pressed]="grid()" (click)="grid.set(!grid())">Grid</button>
                </div>
            </div>
            @if (config.arrange) {
                <drawing-board-arrange [root]="root" [nodes]="editor.snapshot().nodes" [sections]="config.sections ?? []" />
            }
            <div class="drawing-board-workspace">
                <aside class="drawing-board-style" aria-label="Drawing style">
                    <div class="drawing-board-style-heading">
                        <h4>Style</h4>
                        <span>{{ selected() ? 'Selected shape' : 'New shapes' }}</span>
                    </div>
                    <fieldset [disabled]="!!selected()?.container">
                        <legend>Color</legend>
                        <div class="drawing-board-swatches">
                            @for (ink of inks; track ink.value) {
                                <button
                                    pButton
                                    severity="secondary"
                                    [text]="true"
                                    type="button"
                                    [attr.data-ink]="ink.value"
                                    [attr.aria-label]="ink.label + ' color'"
                                    [title]="ink.label"
                                    [attr.aria-pressed]="style().ink === ink.value"
                                    (click)="changeStyle(root, { ink: ink.value })"
                                >
                                    <span></span>
                                </button>
                            }
                        </div>
                    </fieldset>
                    <fieldset [disabled]="!!selected()?.container || currentType() === 'text' || currentType() === 'note'">
                        <legend>Fill</legend>
                        <div class="drawing-board-segment">
                            <button pButton severity="secondary" [text]="true" type="button" [attr.aria-pressed]="style().fill === 'none'" (click)="changeStyle(root, { fill: 'none' })">None</button>
                            <button pButton severity="secondary" [text]="true" type="button" [attr.aria-pressed]="style().fill === 'tint'" (click)="changeStyle(root, { fill: 'tint' })">Tint</button>
                        </div>
                    </fieldset>
                    <fieldset [disabled]="!!selected()?.container || currentType() === 'text' || currentType() === 'note'">
                        <legend>Stroke</legend>
                        <div class="drawing-board-segment">
                            @for (weight of [1, 2, 3]; track weight) {
                                <button
                                    pButton
                                    severity="secondary"
                                    [text]="true"
                                    type="button"
                                    [attr.aria-label]="'Stroke width ' + weight"
                                    [title]="'Stroke width ' + weight"
                                    [attr.aria-pressed]="style().weight === weight"
                                    (click)="changeStyle(root, { weight })"
                                >
                                    <svg viewBox="0 0 24 16" aria-hidden="true"><path d="M4 8h16" stroke="currentColor" [attr.stroke-width]="weight" stroke-linecap="round" /></svg>
                                </button>
                            }
                        </div>
                    </fieldset>
                    <fieldset [disabled]="!!selected()?.container">
                        <legend>Text size</legend>
                        <div class="drawing-board-segment">
                            @for (size of sizes; track size.value) {
                                <button pButton severity="secondary" [text]="true" type="button" [attr.aria-label]="size.label + ' text'" [attr.aria-pressed]="style().fontSize === size.value" (click)="changeStyle(root, { fontSize: size.value })">
                                    {{ size.short }}
                                </button>
                            }
                        </div>
                    </fieldset>
                    <div class="drawing-board-selection-actions">
                        @if (selected(); as node) {
                            @if (!node.container) {
                                <button pButton severity="secondary" [outlined]="true" type="button" (click)="editText(root, node.id)">Edit text</button>
                            }
                            <button pButton severity="secondary" [text]="true" type="button" pDiagramCommand="duplicate">Duplicate</button>
                            <button pButton severity="secondary" [text]="true" type="button" pDiagramCommand="delete">Delete</button>
                        } @else {
                            <button pButton severity="secondary" [outlined]="true" type="button" (click)="insert(root)"><diagram-showcase-icon name="plus" />Add {{ selectedShape() }}</button>
                        }
                    </div>
                </aside>
                <div class="drawing-board-canvas">
                    <drawing-board-node *pDiagramNodeDef="let node = node" [editing]="editingId() === node.id" (finished)="editingId.set(null)" />
                    <p-diagram-viewport label="Drawing board canvas" (dblclick)="editAt(root, $event)" />
                    @if (!editor.snapshot().nodes.length) {
                        <div class="drawing-board-empty">
                            <strong>Your next idea starts here.</strong><span>Choose a tool and drag, or use Add {{ selectedShape() }}.</span>
                        </div>
                    }
                </div>
            </div>
            <div class="drawing-board-bottom">
                <div class="drawing-board-history" role="group" aria-label="Drawing history">
                    <button pButton severity="secondary" [text]="true" type="button" pDiagramCommand="undo" aria-label="Undo" title="Undo"><diagram-showcase-icon name="undo" /></button>
                    <button pButton severity="secondary" [text]="true" type="button" pDiagramCommand="redo" aria-label="Redo" title="Redo"><diagram-showcase-icon name="redo" /></button>
                </div>
                <p class="drawing-board-guidance" role="status">{{ guidance() }}</p>
                <div class="drawing-board-view" role="group" aria-label="Drawing view">
                    <button pButton severity="secondary" [text]="true" type="button" pDiagramCommand="zoom-out" aria-label="Zoom out" title="Zoom out"><diagram-showcase-icon name="minus" /></button>
                    <span>{{ zoom() }}%</span>
                    <button pButton severity="secondary" [text]="true" type="button" pDiagramCommand="zoom-in" aria-label="Zoom in" title="Zoom in"><diagram-showcase-icon name="plus" /></button>
                    <button pButton severity="secondary" [text]="true" type="button" pDiagramCommand="fit" aria-label="Fit drawing" title="Fit drawing"><diagram-showcase-icon name="fit" /></button>
                </div>
            </div>
        </p-diagram-root>
    `,
    styles: [drawingBoardStyles],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class DrawingBoardDemo {
    readonly config: DrawingBoardConfig = inject(DRAWING_BOARD_CONFIG, { optional: true }) ?? { title: 'Drawing Board', description: 'Shapes, text and sticky notes.', model: drawingBoardDocument, firstNodeId: 'note', arrange: false };
    readonly editor = new ShowcaseEditor(this.config.model, inject(DestroyRef));
    readonly root = viewChild(DiagramRoot);
    readonly shapes = drawingShapes;
    readonly inks = drawingInks;
    readonly sizes = [
        { value: 18, label: 'Small', short: 'S' },
        { value: 24, label: 'Medium', short: 'M' },
        { value: 32, label: 'Large', short: 'L' }
    ];
    readonly selectedShape = signal<DrawingShape>('rectangle');
    readonly snapping = signal(true);
    readonly grid = signal(false);
    readonly stylesOpen = signal(false);
    readonly editingId = signal<string | null>(null);
    readonly defaults = signal<DrawingStyle>({ ...defaultDrawingStyle });
    readonly selected = computed(() => {
        const ids = this.root()?.interaction().selectedIds ?? [];
        return ids.length === 1 ? this.editor.snapshot().nodes.find((node) => node.id === ids[0]) : undefined;
    });
    readonly currentType = computed(() => this.selected()?.type ?? this.selectedShape());
    readonly style = computed<DrawingStyle>(() => {
        const data = this.selected()?.data;
        return data ? { ink: String(data['ink'] ?? 'neutral'), fill: String(data['fill'] ?? 'none'), weight: Number(data['weight'] ?? 2), fontSize: Number(data['fontSize'] ?? 18) } : this.defaults();
    });
    readonly zoom = computed(() => Math.round((this.root()?.interaction().viewport.zoom ?? 1) * 100));
    readonly editingOptions = computed(() => ({
        constraints: new Map<string, DiagramEditConstraints>(this.editor.snapshot().nodes.map((node) => [node.id, { minWidth: 80, minHeight: node.type === 'text' ? 40 : 60 }]))
    }));
    readonly guidance = computed(() => {
        const root = this.root();
        const tool = root?.interaction().activeTool;
        const drawing = root?.session().drawing.getSnapshot();
        if (drawing?.status === 'rejected') return drawing.reason;
        if (this.editingId()) return 'Click outside to save · Escape to cancel';
        if (tool === 'draw') return `Drag to draw ${this.selectedShape()} · Escape to cancel`;
        if (tool === 'connect') return 'Drag from one shape to another';
        if (tool === 'pan') return 'Drag to move around the board';
        return 'Double-click any shape to edit its text';
    });
    private framedCompact: boolean | undefined;
    private lastDrawingId: string | undefined;
    constructor() {
        afterRenderEffect(() => {
            const root = this.root();
            const tool = root?.interaction().activeTool;
            const drawing = root?.session().drawing.getSnapshot();
            const node = drawing?.node;
            if (!root || drawing?.status !== 'committed' || !node || this.lastDrawingId === node.id) return;
            this.lastDrawingId = node.id;
            if (tool === 'draw' && node.type === this.selectedShape() && (node.type === 'text' || node.type === 'note')) {
                untracked(() => this.editText(root, node.id));
            }
        });
        afterRenderEffect(() => {
            const root = this.root();
            const size = root?.interaction().size;
            if (!root || !size?.width || !size.height || this.framedCompact === size.width < 600) return;
            this.framedCompact = size.width < 600;
            untracked(() => {
                if (size.width < 600 || this.config.arrange) {
                    root.session().zoomAt(0.9);
                    root.session().reveal(this.config.firstNodeId);
                } else root.session().fit(undefined, 48);
            });
        });
    }
    isDrawing(type: DrawingShape): boolean {
        return this.root()?.interaction().activeTool === 'draw' && this.selectedShape() === type;
    }
    draw(root: DiagramRoot, type: DrawingShape): void {
        this.editingId.set(null);
        root.session().select([]);
        this.selectedShape.set(type);
        if (type === 'note') this.defaults.update((style) => ({ ...style, fill: 'tint', ink: 'amber' }));
        root.session().setDrawingTool(drawingRecipe(type, this.defaults()));
    }
    insert(root: DiagramRoot): void {
        const { width, height } = root.interaction().size;
        const center = root.session().screenToWorld({ x: width / 2, y: height / 2 });
        const type = this.selectedShape();
        const shapeHeight = type === 'text' ? 60 : type === 'note' ? 180 : 120;
        const bounds = { x: center.x - 90, y: center.y - shapeHeight / 2, width: 180, height: shapeHeight };
        const result = root.session().drawing.execute(drawingRecipe(type, this.defaults()), bounds);
        if (result.status !== 'committed') return;
        const created = root.session().drawing.getSnapshot().node;
        root.session().setDrawingTool(null);
        if (created) {
            root.session().select([created.id]);
            if (type === 'text' || type === 'note') this.editText(root, created.id);
        }
    }
    changeStyle(root: DiagramRoot, changes: Partial<DrawingStyle>): void {
        const node = this.selected();
        this.defaults.update((style) => ({ ...style, ...changes }));
        if (node) root.session().content.execute({ kind: 'data', ownerId: node.id, changes });
        else if (root.interaction().activeTool === 'draw') root.session().setDrawingTool(drawingRecipe(this.selectedShape(), this.defaults()));
    }
    editText(root: DiagramRoot, id: string): void {
        root.session().setDrawingTool(null);
        root.session().select([id]);
        this.editingId.set(id);
    }
    editAt(root: DiagramRoot, event: MouseEvent): void {
        if (root.interaction().activeTool !== 'select') return;
        const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
        const point = root.session().screenToWorld({ x: event.clientX - bounds.left, y: event.clientY - bounds.top });
        const hit = root.session().geometry.pick(point);
        if (hit?.kind === 'node' && !root.store().getRecord('nodes', hit.id)?.container) this.editText(root, hit.id);
    }
    clear(root: DiagramRoot): void {
        root.session().setDrawingTool(null);
        this.editingId.set(null);
        const model = this.config.model();
        this.editor.edit([{ kind: 'replace-model', model: { ...model, nodes: [], connectors: [] } }], 'Board cleared. Undo to restore it.');
        root.session().select([]);
    }
    reset(root: DiagramRoot): void {
        root.session().setDrawingTool(null);
        this.editingId.set(null);
        this.editor.reset(root);
        this.selectedShape.set('rectangle');
        this.defaults.set({ ...defaultDrawingStyle });
        this.snapping.set(true);
        this.grid.set(false);
        this.stylesOpen.set(false);
    }
}
