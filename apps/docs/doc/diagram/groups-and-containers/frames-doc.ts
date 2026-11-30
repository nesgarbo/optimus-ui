import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { DiagramCommandButton, DiagramModule, DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import { ButtonDirective } from '@openng/optimus-ui/button';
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
        id: 'visual-frames-demo-document',
        pages: [{ id: 'page', name: 'Requests' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            { ...node('frame', 'Review area', 35, 50, 360, 210), type: 'frame', frame: true, labels: [{ id: 'frame-title', text: 'Review area · visual frame', position: { x: 15, y: 25 } }] },
            node('request', 'Receive request', 65, 115),
            node('review', 'Review request', 240, 115)
        ],
        connectors: [
            { id: 'review-flow', type: 'polyline', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'request' }, target: { kind: 'node', nodeId: 'review' }, waypoints: [], labels: [], targetDecorator: { kind: 'arrow', size: 10 } }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid Visual frames fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-groups-frames-doc',
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, AppCode, AppDocSectionText],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>The cards lie visually inside Review area but still belong to page space. Select the frame border, then try parenting a card to it or connecting to it. Both are invalid for a visual frame.</p>
        </app-docsectiontext>
        @for (current of [store()]; track current) {
            <div class="card p-0! overflow-hidden">
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Visual frames controls">
                        <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Visual frames actions">
                            <button pButton class="demo-action" type="button" (click)="root.session().select(['frame']); root.session().focus('frame')">Select frame border</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="parent(root)">Try parenting request to frame</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="connect(root)">Try connection to frame</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        These cards sit visually within a root frame and still belong to page space. Pick the frame border; its interior leaves the cards accessible. A frame cannot own children, act as a connector endpoint or become a routing
                        obstacle.
                    </p>

                    <strong *pDiagramNodeDef="'task'; let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <span *pDiagramNodeDef="'frame'"></span>
                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Visual frames canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            </div>
        }
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>frame: true</i> is a root visual artifact that is picked by its border only. It has no structural children, ports, pool or attachment, it cannot be a connector endpoint, and it never becomes a routing obstacle. Use an ordinary
                container for those ownership tasks; adding a frame does not change the graph beneath it.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GroupsFramesDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    summary(root: DiagramRoot): string {
        root.interaction();
        const request = this.snapshot().nodes.find((node) => node.id === 'request');

        return 'Request owner: ' + (request ? (request.parentId ?? 'page space') : 'missing; Reset restores it') + ' · ' + this.snapshot().connectors.length + ' saved connectors' + (this.feedback() ? ' · ' + this.feedback() : '');
    }
    parent(root: DiagramRoot): void {
        const result = root.session().structure.execute({ kind: 'reparent', ids: ['request'], parentId: 'frame' });

        this.feedback.set(result.diagnostics[0]?.message ?? 'Frame ownership ' + result.status);
    }
    connect(root: DiagramRoot): void {
        const result = root.session().connections.execute({
            kind: 'create',
            connector: { id: 'frame-link', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'request' }, target: { kind: 'node', nodeId: 'frame' }, type: 'polyline', waypoints: [], labels: [] }
        });

        this.feedback.set(result.diagnostics[0]?.message ?? 'Frame endpoint ' + result.status);
    }
    constructor() {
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
