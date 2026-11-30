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
import type { DiagramActivityNode, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramDemoControlRow } from '@/doc/diagram/shared/diagram-demo-control-row';

function model(): DiagramModel {
    const initial: DiagramModel = { schemaVersion: 1, id: 'ExceptionHandlersDemo-document', pages: [createDiagramActivityPage('p', 'Exception handler')], layers: [{ id: 'l', pageId: 'p', name: 'Model' }], nodes: [], connectors: [] };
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

        add('protected', { ...own, kind: 'action', name: 'Charge card', pins: [] }, 40, 70);
        add('handler', { ...own, kind: 'action', name: 'Recover', pins: [] }, 505, 70);
        check(editor.addPin('handler', 'exception', 'exception', 'input'));
        check(editor.connectHandler('handler-link', { ...own, kind: 'exceptionHandler', protectedNodeId: 'protected', handlerBodyId: 'handler', exceptionInputId: 'exception', exceptionTypes: ['PaymentError'], name: 'Recovery' }));

        return JSON.parse(JSON.stringify(made.value.getSnapshot())) as DiagramModel;
    } finally {
        session.dispose();
        made.value.dispose();
    }
}

@Component({
    selector: 'diagram-activity-profiles-exception-handlers-doc',
    imports: [AppCode, AppDocSectionText, DiagramDemoControlRow, DiagramModule, DiagramActivityRoot, DiagramActivityInspectorUI, DiagramCommandGroupUI, FormsModule, ButtonDirective, Select, ToggleSwitch],
    standalone: true,
    template: `
        <app-docsectiontext>
            <p>An exception handler relates a protected node to the handler body through the single untyped exception input pin of the body. The exception names are descriptive text.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (currentStore of [store()]; track currentStore) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="currentStore" pageId="p" [symbols]="registry" [editingOptions]="editingOptions()"
                    ><p-diagram-activity-root [showDefaultStatus]="false">
                        <diagram-demo-control-row class="controls p-4 pb-3 flex flex-wrap gap-3 items-end min-w-0" role="group" aria-label="Exception handler editing">
                            <label class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal max-[600px]:[flex:1_1_11rem]" for="exceptionhandlers-control-1"
                                ><span id="exceptionhandlers-control-1-label">Entity</span
                                ><p-select
                                    ariaLabelledBy="exceptionhandlers-control-1-label"
                                    inputId="exceptionhandlers-control-1"
                                    class="w-56 max-w-full max-[600px]:w-full"
                                    ariaLabel="Exception handler element"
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
                                <button pButton type="button" (click)="select('handler-link')">Focus Recovery</button
                                ><button pButton severity="secondary" type="button" [outlined]="true" (click)="describe()" [disabled]="readOnly() || semantic()?.busy()">Describe handler</button
                                ><button pButton severity="secondary" type="button" [outlined]="true" (click)="invalid()" [disabled]="readOnly() || semantic()?.busy()">Try ordinary handler flow</button>
                            </div>
                        </diagram-demo-control-row>
                        <diagram-demo-control-row class="view-controls px-4 pt-0 pb-4 flex flex-wrap gap-3 items-end min-w-0 max-[600px]:w-full" role="group" aria-label="View and history">
                            <button pButton severity="secondary" type="button" [outlined]="true" (click)="fit()">Fit model</button
                            ><button pButton severity="secondary" type="button" [outlined]="true" (click)="fitSelected()" [disabled]="!selected()">Fit selected</button
                            ><button pButton severity="secondary" type="button" [outlined]="true" (click)="restart()">Restart example</button><p-diagram-command-group-ui label="History" [commandIds]="['undo', 'redo']" /><label
                                class="grid flex-col gap-1 max-w-full min-w-0 text-sm leading-normal"
                                for="exception-handlers-demo-readonly"
                                id="exceptionhandlers-control-2-label"
                                >Read only<p-toggleswitch inputId="exception-handlers-demo-readonly" [ngModel]="readOnly()" (ngModelChange)="readOnly.set($event)"
                            /></label>
                        </diagram-demo-control-row>
                        <p class="lesson max-w-[80ch] px-4 pt-0 pb-4 m-0 text-sm leading-relaxed text-muted-color wrap-anywhere">
                            Charge card owns a handler relation to Recover’s single untyped input pin. Exception names describe intent. Edit the handler description through the copied form. Ordinary control flow into the handler body rejects.
                        </p>
                        <p-diagram-viewport
                            class="min-w-0 min-h-0! h-[280px] max-[600px]:h-[260px] bg-[var(--p-diagram-editor-canvas)] text-[var(--p-diagram-text)] text-sm leading-[1.4]"
                            [autoFit]="true"
                            [virtualization]="detailAtAllZooms"
                            label="Exception handler canvas"
                        />
                        <div class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status">
                            {{ semantic()?.status() }} · revision {{ revision() }} · {{ semantic()?.warnings().length ?? 0 }} completeness warnings
                        </div>
                        <section class="demo-inspector p-4 pt-2 min-w-0" aria-label="Edit selected element">
                            <h3 class="demo-section-title mx-0 mt-0 mb-2 text-sm font-semibold leading-normal">Edit selected element</h3>
                            <p-diagram-activity-inspector-ui [entityId]="selected()" />
                        </section> </p-diagram-activity-root
                ></p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>connectHandler</i> and <i>updateHandler</i> take the complete description and derive the endpoints from the protected node and the pin. An ordinary control flow into the handler body rejects, because the body starts from its
                exception.
            </p>
        </app-docsectiontext>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ActivityProfilesExceptionHandlersDoc {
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

    describe() {
        this.semantic()!.run((e) =>
            e.updateHandler('handler-link', {
                kind: 'exceptionHandler',
                activityId: 'p',
                scopeId: 'p',
                protectedNodeId: 'protected',
                handlerBodyId: 'handler',
                exceptionInputId: 'exception',
                exceptionTypes: ['PaymentError', 'Timeout'],
                name: 'Retry manually'
            })
        );
    }
    invalid() {
        this.semantic()!.run((e) => e.connect('invalid-flow', 'p', 'l', { kind: 'node', nodeId: 'protected' }, { kind: 'node', nodeId: 'handler' }, { kind: 'controlFlow', activityId: 'p', scopeId: 'p' }));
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
