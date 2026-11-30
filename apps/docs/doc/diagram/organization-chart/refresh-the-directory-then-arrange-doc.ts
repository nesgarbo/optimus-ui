import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramExampleExport } from '@/doc/diagram/shared/diagram-example-export';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';
import { EditorExampleFrame } from '@/doc/diagram/shared/editor-example-frame';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, afterRenderEffect, inject, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import {
    DiagramCanvasUI,
    DiagramCommandGroupUI,
    DiagramDataController,
    DiagramEditorUI,
    DiagramLayout,
    DiagramModule,
    DiagramRoot,
    DiagramSidebarUI,
    DiagramToolsUI,
    DiagramZoomControlsUI,
    createDiagramStore,
    treeDiagramLayout
} from '@openng/optimus-ui/diagram';
import type { DiagramDataMapping, DiagramLayoutDirection, DiagramLayoutOptions, DiagramModel, DiagramNodeRecord, DiagramReadonly } from '@openng/optimus-ui/types/diagram';

interface Employee {
    id: string;
    name: string;
    role: string;
    manager: string | null;
    x: number;
    y: number;
}
const directory: Employee[] = [
    { id: 'mira', name: 'Mira Patel', role: 'Product director', manager: null, x: 380, y: 30 },
    { id: 'noor', name: 'Noor Demir', role: 'Design lead', manager: 'mira', x: 145, y: 205 },
    { id: 'eli', name: 'Eli Chen', role: 'Engineering lead', manager: 'mira', x: 615, y: 205 },
    { id: 'alex', name: 'Alex Morgan', role: 'Research lead', manager: 'noor', x: 30, y: 380 },
    { id: 'sam', name: 'Sam Rivera', role: 'Product designer', manager: 'noor', x: 265, y: 380 },
    { id: 'lin', name: 'Lin Park', role: 'Platform engineer', manager: 'eli', x: 500, y: 380 },
    { id: 'ada', name: 'Ada Ellis', role: 'Application engineer', manager: 'eli', x: 735, y: 380 }
];
const mapping: DiagramDataMapping<Employee> = {
    namespace: 'staff',
    pageId: 'organization',
    layerId: 'people',
    id: (row) => row.id,
    parentId: (row) => row.manager,
    hierarchy: 'connectors',
    node: (row) => ({
        type: 'employee',
        bounds: { x: row.x, y: row.y, width: 220, height: 124 },
        rotation: 0,
        ports: [],
        labels: [],
        data: { name: row.name, role: row.role, team: row.id === 'mira' ? 'Leadership' : row.id === 'noor' || row.manager === 'noor' ? 'Design' : 'Engineering' }
    })
};

function model(): DiagramModel {
    return { schemaVersion: 1, id: 'product-team-directory', pages: [{ id: 'organization', name: 'Product team' }], layers: [{ id: 'people', pageId: 'organization', name: 'Reporting lines' }], nodes: [], connectors: [] };
}

@Component({
    selector: 'diagram-organization-chart-refresh-doc',
    imports: [
        AppCode,
        AppDocSectionText,
        DiagramExampleExport,
        DiagramDemoControlRow,
        EditorExampleFrame,
        DiagramModule,
        DiagramLayout,
        DiagramEditorUI,
        DiagramCanvasUI,
        DiagramSidebarUI,
        DiagramCommandGroupUI,
        DiagramToolsUI,
        DiagramZoomControlsUI,
        FormsModule,
        ButtonDirective,
        Select
    ],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Seven sample people form a product team. Names and reporting lines come from a directory snapshot and the chart owns their positions. The example maps the records with <i>DiagramDataController</i>, arranges the saved reporting lines
                with <i>treeDiagramLayout</i> and uses local data only: it makes no network request.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <editor-example-frame #frame="editorExampleFrame" title="Product & engineering" description="A fictional team directory, arranged your way." [firstNode]="snapshot().nodes.at(0)?.id ?? ''"
                ><p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="store" pageId="organization" [diagramLayout]="options()" [provider]="provider" #layout="diagramLayout">
                    <diagram-example-export filename="organization-chart" />
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Sample staff directory">
                        <label class="grid grid-cols-1 gap-1 min-w-0 max-w-full text-sm leading-normal max-[600px]:basis-full max-[600px]:[flex:1_1_11rem]" for="organizationchart-control-1"
                            ><span id="organizationchart-control-1-label">Employee</span
                            ><p-select
                                ariaLabelledBy="organizationchart-control-1-label"
                                inputId="organizationchart-control-1"
                                class="w-44 min-w-0 max-w-full max-[600px]:w-full"
                                ariaLabel="Organization chart employee"
                                [options]="employees()"
                                optionLabel="label"
                                optionValue="id"
                                [filter]="true"
                                [showClear]="true"
                                [ngModel]="selected()"
                                (ngModelChange)="focus($event)"
                                placeholder="Find an employee"
                                [appendTo]="frame.expanded() ? frame.workspace()?.nativeElement : 'body'"
                        /></label>
                        <div class="example-secondary actions flex flex-wrap items-end gap-2 min-w-0">
                            <button pButton type="button" (click)="refresh(layout)">Refresh sample directory</button>
                            <button pButton severity="secondary" type="button" [outlined]="true" (click)="root.session().fit()">Fit organization</button>
                            <button pButton severity="secondary" type="button" [outlined]="true" (click)="fitSelected()" [disabled]="!selected()">Fit selected</button>
                        </div>
                    </diagram-demo-control-row>
                    <article *pDiagramNodeDef="'employee'; let node = node" class="directory-person" [attr.data-team]="person(node)?.team">
                        <div class="directory-identity">
                            <span class="directory-avatar">{{ initials(person(node)?.name ?? '') }}</span>
                            <div>
                                <strong>{{ person(node)?.name }}</strong
                                ><span>{{ person(node)?.role }}</span>
                            </div>
                        </div>
                        <footer>
                            <span>{{ person(node)?.team }}</span
                            ><span>{{ reports(node.id).length }} direct reports</span>
                        </footer>
                    </article>
                    <p-diagram-editor-ui style="--diagram-editor-height: auto; --diagram-editor-canvas-height: auto" class="example-editor min-h-0! border-0! rounded-none!">
                        <div diagramEditorToolbar class="controls p-4 grid gap-3 min-w-0" role="group" aria-label="Organization arrangement">
                            <diagram-demo-control-row role="group" aria-label="Reporting line layout">
                                <label class="example-secondary grid grid-cols-1 gap-1 min-w-0 max-w-full text-sm leading-normal max-[600px]:basis-full max-[600px]:[flex:1_1_11rem]" for="organizationchart-control-2"
                                    ><span id="organizationchart-control-2-label">Direction</span
                                    ><p-select
                                        ariaLabelledBy="organizationchart-control-2-label"
                                        inputId="organizationchart-control-2"
                                        class="w-44 min-w-0 max-w-full max-[600px]:w-full"
                                        ariaLabel="Organization chart direction"
                                        [options]="directions"
                                        optionLabel="label"
                                        optionValue="value"
                                        [ngModel]="options().direction"
                                        (ngModelChange)="setDirection($event)"
                                        [appendTo]="frame.expanded() ? frame.workspace()?.nativeElement : 'body'"
                                /></label>

                                <button pButton class="example-secondary" type="button" (click)="arrange(layout, root)" [disabled]="busy()">Arrange reporting lines</button>
                                @if (busy()) {
                                    <button pButton severity="secondary" type="button" [outlined]="true" (click)="cancel(layout)">Cancel arrangement</button>
                                }
                            </diagram-demo-control-row>
                            <div class="actions flex flex-wrap items-center gap-2 min-w-0" role="group" aria-label="Organization canvas tools">
                                <p-diagram-tools-ui class="example-secondary" /><p-diagram-zoom-controls-ui /><p-diagram-command-group-ui label="Organization history" [commandIds]="['undo', 'redo']" />
                            </div>
                        </div>
                        <p-diagram-canvas-ui hint=""
                            ><p-diagram-viewport
                                style="height: 480px; background: var(--p-diagram-canvas-background); color: var(--p-diagram-color)"
                                class="min-w-0 text-sm leading-[1.4] "
                                label="Product team organization chart"
                                [autoFit]="true"
                                [virtualization]="detailAtAllZooms"
                        /></p-diagram-canvas-ui>
                        <p-diagram-sidebar-ui diagramEditorEnd title="Directory details" [collapsible]="true" [(collapsed)]="detailsCollapsed">
                            <div class="panel-content p-4 grid gap-4 text-sm leading-normal">
                                @if (selectedPerson(); as employee) {
                                    <h3 class="m-0 text-sm font-semibold">{{ employee.name }}</h3>
                                    <dl class="m-0 grid gap-4">
                                        <div class="grid gap-1">
                                            <dt class="text-xs text-muted-color">Role</dt>
                                            <dd class="m-0">{{ employee.role }}</dd>
                                        </div>
                                        <div class="grid gap-1">
                                            <dt class="text-xs text-muted-color">Reports to</dt>
                                            <dd class="m-0">
                                                @if (managerId(); as manager) {
                                                    <button pButton severity="secondary" [text]="true" type="button" (click)="focus(manager)">{{ managerName() }}</button>
                                                } @else {
                                                    Leadership
                                                }
                                            </dd>
                                        </div>
                                    </dl>
                                    <div class="directory-reports">
                                        <h4>Direct reports · {{ reports(selected() ?? '').length }}</h4>
                                        @for (report of reports(selected() ?? ''); track report.id) {
                                            <button pButton severity="secondary" [text]="true" type="button" (click)="focus(report.id)">
                                                <span>{{ person(report)?.name }}</span>
                                            </button>
                                        } @empty {
                                            <p>This person has no direct reports.</p>
                                        }
                                        <button pButton severity="secondary" [outlined]="true" type="button" (click)="fitTeam()">Show reporting context</button>
                                    </div>
                                } @else {
                                    <p class="m-0">Select an employee to inspect their role and reporting line.</p>
                                }
                                <p class="m-0 pt-4 border-t border-surface text-xs leading-normal text-muted-color">Sample directory data. Refresh updates names and reporting lines; your drawing owns the positions.</p>
                            </div>
                        </p-diagram-sidebar-ui>
                    </p-diagram-editor-ui>
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">
                        {{ feedback() }} · revision {{ revision() }} · {{ layout.state().status }} {{ layout.state().diagnostics.at(0)?.message ?? '' }}
                    </p>
                </p-diagram-root></editor-example-frame
            >
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <ol class="list-decimal pl-6 grid gap-2">
                <li>Find Alex in the searchable <i>Employee</i> field. The canvas selects Alex and opens <b>Directory details</b> with the saved role, manager and direct reports.</li>
                <li>Choose a manager or a direct report in the panel to inspect that person. <b>Show reporting context</b> fits the selected person, the manager and the direct reports together.</li>
                <li>Drag Alex, then choose <b>Refresh sample directory</b>. The refresh moves Alex between Design and Engineering and changes the role, and it keeps the local positions.</li>
                <li>Choose <b>Arrange reporting lines</b> to place the current tree. Change <i>Direction</i> to Down or Right and arrange again.</li>
                <li>Use Undo to restore the previous arrangement or directory edit. <b>Fit organization</b> shows the complete chart.</li>
            </ol>
            <p>
                Each card shows initials, name, role, team and the current number of direct reports. Directory details starts collapsed: selecting a person opens it, its chevron closes it without clearing the selection and leaves a reopen icon at the
                edge of the canvas. The picker, the manager links, the report buttons and the counts read the current saved graph, so they follow refreshes and Undo.
            </p>
            <p>
                At a frame width of 700 px or less, open <b>Controls</b> for refresh, arrangement and the other secondary commands; the employee picker, zoom and history stay visible. <b>Expand workspace</b> gives more room, Escape closes it and
                returns focus to its expansion button, and Tab stays inside its visible controls. The initial framing and the entry into or exit from the expanded workspace keep a fitted selection or the initial chart at 90% zoom or higher; when a
                fit would shrink it further, the view uses 100% zoom and centers the selected person or the first employee. The explicit Fit commands still give the full chart or the reporting context.
            </p>
            <p>
                Refresh and layout are separate operations. Refresh cancels any local arrangement before it changes the data. <b>Cancel arrangement</b> releases a running layout request, and if the small tree completes first, Undo restores its
                committed positions. Changing <i>Direction</i> invalidates the previous layout options. Status and diagnostics stay below the canvas.
            </p>
        </app-docsectiontext>
    `,
    styles: [
        `
            diagram-organization-chart-refresh-doc .p-diagram-node > .p-diagram-node-shape {
                opacity: 0;
            }
            diagram-organization-chart-refresh-doc .p-diagram-node-content {
                overflow: visible;
            }
            diagram-organization-chart-refresh-doc .directory-person {
                width: 100%;
                height: 100%;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                border: 1px solid var(--example-border);
                border-radius: var(--p-diagram-node-border-radius, 8px);
                background: var(--example-surface);
                overflow: hidden;
            }
            diagram-organization-chart-refresh-doc .directory-identity {
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 16px 12px;
                flex: 1;
            }
            diagram-organization-chart-refresh-doc .directory-identity > div {
                min-width: 0;
                display: grid;
                gap: 4px;
            }
            diagram-organization-chart-refresh-doc .directory-identity strong {
                font-size: 16px;
                line-height: 1.3;
            }
            diagram-organization-chart-refresh-doc .directory-identity span:not(.directory-avatar) {
                font-size: 13px;
                color: var(--example-muted);
                line-height: 1.4;
            }
            diagram-organization-chart-refresh-doc .directory-avatar {
                display: grid;
                place-items: center;
                flex: none;
                width: 36px;
                height: 36px;
                border-radius: 50%;
                background: var(--example-tint);
                font-size: 12px;
                font-weight: 650;
                color: var(--example-ink);
            }
            diagram-organization-chart-refresh-doc .directory-person footer {
                display: flex;
                justify-content: space-between;
                padding: 8px 12px;
                border-top: 1px solid var(--example-border);
                background: var(--example-canvas);
                font-size: 12px;
                color: var(--example-muted);
            }
            diagram-organization-chart-refresh-doc .directory-person[data-team='Leadership'] footer {
                background: var(--example-tint);
                color: var(--example-ink);
            }
            diagram-organization-chart-refresh-doc .directory-reports {
                display: grid;
                gap: 8px;
            }
            diagram-organization-chart-refresh-doc .directory-reports h4,
            diagram-organization-chart-refresh-doc .directory-reports p {
                margin: 0;
                font-size: 12px;
            }
            diagram-organization-chart-refresh-doc .directory-reports button {
                justify-content: flex-start;
            }
        `
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class OrganizationChartRefreshDoc {
    readonly store = this.create();
    readonly binding = new DiagramDataController(this.store, mapping);
    readonly snapshot = signal(this.store.getSnapshot());
    readonly revision = signal(this.store.revision);
    readonly root = viewChild(DiagramRoot);
    readonly options = signal<DiagramLayoutOptions>({ direction: 'down', rankGap: 72, nodeGap: 32 });
    readonly provider = treeDiagramLayout;
    readonly detailAtAllZooms = { overviewZoom: 0 };
    readonly feedback = signal('Sample directory loaded. Arrange deliberately after a refresh.');
    readonly busy = signal(false);
    readonly detailsCollapsed = signal(true);
    readonly directions: { label: string; value: DiagramLayoutDirection }[] = [
        { label: 'Down', value: 'down' },
        { label: 'Right', value: 'right' }
    ];
    readonly selected = computed(() => this.root()?.interaction().selectedIds[0] ?? null);
    readonly employees = computed(() =>
        this.snapshot().nodes.flatMap((node) => {
            const employee = this.person(node);

            return employee ? [{ id: node.id, label: employee.name + ' · ' + employee.role }] : [];
        })
    );
    readonly selectedPerson = computed(() => {
        const node = this.snapshot().nodes.find((n) => n.id === this.selected());

        return node ? this.person(node) : null;
    });
    readonly managerName = computed(() => {
        const id = this.selected();
        const parent = this.snapshot().connectors.find((e) => e.target.kind === 'node' && e.target.nodeId === id)?.source;

        if (!parent || parent.kind !== 'node') return 'no manager in this chart';

        const node = this.snapshot().nodes.find((n) => n.id === parent.nodeId);

        return node ? (this.person(node)?.name ?? 'unknown manager') : 'unknown manager';
    });
    readonly managerId = computed(() => {
        const edge = this.snapshot().connectors.find((e) => e.target.kind === 'node' && e.target.nodeId === this.selected());

        return edge?.source.kind === 'node' ? edge.source.nodeId : null;
    });
    initials(name: string): string {
        return name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .slice(0, 2);
    }
    reports(id: string): DiagramReadonly<DiagramNodeRecord>[] {
        const ids = new Set(
            this.snapshot()
                .connectors.filter((e) => e.source.kind === 'node' && e.source.nodeId === id)
                .flatMap((e) => (e.target.kind === 'node' ? [e.target.nodeId] : []))
        );

        return this.snapshot().nodes.filter((n) => ids.has(n.id));
    }
    fitTeam(): void {
        const id = this.selected();

        if (!id) return;

        this.root()
            ?.session()
            .fit([id, ...this.reports(id).map((n) => n.id), ...(this.managerId() ? [this.managerId()!] : [])]);
    }
    private moved = false;
    private epoch = 0;
    private create() {
        const made = createDiagramStore(model());

        if (made.ok === false) throw Error(JSON.stringify(made.diagnostics));

        return made.value;
    }
    person(node: DiagramReadonly<DiagramNodeRecord>): { name: string; role: string; team: string } | null {
        const data = node.data?.['staff'];

        if (!data || typeof data !== 'object' || !('name' in data) || !('role' in data) || typeof data.name !== 'string' || typeof data.role !== 'string') return null;

        return { name: data.name, role: data.role, team: 'team' in data && typeof data.team === 'string' ? data.team : 'Team' };
    }
    focus(id: string | null): void {
        const root = this.root();

        if (!root) return;

        root.session().select(id ? [id] : []);

        if (id) {
            this.detailsCollapsed.set(false);
            root.session().focus(id);
            root.session().fit([id]);
        }
    }
    fitSelected(): void {
        const id = this.selected();

        if (id) this.root()?.session().fit([id]);
    }
    setDirection(direction: DiagramLayoutDirection): void {
        this.epoch++;
        this.busy.set(false);
        this.options.update((options) => ({ ...options, direction }));
    }
    refresh(layout: DiagramLayout): void {
        this.cancel(layout);
        const next = !this.moved;
        const result = this.binding.refresh({ nodes: directory.map((employee) => (employee.id === 'alex' ? { ...employee, manager: next ? 'eli' : 'noor', role: next ? 'Research and strategy' : 'Research lead' } : employee)) });

        if (result.status === 'committed' || result.status === 'noop') this.moved = next;

        this.feedback.set(
            result.message ??
                (result.status === 'committed' || result.status === 'noop' ? 'Directory refreshed. Arrange to update placement, or Undo the diagram change.' : 'Directory refresh ' + result.status + '. Finish the current edit and retry.')
        );
    }
    async arrange(layout: DiagramLayout, root: DiagramRoot): Promise<void> {
        const epoch = ++this.epoch;

        this.busy.set(true);
        this.feedback.set('Arranging the current reporting lines…');

        try {
            const state = await layout.run();

            if (epoch !== this.epoch) return;

            if (state?.status === 'committed' || state?.status === 'noop') {
                root.session().fit();
                this.feedback.set('Arrangement ready. Undo restores the previous positions.');
            } else this.feedback.set(state?.diagnostics[0]?.message ?? 'Arrangement did not commit.');
        } catch (error) {
            if (epoch === this.epoch) this.feedback.set(error instanceof Error ? error.message : 'Arrangement failed. Retry with a valid reporting tree.');
        } finally {
            if (epoch === this.epoch) this.busy.set(false);
        }
    }
    cancel(layout: DiagramLayout): void {
        this.epoch++;
        layout.cancel();
        this.busy.set(false);
        this.feedback.set('Local arrangement cancelled.');
    }
    constructor() {
        afterRenderEffect(() => {
            if (this.selected()) this.detailsCollapsed.set(false);
        });
        const remove = this.store.subscribeCommits(() => {
            this.snapshot.set(this.store.getSnapshot());
            this.revision.set(this.store.revision);
        });
        const result = this.binding.refresh({ nodes: directory });

        if (result.status !== 'committed' && result.status !== 'noop') throw Error(result.message ?? 'Sample directory rejected.');

        inject(DestroyRef).onDestroy(() => {
            this.epoch++;
            remove();
            this.binding.dispose();
            this.store.dispose();
        });
    }
}
