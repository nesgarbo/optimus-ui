import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import {
    DiagramCommandButton,
    DiagramContextMenu,
    DiagramContextMenuDef,
    DiagramInspector,
    DiagramInspectorDef,
    DiagramModule,
    type DiagramRoot,
    DiagramTooltip,
    DiagramTooltipDef,
    DiagramTooltipTrigger,
    DiagramUserHandle,
    DiagramUserHandleDef,
    createDiagramStore
} from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'overlay-templates-demo-document',
        pages: [{ id: 'page', name: 'Request review' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Workflow' }],
        nodes: [
            { id: 'request', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 45, y: 90, width: 170, height: 96 }, rotation: 0, ports: [], labels: [], data: { title: 'Review request', detail: 'Confirm scope' } },
            { id: 'decision', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 340, y: 90, width: 170, height: 96 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve request', detail: 'Share the outcome' } }
        ],
        connectors: [
            { id: 'review-flow', type: 'polyline', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'request' }, target: { kind: 'node', nodeId: 'decision' }, waypoints: [], labels: [], targetDecorator: { kind: 'arrow', size: 10 } }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid overlay-templates-demo-document fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-overlay-templates-replace-a-handle-menu-and-tooltip-doc',
    imports: [
        AppCode,
        AppDocSectionText,
        DiagramModule,
        DiagramCommandButton,
        ButtonDirective,
        DiagramUserHandle,
        DiagramUserHandleDef,
        DiagramContextMenu,
        DiagramContextMenuDef,
        DiagramTooltip,
        DiagramTooltipDef,
        DiagramTooltipTrigger,
        DiagramInspector,
        DiagramInspectorDef
    ],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Select a task for the custom Duplicate handle. Open the context menu with a right-click or the Context Menu key. Hover or focus Help for a root-scoped tooltip.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Overlay templates controls">
                        <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Overlay templates choices">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="root.session().select(['request'])">Select request</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramTooltip="The custom overlays use the same root commands and focus restoration.">Help</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <ng-container *pDiagramNodeDef="'task'; let node = node">
                        @if (!node.labels.length) {
                            <strong class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                        }
                    </ng-container>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Select a node to reveal its custom Duplicate handle. Right-click the canvas or use the Context Menu key for the custom menu. Hover or focus Help for a root-scoped tooltip. Runtime parts own placement, command checks and
                        dismissal.
                    </p>

                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Overlay templates canvas" [autoFit]="true">
                        <p-diagram-user-handle commandId="duplicate"
                            ><button *pDiagramUserHandleDef="let handle" pButton type="button" [disabled]="!handle.command.available" [title]="handle.command.reason" (click)="handle.execute()">
                                Duplicate {{ handle.node?.id === 'request' ? 'request' : 'task' }}
                            </button></p-diagram-user-handle
                        >
                        <p-diagram-context-menu [defaultPresentation]="false" label="Review menu" [commandIds]="menuCommands"
                            ><div class="review-menu" *pDiagramContextMenuDef="let menu">
                                @for (command of menu.commands; track command.id) {
                                    <button
                                        pButton
                                        [text]="true"
                                        [severity]="command.id === 'delete' ? 'danger' : 'secondary'"
                                        type="button"
                                        role="menuitem"
                                        tabindex="-1"
                                        [attr.aria-disabled]="!command.available"
                                        [title]="command.reason || command.description"
                                        (click)="menu.execute(command.id)"
                                    >
                                        {{ command.label }}
                                    </button>
                                }
                                <button pButton severity="secondary" [text]="true" type="button" role="menuitem" tabindex="-1" (click)="menu.close()">Close</button>
                            </div></p-diagram-context-menu
                        >
                    </p-diagram-viewport>
                    <p-diagram-tooltip
                        ><span
                            style="max-width: 20rem; background: var(--p-diagram-background); color: var(--p-diagram-color); border-radius: var(--p-diagram-border-radius)"
                            *pDiagramTooltipDef="let tooltip"
                            class="tooltip-copy p-3 block border border-[var(--p-diagram-border-color)]"
                            >{{ tooltip.text }}</span
                        ></p-diagram-tooltip
                    >
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                    <div class="overlay-inspector px-4 pt-0 pb-4 overflow-auto max-h-96">
                        <p-diagram-inspector [commandIds]="inspectorCommands"
                            ><ng-container *pDiagramInspectorDef="let inspector"
                                ><p>{{ inspector.selectedIds.length }} selected records · {{ inspector.nodes.length }} selected scene nodes</p>
                                @for (command of inspector.commands; track command.id) {
                                    <button pButton type="button" [disabled]="!command.available" [title]="command.reason" (click)="inspector.execute(command.id)">{{ command.label }}</button>
                                }
                            </ng-container></p-diagram-inspector
                        >
                    </div>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Runtime part / definition</th>
                            <th>Context</th>
                            <th>Placement / input</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DiagramUserHandle</i> / <i>pDiagramUserHandleDef</i></td>
                            <td><i>command</i>, scene <i>node</i>, <i>position</i>, <i>execute()</i></td>
                            <td>Required <i>commandId</i>; optional <i>nodeId</i> defaults to the first selection. Offset defaults <i>&#123;x:0,y:-12&#125;</i> in screen pixels. Place inside viewport.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramContextMenu</i> / <i>pDiagramContextMenuDef</i></td>
                            <td><i>commands</i>, <i>execute(id)</i>, <i>close()</i></td>
                            <td><i>commandIds</i>, <i>label='Diagram commands'</i>. Place inside viewport; browser popover/top-layer presentation.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramTooltip</i> / <i>pDiagramTooltipDef</i></td>
                            <td><i>text</i></td>
                            <td>One root-scoped renderer; <i>[pDiagramTooltip]="text"</i> on an invoker supplies its anchor.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramInspector</i> / <i>pDiagramInspectorDef</i></td>
                            <td>Selection IDs, scene nodes, command states and authoring methods</td>
                            <td>In any root-descendant panel; it is not a floating viewport inspector by itself.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Definitions expose their context as <i>$implicit</i>, <i>context</i> and named fields. Use <i>*pDiagramUserHandleDef="let handle"</i>, <i>*pDiagramContextMenuDef="let menu"</i> or <i>*pDiagramTooltipDef="let tooltip"</i> for the
                implicit context. Put the directive on the existing content element, or on <i>ng-container</i> when the slot contains siblings, text or a control-flow block. Template content for Inspector/Menu/Tooltip replaces default content;
                user-handle projected content appends after its template/default button.
            </p>
        </app-docsectiontext>
    `,
    styles: [
        `
            .review-menu {
                display: grid;
                gap: 0.125rem;
                width: min(14rem, calc(100vw - 2rem));
                padding: 0.375rem;
                background: var(--p-diagram-background);
                color: var(--p-diagram-color);
                border: 1px solid var(--p-diagram-border-color);
                border-radius: var(--p-diagram-overlay-border-radius);
            }
            .review-menu button {
                justify-content: flex-start;
                min-height: 2.5rem;
                width: 100%;
                text-align: start;
            }
            .review-menu button[aria-disabled='true'] {
                opacity: 0.5;
                cursor: not-allowed;
            }
        `
    ],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class OverlayTemplatesReplaceAHandleMenuAndTooltipDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    summary(root: DiagramRoot): string {
        const state = root.interaction();

        return state.selectedIds.length + ' selected · ' + (this.feedback() || 'Changes use the shared model and history.');
    }
    readonly inspectorCommands = ['fit-selection'];
    readonly menuCommands = ['duplicate', 'delete', 'undo', 'fit'];
    constructor() {
        inject(DestroyRef).onDestroy(() => {
            this.store().dispose();
        });
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.revision.set(0);
        this.feedback.set('');
    }
}
