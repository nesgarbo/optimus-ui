import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiagramCommandButton, DiagramModule, DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import type { DiagramModel, DiagramNodeRecord, DiagramStructureCommand } from '@openng/optimus-ui/types/diagram';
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
        id: 'group-ownership-demo-document',
        pages: [
            { id: 'page', name: 'Requests' },
            { id: 'detail-page', name: 'Details' }
        ],
        layers: [
            { id: 'layer', pageId: 'page', name: 'Content' },
            { id: 'detail-layer', pageId: 'detail-page', name: 'Details' }
        ],
        nodes: [node('request', 'Receive request', 50, 110), node('review', 'Review request', 230, 110), { ...node('team', 'Review team', 450, 45, 250, 230), type: 'container', rotation: 10, container: {} }],
        connectors: [
            { id: 'review-flow', type: 'polyline', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'request' }, target: { kind: 'node', nodeId: 'review' }, waypoints: [], labels: [], targetDecorator: { kind: 'arrow', size: 10 } }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid Group and reparent fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-groups-ownership-doc',
    imports: [DiagramDemoControlRow, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select, AppCode, AppDocSectionText],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Choose Group request and review, then Ungroup work set. The cards and their internal connector keep their world placement while the saved ownership changes. Transfer Request to Review team, then inspect its world body position. The
                transfer changes the ownership; it does not place the card at the center of the destination.
            </p>
        </app-docsectiontext>
        @for (current of [store()]; track current) {
            <div class="card p-0! overflow-hidden">
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Group and reparent controls">
                        <diagram-demo-control-row class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Group and reparent actions">
                            <button pButton class="demo-action" type="button" (click)="group(root)">Group request and review</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="run(root, { kind: 'ungroup', id: 'work-set' })">Ungroup work set</button
                            ><label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="groupownership-control-1"
                                ><span id="groupownership-control-1-label">Transfer destination</span
                                ><p-select
                                    ariaLabelledBy="groupownership-control-1-label"
                                    inputId="groupownership-control-1"
                                    class="w-44 max-w-full"
                                    ariaLabel="Transfer destination"
                                    [options]="destinations"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="destination()"
                                    (ngModelChange)="destination.set($event)"
                                    appendTo="body" /></label
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="transfer(root)">Transfer request</button>
                        </diagram-demo-control-row>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Group the two cards, then Ungroup or transfer Request to Review team. Their world placement is retained while saved parent-local coordinates change. Try a normal card or another page as the destination to read atomic
                        rejection; Undo restores ownership.
                    </p>

                    <strong *pDiagramNodeDef="'task'; let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <div *pDiagramNodeDef="'container'; let node = node" class="container-content p-3 text-left" [style.width.px]="node.bounds.width" [style.height.px]="node.bounds.height">
                        <strong class="text-sm font-semibold leading-[1.35] wrap-anywhere">{{ node.data?.['title'] }}</strong>
                    </div>
                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Group and reparent canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            </div>
        }
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>session.structure.execute(command)</i> uses the atomic structural editor, and <i>availability(command)</i> reports whether the same command can run now. Grouping needs a complete new node with <i>container: &#123;&#125;</i> and a
                unique identity. A selected ancestor absorbs its selected descendants, so you do not reparent each child.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                A destination must be a container with a compatible page and layer. A null <i>parentId</i> moves the roots to page space, and the optional <i>pageId</i> and <i>layerId</i> choose the destination explicitly. World body frames, ports
                and labels are rebased through rotated parents. Free connector endpoints, waypoints, explicit Bézier controls and absolute labels rebase with their owner, while path-label offsets stay vectors. Nested children keep their local
                coordinates.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                Try the Review card destination to see an invalid owner. Try Details page with only one linked card: a surviving connector cannot cross independent pages, so the whole relocation rejects. Moving a complete subgraph also moves its
                internal edges and updates the navigation references. Ownership cycles, incompatible layers, missing IDs and locked destinations reject atomically, and ungrouping rejects a container that an endpoint or a navigation reference uses.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GroupsOwnershipDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    summary(root: DiagramRoot): string {
        const request = this.snapshot().nodes.find((node) => node.id === 'request');
        const body = root.scene()?.nodes.find((node) => node.id === 'request')?.worldBounds;

        return (
            'Request owner: ' +
            (request?.parentId ? (this.snapshot().nodes.find((node) => node.id === request.parentId)?.data?.['title'] ?? request.parentId) : request ? 'page' : 'missing; Reset restores it') +
            (body ? ' · world body ' + body.x.toFixed(1) + ', ' + body.y.toFixed(1) : '') +
            (this.feedback() ? ' · ' + this.feedback() : '')
        );
    }
    readonly destination = signal('team');
    readonly destinations = [
        { label: 'Review team container', value: 'team' },
        { label: 'Review card (invalid owner)', value: 'review' },
        { label: 'Details page (one linked card)', value: 'detail-page' }
    ];
    group(root: DiagramRoot): void {
        const group: DiagramNodeRecord = {
            id: 'work-set',
            type: 'container',
            pageId: 'page',
            layerId: 'layer',
            bounds: { x: 35, y: 65, width: 330, height: 145 },
            rotation: 0,
            ports: [],
            labels: [],
            container: { sizing: 'children', padding: 12 },
            data: { title: 'Work set' }
        };

        this.run(root, { kind: 'group', ids: ['request', 'review'], group });
    }
    transfer(root: DiagramRoot): void {
        this.run(root, this.destination() === 'detail-page' ? { kind: 'reparent', ids: ['request'], parentId: null, pageId: 'detail-page', layerId: 'detail-layer' } : { kind: 'reparent', ids: ['request'], parentId: this.destination() });
    }
    run(root: DiagramRoot, command: DiagramStructureCommand): void {
        const result = root.session().structure.execute(command);

        this.feedback.set(result.diagnostics[0]?.message ?? 'Ownership ' + result.status);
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
        this.destination.set('team');
    }
}
