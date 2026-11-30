import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import {
    DiagramCommandButton,
    DiagramModule,
    createDiagramBasicLibrary,
    createDiagramElectricalLibrary,
    createDiagramFlowchartLibrary,
    createDiagramNetworkLibrary,
    createDiagramProcessLibrary,
    createDiagramStore,
    createDiagramSymbolNode,
    createDiagramSymbolRegistry,
    createDiagramWorkflowLibrary
} from '@openng/optimus-ui/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

const libraries = [createDiagramBasicLibrary(), createDiagramFlowchartLibrary(), createDiagramNetworkLibrary(), createDiagramElectricalLibrary(), createDiagramProcessLibrary(), createDiagramWorkflowLibrary()];
const initialSymbol = libraries.find((library) => library.id === 'flowchart')!.symbols.find((symbol) => symbol.id === 'flowchart.process')!;

function createStore() {
    const nodes = [createDiagramSymbolNode(initialSymbol, { id: 'preview', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 180, height: 120 }, data: { title: initialSymbol.name } })];
    const result = createDiagramStore({ schemaVersion: 1, id: 'builtin-symbol-catalog', pages: [{ id: 'page', name: 'Symbols' }], layers: [{ id: 'layer', pageId: 'page', name: 'Artwork' }], nodes, connectors: [] });

    if (result.ok === false) throw new Error('Invalid symbol model.');

    return result.value;
}

@Component({
    selector: 'diagram-symbols-built-in-families-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Choose a family and symbol, then <strong>Show symbol</strong>. <strong>Undo</strong> restores the previous preview node. The selectors describe your next choice; Undo changes the model without changing that choice. The catalog uses an
                application-owned store transaction to replace this example's preview record; it is not the recommended gateway for interactive editor insertion or updates. Use the session gateway shown under Creating a node for editor insertion.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="current" pageId="page" [symbols]="registry">
                    <div class="controls p-4 m-0 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Built-in symbol catalog controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="builtin-family">Family</label
                                ><p-select
                                    class="w-44 max-w-full"
                                    inputId="builtin-family"
                                    ariaLabel="Symbol family"
                                    [options]="familyOptions"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="familyId()"
                                    (ngModelChange)="changeFamily($event)"
                                    appendTo="body"
                                />
                            </div>
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="builtin-symbol">Symbol</label
                                ><p-select
                                    class="w-44 max-w-full"
                                    inputId="builtin-symbol"
                                    ariaLabel="Symbol"
                                    [options]="symbolOptions()"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="symbolId()"
                                    (ngModelChange)="symbolId.set($event)"
                                    appendTo="body"
                                />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="showSymbol()">Show symbol</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Choose a family and symbol, then Show symbol. These are original illustrative drawings; they do not install notation semantics.</p>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Built-in symbol catalog" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The library factories are optional exports from <i>&#64;openng/optimus-ui/diagram</i>. Each returns a <i>DiagramSymbolLibrary</i> with metadata and a <i>symbols</i> array. Import only the families your application uses. There is no
                automatically registered global catalog.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Factory</th>
                            <th>Family</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>createDiagramBasicLibrary()</i></td>
                            <td>Basic shapes</td>
                        </tr>
                        <tr>
                            <td><i>createDiagramFlowchartLibrary()</i></td>
                            <td>Flowchart</td>
                        </tr>
                        <tr>
                            <td><i>createDiagramNetworkLibrary()</i></td>
                            <td>Network</td>
                        </tr>
                        <tr>
                            <td><i>createDiagramElectricalLibrary()</i></td>
                            <td>Electrical</td>
                        </tr>
                        <tr>
                            <td><i>createDiagramProcessLibrary()</i></td>
                            <td>P&amp;ID process</td>
                        </tr>
                        <tr>
                            <td><i>createDiagramWorkflowLibrary()</i></td>
                            <td>Workflow</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>These are original illustrative drawings. Choosing an electrical or process symbol does not add engineering certification, execution behavior or notation validation. Domain editors have their own supported profiles.</p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SymbolsBuiltInFamiliesDoc {
    readonly registry = createDiagramSymbolRegistry();
    readonly store = signal(createStore());
    readonly feedback = signal('Flowchart process preview.');
    readonly familyId = signal('flowchart');
    readonly symbolId = signal(initialSymbol.id);
    readonly familyOptions = libraries.map((library) => ({ label: library.name, value: library.id }));
    readonly symbolOptions = computed(() => libraries.find((library) => library.id === this.familyId())!.symbols.map((symbol) => ({ label: symbol.name, value: symbol.id })));
    private transaction = 0;

    constructor() {
        for (const library of libraries) for (const definition of library.symbols) this.registry.register(definition);
        inject(DestroyRef).onDestroy(() => {
            this.registry.dispose();
            this.store().dispose();
        });
    }

    changeFamily(id: string): void {
        const library = libraries.find((library) => library.id === id);

        if (!library) return;

        this.familyId.set(id);
        this.symbolId.set(library.symbols[0].id);
    }

    showSymbol(): void {
        const definition = libraries.flatMap((library) => library.symbols).find((symbol) => symbol.id === this.symbolId());

        if (!definition) return;

        const node = createDiagramSymbolNode(definition, { id: 'preview', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 180, height: 120 }, data: { title: definition.name } });
        const result = this.store().transact({ id: `catalog-${++this.transaction}`, origin: { kind: 'api' }, commands: [{ kind: 'replace', collection: 'nodes', record: node }] });

        this.feedback.set(result.diagnostics[0]?.message ?? `${definition.name}: ${result.status}. Intrinsic ${definition.width} × ${definition.height}, displayed 180 × 120.`);
    }

    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.familyId.set('flowchart');
        this.symbolId.set(initialSymbol.id);
        this.transaction = 0;
        this.feedback.set('Flowchart process preview restored.');
    }
}
