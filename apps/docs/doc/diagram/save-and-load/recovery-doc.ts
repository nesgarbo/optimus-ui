import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramModule, inspectDiagramRecovery } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'accounts-example',
        pages: [{ id: 'page', name: 'Accounts' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Main' }],
        nodes: [
            {
                id: 'review',
                pageId: 'page',
                layerId: 'layer',
                type: 'application.account',
                bounds: { x: 40, y: 60, width: 230, height: 120 },
                rotation: 0,
                ports: [],
                labels: [],
                data: { title: 'Saved account', balance: 42 },
                extensions: { account: { record: 'crm/account 42' } }
            },
            { id: 'approve', pageId: 'page', layerId: 'layer', type: 'card', bounds: { x: 350, y: 160, width: 180, height: 90 }, rotation: 0, ports: [], labels: [], data: { title: 'Payload preserved' } }
        ],
        connectors: []
    };
    const result = createDiagramStore(model, {});

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-save-and-load-recovery-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The saved account starts as an Unavailable content placeholder. Enable the application renderer and its availability declaration together, and the original balance and extension data render without a reload or a migration.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store" pageId="page" [contentAvailability]="availability()">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Missing content recovery controls">
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Missing content recovery actions">
                        <button pButton class="demo-action" type="button" [attr.aria-pressed]="available()" (click)="available.set(!available())">Toggle account renderer</button>
                    </div>
                    <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History and view">
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Restart example</button>
                    </div>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    The account starts as Unavailable content. Enable its application renderer and availability declaration together: the saved payload renders immediately, without import, migration or a history edit. Generic card content does not
                    bypass explicit unavailability.
                </p>
                <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Missing content recovery canvas" [autoFit]="true" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary() }}</p>
                @if (available()) {
                    <div *pDiagramNodeDef="'application.account'; let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">
                        <strong class="text-sm font-semibold leading-[1.35] wrap-anywhere">{{ node.data?.['title'] }}</strong>
                        <p>Balance {{ node.data?.['balance'] }}</p>
                    </div>
                }
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The root input <i>[contentAvailability]</i> defaults to <i>null</i> and leaves the existing rendering untouched. An explicit declaration can hold <i>nodeTypes</i>, <i>symbols</i> and <i>extensions</i>, each an optional string array.
                Leave a category out to keep it unassessed, and use <i>[]</i> to declare that none is available.
            </p>
            <p>
                <i>inspectDiagramRecovery(model, availability)</i> returns readonly diagnostics without changing any payload. Content that a node owns and that is missing, a type or an extension, shows a placeholder even when a generic template
                exists. The IDs, the geometry, the endpoints, the type, the data and the extensions all stay attached. The recovery diagnostics also inspect the extension keys on the model, the pages, the layers, the ports and the labels. Symbol
                diagnostics respect the installed symbol IDs and the valid embedded definitions; the symbols page describes registering and recovering symbols.
            </p>
            <p>
                The availability is your application's declaration, not a plugin downloader. Register your existing content template or component and update the availability together with it. Restoring the rendering is not a model transaction and
                adds no history edit.
            </p>
        </app-docsectiontext>
    `
})
export class SaveAndLoadRecoveryDoc {
    store = createStore();
    readonly available = signal(false);
    readonly availability = computed(() => ({ nodeTypes: this.available() ? ['card', 'application.account'] : ['card'], extensions: this.available() ? ['account'] : [] }));
    readonly diagnostics = computed(() => {
        this.tick();

        return inspectDiagramRecovery(this.store.getSnapshot(), this.availability());
    });
    readonly tick = signal(0);
    private disposeOwned: () => void = () => {};

    constructor() {
        this.start();
        inject(DestroyRef).onDestroy(() => this.disposeOwned());
    }

    private start(): void {
        const remove = this.store.subscribeTransactions(() => this.tick.update((n) => n + 1));

        this.disposeOwned = () => {
            remove();
            this.store.dispose();
        };
    }

    summary(): string {
        this.tick();

        return this.diagnostics().length + ' unavailable content diagnostics · revision ' + this.store.revision + ' · original account type, balance and extension payload retained';
    }

    reset(): void {
        this.disposeOwned();
        this.store = createStore();
        this.tick.set(0);
        this.available.set(false);
        this.start();
    }
}
