import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramModule, type DiagramRoot } from '@openng/optimus-ui/diagram';
import type { DiagramModel, DiagramNodeRecord, DiagramSceneOptions } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

type Direction = 'down' | 'right';

function createStore(direction: Direction = 'down') {
    const node = (id: string, title: string, x: number, y: number): DiagramNodeRecord => ({
        id,
        type: 'person',
        pageId: 'page',
        layerId: 'layer',
        bounds: { x, y, width: 140, height: 64 },
        rotation: 0,
        ports: [],
        labels: [],
        data: { title }
    });
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'shared-org-chart-buses-demo-document',
        pages: [{ id: 'page', name: 'Team' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'People' }],
        nodes:
            direction === 'down'
                ? [node('manager', 'Team manager', 220, 40), node('design', 'Design lead', 40, 260), node('engineering', 'Engineering lead', 400, 300)]
                : [node('manager', 'Team manager', 40, 170), node('design', 'Design lead', 340, 50), node('engineering', 'Engineering lead', 420, 290)],
        connectors: ['design', 'engineering'].map((id) => ({
            id: 'to-' + id,
            type: 'orthogonal',
            pageId: 'page',
            layerId: 'layer',
            source: { kind: 'node' as const, nodeId: 'manager' },
            target: { kind: 'node' as const, nodeId: id },
            waypoints: [],
            labels: [],
            targetDecorator: { kind: 'arrow' as const, size: 10 }
        }))
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid shared org chart buses fixture: ' + JSON.stringify(result.diagnostics));

    return result.value;
}

@Component({
    selector: 'diagram-connector-routing-shared-buses-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use a shared bus for an org chart or another reporting tree. The connections of one parent share a single stem, a perpendicular bus and a drop into each report. The routes update together while you drag, and after a layout change.
                Routing leaves the node positions as they are and stores no bend coordinates.
            </p>
            <p>
                Drag a report and watch its sibling's route update before the release. Change the direction to compare horizontal and vertical buses, and the alignment to move the bus within the gap. <b>Block bus</b> moves a report behind its
                manager, so you can inspect the fallback; use <b>Undo</b> or <b>Reset</b> to restore the chart.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root #root="pDiagramRoot" [store]="current" pageId="page" [navigationOptions]="navigationOptions" [sceneOptions]="options()" (commit)="feedback.set('')">
                    <div class="p-4 flex flex-wrap items-center gap-2 min-w-0" role="group" aria-label="Shared org chart bus controls">
                        <button pButton type="button" [outlined]="true" (click)="toggleDirection()">Direction: {{ direction() }}</button>
                        <button pButton type="button" [outlined]="true" (click)="cycleAlignment()">Alignment: {{ alignmentLabel() }}</button>
                        <button pButton type="button" (click)="blockBus(root)">Block bus</button>
                        <button pButton type="button" severity="secondary" [outlined]="true" pDiagramCommand="undo">Undo</button>
                        <button pButton type="button" severity="secondary" [outlined]="true" pDiagramCommand="fit">Fit</button>
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="reset()">Reset</button>
                    </div>
                    <p class="px-4 pt-0 pb-4 m-0 wrap-anywhere">
                        Drag the manager or either report to move the shared bus. Change its direction or alignment. Block bus moves Design lead behind the manager so you can inspect the fallback. Undo restores the move.
                    </p>
                    <strong *pDiagramNodeDef="let node = node" class="p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="w-full min-h-[420px]! max-[600px]:min-h-[340px]!" label="Shared org chart buses canvas" [autoFit]="true" />
                    <p class="px-4 py-3 m-0 text-sm leading-normal wrap-anywhere" role="status" aria-live="polite">{{ routeSummary(root) }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Bind this object to <i>[sceneOptions]</i> on the root. <i>bus: {{ '{' }}{{ '}' }}</i> enables shared buses with <i>direction: 'down'</i>. It works independently of <i>routing.enabled</i>, which enables obstacle avoidance.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Use ordinary <i>orthogonal</i> connectors with node endpoints and empty <i>waypoints</i>. The participating connections must form a directed forest, with one parent per report and no cycles. Explicit ports keep their attachment
                points; body endpoints dock on the sides that face the flow. Authored waypoints, <i>sceneOptions.routes</i> and <i>connectorKinds</i> overrides keep their geometry and do not join a bus.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Bus option</th>
                            <th>Default</th>
                            <th>Behavior</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>direction</i></td>
                            <td><i>'down'</i></td>
                            <td>Accepts <i>down</i>, <i>up</i>, <i>right</i> or <i>left</i>. Down and Up use a horizontal bus; Right and Left use a vertical bus. Pass the same direction to your layout when you arrange the nodes.</td>
                        </tr>
                        <tr>
                            <td><i>alignment</i></td>
                            <td><i>0.5</i></td>
                            <td>A finite fraction from 0 to 1 through the available gap. Zero prefers the parent side; one prefers the report side. Routing preserves a stem and a drop, and respects the clearance when avoidance is enabled.</td>
                        </tr>
                        <tr>
                            <td><i>connectorIds</i></td>
                            <td>All eligible connectors</td>
                            <td>Restricts the bus participation to these connector IDs. An empty array disables participation. This option does not hide connectors.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Use <i>connectorIds</i> when only a part of the diagram contains reporting connections. Hidden reports do not extend a bus, and a single remaining report uses an ordinary orthogonal connection. CSS dimming, profile selection and zoom
                preserve the bus membership. Container collapse follows the existing containment and proxy rules; it does not collapse a reporting subtree merely because connectors link it.
            </p>
            <p>
                If a group cannot form a shared bus, its connectors use the current ordinary routes with <i>routing.status: 'fallback'</i>. The <i>bus-constraint</i> diagnostic reports an incompatible topology, ports, clipping or options, or a
                missing forward corridor. With obstacle avoidance enabled, <i>blocked</i> or <i>budget</i> can also explain the failure. These routes do not keep a stale bus, and a fallback does not guarantee obstacle avoidance. Read the
                <i>routing.diagnostics</i> of each connector to show the reason.
            </p>
        </app-docsectiontext>
    `
})
export class ConnectorRoutingSharedBusesDoc {
    readonly store = signal(createStore());
    readonly direction = signal<Direction>('down');
    readonly alignment = signal(0.5);
    readonly feedback = signal('');
    readonly navigationOptions = { fitMaxZoom: 1.15 };
    readonly alignmentLabel = computed(() => (this.alignment() === 0.2 ? 'near manager' : this.alignment() === 0.8 ? 'near reports' : 'middle'));
    readonly options = computed<DiagramSceneOptions>(() => ({
        routing: {
            bus: {
                ...(this.direction() === 'down' ? {} : { direction: this.direction() }),
                ...(this.alignment() === 0.5 ? {} : { alignment: this.alignment() })
            }
        }
    }));

    code = {
        typescript: `import type { DiagramSceneOptions } from '@openng/optimus-ui/types/diagram';

const sceneOptions: DiagramSceneOptions = {
    routing: {
        bus: {}
    }
};`
    };

    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }

    toggleDirection(): void {
        this.direction.set(this.direction() === 'down' ? 'right' : 'down');
        this.replaceStore();
    }

    cycleAlignment(): void {
        this.alignment.update((value) => (value === 0.5 ? 0.8 : value === 0.8 ? 0.2 : 0.5));
    }

    blockBus(root: DiagramRoot): void {
        const nodes = this.store().getSnapshot().nodes;
        const manager = nodes.find((node) => node.id === 'manager');
        const report = nodes.find((node) => node.id === 'design');

        if (!manager || !report) return;

        const position = this.direction() === 'down' ? { x: report.bounds.x, y: manager.bounds.y - 160 } : { x: manager.bounds.x - 200, y: report.bounds.y };
        const result = root.session().edit({ kind: 'move', delta: { x: position.x - report.bounds.x, y: position.y - report.bounds.y } }, ['design']);

        this.feedback.set(result.diagnostics[0]?.message ?? '');
    }

    routeSummary(root: DiagramRoot): string {
        const edges = root.scene()?.connectors ?? [];
        const diagnostic = edges.flatMap((edge) => edge.routing?.diagnostics ?? [])[0];

        return this.feedback() || (diagnostic ? diagnostic.code + ': ' + diagnostic.message : edges.length ? edges.map((edge) => edge.id + ': ' + (edge.routing?.status ?? 'authored')).join(' · ') : 'Preparing routes.');
    }

    reset(): void {
        this.direction.set('down');
        this.alignment.set(0.5);
        this.replaceStore();
    }

    private replaceStore(): void {
        const previous = this.store();

        this.store.set(createStore(this.direction()));
        previous.dispose();
        this.feedback.set('');
    }
}
