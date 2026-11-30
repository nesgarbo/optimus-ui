import { afterNextRender, ApplicationRef, ChangeDetectionStrategy, Component, DestroyRef, inject, Injector, signal, viewChild } from '@angular/core';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { DiagramModule, DiagramSvgExport, injectDiagramStore } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';

interface Reviewer {
    name: string;
    role: string;
    imageUrl: string;
}

const model: DiagramModel = {
    schemaVersion: 1,
    id: 'async-template-data',
    pages: [{ id: 'page', name: 'Async review' }],
    layers: [{ id: 'cards', pageId: 'page', name: 'Review cards' }],
    nodes: [{ id: 'review', type: 'async-review', pageId: 'page', layerId: 'cards', bounds: { x: 40, y: 40, width: 280, height: 160 }, rotation: 0, ports: [], labels: [] }],
    connectors: []
};

function isReviewer(value: unknown): value is Reviewer {
    return typeof value === 'object' && value !== null && 'name' in value && typeof value.name === 'string' && 'role' in value && typeof value.role === 'string' && 'imageUrl' in value && typeof value.imageUrl === 'string';
}

@Component({
    selector: 'diagram-export-async-template-data-doc',
    standalone: true,
    imports: [DiagramModule, DiagramSvgExport, ButtonDirective, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                Load all the data the selected nodes need before a source-backed export. Write the template values to your signals, then await <i>afterNextRender</i> and <i>ApplicationRef.whenStable()</i>. Capture the <i>Injector</i> and
                <i>ApplicationRef</i> with <i>inject()</i> when your component is created and pass that injector to <i>afterNextRender</i> from the async handler. Put every view update that precedes the export before these waits.
            </p>
            <p>
                Choose <b>Load data and create SVG</b>. The demo fetches a same-origin data file, updates the signal of the card and waits for Angular to render and become stable before it calls <i>DiagramSvgExport.export()</i>.
                <b>Download SVG</b> becomes available after the export succeeds. A failed request or export appears under the controls.
            </p>
        </app-docsectiontext>
        <div class="card">
            <p-diagram-root [store]="store" pageId="page" [editingOptions]="{ readOnly: true }" [navigationOptions]="{ fitMaxZoom: 1 }">
                <p-diagram-svg-export #writer="diagramSvgExport" [value]="store.getSnapshot()" [options]="options" filename="async-review.svg">
                    <div class="controls" role="group" aria-label="Export after loading template data" [attr.aria-busy]="loading() || writer.busy()">
                        <button pButton type="button" (click)="loadAndExport()" [disabled]="loading() || writer.busy()">Load data and create SVG</button>
                        <button pButton type="button" severity="secondary" [outlined]="true" (click)="writer.download()" [disabled]="loading() || writer.busy() || !writer.result()?.ok">Download SVG</button>
                    </div>
                    <p class="feedback" role="status" aria-live="polite">{{ status() }}</p>
                    @if (error() || writer.downloadError()) {
                        <p class="feedback error" role="alert">{{ error() || writer.downloadError() }}</p>
                    }
                </p-diagram-svg-export>
                <article *pDiagramNodeDef="'async-review'" class="review-card">
                    <span class="eyebrow">Async review</span>
                    @if (reviewer(); as person) {
                        <div class="reviewer">
                            <img [src]="person.imageUrl" width="44" height="44" alt="Illustrated reviewer avatar" />
                            <div>
                                <strong>{{ person.name }}</strong
                                ><span>{{ person.role }}</span>
                            </div>
                        </div>
                        <p>Review data loaded before export.</p>
                    } @else {
                        <p>Reviewer data has not loaded.</p>
                    }
                </article>
                <p-diagram-viewport label="Review card populated by application-owned async data" [autoFit]="true" class="async-export-canvas" />
            </p-diagram-root>
        </div>
        <app-code></app-code>
        <app-docsectiontext>
            <p>
                The template reads the loaded signal and starts no request while it renders. The export waits for the resources it acquires from the template: images with their bytes and decoding, used fonts with an embeddable face and the loading of
                the document fonts. It does not wait for application fetches, async-pipe emissions, timers, lazy imports or child initialization, and it does not flush pending change detection of your live application. There is no option that waits
                for all application work; readiness belongs to the application.
            </p>
        </app-docsectiontext>
    `,
    styles: `
        :host {
            display: block;
            min-width: 0;
        }
        .controls {
            display: flex;
            flex-wrap: wrap;
            gap: 0.75rem;
            padding: 1rem 1rem 0;
        }
        .feedback {
            margin: 0;
            padding: 0.75rem 1rem;
            font-size: 0.875rem;
        }
        .error {
            color: light-dark(#b91c1c, #fca5a5);
        }
        .async-export-canvas {
            display: block;
            height: 300px;
            background: var(--p-diagram-editor-canvas);
            color: var(--p-diagram-text);
        }
        .review-card {
            box-sizing: border-box;
            width: 100%;
            height: 100%;
            padding: 18px;
            border: 1px solid light-dark(#cbd5e1, #475569);
            border-radius: 14px;
            background: light-dark(#ffffff, #172033);
            color: light-dark(#1e293b, #e2e8f0);
            font-size: 12px;
            line-height: 1.4;
        }
        .eyebrow {
            display: block;
            margin-bottom: 12px;
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.06em;
        }
        .reviewer {
            display: flex;
            align-items: center;
            gap: 10px;
        }
        .reviewer img {
            display: block;
            border-radius: 50%;
        }
        .reviewer strong,
        .reviewer span {
            display: block;
        }
        .reviewer strong {
            font-size: 15px;
        }
        .review-card p {
            margin: 10px 0 0;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExportAsyncTemplateDataDoc {
    readonly store = injectDiagramStore(model);
    readonly reviewer = signal<Reviewer | null>(null);
    readonly loading = signal(false);
    readonly status = signal('Load reviewer data before creating output.');
    readonly error = signal('');
    readonly options = { pageIds: ['page'], padding: 16 };
    readonly writer = viewChild.required(DiagramSvgExport);
    private readonly injector = inject(Injector);
    private readonly application = inject(ApplicationRef);
    private readonly destroy = inject(DestroyRef);
    private readonly controller = new AbortController();

    constructor() {
        this.destroy.onDestroy(() => this.controller.abort());
    }

    async loadAndExport(): Promise<void> {
        if (this.loading() || this.writer().busy()) return;

        this.loading.set(true);
        this.error.set('');
        this.status.set('Loading reviewer data...');
        this.writer().cancel();
        this.writer().result.set(null);

        try {
            const response = await fetch('/diagram/export/reviewer.json', { signal: this.controller.signal });

            if (!response.ok) throw new Error(`Reviewer data returned HTTP ${response.status}.`);

            const reviewer: unknown = await response.json();

            if (!isReviewer(reviewer)) throw new Error('Reviewer data requires name, role, and imageUrl strings.');

            if (this.destroy.destroyed) return;

            this.reviewer.set(reviewer);
            this.status.set('Data loaded; waiting for Angular before creating SVG...');
            await new Promise<void>((resolve) => afterNextRender(() => resolve(), { injector: this.injector }));
            if (this.destroy.destroyed) return;

            await this.application.whenStable();
            if (this.destroy.destroyed) return;

            const result = await this.writer().export();

            this.status.set(result.ok ? 'SVG ready. Download it to inspect the loaded reviewer and avatar.' : 'Export failed.');
            if (result.ok === false) this.error.set(result.diagnostics.map((item) => item.message).join(' '));
        } catch (error) {
            if (this.destroy.destroyed) return;

            this.status.set('Output was not created.');
            this.error.set(error instanceof Error ? error.message : 'Reviewer data could not be loaded.');
        } finally {
            this.loading.set(false);
        }
    }
}
