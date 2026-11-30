import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal, untracked, viewChild } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramExplorerUI, DiagramModule, DiagramRoot } from '@openng/optimus-ui/diagram';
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
        id: 'graph-explorer-demo-document',
        pages: [
            { id: 'page', name: 'Requests' },
            { id: 'archive-page', name: 'Archive' }
        ],
        layers: [
            { id: 'layer', pageId: 'page', name: 'Flow' },
            { id: 'audit-layer', pageId: 'page', name: 'Audit', visible: false },
            { id: 'archive-layer', pageId: 'archive-page', name: 'Archive' }
        ],
        nodes: [
            node('request', 'Receive request', 40, 90, 140, 70),
            node('far-review', 'Remote review', 1200, 90, 140, 70),
            { ...node('backlog', 'Backlog', 260, 240, 240, 160), type: 'container', container: { clip: true } },
            { ...node('queued', 'Queued review', 40, 60, 140, 60), parentId: 'backlog' },
            { ...node('audit', 'Audit request', 700, 230, 140, 70), layerId: 'audit-layer' },
            { ...node('other-page', 'Archived request', 100, 100), pageId: 'archive-page', layerId: 'archive-layer' }
        ],
        connectors: [
            {
                id: 'review-flow',
                type: 'polyline',
                pageId: 'page',
                layerId: 'layer',
                source: { kind: 'node', nodeId: 'request' },
                target: { kind: 'node', nodeId: 'far-review' },
                waypoints: [],
                labels: [{ id: 'flow-title', text: 'Request review', position: { x: 0, y: 0 }, path: { fraction: 0.5, offset: -14 } }],
                targetDecorator: { kind: 'arrow', size: 10 }
            }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid Graph explorer fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-search-and-reveal-explorer-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, DiagramExplorerUI, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                In <b>Graph explorer</b>, search <i>Remote review</i>. <b>Select</b> changes the selection and keeps the view; <b>Reveal and focus</b> selects, focuses and recenters on the offscreen task. Go back to the nearby tasks to compare.
                Search <i>Backlog</i> or <i>Request review</i> to see the containment context apart from the graph connections.
            </p>
        </app-docsectiontext>
        @for (current of [store()]; track current) {
            <div class="card p-0! overflow-hidden">
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Graph explorer controls">
                        <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Graph explorer actions">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="toggleBacklog(root)" [attr.aria-pressed]="collapsed()">{{ collapsed() ? 'Expand Backlog' : 'Collapse Backlog' }}</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="toggleAudit(root)" [attr.aria-pressed]="auditVisible()">
                                {{ auditVisible() ? 'Hide Audit layer' : 'Show Audit layer' }}</button
                            ><button pButton class="demo-action" type="button" (click)="root.session().fit(['request', 'backlog'])">Return to nearby tasks</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        In Graph explorer, search Remote review. Select changes the selection; Reveal and focus also recenters and focuses the canvas. Backlog ancestry is containment, while Request review is a connection. Collapse Backlog or hide
                        Audit to inspect unavailable results; their records remain saved.
                    </p>

                    <strong *pDiagramNodeDef="'task'; let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <div *pDiagramNodeDef="'container'; let node = node" class="container-content p-3 text-left" [style.width.px]="node.bounds.width" [style.height.px]="node.bounds.height">
                        <strong class="text-sm font-semibold leading-[1.35] wrap-anywhere">{{ node.data?.['title'] }}</strong>
                    </div>
                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" #viewport="pDiagramViewport" label="Graph explorer canvas" [autoFit]="false" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                    <div class="explorer-space px-4 pt-0 pb-4 overflow-auto max-h-96"><p-diagram-explorer-ui [canvas]="viewport" /></div>
                </p-diagram-root>
            </div>
        }
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>p-diagram-explorer-ui</i> lives under a root. Its required <i>canvas</i> input is the actual viewport reference; the explorer uses it to give the keyboard focus back to the canvas after a reveal. The example puts it above the
                canvas without the editor shell. Querying and actions come from <i>DiagramExplorerModel</i>, which you can also use to build your own result list.
            </p>
            <p>
                The explorer queries the active page in batches of 20. Editing the search resets the offset and the feedback; Previous and Next page through the current matches. The list contains record summaries, not mounted copies of node
                components, so
                <i>Remote review</i> can be found before its rich view exists. The Archive page stays outside the query of this page.
            </p>
        </app-docsectiontext>
    `
})
export class SearchAndRevealExplorerDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    summary(root: DiagramRoot): string {
        const state = root.interaction();
        const name = (id: string) => this.snapshot().nodes.find((node) => node.id === id)?.data?.['title'] ?? this.snapshot().connectors.find((edge) => edge.id === id)?.labels[0]?.text ?? id;

        return 'Selected: ' + (state.selectedIds.map(name).join(', ') || 'none') + ' · focused: ' + (state.focusedId ? name(state.focusedId) : 'none') + (this.feedback() ? ' · ' + this.feedback() : '');
    }
    readonly collapsed = computed(() => !!this.snapshot().nodes.find((node) => node.id === 'backlog')?.container?.collapsed);
    readonly auditVisible = computed(() => this.snapshot().layers.find((layer) => layer.id === 'audit-layer')?.visible !== false);
    toggleBacklog(root: DiagramRoot): void {
        const node = this.snapshot().nodes.find((node) => node.id === 'backlog');

        if (!node?.container) {
            this.feedback.set('Reset to restore Backlog.');

            return;
        }

        const result = root.session().structure.execute({ kind: 'container', id: 'backlog', value: { ...node.container, collapsed: !node.container.collapsed } });

        this.feedback.set(result.diagnostics[0]?.message ?? 'Backlog ' + result.status);
    }
    toggleAudit(root: DiagramRoot): void {
        const layer = this.snapshot().layers.find((layer) => layer.id === 'audit-layer');

        if (!layer) {
            this.feedback.set('Reset to restore the Audit layer.');

            return;
        }

        const result = root.session().structure.execute({ kind: 'layer-update', id: layer.id, changes: { visible: layer.visible === false } });

        this.feedback.set(result.diagnostics[0]?.message ?? 'Audit visibility ' + result.status);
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
                root.session().fit(['request', 'backlog']);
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
    }
}
