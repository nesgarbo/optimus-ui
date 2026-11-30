import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Accordion, AccordionPanel, AccordionHeader, AccordionContent } from '@openng/optimus-ui/accordion';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Textarea } from '@openng/optimus-ui/textarea';
import {
    DiagramCommandButton,
    DiagramModule,
    DiagramPaletteFeedbackUI,
    DiagramPaletteRoot,
    DiagramPaletteTarget,
    DiagramThumbnail,
    type DiagramRoot,
    captureDiagramPaletteItem,
    createDiagramFlowchartLibrary,
    createDiagramLibraryPalette,
    createDiagramPaletteCollection,
    createDiagramStore,
    createDiagramSymbolNode,
    createDiagramSymbolRegistry,
    parseDiagramPalette,
    registerDiagramPaletteSymbols,
    serializeDiagramPalette
} from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const library = createDiagramFlowchartLibrary();
    const definition = library.symbols.find((symbol) => symbol.id === 'flowchart.process');

    if (!definition) throw new Error('Process symbol is missing from the example library.');

    const a = createDiagramSymbolNode(definition, { id: 'step-a', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 120, height: 80 } });
    const b = createDiagramSymbolNode(definition, { id: 'step-b', pageId: 'page', layerId: 'layer', bounds: { x: 240, y: 0, width: 120, height: 80 } });
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'saved-graph-palette',
        pages: [{ id: 'page', name: 'Example' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [a, b],
        connectors: [{ id: 'pair-edge', type: 'straight', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: a.id }, target: { kind: 'node', nodeId: b.id }, waypoints: [], labels: [] }]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid graph example.');

    return result.value;
}

@Component({
    selector: 'diagram-palette-capture-a-graph-and-save-the-palette-doc',
    imports: [
        AppCode,
        AppDocSectionText,
        Accordion,
        AccordionPanel,
        AccordionHeader,
        AccordionContent,
        DiagramModule,
        DiagramCommandButton,
        ButtonDirective,
        DiagramPaletteFeedbackUI,
        DiagramPaletteRoot,
        DiagramPaletteTarget,
        DiagramThumbnail,
        Textarea,
        FormsModule
    ],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Capture a selection as a fragment item when several nodes and their connectors should be reused together. The capture includes selected nodes, descendants and internal connectors, with the definitions available in the supplied
                registry.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" [symbols]="registry" (commit)="revision.set($event.revision)">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Saved graph palette controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="selectPair(root)">Select original pair</button
                            ><button pButton class="demo-action" type="button" (click)="capture(root)">Capture selection</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="exportJson()">Export JSON</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Select both nodes and capture them. Click or drag the saved pair to insert a new graph, then Undo it. Export the palette, edit its JSON and import; invalid input leaves the current palette available.
                    </p>

                    <p-accordion class="demo-disclosure mx-4 mt-3 mb-4 block min-w-0 [--p-accordion-panel-border-width:0]"
                        ><p-accordion-panel value="1"
                            ><p-accordion-header>Import or edit exported palette JSON</p-accordion-header
                            ><p-accordion-content
                                ><div class="demo-panel-body grid gap-3 min-w-0 max-h-96 overflow-auto wrap-anywhere">
                                    <label class="grid gap-1 min-w-0 text-sm font-medium">
                                        Palette JSON
                                        <textarea class="block w-full min-w-0 max-w-full resize-y font-normal" pTextarea rows="6" [ngModel]="saved()" (ngModelChange)="saved.set($event)" aria-label="Palette JSON"></textarea>
                                    </label>
                                    <div class="flex flex-wrap items-center gap-2 min-w-0">
                                        <button pButton class="demo-action" type="button" (click)="importJson()">Import JSON</button>
                                    </div>
                                </div></p-accordion-content
                            ></p-accordion-panel
                        ></p-accordion
                    >
                    <div class="workspace px-4 py-0 grid grid-cols-[minmax(12rem,_16rem)_minmax(0,_1fr)] gap-4 max-[700px]:grid-cols-1">
                        <div pDiagramPaletteRoot class="palette max-h-[360px] overflow-auto min-w-0 max-[700px]:max-h-[230px]" #palette="pDiagramPaletteRoot" [collection]="collection" [registry]="registry" [target]="target">
                            <div class="palette-items p-1 grid gap-2">
                                @for (row of palette.rows(); track row.item.id) {
                                    <button
                                        style="grid-template-columns: 3rem minmax(0, 1fr)"
                                        pButton
                                        severity="secondary"
                                        type="button"
                                        [outlined]="true"
                                        class="palette-item px-3! py-2! grid! items-center justify-start! gap-3! w-full min-w-0 min-h-14 border! rounded-md! whitespace-normal text-start touch-none"
                                        (click)="palette.insert(row.item.id, $any($event))"
                                        (pointerdown)="palette.beginPointer($event, row.item.id)"
                                        [attr.aria-disabled]="row.disabled || null"
                                        [attr.aria-label]="'Insert ' + row.item.name"
                                        [attr.title]="row.reason || row.item.description"
                                        [attr.aria-description]="row.reason || null"
                                    >
                                        <svg class="p-1 w-12 h-10 rounded" [pDiagramThumbnail]="row.thumbnail" preserveAspectRatio="xMidYMid meet"></svg
                                        ><span class="palette-item-label grid gap-1 min-w-0 w-full text-sm font-medium leading-[1.4] wrap-anywhere">{{ row.item.name }} </span>
                                    </button>
                                } @empty {
                                    <p>No items match “{{ palette.query() }}”.</p>
                                }
                            </div>
                            <p-diagram-palette-feedback-ui style="color: var(--p-text-muted-color, var(--p-text-muted-color))" class="palette-status mx-0 mt-3 mb-0 text-sm leading-[1.4] wrap-anywhere" />
                        </div>
                        <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" pDiagramPaletteTarget #target="pDiagramPaletteTarget" layerId="layer" label="Palette insertion canvas" [autoFit]="true" />
                    </div>

                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ savedText() }} · {{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Choose <strong>Select original pair</strong>, then <strong>Capture selection</strong>. Insert the saved pair and compare the node/connector counts. Each insertion remaps their identities and is one Undo action;
                <strong>Undo</strong> removes the new graph together.
            </p>
            <p>
                Choose <strong>Export JSON</strong>, open <strong>Import or edit exported palette JSON</strong>, then choose <strong>Import JSON</strong>. To try recovery, edit the JSON to an invalid value and import it. The feedback reports
                rejection while the current palette remains available. Restore the exported JSON or use <strong>Reset</strong> to begin again.
            </p>
            <p>
                <i>captureDiagramPaletteItem(store, registry, metadata, selectedIds)</i> returns the item and its referenced definitions. Choose a unique item <i>id</i>, <i>name</i>, <i>description</i>, <i>category</i> and <i>keywords</i>; merge the
                result into the collection with <i>replace</i>. A symbol item names <i>symbolId</i> and optional configuration/display dimensions. A fragment item stores a clipboard graph. Collection replacement validates the whole portable model
                before publishing it.
            </p>
            <p>
                <i>serializeDiagramPalette(collection.snapshot)</i> produces version 1 JSON. <i>parseDiagramPalette(text)</i> validates imported text. Register the imported symbols before replacing the collection, and release that installation if
                replacement fails. Registry installation rejects definitions that conflict with existing host definitions. Keep successful registration leases while inserted nodes still need them; replacing the visible palette alone is not a reason
                to remove their drawings. The demo releases all leases on Reset or destruction.
            </p>
            <p>
                The application owns persistence, filenames and access control. Palette JSON contains inert data, not Angular templates/components. Unknown versions, duplicate identities and malformed graphs reject import. Bounds are 8,000,000 text
                characters, 512 items, 256 definitions and 64 nodes/128 connectors per saved graph. Missing symbol references stay explicit and unavailable until the host supplies matching definitions, as in the recovery example above.
            </p>
        </app-docsectiontext>
    `,
    styles: [
        `
            p-accordion.demo-disclosure:has(+ p-accordion.demo-disclosure),
            p-accordion.demo-disclosure > p-accordion-panel:has(+ p-accordion-panel) {
                --p-accordion-panel-border-width: 0 0 1px 0;
            }

            .palette-item {
                border-color: var(--p-diagram-border-color, var(--p-content-border-color));
                background: var(--p-diagram-background, var(--p-content-background));
                color: var(--p-diagram-color, var(--p-text-color));
            }
            .palette-item svg {
                background: var(--p-diagram-canvas-background, var(--p-content-hover-background));
            }
            .palette-item:hover:not([aria-disabled='true']) {
                border-color: var(--p-primary-color);
                background: var(--p-content-hover-background);
            }
            .palette-item:focus-visible {
                outline: 2px solid var(--p-primary-color);
                outline-offset: 2px;
            }
            .palette-item[aria-disabled='true'] {
                opacity: 0.65;
                cursor: not-allowed;
            }
        `
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PaletteCaptureAGraphAndSaveThePaletteDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('Ready.');
    readonly registry = createDiagramSymbolRegistry();
    readonly original = createDiagramLibraryPalette([createDiagramFlowchartLibrary()]);
    readonly collection = createDiagramPaletteCollection({ ...this.original, items: [] });
    private releases = [registerDiagramPaletteSymbols(this.registry, this.original)];
    readonly saved = signal('');
    private sequence = 0;
    selectPair(root: DiagramRoot): void {
        root.session().select(['step-a', 'step-b']);
        this.feedback.set('Both original nodes selected. Capture includes their internal connector.');
    }
    capture(root: DiagramRoot): void {
        try {
            const sequence = this.sequence + 1;
            const captured = captureDiagramPaletteItem(
                this.store(),
                this.registry,
                {
                    id: 'saved-' + sequence,
                    name: 'Saved pair ' + sequence,
                    description: 'Two steps and their internal connector.',
                    category: 'Saved graphs',
                    keywords: ['pair', 'saved']
                },
                root.interaction().selectedIds
            );
            const current = this.collection.snapshot;
            const definitions = new Map([...current.symbols, ...captured.symbols].map((symbol) => [symbol.id, symbol]));

            this.collection.replace({ ...current, items: [...current.items, captured.item], symbols: [...definitions.values()] });
            this.sequence = sequence;
            this.feedback.set('Selection captured. Insert the saved pair to create independent node and connector IDs.');
        } catch (error) {
            this.feedback.set(error instanceof Error ? error.message : 'Capture failed.');
        }
    }
    exportJson(): void {
        this.saved.set(serializeDiagramPalette(this.collection.snapshot));
        this.feedback.set('Palette exported to the application-owned JSON field.');
    }
    importJson(): void {
        try {
            const palette = parseDiagramPalette(this.saved());
            const release = registerDiagramPaletteSymbols(this.registry, palette);

            try {
                this.collection.replace(palette);
            } catch (error) {
                release();
                throw error;
            }

            this.releases.push(release);
            this.feedback.set('Palette imported. Existing graph records are unchanged.');
        } catch (error) {
            this.feedback.set('Import rejected: ' + (error instanceof Error ? error.message : 'Invalid palette.'));
        }
    }
    savedText(): string {
        this.revision();
        const model = this.store().getSnapshot();

        return `${model.nodes.length} nodes · ${model.connectors.length} connectors`;
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.collection.dispose();
            this.releases.reverse().forEach((release) => release());
            this.store().dispose();
            this.registry.dispose();
        });
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.releases.reverse().forEach((release) => release());
        this.releases = [registerDiagramPaletteSymbols(this.registry, this.original)];
        this.collection.replace({ ...this.original, items: [] });
        this.sequence = 0;
        this.saved.set('');
        this.revision.set(0);
        this.feedback.set('Original pair, empty saved palette and history restored.');
    }
}
