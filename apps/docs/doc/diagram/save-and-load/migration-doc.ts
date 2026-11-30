import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { createDiagramStore, DiagramCommandButton, DiagramModule, DiagramPersistenceCodec, DiagramPersistenceController } from '@openng/optimus-ui/diagram';
import type { DiagramModel, DiagramPersistenceState, DiagramReadonly } from '@openng/optimus-ui/types/diagram';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

function createStore() {
    const model: DiagramModel = {
        schemaVersion: 1,
        id: 'accounts-example',
        pages: [{ id: 'page', name: 'Accounts' }],
        layers: [{ id: 'layer', pageId: 'page', name: 'Main' }],
        nodes: [
            { id: 'review', pageId: 'page', layerId: 'layer', type: 'card', bounds: { x: 40, y: 60, width: 180, height: 90 }, rotation: 0, ports: [], labels: [], data: { title: 'Review account' } },
            { id: 'approve', pageId: 'page', layerId: 'layer', type: 'card', bounds: { x: 330, y: 160, width: 180, height: 90 }, rotation: 0, ports: [], labels: [], data: { title: 'Approve account' } }
        ],
        connectors: []
    };
    const result = createDiagramStore(model, {});

    if (result.ok === false) throw new Error('Invalid example model.');

    return result.value;
}

@Component({
    selector: 'diagram-save-and-load-migration-doc',
    standalone: true,
    imports: [DiagramModule, DiagramCommandButton, ButtonDirective, AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>This example imports a <b>synthetic application format</b>. Its application version 1 to 2 is independent of the native Diagram schema 1.</p>
        </app-docsectiontext>
        <div class="card p-0! overflow-hidden">
            <p-diagram-root [navigationOptions]="{ fitMaxZoom: 1.15 }" [store]="store" pageId="page">
                <div class="controls p-4 flex flex-wrap items-end gap-3 min-w-0" role="group" aria-label="Application migration controls">
                    <div class="primary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="Application migration actions">
                        <button pButton class="demo-action" type="button" (click)="importEnvelope(1)">Import application v1 envelope</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="importEnvelope(3)">Try future application version</button>
                    </div>
                    <div class="secondary-controls flex flex-wrap items-end gap-2 min-w-0 max-[600px]:w-full" role="group" aria-label="History and view">
                        <button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="undo">Undo</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" pDiagramCommand="fit">Fit</button
                        ><button pButton severity="secondary" class="demo-action" type="button" [outlined]="true" (click)="reset()">Restart example</button>
                    </div>
                </div>
                <p class="guidance px-4 pt-0 pb-4 m-0 wrap-anywhere">
                    This synthetic application envelope is versioned independently of Diagram. Its explicit 1→2 migration returns a valid native schema-1 model. A future application version has no registered migration and leaves the model unchanged.
                </p>
                <strong *pDiagramNodeDef="let node = node" class="node-title p-2 block text-center text-sm font-semibold leading-[1.35] wrap-anywhere max-w-full">{{ node.data?.['title'] }}</strong>
                <p-diagram-viewport class="w-full min-h-[560px]! text-sm leading-[1.4] max-[600px]:min-h-[420px]!" label="Application migration canvas" [autoFit]="true" />
                <p class="feedback px-4 py-3 m-0 wrap-anywhere max-h-24 overflow-auto text-sm leading-normal" role="status" aria-live="polite">{{ summary() }}</p>
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                <i>DiagramPersistenceCodec(profiles = [])</i> accepts the registered profiles. Each one has a <i>format</i>, a positive safe-integer <i>currentVersion</i> and <i>steps</i>, whose items have <i>from</i>, <i>to</i> and a pure
                synchronous <i>migrate(payload)</i> callback. The format matches <i>[A-Za-z][A-Za-z0-9._-]{{ '{' }}0,79{{ '}' }}</i
                >. The envelope holds exactly <i>{{ '{' }} format, version, payload {{ '}' }}</i
                >, so keep persistent metadata in the model data or extensions instead of extra envelope fields.
            </p>
            <p>
                <i>codec.decode(text)</i> returns <i>{{ '{' }} ok: true, model, migrations {{ '}' }}</i> or <i>{{ '{' }} ok: false, diagnostics {{ '}' }}</i> without committing. <i>migrations</i> lists the applied
                <i>{{ '{' }} from, to {{ '}' }}</i> steps. The final payload must validate as native schema-1 content. Save always emits native JSON and never your application envelope.
            </p>
            <p>
                The profiles are copied and frozen at construction. Duplicate formats and start versions, backward or same-version steps and steps beyond the target fail the registration. An unknown format, a future version, a gap in the chain and a
                failed migration produce separate diagnostics. The callbacks receive detached, frozen, inert JSON and must be pure, deterministic and bounded. Your application supplies them, and the library never loads code from the envelope.
                Synchronous callbacks cannot be preempted.
            </p>
            <p>
                The limits are 16 profiles, 32 steps per profile or chain, 16 million UTF-16 text units, depth 64 and one million visited inert values, and envelopes use the same limits. Native Diagram models use schema version 1, and these migration
                profiles apply only to the application envelopes you register.
            </p>
            <p>Keep the same controller and store across refreshes, and follow the cleanup order of the lifecycle page.</p>
            <p><b>Restart example</b> restores the local fixture and clears its history. It does not reset any external service.</p>
        </app-docsectiontext>
    `
})
export class SaveAndLoadMigrationDoc {
    store = createStore();
    readonly codec = new DiagramPersistenceCodec([
        {
            format: 'example.accounts',
            currentVersion: 2,
            steps: [
                {
                    from: 1,
                    to: 2,
                    migrate: (input) => {
                        const envelope = input as unknown as { document: DiagramReadonly<DiagramModel>; name: string };

                        return { ...envelope.document, nodes: envelope.document.nodes.map((node) => (node.id === 'review' ? { ...node, data: { title: envelope.name } } : node)) };
                    }
                }
            ]
        }
    ]);
    persistence = new DiagramPersistenceController(this.store, this.codec);
    readonly state = signal<DiagramPersistenceState>(this.persistence.state);
    readonly tick = signal(0);
    readonly steps = signal('No envelope decoded.');
    private disposeOwned: () => void = () => {};

    constructor() {
        this.start();
        inject(DestroyRef).onDestroy(() => this.disposeOwned());
    }

    private start(): void {
        const remove = [this.persistence.subscribe((state) => this.state.set(state)), this.store.subscribeTransactions(() => this.tick.update((n) => n + 1))];

        this.disposeOwned = () => {
            remove.forEach((fn) => fn());
            this.persistence.dispose();
            this.store.dispose();
        };
    }

    importEnvelope(version: number): void {
        const text = JSON.stringify({ format: 'example.accounts', version, payload: { document: this.store.getSnapshot(), name: 'Migrated application account' } });
        const decoded = this.codec.decode(text);

        this.steps.set(decoded.ok === false ? (decoded.diagnostics[0]?.message ?? 'Decode failed.') : 'Applied application steps: ' + decoded.migrations.map((step) => step.from + '→' + step.to).join(', '));
        this.persistence.import(text);
    }

    summary(): string {
        this.tick();

        return (
            this.state().status +
            ' · ' +
            this.steps() +
            ' · native schema ' +
            this.store.getSnapshot().schemaVersion +
            ' · revision ' +
            this.store.revision +
            ' · ' +
            (this.state().diagnostics[0]?.message ?? 'Synthetic application versions; native Diagram schema stays 1.')
        );
    }

    reset(): void {
        this.disposeOwned();
        this.store = createStore();
        this.persistence = new DiagramPersistenceController(this.store, this.codec);
        this.state.set(this.persistence.state);
        this.tick.set(0);
        this.steps.set('No envelope decoded.');
        this.start();
    }
}
