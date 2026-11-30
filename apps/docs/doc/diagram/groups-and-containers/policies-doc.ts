import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DiagramCommandButton, DiagramModule, DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import type { DiagramContainer, DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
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
        id: 'container-policies-demo-document',
        pages: [{ id: 'page', name: 'Requests' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [{ ...node('team', 'Review team', 50, 65, 260, 200), type: 'container', container: {} }, { ...node('request', 'Review request', 190, 85, 140, 64), parentId: 'team' }, node('archive', 'Archive request', 460, 150)],
        connectors: [
            { id: 'review-flow', type: 'polyline', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'request' }, target: { kind: 'node', nodeId: 'archive' }, waypoints: [], labels: [], targetDecorator: { kind: 'arrow', size: 10 } }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid Container policies fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-groups-policies-doc',
    imports: [DiagramDemoControlRow, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select, AppCode, AppDocSectionText],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                The request starts partly outside its team. Apply Size to children to derive larger extents, Clip child paint to hide the overflow, or Collapse team to hide the subtree. Keep children inside rejects the authored overflow, so choose
                Move child inside before applying that policy. Undo restores the saved operation.
            </p>
        </app-docsectiontext>
        @for (current of [store()]; track current) {
            <div class="card p-0! overflow-hidden">
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Container policies controls">
                        <diagram-demo-control-row class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Container policies actions">
                            <label class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="containerpolicies-control-1"
                                ><span id="containerpolicies-control-1-label">Container behavior</span
                                ><p-select
                                    ariaLabelledBy="containerpolicies-control-1-label"
                                    inputId="containerpolicies-control-1"
                                    class="w-44 max-w-full"
                                    ariaLabel="Container behavior"
                                    [options]="policies"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="policy()"
                                    (ngModelChange)="policy.set($event)"
                                    appendTo="body" /></label
                            ><button pButton class="demo-action" type="button" (click)="apply(root)">Apply behavior</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="moveInside(root)">Move child inside</button>
                        </diagram-demo-control-row>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        The request begins partly beyond the fixed team body. Compare children sizing, clipping and collapse. Inside containment rejects this authored overflow; move the child inside before applying it. Collapse preserves endpoints
                        and manual geometry behind a boundary proxy.
                    </p>

                    <strong *pDiagramNodeDef="'task'; let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <div *pDiagramNodeDef="'container'; let node = node" class="container-content p-3 text-left" [style.width.px]="node.bounds.width" [style.height.px]="node.bounds.height">
                        <strong class="text-sm font-semibold leading-[1.35] wrap-anywhere">{{ node.data?.['title'] }}</strong>
                    </div>
                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Container policies canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            </div>
        }
        <app-code></app-code>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Container field</th>
                            <th>Behavior</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>sizing: 'fixed'</i> or omitted</td>
                            <td>Uses the authored bounds.</td>
                        </tr>
                        <tr>
                            <td><i>sizing: 'children'</i></td>
                            <td>Unions the child bodies with the minimum rectangle. The default auto-size padding is 12.</td>
                        </tr>
                        <tr>
                            <td><i>padding</i>, <i>minWidth</i>, <i>minHeight</i></td>
                            <td>Extra auto-size space and minimum extents; the padding is finite and not negative, the minimums are finite and at least 0.01.</td>
                        </tr>
                        <tr>
                            <td><i>clip: true</i></td>
                            <td>Clips the paint and the picking of descendants through the clip polygons of the ancestors. It does not reparent or relocate the child.</td>
                        </tr>
                        <tr>
                            <td><i>containment: 'inside'</i></td>
                            <td>Rejects authored child bodies outside the padded boundary and also clips runtime overflow. Omitted or <i>none</i> imposes no inside constraint. The containment padding defaults to zero.</td>
                        </tr>
                        <tr>
                            <td><i>collapsed: true</i></td>
                            <td>Uses the authored bounds and hides the descendants and the internal edges. Boundary edges dock to the visible ancestor through derived proxies.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                Children sizing can grow the body to the right and downward while the authored content origin and the rotation pivot stay fixed. Measured children may change the derived extents without rewriting the bounds or adding history. Labels
                and connector routes do not drive the auto-size, and containers do not measure their own rendered content. Fixed and collapsed bodies keep their authored bounds. The overflow that the runtime measures is distinct from a saved edit.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                A collapse preserves the authored endpoints, ports and manual geometry for the expansion; expand before editing the path of a proxy. Hidden, fully clipped and collapsed descendants cannot be picked or edited as visible items. A reveal
                of a collapsed descendant can target its visible ancestor, while the graph explorer marks that result as unavailable instead.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GroupsPoliciesDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    summary(root: DiagramRoot): string {
        const team = this.snapshot().nodes.find((node) => node.id === 'team');
        const body = root.scene()?.nodes.find((node) => node.id === 'team')?.localBounds;

        return (
            'Saved team: ' +
            (team ? team.bounds.width + ' × ' + team.bounds.height : 'missing; Reset restores it') +
            ' · derived body: ' +
            (body ? body.width.toFixed(0) + ' × ' + body.height.toFixed(0) : 'unavailable') +
            ' · request ' +
            (root.scene()?.nodes.find((node) => node.id === 'request')?.hidden ? 'hidden' : 'visible') +
            (this.feedback() ? ' · ' + this.feedback() : '')
        );
    }
    readonly policy = signal('fixed');
    readonly policies = [
        { label: 'Fixed, no clip', value: 'fixed' },
        { label: 'Size to children', value: 'children' },
        { label: 'Clip child paint', value: 'clip' },
        { label: 'Keep children inside', value: 'inside' },
        { label: 'Collapse team', value: 'collapsed' }
    ];
    apply(root: DiagramRoot): void {
        const value: DiagramContainer =
            this.policy() === 'children'
                ? { sizing: 'children', padding: 12, minWidth: 260, minHeight: 200 }
                : this.policy() === 'clip'
                  ? { clip: true }
                  : this.policy() === 'inside'
                    ? { containment: 'inside', padding: 12 }
                    : this.policy() === 'collapsed'
                      ? { collapsed: true }
                      : { sizing: 'fixed' };
        const result = root.session().structure.execute({ kind: 'container', id: 'team', value });

        this.feedback.set(result.diagnostics[0]?.message ?? 'Container ' + result.status);
    }
    moveInside(root: DiagramRoot): void {
        const node = this.snapshot().nodes.find((node) => node.id === 'request');

        if (!node) {
            this.feedback.set('Reset to restore the request.');

            return;
        }

        const owner = root.scene()?.nodes.find((item) => item.id === node.parentId);

        if (!owner || node.parentId !== 'team') {
            this.feedback.set('Reset to restore the request in its team.');

            return;
        }

        const local = { x: 35 - node.bounds.x, y: 65 - node.bounds.y };
        const matrix = owner.transform;
        const delta = { x: matrix.a * local.x + matrix.c * local.y, y: matrix.b * local.x + matrix.d * local.y };
        const result = root.session().editor.execute({ kind: 'move', delta }, ['request']);

        this.feedback.set(result.diagnostics[0]?.message ?? 'Move inside ' + result.status);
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
        this.policy.set('fixed');
    }
}
