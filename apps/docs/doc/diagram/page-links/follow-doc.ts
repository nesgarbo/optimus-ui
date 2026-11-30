import { afterNextRender, afterRenderEffect, ChangeDetectionStrategy, Component, DestroyRef, inject, Injector, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramModule, DiagramRoot } from '@openng/optimus-ui/diagram';
import { Select } from '@openng/optimus-ui/select';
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
        id: 'page-links-demo-document',
        pages: [
            { id: 'page', name: 'Overview' },
            { id: 'details', name: 'Details' }
        ],
        layers: [
            { id: 'layer', pageId: 'page', name: 'Overview' },
            { id: 'details-layer', pageId: 'details', name: 'Details' }
        ],
        nodes: [
            { ...node('open-page', 'Open detail page', 60, 80, 170, 70), link: { pageId: 'details' } },
            { ...node('open-task', 'Open review task', 320, 80, 170, 70), link: { pageId: 'details', nodeId: 'detail-task' } },
            { ...node('context', 'Detail context', 60, 80, 160, 70), pageId: 'details', layerId: 'details-layer' },
            { ...node('detail-task', 'Review task', 900, 80, 140, 70), pageId: 'details', layerId: 'details-layer' }
        ],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid Page links fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-page-links-follow-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Choose <b>Detail page</b> and follow it to fit the destination page. Choose <b>Review task on Details</b> to reveal and focus that offscreen task. Selection stays a separate choice. <b>Unavailable link source</b> resolves no saved
                reference and leaves the page unchanged.
            </p>
        </app-docsectiontext>
        @for (current of [store()]; track current) {
            <div class="card p-0! overflow-hidden">
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" [pageId]="page()" (navigatePage)="navigate(root, $event)" (commit)="revision.set($event.revision); feedback.set('')">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Page links controls">
                        <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Page links actions">
                            <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="pagenavigation-control-1"
                                ><span id="pagenavigation-control-1-label">Link source</span
                                ><p-select
                                    ariaLabelledBy="pagenavigation-control-1-label"
                                    inputId="pagenavigation-control-1"
                                    class="w-44 max-w-full"
                                    ariaLabel="Link source"
                                    [options]="sources"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="source()"
                                    (ngModelChange)="source.set($event)"
                                    appendTo="body" /></label
                            ><button pButton class="demo-action" type="button" (click)="follow(root)">Follow saved link</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="navigate(root, { pageId: 'page' })">Back to overview</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Follow a page-only link to fit Details, or a task link to reveal and focus its offscreen destination. The root emits a navigation request; this host changes pageId and applies its own reveal policy after rendering. An
                        unavailable source emits no navigation event.
                    </p>

                    <strong *pDiagramNodeDef="'task'; let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>

                    @for (activePage of [page()]; track activePage) {
                        <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Page links canvas" [autoFit]="false" />
                    }
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            </div>
        }
        <app-code></app-code>
        <app-docsectiontext>
            <p>Store this value on the <i>link</i> of a node. <i>nodeId</i> is optional for page-only navigation.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Model validation requires the target page and, when it is supplied, a target node that belongs to that page. A surviving incoming link prevents a removal that would leave a dangling reference. Keep the IDs stable and apply link
                changes atomically with the related ownership edits. A linked node shows a small link mark; a double press on it, or Enter while it has the keyboard focus, asks the host to follow the link.
            </p>
        </app-docsectiontext>
    `
})
export class PageLinksFollowDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    summary(root: DiagramRoot): string {
        return (
            'Showing ' +
            (this.snapshot().pages.find((page) => page.id === this.page())?.name ?? 'unavailable page') +
            ' · focused ' +
            (root.interaction().focusedId ?? 'none') +
            ' · selection count ' +
            root.interaction().selectedIds.length +
            (this.feedback() ? ' · ' + this.feedback() : '')
        );
    }
    private readonly injector = inject(Injector);
    readonly page = signal('page');
    readonly source = signal('open-task');
    readonly sources = [
        { label: 'Detail page', value: 'open-page' },
        { label: 'Review task on Details', value: 'open-task' },
        { label: 'Unavailable link source', value: 'missing-source' }
    ];
    follow(root: DiagramRoot): void {
        const target = root.session().navigationTarget(this.source());

        root.followLink(this.source());
        if (!target) this.feedback.set('No saved link resolves for this source; the current page is retained.');
    }
    navigate(root: DiagramRoot, target: { pageId: string; nodeId?: string }): void {
        const model = this.snapshot();

        if (!model.pages.some((page) => page.id === target.pageId) || (target.nodeId && !model.nodes.some((node) => node.id === target.nodeId && node.pageId === target.pageId))) {
            this.feedback.set('The requested destination is unavailable; choose a current saved link.');

            return;
        }

        this.page.set(target.pageId);
        this.feedback.set(target.nodeId ? 'Host will reveal and focus the linked task.' : 'Host will fit the destination page.');
        afterNextRender(
            () => {
                if (root.store() !== this.store() || this.page() !== target.pageId || root.session().pageId !== target.pageId) return;

                if (target.nodeId) {
                    root.session().reveal(target.nodeId);
                    root.session().focus(target.nodeId);
                } else root.session().fit();
            },
            { injector: this.injector }
        );
    }
    readonly root = viewChild(DiagramRoot);
    private framedRoot: DiagramRoot | null = null;
    constructor() {
        afterRenderEffect(() => {
            const root = this.root();

            if (!root) return;

            const size = root.interaction().size;

            if (size.width <= 0 || size.height <= 0) return;

            untracked(() => {
                if (this.framedRoot === root) return;

                this.framedRoot = root;
                root.session().fit();
            });
        });
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.revision.set(0);
        this.feedback.set('');
        this.page.set('page');
        this.source.set('open-task');
    }

    code = {
        typescript: `import type { DiagramPageReference } from '@openng/optimus-ui/types/diagram';

const detailLink: DiagramPageReference = {
    pageId: 'details',
    nodeId: 'detail-task'
};`
    };
}
