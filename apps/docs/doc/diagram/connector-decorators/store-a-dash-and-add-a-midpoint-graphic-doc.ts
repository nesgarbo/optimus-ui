import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DiagramCommandButton, DiagramModule, type DiagramRoot, createDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramConnectorRecord, DiagramMidpointAdornment, DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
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
        id: 'dash-midpoint-demo-document',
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
                waypoints: [
                    { x: 270, y: 230 },
                    { x: 410, y: 230 }
                ],
                labels: [],
                targetDecorator: { kind: 'arrow', size: 12 }
            }
        ]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid Dash and midpoint graphic fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-connector-decorators-store-a-dash-and-add-a-midpoint-graphic-doc',
    imports: [AppCode, AppDocSectionText, DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Choose Dashed, Dotted or Solid, then <b>Apply host dash</b>. This explicitly named host action replaces the saved connector through the public store. It preserves endpoints, labels, controls and markers. <b>Toggle midpoint</b> uses
                the connection editor's <i>adorn</i> command to add/remove the small centered graphic. Undo restores each accepted saved change.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" (commit)="revision.set($event.revision); feedback.set('')">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Dash and midpoint graphic controls">
                        <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Dash and midpoint graphic actions">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="dash-pattern">Dash pattern</label
                                ><p-select
                                    class="w-44 max-w-full"
                                    inputId="dash-pattern"
                                    ariaLabel="Dash pattern"
                                    [options]="patterns"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="pattern()"
                                    (ngModelChange)="pattern.set($event)"
                                    appendTo="body"
                                />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="applyDash()">Apply host dash</button
                            ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="toggleAdornment(root)">Toggle midpoint</button
                            ><button pButton class="demo-action" type="button" [outlined]="!blue()" [attr.aria-pressed]="blue()" (click)="toggleBlue()">{{ blue() ? 'Blue paint override' : 'Theme connector paint' }}</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Dotted stores round dots; Dashed uses flat caps. Select the connector and move a bend to keep that stroke and its markers throughout editing. Toggle midpoint adds an upright graphic. Undo restores saved geometry; blue paint is
                        a local CSS preference.
                    </p>

                    <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Dash and midpoint graphic canvas" [autoFit]="true" [style.--p-diagram-connector]="blue() ? '#3b82f6' : null" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>strokeDash</i> is an optional saved array of 1–8 scene-unit lengths. Each length must be finite and between 0 and 64, with at least one positive length. Omit the field for a solid path. <i>lineCap</i> accepts <i>'butt'</i>,
                <i>'round'</i> or <i>'square'</i>; omitting it keeps the flat <i>'butt'</i> default, including existing custom patterns such as <i>[2, 4]</i>.
            </p>
            <p>
                The example saves dotted connectors as <i>strokeDash: [0, 6]</i> with <i>lineCap: 'round'</i>. Zero-length painted dashes become round dots with a diameter of two scene units, spaced six scene units apart. Dashed connectors use
                <i>[8, 4]</i> with flat caps. The pattern continues through connected bends and Bézier segments; an intentional gap starts a separate subpath and restarts the pattern.
            </p>
            <p>
                Select the connector and move a bend to inspect its saved appearance. Selection and keyboard focus change its color while retaining stroke width, dash pattern and caps. During an edit, the preview retains endpoint markers, midpoint
                artwork and connected node shapes. Stroke widths and graphics scale with the same scene transform at every zoom. Cancel restores the original path; pending approval shows the saved path until the edit is accepted.
            </p>
            <p>Dash patterns and caps survive native save/load and follow the shared connector geometry in palette thumbnails, SVG export, print, PNG and JPEG.</p>
            <p>
                There is no generic dash-only connection command; a direct host transaction has the host's authority and does not request connection-editor approval. Do not use that path to imitate an end-user editor action subject to application
                approval.
            </p>
            <p>
                <i>midpointAdornment</i> has an <i>outline</i>, open <i>strokes</i>, and a <i>fill</i> of <i>'surface'</i> or <i>'muted'</i>. Outline points are offsets from the route's arc-length midpoint; the graphic remains upright in world axes
                and scales with the scene. It is not a projected Angular component or a connector label.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Midpoint member</th>
                            <th>Limit</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>outline</i></td>
                            <td>3–32 points</td>
                        </tr>
                        <tr>
                            <td><i>strokes</i></td>
                            <td>At most 16 lines, each with 2–32 points</td>
                        </tr>
                        <tr>
                            <td>Each point offset</td>
                            <td>Finite X/Y, absolute value at most 256</td>
                        </tr>
                        <tr>
                            <td>Fill/outline behavior</td>
                            <td>Opaque theme surface or muted fill, even-odd outline; open strokes</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The renderer uses a two-scene-unit stroke for this graphic. Its transformed outline/strokes contribute to bounds. Use <i>adornment: null</i> to remove it. For text, placement, inline editing and ports on visible content, use Labels
                and Content.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ConnectorDecoratorsStoreADashAndAddAMidpointGraphicDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('');
    private sequence = 0;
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
    readonly pattern = signal('dashed');
    readonly blue = signal(false);
    readonly patterns = [
        { label: 'Solid', value: 'solid' },
        { label: 'Dashed 8 / 4', value: 'dashed' },
        { label: 'Dotted', value: 'dotted' }
    ];
    readonly graphic: DiagramMidpointAdornment = {
        outline: [
            { x: -14, y: -12 },
            { x: 14, y: -12 },
            { x: 14, y: 12 },
            { x: -14, y: 12 }
        ],
        strokes: [
            [
                { x: -7, y: 0 },
                { x: 7, y: 0 }
            ]
        ],
        fill: 'surface'
    };
    toggleBlue(): void {
        this.blue.set(!this.blue());
    }
    applyDash(): void {
        const original = this.snapshot().connectors.find((edge) => edge.id === 'link');

        if (!original) {
            this.feedback.set('Reset to restore the connector.');

            return;
        }

        const replacement: DiagramConnectorRecord = JSON.parse(JSON.stringify(original));

        if (this.pattern() === 'solid') delete replacement.strokeDash;
        else replacement.strokeDash = this.pattern() === 'dotted' ? [0, 6] : [8, 4];

        replacement.lineCap = this.pattern() === 'dotted' ? 'round' : 'butt';

        const result = this.store().transact({ id: 'dash-' + ++this.sequence, origin: { kind: 'api' }, commands: [{ kind: 'replace', collection: 'connectors', record: replacement }] });

        if (result.status === 'committed') this.revision.set(this.store().revision);

        this.feedback.set(result.diagnostics[0]?.message ?? 'Host dash ' + result.status);
    }
    toggleAdornment(root: DiagramRoot): void {
        const original = this.snapshot().connectors.find((edge) => edge.id === 'link');
        const result = root.session().connections.execute({ kind: 'adorn', id: 'link', adornment: original?.midpointAdornment ? null : this.graphic });

        this.feedback.set(result.diagnostics[0]?.message ?? 'Midpoint ' + result.status);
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
        this.pattern.set('dashed');
        this.blue.set(false);
    }
}
