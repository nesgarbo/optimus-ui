import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramDecorator, DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { Select } from '@openng/optimus-ui/select';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const node = (id: string, title: string, x: number, y: number, ports: DiagramNodeRecord['ports'] = []): DiagramNodeRecord => ({
        id,
        type: 'task',
        pageId: 'page',
        layerId: 'layer',
        bounds: { x, y, width: 120, height: 70 },
        rotation: 0,
        ports,
        labels: [],
        data: { title }
    });

    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'endpoint-markers-demo-document',
        pages: [{ id: 'page', name: 'Requests' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            node('source', 'Request received', 40, 100, [{ id: 'source-output', mode: 'dynamic', position: { x: 1, y: 0.5 }, direction: 'output', data: { title: 'Output' } }]),
            node('target', 'Approve request', 520, 100, [{ id: 'target-input', mode: 'dynamic', position: { x: 0, y: 0.5 }, direction: 'input', data: { title: 'Input' } }])
        ],
        connectors: [
            {
                id: 'link',
                type: 'polyline',
                pageId: 'page',
                layerId: 'layer',
                source: { kind: 'node', nodeId: 'source', portId: 'source-output' },
                target: { kind: 'node', nodeId: 'target', portId: 'target-input' },
                waypoints: [],
                labels: [],
                targetDecorator: { kind: 'arrow', size: 12 }
            }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid Endpoint markers fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-connector-decorators-set-a-start-or-end-marker-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select, InputNumber],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>Choose an endpoint, marker and size, then <b>Apply marker</b>. Undo restores the previous decorator. Try an open arrow or hollow diamond to compare line-only and surface-filled graphics using the current theme.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Endpoint markers controls">
                        <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Endpoint markers actions">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="marker-end">Endpoint</label
                                ><p-select class="w-44 max-w-full" inputId="marker-end" ariaLabel="Endpoint" [options]="ends" optionLabel="label" optionValue="value" [ngModel]="end()" (ngModelChange)="end.set($event)" appendTo="body" />
                            </div>
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="marker-kind">Marker</label
                                ><p-select class="w-44 max-w-full" inputId="marker-kind" ariaLabel="Marker" [options]="markers" optionLabel="label" optionValue="value" [ngModel]="marker()" (ngModelChange)="marker.set($event)" appendTo="body" />
                            </div>
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="marker-size">Size (world units)</label
                                ><p-inputnumber inputId="marker-size" ariaLabel="Size (world units)" [ngModel]="size()" (ngModelChange)="setSize($event)" [min]="4" [max]="32" [useGrouping]="false" [inputStyle]="{ width: '7rem' }" />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="apply(root)">Apply marker</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Choose start or end, a marker, and its scene-unit size; Apply marker saves it through the connection editor. Open markers follow the theme line; hollow markers use the theme surface. No marker choice installs notation
                        semantics.
                    </p>

                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Endpoint markers canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Use <i>decorator: null</i> to remove that endpoint's marker. Size is a positive finite scene-unit value, at least 0.01; it scales with zoom. The example bounds its field to 4–32 for convenient viewing. The model does not impose that
                example maximum. Markers orient to endpoint tangents and contribute to geometry bounds/picking. A degenerate tangent uses another nonzero path direction or a stable fallback.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Kind</th>
                            <th>Generic appearance</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>arrow</i>, <i>diamond</i>, <i>circle</i></td>
                            <td>Filled with the connector's current color</td>
                        </tr>
                        <tr>
                            <td><i>open-arrow</i>, <i>open-diamond</i>, <i>open-circle</i>, <i>slash</i></td>
                            <td>Open strokes, no filled background</td>
                        </tr>
                        <tr>
                            <td><i>hollow-triangle</i>, <i>hollow-diamond</i></td>
                            <td>Theme surface fill and connector-colored outline</td>
                        </tr>
                        <tr>
                            <td><i>crow-foot</i></td>
                            <td>Requires an ER cardinality: <i>0..1</i>, <i>1..1</i>, <i>0..many</i> or <i>1..many</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Only crow-foot accepts <i>cardinality</i>; attaching it to another kind is invalid. Its maximum cardinality sits nearest the attached entity. Use the ER relationship workflow when cardinality has semantic meaning. Likewise, use UML,
                BPMN, Activity or Sequence authoring for those relationships. A marker change alone does not install or validate a notation.
            </p>
            <p>
                The copied <i>DiagramConnectorPropertiesUI</i> offers None, Arrow, Open arrow, Diamond and Circle. It retains an unsupported current marker as a disabled current-value choice rather than pretending to edit its semantics. The focused
                example above uses the public connection editor for the additional generic kinds.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ConnectorDecoratorsSetAStartOrEndMarkerDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    snapshot() {
        this.revision();

        return this.store().getSnapshot();
    }
    state(root: DiagramRoot) {
        root.interaction();

        return root.session().connections.getSnapshot();
    }
    summary(root: DiagramRoot): string {
        const state = this.state(root);
        const edge = this.snapshot().connectors.find((edge) => edge.id === 'link');

        return (
            this.snapshot().connectors.length +
            ' saved connectors · ' +
            (edge ? edge.type + ' · ' + edge.waypoints.length + ' saved bends · ' + (edge.controls ? 'explicit controls' : 'no explicit controls') + ' · ' : '') +
            state.status +
            (state.diagnostics[0] ? ': ' + state.diagnostics[0].message : '') +
            (this.feedback() ? ' · ' + this.feedback() : '')
        );
    }
    readonly end = signal<'source' | 'target'>('target');
    readonly marker = signal<DiagramDecorator['kind'] | 'none'>('arrow');
    readonly size = signal(16);
    readonly ends = [
        { label: 'Start', value: 'source' },
        { label: 'End', value: 'target' }
    ];
    readonly markers = [
        { label: 'None', value: 'none' },
        { label: 'Arrow', value: 'arrow' },
        { label: 'Diamond', value: 'diamond' },
        { label: 'Circle', value: 'circle' },
        { label: 'Open arrow', value: 'open-arrow' },
        { label: 'Open diamond', value: 'open-diamond' },
        { label: 'Open circle', value: 'open-circle' },
        { label: 'Slash', value: 'slash' },
        { label: 'Hollow triangle', value: 'hollow-triangle' },
        { label: 'Hollow diamond', value: 'hollow-diamond' }
    ];
    apply(root: DiagramRoot): void {
        const kind = this.marker();
        const result = root.session().connections.execute({ kind: 'decorate', id: 'link', end: this.end(), decorator: kind === 'none' ? null : { kind, size: this.size() } });

        this.feedback.set((this.end() === 'source' ? 'Start' : 'End') + ' marker ' + result.status);
    }
    setSize(value: number | null): void {
        if (value !== null && Number.isFinite(value) && value >= 4 && value <= 32) this.size.set(value);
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
        this.end.set('target');
        this.marker.set('arrow');
        this.size.set(16);
    }

    code = {
        typescript: `root.session().connections.execute({
    kind: 'decorate',
    id: 'link',
    end: 'target',
    decorator: { kind: 'open-arrow', size: 16 }
});`
    };
}
