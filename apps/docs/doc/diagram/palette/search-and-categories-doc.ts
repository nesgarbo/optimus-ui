import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import {
    DiagramCommandButton,
    DiagramModule,
    DiagramPaletteEmptyDef,
    DiagramPaletteItemDef,
    DiagramPaletteTarget,
    DiagramPaletteUI,
    DiagramThumbnail,
    createDiagramFlowchartLibrary,
    createDiagramLibraryPalette,
    createDiagramNetworkLibrary,
    createDiagramPaletteCollection,
    createDiagramStore,
    createDiagramSymbolRegistry,
    registerDiagramPaletteSymbols
} from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = { schemaVersion: 1, id: 'catalog-palette', pages: [{ id: 'page', name: 'Example' }], layers: [{ id: 'layer', pageId: 'page', name: 'Content' }], nodes: [], connectors: [] };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-palette-search-and-categories-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, DiagramPaletteUI, DiagramPaletteTarget, DiagramPaletteItemDef, DiagramPaletteEmptyDef, DiagramThumbnail],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Build a catalog from the families your application needs. The flowchart and network factories below produce illustrative artwork and ports; they do not install executable notation semantics.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="current" pageId="page" [symbols]="registry">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Palette catalog controls">
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Search by name or keyword and filter by category. Search and category choices change the palette view; inserting a result changes the saved graph.</p>

                    <div class="workspace px-4 py-0 grid grid-cols-[minmax(12rem,_16rem)_minmax(0,_1fr)] gap-4 max-[700px]:grid-cols-1">
                        <p-diagram-palette-ui class="palette max-h-[360px] overflow-auto min-w-0 max-[700px]:max-h-[230px]" [collection]="collection" [registry]="registry" [target]="target" title="Flowchart and network symbols">
                            <ng-container *pDiagramPaletteItemDef="let item = item; let thumbnail = thumbnail"
                                ><svg class="p-diagram-palette-preview" [pDiagramThumbnail]="thumbnail" preserveAspectRatio="xMidYMid meet"></svg><span>{{ item.name }}</span
                                ><small class="text-xs font-normal leading-[1.4]">{{ item.category }}</small></ng-container
                            >
                            <p *pDiagramPaletteEmptyDef="let query = query">No matches for “{{ query }}”. Clear the search or choose another category.</p> </p-diagram-palette-ui
                        ><p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" pDiagramPaletteTarget #target="pDiagramPaletteTarget" layerId="layer" label="Searchable palette canvas" [autoFit]="true" />
                    </div>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Search for <strong>server</strong> or <strong>decision</strong>, then choose a category. Search matches all query words in names, categories and keywords, ignoring case and combining accents. Clear the query to return to the catalog.
                An empty result explains how to recover. Expand/collapse a category to manage the visible list.
            </p>
            <p>
                Search, categories and expanded groups are local presentation state. They create no model history. Results retain stable input order and are paged at a maximum of 64 item buttons per page. This small catalog fits on one page; larger
                collections expose previous/next controls. Search input handling retains IME composition and limits queries to 256 characters.
            </p>
            <p>
                The example uses <i>DiagramPaletteUI</i> from <i>&#64;openng/optimus-ui/diagram</i>, with <i>collection</i>, <i>registry</i>, <i>target</i> and <i>title</i>. The search field and category select are Optimus UI controls themed by the
                active preset. The surrounding showcase's history, view and reset controls are Optimus UI buttons.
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
export class PaletteSearchAndCategoriesDoc {
    readonly store = signal(createStore());

    readonly feedback = signal('Ready.');
    readonly registry = createDiagramSymbolRegistry();
    readonly library = createDiagramLibraryPalette([createDiagramFlowchartLibrary(), createDiagramNetworkLibrary()]);
    readonly original = { ...this.library, items: this.library.items };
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
