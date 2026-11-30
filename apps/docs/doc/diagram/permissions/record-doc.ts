import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramModule, type DiagramRoot } from '@openng/optimus-ui/diagram';
import { Select } from '@openng/optimus-ui/select';
import type { DiagramEditConstraints, DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'record-permissions',
        pages: [{ id: 'page', name: 'Example' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Content' }],
        nodes: [
            { id: 'free', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 0, y: 20, width: 150, height: 90 }, rotation: 0, ports: [], labels: [], data: { title: 'Editable card' } },
            { id: 'fixed', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 230, y: 20, width: 150, height: 90 }, rotation: 0, ports: [], labels: [], data: { title: 'Fixed position' } },
            { id: 'sealed', type: 'task', pageId: 'page', layerId: 'layer', bounds: { x: 460, y: 20, width: 150, height: 90 }, rotation: 0, ports: [], labels: [], data: { title: 'Locked card' } }
        ],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-permissions-record-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Choose <b>Fixed position</b> and compare <b>Try moving 40</b> with <b>Try rotating 15°</b>. The card denies movement and resizing while it allows rotation. <b>Locked card</b> denies all editing. The <b>Fixed movement</b> toggle
                changes its policy without saving that choice into the model.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" [editingOptions]="{ constraints: constraints() }" (commit)="revision.set($event.revision)">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Per record policy controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Per record policy">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="record-permissions-target">Card</label>
                                <p-select
                                    class="w-44 max-w-full"
                                    inputId="record-permissions-target"
                                    ariaLabel="Card"
                                    [options]="targets"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="target()"
                                    (ngModelChange)="target.set($event)"
                                    appendTo="body"
                                />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="attempt(root, false)">Try moving 40</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="attempt(root, true)">Try rotating 15°</button>
                            <button pButton class="demo-action" type="button" [outlined]="!fixedMoveAllowed()" [attr.aria-pressed]="fixedMoveAllowed()" (click)="toggleMovement()">
                                Fixed movement: {{ fixedMoveAllowed() ? 'allowed' : 'blocked' }}
                            </button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">Choose a card and compare a blocked move with an allowed rotation. A locked card rejects both. The movement toggle changes local editing policy.</p>
                    <strong *pDiagramNodeDef="let node = node" class="node-title grid h-full place-items-center p-2 text-center text-sm font-semibold leading-[1.35] wrap-anywhere">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Per record policy canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ availabilityText(root) }} · {{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                Constraints are keyed by record ID. An operation flag that is omitted permits the operation, subject to the other policies and the geometry rules; <i>false</i> denies it. <i>locked: true</i> blocks editing more broadly. The same
                constraint record can restrict labels, content, structure, connections, ports, deletion and the other supported operations; their own guides explain those workflows. Size limits and aspect preservation belong to the resize guide.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class PermissionsRecordDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('Ready.');
    readonly target = signal('fixed');
    readonly targets = [
        { label: 'Editable card', value: 'free' },
        { label: 'Fixed position', value: 'fixed' },
        { label: 'Locked card', value: 'sealed' }
    ];
    readonly constraints = signal<ReadonlyMap<string, DiagramEditConstraints>>(
        new Map<string, DiagramEditConstraints>([
            ['fixed', { move: false, resize: false }],
            ['sealed', { locked: true }]
        ])
    );
    fixedMoveAllowed(): boolean {
        return this.constraints().get('fixed')?.move !== false;
    }
    toggleMovement(): void {
        const next = new Map(this.constraints());
        const current = next.get('fixed')!;

        next.set('fixed', { ...current, move: current.move === false });
        this.constraints.set(next);
        this.feedback.set('Fixed card movement policy changed; size remains restricted.');
    }
    availabilityText(root: DiagramRoot): string {
        root.interaction();
        this.revision();
        this.constraints();
        const move = root.session().availability({ kind: 'move', delta: { x: 40, y: 0 } }, [this.target()]);
        const rotate = root.session().availability({ kind: 'rotate', degrees: 15 }, [this.target()]);
        const title = this.targets.find((target) => target.value === this.target())!.label;

        return `${title}; move: ${move.available ? 'available' : 'unavailable'}; rotate: ${rotate.available ? 'available' : 'unavailable'}`;
    }
    attempt(root: DiagramRoot, rotate: boolean): void {
        root.session().select([this.target()]);
        this.report(root.session().edit(rotate ? { kind: 'rotate', degrees: 15 } : { kind: 'move', delta: { x: 40, y: 0 } }, [this.target()]));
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
        this.target.set('fixed');
        this.constraints.set(
            new Map<string, DiagramEditConstraints>([
                ['fixed', { move: false, resize: false }],
                ['sealed', { locked: true }]
            ])
        );
        this.revision.set(0);
        this.feedback.set('Original model, history and view restored.');
    }

    code = {
        typescript: `import type { DiagramEditingOptions } from '@openng/optimus-ui/types/diagram';

const options: DiagramEditingOptions = {
    constraints: new Map([
        ['fixed', { move: false, resize: false }],
        ['sealed', { locked: true }]
    ])
};`
    };
}
