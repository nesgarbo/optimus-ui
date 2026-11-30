import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import {
    DiagramActivityEditor,
    DiagramActivityInspectorUI,
    DiagramActivityRoot,
    DiagramCommandGroupUI,
    DiagramModule,
    DiagramRoot,
    createDiagramActivityModule,
    createDiagramActivityPage,
    createDiagramActivitySymbols,
    createDiagramSession,
    createDiagramStore,
    createDiagramSymbolRegistry,
    readDiagramActivity
} from '@openng/optimus-ui/diagram';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import type { DiagramActivityNode, DiagramEndpoint, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';

function model(): DiagramModel {
    const initial: DiagramModel = { schemaVersion: 1, id: 'PinsAndObjectsDemo-document', pages: [createDiagramActivityPage('p', 'Pins and objects')], layers: [{ id: 'l', pageId: 'p', name: 'Model' }], nodes: [], connectors: [] };
    const made = createDiagramStore(initial, { notationModules: [createDiagramActivityModule()] });

    if (made.ok === false) throw Error(JSON.stringify(made.diagnostics));

    const session = createDiagramSession(made.value, 'p');
    const editor = new DiagramActivityEditor(made.value, session);

    const check = (r: { status: string; diagnostics: readonly unknown[] }) => {
        if (r.status !== 'committed') throw Error(JSON.stringify(r));
    };

    try {
        const own = { activityId: 'p', scopeId: 'p' };
        const add = (id: string, data: DiagramActivityNode, x: number, y: number, width = 150, height = 85) => check(editor.create(data, { id, pageId: 'p', layerId: 'l', bounds: { x, y, width, height } }));
        const end = (nodeId: string, portId?: string): DiagramEndpoint => ({ kind: 'node', nodeId, ...(portId ? { portId } : {}) });

        add('prepare', { ...own, kind: 'action', name: 'Prepare order', pins: [] }, 45, 60);
        add('order', { ...own, kind: 'object', name: 'Order', datatype: 'Order', state: 'ready' }, 300, 65);
        add('ship', { ...own, kind: 'action', name: 'Ship order', pins: [] }, 550, 60);
        check(editor.addPin('prepare', 'output', 'order', 'output'));
        check(editor.addPin('prepare', 'spare', 'receipt', 'output'));
        check(editor.addPin('ship', 'input', 'order', 'input'));
        check(editor.connect('prepared', 'p', 'l', end('output', 'output:port'), end('order'), { ...own, kind: 'objectFlow' }));
        check(editor.connect('shipment', 'p', 'l', end('order'), end('input', 'input:port'), { ...own, kind: 'objectFlow' }));

        return JSON.parse(JSON.stringify(made.value.getSnapshot())) as DiagramModel;
    } finally {
        session.dispose();
        made.value.dispose();
    }
}

@Component({
    selector: 'diagram-activity-basics-pins-and-objects-doc',
    imports: [AppCode, AppDocSectionText, DiagramDemoControlRow, DiagramModule, DiagramActivityRoot, DiagramActivityInspectorUI, DiagramCommandGroupUI, FormsModule, ButtonDirective, Select, ToggleSwitch],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>
                Pins are nodes owned by an action. An output pin sits on the right edge and an input pin on the left; the order of the action's <i>pins</i> decides how they are spread along the edge. Object flows leave an output pin and enter an
                input pin through the physical port of the pin, so the anchor follows the pin when the order changes.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store()" pageId="p" [symbols]="registry" [editingOptions]="editingOptions()"
                ><p-diagram-activity-root [showDefaultStatus]="false">
                    <diagram-demo-control-row class="controls p-4 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Pins and objects editing">
                        <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="pinsandobjects-control-1"
                            ><span id="pinsandobjects-control-1-label">Entity</span
                            ><p-select
                                ariaLabelledBy="pinsandobjects-control-1-label"
                                inputId="pinsandobjects-control-1"
                                class="w-44 max-w-full max-[600px]:w-full"
                                ariaLabel="Pins and objects element"
                                [options]="entities()"
                                [group]="true"
                                optionGroupLabel="label"
                                optionGroupChildren="items"
                                optionLabel="label"
                                optionValue="id"
                                [showClear]="true"
                                [filter]="true"
                                [ngModel]="selected()"
                                (ngModelChange)="select($event)"
                                placeholder="Choose an element"
                                appendTo="body"
                        /></label>
                        <div class="actions flex flex-wrap gap-2 items-end min-w-0">
                            <button pButton type="button" (click)="select('prepare')">Focus Prepare</button
                            ><button pButton severity="secondary" type="button" [outlined]="true" (click)="reorder()" [disabled]="readOnly() || semantic()?.busy()">Reorder outputs</button
                            ><button pButton severity="secondary" type="button" [outlined]="true" (click)="removeSpare()" [disabled]="readOnly() || semantic()?.busy() || !hasSpare()">Remove spare output</button
                            ><button pButton severity="secondary" type="button" [outlined]="true" (click)="removeConnected()" [disabled]="readOnly() || semantic()?.busy()">Try connected pin removal</button>
                        </div>
                    </diagram-demo-control-row>
                    <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                        <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit model</button
                        ><button pButton severity="secondary" type="button" [outlined]="true" (click)="fitSelected()" [disabled]="!selected()">Fit selected</button
                        ><button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button><p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" /><label
                            class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal"
                            for="pins-and-objects-demo-readonly"
                            id="pinsandobjects-control-2-label"
                            >Read only<p-toggleswitch inputId="pins-and-objects-demo-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)"
                        /></label>
                    </diagram-demo-control-row>
                    <p class="lesson px-4 pt-0 pb-4 m-0 leading-normal wrap-anywhere">
                        Output and input pins are owned nodes with independent physical port IDs. Reorder the output pins to move their anchors without rebinding the object flow. Connected pin removal rejects; an unconnected spare may be removed.
                    </p>
                    <p-diagram-viewport
                        style="height: 440px; background: var(--p-diagram-editor-canvas); color: var(--p-diagram-text)"
                        class="min-w-0 min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!"
                        [autoFit]="true"
                        [virtualization]="detailAtAllZooms"
                        label="Pins and objects canvas"
                    />
                    <div class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status">
                        {{ semantic()?.status() }} · revision {{ revision() }} · {{ semantic()?.warnings().length ?? 0 }} completeness warnings
                    </div>
                    <section class="demo-inspector p-4 min-w-0" aria-label="Edit selected element">
                        <h3 class="demo-section-title mx-0 mt-0 mb-2 text-sm font-semibold leading-normal">Edit selected element</h3>
                        <p-diagram-activity-inspector-ui [entityId]="selected()" />
                    </section> </p-diagram-activity-root
            ></p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>addPin(ownerId, id, name, direction)</i> creates the pin node and extends the ordered list in one edit, and <i>removePin(id)</i> removes it. Reordering is a normal <i>update</i> of the action with the pins in their new order. A pin
                with a connected flow cannot be removed: the edit is rejected as a whole until the flow is removed or reconnected. Pin ports keep the ports the connection rules read, such as <i>connectionType</i> and <i>capacity</i>.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ActivityBasicsPinsAndObjectsDoc {
    readonly detailAtAllZooms = { overviewZoom: 0 };
    readonly registry = createDiagramSymbolRegistry();
    readonly store = signal(this.create());
    readonly snapshot = signal(this.store().getSnapshot());
    readonly revision = signal(0);
    readonly root = viewChild(DiagramRoot);
    readonly semantic = viewChild(DiagramActivityRoot);
    readonly readOnly = signal(false);
    readonly editingOptions = computed(() => ({ readOnly: this.readOnly() }));
    readonly selected = computed(() => this.root()?.interaction().selectedIds[0] ?? null);
    readonly entities = computed(() => {
        const doc = this.snapshot();
        const groups = new Map<string, { label: string; id: string }[]>();
        const names: Record<string, string> = {
            action: 'Actions',
            sendSignal: 'Send actions',
            acceptEvent: 'Accept actions',
            structured: 'Structured actions',
            partition: 'Partitions',
            note: 'Notes',
            object: 'Objects',
            initial: 'Initial nodes',
            activityFinal: 'Activity finals',
            flowFinal: 'Flow finals',
            decision: 'Decisions',
            merge: 'Merges',
            fork: 'Forks',
            join: 'Joins',
            pin: 'Pins',
            controlFlow: 'Control flows',
            objectFlow: 'Object flows',
            exceptionHandler: 'Exception handlers',
            annotation: 'Annotations'
        };

        const nameFor = (id: string) => {
            const node = doc.nodes.find((n) => n.id === id);
            const data = node && readDiagramActivity(node);

            return data && 'name' in data && data.name ? data.name : id;
        };

        for (const record of [...doc.nodes, ...doc.connectors]) {
            const data = readDiagramActivity(record);

            if (!data) continue;

            let label = 'name' in data && data.name ? data.name : (names[data.kind] ?? data.kind);

            if (data.kind === 'pin') label = nameFor(data.ownerActionId) + ' · ' + data.direction + ' ' + data.name;

            if (data.kind === 'controlFlow' || data.kind === 'objectFlow' || data.kind === 'annotation') {
                const edge = doc.connectors.find((e) => e.id === record.id);

                if (edge)
                    label =
                        (edge.source.kind === 'node' ? nameFor(edge.source.nodeId) : 'Source') +
                        ' → ' +
                        (edge.target.kind === 'node' ? nameFor(edge.target.nodeId) : 'Target') +
                        ' · ' +
                        (data.kind === 'controlFlow' ? 'control flow' : data.kind === 'objectFlow' ? 'object flow' : 'annotation') +
                        (data.name ? ' · ' + data.name : '') +
                        ('guard' in data && data.guard ? ' [' + data.guard + ']' : '');
            }

            if (data.kind === 'exceptionHandler') label = nameFor(data.protectedNodeId) + ' → ' + nameFor(data.handlerBodyId) + ' · ' + data.exceptionTypes.join(', ');

            const group = names[data.kind] ?? data.kind;
            const items = groups.get(group) ?? [];

            items.push({ id: record.id, label });
            groups.set(group, items);
        }

        return [...groups].map(([label, items]) => ({ label, items }));
    });
    readonly hasSpare = computed(() => this.snapshot().nodes.some((node) => node.id === 'spare'));
    private create() {
        const made = createDiagramStore(model(), { notationModules: [createDiagramActivityModule()] });

        if (made.ok === false) throw Error(JSON.stringify(made.diagnostics));

        return made.value;
    }
    select(id: string | null) {
        this.root()
            ?.session()
            .select(id ? [id] : []);
    }
    fit() {
        this.root()?.session().fit();
    }
    fitSelected() {
        const id = this.selected();

        if (id) this.root()?.session().fit([id]);
    }
    restart() {
        const previous = this.store();

        this.store.set(this.create());
        this.readOnly.set(false);
        previous.dispose();
    }

    reorder() {
        const data = JSON.parse(JSON.stringify(readDiagramActivity(this.store().getRecord('nodes', 'prepare')))) as DiagramActivityNode;

        if (data.kind === 'action') {
            data.pins.reverse();
            this.semantic()!.run((e) => e.update('prepare', data));
        }
    }
    removeSpare() {
        this.semantic()!.run((e) => e.removePin('spare'));
    }
    removeConnected() {
        this.semantic()!.run((e) => e.removePin('output'));
    }
    constructor() {
        for (const symbol of createDiagramActivitySymbols()) this.registry.register(symbol);
        effect((onCleanup) => {
            const store = this.store();

            this.snapshot.set(store.getSnapshot());
            this.revision.set(store.revision);
            onCleanup(
                store.subscribeCommits(() => {
                    this.snapshot.set(store.getSnapshot());
                    this.revision.set(store.revision);
                })
            );
        });
        inject(DestroyRef).onDestroy(() => {
            this.store().dispose();
            this.registry.dispose();
        });
    }
}
