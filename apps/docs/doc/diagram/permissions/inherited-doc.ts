import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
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
        id: 'inherited-permissions',
        pages: [{ id: 'page', name: 'Example' }],
        layers: [
            { id: 'layer', pageId: 'page', name: 'Content' },
            { id: 'blocked', pageId: 'page', name: 'Restricted', locked: true }
        ],
        nodes: [
            {
                id: 'parent',
                type: 'container',
                pageId: 'page',
                layerId: 'layer',
                bounds: { x: 0, y: 0, width: 280, height: 200 },
                container: { clip: true, containment: 'inside' },
                rotation: 0,
                ports: [],
                labels: [],
                data: { title: 'Locked container' }
            },
            { id: 'child', type: 'task', parentId: 'parent', pageId: 'page', layerId: 'layer', bounds: { x: 45, y: 85, width: 160, height: 75 }, rotation: 0, ports: [], labels: [], data: { title: 'Nested card' } },
            { id: 'layer-card', type: 'task', pageId: 'page', layerId: 'blocked', bounds: { x: 390, y: 70, width: 170, height: 90 }, rotation: 0, ports: [], labels: [], data: { title: 'Locked layer card' } }
        ],
        connectors: []
    };
    const result = createDiagramStore(model);

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-permissions-inherited-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, FormsModule, Select, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Try both cards while their owners are locked, then unlock the owner and try again. The <b>Container lock</b> control changes the local constraints. The <b>Layer lock</b> control runs a structural command, so its saved lock state is
                part of the history.
            </p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            @for (current of [store()]; track current) {
                <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" #root="pDiagramRoot" [store]="current" pageId="page" [editingOptions]="{ constraints: constraints() }" (commit)="revision.set($event.revision)">
                    <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Ancestor and layer locks controls">
                        <div class="editing-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Ancestor and layer locks">
                            <div class="field grid gap-1 min-w-0 max-w-full text-sm leading-normal">
                                <label class="grid gap-1 min-w-0 max-w-full text-sm leading-normal" for="inherited-lock-target">Card</label>
                                <p-select
                                    class="w-44 max-w-full"
                                    inputId="inherited-lock-target"
                                    ariaLabel="Card"
                                    [options]="targets"
                                    optionLabel="label"
                                    optionValue="value"
                                    [ngModel]="target()"
                                    (ngModelChange)="target.set($event)"
                                    appendTo="body"
                                />
                            </div>
                            <button pButton class="demo-action" type="button" (click)="move(root)">Try moving 40</button>
                            <button pButton class="demo-action" type="button" [outlined]="!ancestorLocked()" [attr.aria-pressed]="ancestorLocked()" (click)="ancestorLocked.set(!ancestorLocked())">
                                Container lock: {{ ancestorLocked() ? 'on' : 'off' }}
                            </button>
                            <button pButton class="demo-action" type="button" [outlined]="!layerLocked()" [attr.aria-pressed]="layerLocked()" (click)="toggleLayer(root)">Layer lock: {{ layerLocked() ? 'on' : 'off' }}</button>
                        </div>
                        <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History, view and reset">
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button>
                            <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Reset</button>
                        </div>
                    </div>
                    <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">The nested card inherits the container lock. The other card belongs to a locked layer. Unlock each owner, then try moving again.</p>
                    <strong *pDiagramNodeDef="let node = node" class="node-title grid h-full place-items-center p-2 text-center text-sm font-semibold leading-[1.35] wrap-anywhere">{{ node.data?.['title'] }}</strong>
                    <strong *pDiagramNodeDef="'container'; let node = node" class="node-title absolute top-0 left-0 p-2 text-sm font-semibold leading-[1.35] wrap-anywhere">{{ node.data?.['title'] }}</strong>
                    <p-diagram-viewport class="min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Ancestor and layer locks canvas" [autoFit]="true" />
                    <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ targetText() }} · {{ feedback() }}</p>
                </p-diagram-root>
            }
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                A locked layer blocks the edits of its records, and a locked ancestor blocks the edits of its descendants. Flags of a single operation, such as <i>move: false</i>, are checked on their own record and never become an inherited lock. A
                transform also checks the descendants it affects, so one constrained member can reject the whole operation. Geometry that belongs to a lane, a notation or an attachment may still require its owning API even when every editing flag
                permits a transform.
            </p>
        </app-docsectiontext>
    `
})
export class PermissionsInheritedDoc {
    readonly store = signal(createStore());
    readonly revision = signal(0);
    readonly feedback = signal('Ready.');
    readonly target = signal('child');
    readonly targets = [
        { label: 'Nested card', value: 'child' },
        { label: 'Locked layer card', value: 'layer-card' }
    ];
    readonly ancestorLocked = signal(true);
    readonly constraints = computed<ReadonlyMap<string, DiagramEditConstraints>>(() => new Map([['parent', { locked: this.ancestorLocked() }]]));
    layerLocked(): boolean {
        this.revision();

        return !!this.store()
            .getSnapshot()
            .layers.find((layer) => layer.id === 'blocked')!.locked;
    }
    targetText(): string {
        return this.targets.find((target) => target.value === this.target())!.label;
    }
    move(root: DiagramRoot): void {
        root.session().select([this.target()]);
        this.report(root.session().edit({ kind: 'move', delta: { x: 40, y: 0 } }, [this.target()]));
    }
    toggleLayer(root: DiagramRoot): void {
        const layer = this.store()
            .getSnapshot()
            .layers.find((layer) => layer.id === 'blocked')!;

        this.report(root.session().structure.execute({ kind: 'layer-update', id: 'blocked', changes: { locked: !layer.locked } }));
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
        this.target.set('child');
        this.ancestorLocked.set(true);
        this.revision.set(0);
        this.feedback.set('Original model, history and view restored.');
    }
}
