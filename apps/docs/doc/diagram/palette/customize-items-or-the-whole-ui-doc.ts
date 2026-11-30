import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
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
    createDiagramSymbolRegistry
} from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = { schemaVersion: 1, id: 'custom-palette', pages: [{ id: 'page', name: 'Example' }], layers: [{ id: 'layer', pageId: 'page', name: 'Content' }], nodes: [], connectors: [] };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-palette-customize-items-or-the-whole-ui-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, DiagramPaletteFeedbackUI, DiagramPaletteRoot, DiagramPaletteTarget, DiagramThumbnail, InputText],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Use an item-content slot when the supplied button already fits your layout. <i>pDiagramPaletteItemDef</i> exposes <i>item</i>, <i>scene</i>, <i>thumbnail</i> (for <i>svg[pDiagramThumbnail]</i>), <i>disabled</i>, <i>reason</i> and
                <i>insert</i>, also through the implicit/context envelope. The catalog demo adds category text inside that slot. <i>pDiagramPaletteEmptyDef</i> exposes <i>query</i> and <i>total</i>. Do not nest buttons, inputs or other interactive
                controls inside an item button.
            </p>
            <p>For your own button markup, retain <i>DiagramPaletteRoot</i> and call its insertion methods. This example composes an Optimus UI search field, custom item row and placement feedback directly from the public root state:</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="current" pageId="page" [symbols]="registry">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Custom palette controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full"><button pButton class="demo-action" type="button" [disabled]="registered()" (click)="restore()">Register missing symbol</button></div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">The item starts unavailable because its symbol is missing. Register its definition, then insert it. This custom palette owns its search, item buttons and status markup.</p>

                    <div class="workspace px-4 py-0 grid grid-cols-[minmax(12rem,_16rem)_minmax(0,_1fr)] gap-4 max-[700px]:grid-cols-1">
                        <div pDiagramPaletteRoot class="palette max-h-[360px] overflow-auto min-w-0 max-[700px]:max-h-[230px]" #palette="pDiagramPaletteRoot" [collection]="collection" [registry]="registry" [target]="target">
                            <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal"
                                >Search custom palette<input class="w-full max-w-full" pInputText [value]="palette.query()" (input)="palette.setQuery($any($event.target).value)" type="search" aria-label="Search custom palette"
                            /></label>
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
                                        ><span class="palette-item-label grid gap-1 min-w-0 w-full text-sm font-medium leading-[1.4] wrap-anywhere"
                                            >{{ row.item.name }}<small style="color: var(--p-text-muted-color, var(--p-text-muted-color))" class="text-xs font-normal leading-[1.4]">{{ row.item.description }}</small>
                                        </span>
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
                The item's definition is initially missing, so its focusable button explains why it is unavailable. Choose <strong>Register missing symbol</strong> and insert the recovered item. Its saved palette reference does not need a new item
                ID.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                This fragment belongs inside a root with <i>#palette="pDiagramPaletteRoot"</i> and its required inputs. <i>palette.setQuery(value)</i> applies the search; ignore input events during IME composition, as
                <i>p-diagram-palette-filters-ui</i> does. <i>palette.insert(id, event)</i> inserts at the center of the target and <i>palette.beginPointer(event, id)</i> starts a drag placement; wire them to <i>click</i> and <i>pointerdown</i> of the
                item button. Keep an unavailable button focusable with <i>aria-disabled</i> and its reason, instead of implementing another insertion controller. Keep names and previews in stable rows; expose each item's reason through its title and
                accessible description. Place <i>p-diagram-palette-feedback-ui</i> below the list to show each distinct current unavailable reason once. It replaces ready feedback while rows are blocked and clears the warnings reactively when
                availability returns. Custom slots retain the full <i>disabled</i> and <i>reason</i> context.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Public root state/action</th>
                            <th>UI responsibility</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>query()</i>, <i>setQuery(value)</i></td>
                            <td>Read or set search text</td>
                        </tr>
                        <tr>
                            <td><i>categoryChoices()</i>, <i>category()</i>, <i>setCategory(value)</i></td>
                            <td>Category choices/counts; empty choice returns to all</td>
                        </tr>
                        <tr>
                            <td><i>rows()</i>, <i>groups()</i></td>
                            <td>Current page of item, preview and availability data</td>
                        </tr>
                        <tr>
                            <td><i>isExpanded(name)</i>, <i>toggle(name)</i></td>
                            <td>Local group expansion</td>
                        </tr>
                        <tr>
                            <td><i>pagination()</i>, <i>page(delta)</i></td>
                            <td>Result counts and bounded previous/next navigation</td>
                        </tr>
                        <tr>
                            <td><i>placementState()</i></td>
                            <td>Current insertion status and reason</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Thumbnails and drag previews render inert scene graphics. They do not instantiate application node components. The inserted node uses its normal content renderer.</p>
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
export class PaletteCustomizeItemsOrTheWholeUiDoc {
    code1 = {
        html: `<input pInputText pDiagramPaletteSearchInput type="search" aria-label="Search custom palette" />
@for (row of palette.rows(); track row.item.id) {
<button pButton type="button" (click)="palette.insert(row.item.id, $any($event))" (pointerdown)="palette.beginPointer($event, row.item.id)" [attr.aria-disabled]="row.disabled || null" [attr.aria-label]="'Insert ' + row.item.name" [attr.title]="row.reason || row.item.description" [attr.aria-description]="row.reason || null">
    <svg [pDiagramThumbnail]="row.thumbnail" preserveAspectRatio="xMidYMid meet"></svg>
    <span>{{ row.item.name }}</span>
</button>
}
<p-diagram-palette-feedback-ui />`
    };

    readonly store = signal(createStore());

    readonly feedback = signal('Ready.');
    readonly registry = createDiagramSymbolRegistry();
    readonly library = createDiagramLibraryPalette([createDiagramBasicLibrary()]);
    readonly definition = this.library.symbols[0];
    readonly collection = createDiagramPaletteCollection({ ...this.library, items: this.library.items.slice(0, 1), symbols: [] });
    readonly registered = signal(false);
    private release: (() => void) | undefined;
    restore(): void {
        if (this.registered()) return;

        this.release = this.registry.register(this.definition);
        this.registered.set(true);
        this.feedback.set('Definition registered. The existing palette item is available again.');
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.collection.dispose();
            this.release?.();
            this.store().dispose();
            this.registry.dispose();
        });
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.release?.();
        this.release = undefined;
        this.registered.set(false);
        this.feedback.set('Missing-definition example restored.');
    }
}
