import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import {
    DiagramCommandButton,
    DiagramModule,
    DiagramPaletteFeedbackUI,
    DiagramPaletteRoot,
    DiagramPaletteTarget,
    DiagramThumbnail,
    createDiagramBasicLibrary,
    createDiagramLibraryPalette,
    createDiagramPaletteCollection,
    createDiagramStore,
    createDiagramSymbolRegistry,
    registerDiagramPaletteSymbols
} from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = { schemaVersion: 1, id: 'basic-palette', pages: [{ id: 'page', name: 'Example' }], layers: [{ id: 'layer', pageId: 'page', name: 'Content' }], nodes: [], connectors: [] };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-palette-insert-a-symbol-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, DiagramPaletteFeedbackUI, DiagramPaletteRoot, DiagramPaletteTarget, DiagramThumbnail],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                A working palette needs a collection, a symbol registry and an explicit target inside the same Diagram root. Register the definitions before offering their items for insertion. The target chooses the destination layer and optional
                parent.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="current" pageId="page" [symbols]="registry">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Basic palette controls">
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Click an item, press Enter or Space on its button, or drag it onto the canvas. Undo removes one insertion. Escape or releasing outside the canvas cancels.</p>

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
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Click an item or focus its button and press Enter or Space. Its top-left is placed at the visible canvas center. Drag an item onto the canvas to choose another location. <strong>Undo</strong> removes one insertion. Escape or a release
                outside the target cancels the preview without inserting a node.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                These resources belong to the host. The complete example disposes its collection and registry and releases registrations when its component is destroyed. Import <i>DiagramPaletteRoot</i>, <i>DiagramPaletteTarget</i> and the palette
                parts alongside <i>DiagramModule</i>, or use the complete <i>DiagramPaletteUI</i>:
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Place this composition inside a root bound to the same registry through <i>[symbols]="registry"</i>. Required <i>layerId</i> identifies a destination on that root's page. Optional <i>parentId</i> inserts within a container. Read-only,
                locked destinations, creation constraints, containment and connection policies still apply. Pointer placement accounts for the target's pan, zoom and CSS scale.
            </p>
        </app-docsectiontext>
    `,
    styles: [
        `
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
export class PaletteInsertASymbolDoc {
    code1 = {
        typescript: `import { createDiagramSymbolRegistry, createDiagramPaletteCollection, createDiagramBasicLibrary, createDiagramLibraryPalette, registerDiagramPaletteSymbols } from '@openng/optimus-ui/diagram';

const registry = createDiagramSymbolRegistry();
const model = createDiagramLibraryPalette([createDiagramBasicLibrary()]);
const collection = createDiagramPaletteCollection(model);
const release = registerDiagramPaletteSymbols(registry, collection.snapshot);`
    };
    code2 = {
        html: `<div pDiagramPaletteRoot #palette="pDiagramPaletteRoot" [collection]="collection" [registry]="registry" [target]="target">
    <p-diagram-palette-filters-ui />
    <p-diagram-palette-items-ui />
    <p-diagram-palette-pager-ui />
    <p-diagram-palette-feedback-ui />
</div>
<p-diagram-viewport pDiagramPaletteTarget #target="pDiagramPaletteTarget" layerId="layer">
    <!-- Optional viewport overlays -->
</p-diagram-viewport>`
    };

    readonly store = signal(createStore());

    readonly feedback = signal('Ready.');
    readonly registry = createDiagramSymbolRegistry();
    readonly library = createDiagramLibraryPalette([createDiagramBasicLibrary()]);
    readonly original = { ...this.library, items: this.library.items.slice(0, 3) };
    readonly collection = createDiagramPaletteCollection(this.original);
    private releases = [registerDiagramPaletteSymbols(this.registry, this.collection.snapshot)];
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
        this.collection.replace(this.original);
        this.feedback.set('Original graph, palette, history and view restored.');
    }
}
