import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramModule, queryDiagramSemanticPage, type DiagramRoot } from '@openng/optimus-ui/diagram';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import type { DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const node = (id: string, title: string, x: number, y: number, width = 120, height = 64): DiagramNodeRecord => ({
        id,
        type: 'task',
        pageId: 'page',
        layerId: 'layer',
        bounds: { x, y, width, height },
        rotation: 0,
        ports: [],
        labels: [],
        data: { title }
    });
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'semantic-query-demo-document',
        pages: [{ id: 'page', name: 'Requests' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: Array.from({ length: 12 }, (_, index) => node('task-' + (index + 1), (index % 2 ? 'Deliver request ' : 'Review request ') + (index + 1), 40 + (index % 4) * 150, 50 + Math.floor(index / 4) * 90)),
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid Page query fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-search-and-reveal-query-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, InputText, InputNumber, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Change <b>Search text</b>, <b>Result limit</b> or <b>Result offset</b>. <i>Review</i> matches the named review tasks; clear the text to list all records. The result count tells apart the returned entries, the matching records and the
                total of the page.
            </p>
        </app-docsectiontext>
        @for (current of [store()]; track current) {
            <div class="card p-0! overflow-hidden">
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision)">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Page query controls">
                        <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Page query actions">
                            <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">Search text<input pInputText aria-label="Search text" [ngModel]="search()" (ngModelChange)="search.set($event)" /></label
                            ><label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal"
                                >Result limit<p-inputnumber ariaLabel="Result limit" [ngModel]="limit()" (ngModelChange)="setLimit($event)" [min]="1" [max]="50" [useGrouping]="false" /></label
                            ><label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal"
                                >Result offset<p-inputnumber ariaLabel="Result offset" [ngModel]="offset()" (ngModelChange)="setOffset($event)" [min]="0" [max]="50" [useGrouping]="false"
                            /></label>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Search the current page by name, label, ID, layer, ancestry or connected item text. Change the result limit or offset to inspect the public query response. The result list is record data and does not require mounted rich
                        views. Results come from the public page query.
                    </p>

                    <strong *pDiagramNodeDef="'task'; let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>

                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Page query canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                    <section class="query-results px-4 pt-0 pb-4 overflow-auto max-h-96" aria-label="Page query results">
                        @let pageResult = result(root);
                        <p>{{ pageResult.matching }} of {{ pageResult.total }} on {{ pageResult.pageName }} · offset {{ pageResult.offset }}</p>
                        <ol class="pl-6 m-0">
                            @for (entry of pageResult.entries; track entry.kind + ':' + entry.id) {
                                <li>
                                    <strong class="text-sm font-semibold leading-[1.35] wrap-anywhere">{{ entry.name }}</strong> · {{ entry.context }} · {{ entry.relationship }}
                                </li>
                            } @empty {
                                <li>No matching records. Try Review or clear the text.</li>
                            }
                        </ol>
                    </section>
                </p-diagram-root>
            </div>
        }
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>search</i> is a trimmed, case-insensitive substring, capped at 200 characters. It matches node names (the title, the first nonempty label or the ID), labels, port IDs and titles, the record ID, the layer name, the names of the
                ancestors and the text of connected items. It is a text query, not a relevance index and not a type or tag filter language.
            </p>
            <p>
                The default limit is 20; it is floored and bounded to 1-50, and a zero falls back to 20. The offset is floored and nonnegative, and is clamped to the last available result page; no match gives an offset of zero. The query walks the
                nodes of the current page and then its connectors in model order, and returns at most the requested number of summaries. That bounds what comes back, while the query still scans the records of the page.
            </p>
            <p>
                The <i>entries</i> expose <i>id</i>, <i>kind</i>, <i>name</i>, <i>context</i>, <i>relationship</i>, <i>available</i> and an optional <i>unavailableReason</i>. The layer and the ancestry form the context, and the incoming and outgoing
                summaries are the relationships; a connection is never turned into a tree child. The optional <i>text</i> overrides the localized summaries. Supply <i>isVisible(id)</i> from the active geometry when the clipping or collapse of the
                runtime must decide visibility.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class SearchAndRevealQueryDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    summary(root: DiagramRoot): string {
        const result = this.result(root);

        return result.entries.length + ' returned entries · ' + result.matching + ' matches · search is current-page only';
    }
    readonly search = signal('Review');
    readonly limit = signal(3);
    readonly offset = signal(0);
    result(root: DiagramRoot) {
        root.scene();

        return queryDiagramSemanticPage(this.snapshot(), 'page', { search: this.search(), limit: this.limit(), offset: this.offset(), isVisible: (id) => root.session().geometry.isVisible(id) });
    }
    setLimit(value: number | null): void {
        if (value !== null && Number.isFinite(value) && value >= 1 && value <= 50) this.limit.set(value);
    }
    setOffset(value: number | null): void {
        if (value !== null && Number.isFinite(value) && value >= 0 && value <= 50) this.offset.set(value);
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.revision.set(0);
        this.search.set('Review');
        this.limit.set(3);
        this.offset.set(0);
    }

    code = {
        typescript: `import { queryDiagramSemanticPage } from '@openng/optimus-ui/diagram';
import type { DiagramSemanticQuery } from '@openng/optimus-ui/types/diagram';

const query: DiagramSemanticQuery = { search: 'Review', offset: 0, limit: 5 };
// queryDiagramSemanticPage(store.getSnapshot(), activePageId, query)
// returns pageName, total, matching, offset and entries.`
    };
}
