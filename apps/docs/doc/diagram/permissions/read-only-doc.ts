import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramModule, type DiagramRoot } from '@openng/optimus-ui/diagram';
import type { DiagramModel, DiagramNodeRecord } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'readonly-permissions',
        pages: [{ id: 'page', name: 'Example' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            { id: 'first', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 0, width: 150, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Review request' } },
            { id: 'second', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 310, y: 110, width: 150, height: 80 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve request' } }
        ],
        connectors: [{ id: 'link', type: 'straight', pageId: 'page', layerId: 'layer', source: { kind: 'node', nodeId: 'first' }, target: { kind: 'node', nodeId: 'second' }, waypoints: [], labels: [] }]
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-permissions-read-only-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Switch <b>Read-only</b>, then select and try to move the first card. The same policy applies to the pointer gesture and to the public editing command. <b>Host rename</b> shows a separate transaction that the application writes to the
                store.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" [editingOptions]="{ readOnly: readOnly() }" (commit)="revision.set($event.revision)">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Whole editor policy controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Whole editor policy">
                            <button pButton class="demo-action" type="button" [outlined]="!readOnly()" [attr.aria-pressed]="readOnly()" (click)="readOnly.set(!readOnly())">Read-only: {{ readOnly() ? 'on' : 'off' }}</button>
                            <button pButton class="demo-action" type="button" (click)="move(root)">Try moving 40</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="rename()">Host rename</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Change Read-only, then try a pointer drag or the move command. Host rename uses an application-owned store transaction.</p>
                    <strong *pDiagramNodeDef="let node = node" class="node-title grid h-full place-items-center p-2 text-center text-sm font-semibold leading-[1.35] wrap-anywhere">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Whole editor policy canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ policyText(root) }} · {{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Bind the options object to the <i>editingOptions</i> input of the root. The default is <i>{{ '{' }}{{ '}' }}</i> with <i>readOnly</i> off. Read-only is an editor policy and not an authorization boundary: the application still owns
                store transactions, data loading and the acceptance of a controlled state. Enforce business authorization at those boundaries.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class PermissionsReadOnlyDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('Ready.');
    readonly readOnly = signal(false);
    private transaction = 0;
    policyText(root: DiagramRoot): string {
        root.interaction();
        this.revision();
        this.readOnly();
        const availability = root.session().availability({ kind: 'move', delta: { x: 40, y: 0 } }, ['first']);
        const title = this.store()
            .getSnapshot()
            .nodes.find((node) => node.id === 'first')!.data?.['title'];

        return `${title}; move: ${availability.available ? 'available' : 'unavailable'}`;
    }
    move(root: DiagramRoot): void {
        root.session().select(['first']);
        this.report(root.session().edit({ kind: 'move', delta: { x: 40, y: 0 } }, ['first']));
    }
    rename(): void {
        const snapshot = this.store()
            .getSnapshot()
            .nodes.find((node) => node.id === 'first')!;
        const record = structuredClone(snapshot) as DiagramNodeRecord;

        record.data = { ...record.data, title: `Host revision ${++this.transaction}` };
        this.report(this.store().transact({ id: `rename-${this.transaction}`, origin: { kind: 'api' }, commands: [{ kind: 'replace', collection: 'nodes', record }] }));
    }
    report(result: { status: string; diagnostics: readonly { message: string }[] }): void {
        this.feedback.set(result.diagnostics[0]?.message ?? `Command ${result.status}.`);
    }
    constructor() {
        inject(DestroyRef).onDestroy(() => this.store().dispose());
    }
    reset(): void {
        const previous = this.store();

        this.store.set(createStore());
        previous.dispose();
        this.readOnly.set(false);
        this.revision.set(0);
        this.transaction = 0;
        this.feedback.set('Original model, history and view restored.');
    }

    code = {
        typescript: `import type { DiagramEditingOptions } from '@openng/optimus-ui/types/diagram';

const options: DiagramEditingOptions = { readOnly: true };`
    };
}
