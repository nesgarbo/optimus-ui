import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-export-headless-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Run the export in a browser when a server, a CI job or a thumbnail service needs SVG or raster files. Use an application route that renders the export page, and drive it with Playwright. Diagram has no server-side renderer and no PDF
                API, and Node.js alone cannot capture Angular templates or render a PNG.
            </p>
            <p>
                The page loads and validates the model before it updates its <i>value</i> signal, then follows the async readiness sequence: <i>afterNextRender</i> with a captured <i>Injector</i>, then <i>ApplicationRef.whenStable()</i>. The viewport
                must stay mounted with a nonzero size, because a headless browser still needs layout. Navigation completion, network idleness and fixed delays cannot replace the sequence. <i>window.diagramHeadless.run(format)</i> belongs to the
                recipe, not to the library. Run one job at a time and keep its model stable.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Save the model as <i>public/diagram-headless-model.json</i> and run the export from a Node.js project that has <i>playwright</i> with its browser binaries. Save the runner below as <i>export.mjs</i>.</p>
        </app-docsectiontext>
        <app-code [code]="scriptCode" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Run the script against the export route with <i>node export.mjs http://127.0.0.1:4200/diagram-export ./diagram-output</i>. The files come from Diagram export and include the eligible read-only templates; the runner takes no screenshot
                of the editor. A failed export rejects the process, and files from earlier formats can remain, so use a fresh output directory per job and treat the set as complete only after the process succeeds.
            </p>
            <p>
                Hardware, browser and content change the limits of raster output. Resource rejections report <i>render-resource-limit</i>, and a plan that exceeds the drawing surface reports <i>raster-plan-failed</i>. Do not treat <i>ok: true</i> or
                a nonempty file as proof that the expected paint survived: validate saved files in the intended viewer, and use bounded tile streaming when a single surface does not fit.
            </p>
        </app-docsectiontext>
    `
})
export class ExportHeadlessDoc {
    code = {
        typescript: `import { afterNextRender, ApplicationRef, ChangeDetectionStrategy, Component, DestroyRef, inject, Injector, signal, viewChild } from '@angular/core';
import { deserializeDiagramModel, DiagramModule, DiagramPrint, DiagramRasterExport, DiagramSvgExport, prepareDiagramPrintDocument } from '@openng/optimus-ui/diagram';
import type { DiagramExportOptions, DiagramModel } from '@openng/optimus-ui/types/diagram';

const emptyModel: DiagramModel = {
    schemaVersion: 1,
    id: 'headless',
    pages: [{ id: 'page', name: 'Export' }],
    layers: [{ id: 'layer', pageId: 'page', name: 'Cards' }],
    nodes: [],
    connectors: []
};

@Component({
    selector: 'headless-export-page',
    imports: [DiagramModule, DiagramSvgExport, DiagramRasterExport, DiagramPrint],
    template: \`<p-diagram-root [value]="value()" pageId="page" [editingOptions]="{ readOnly: true }">
        <article *pDiagramNodeDef="'export-card'; let node = node" class="card">{{ node.data?.['text'] }}</article>
        <p-diagram-viewport />
        <p-diagram-svg-export [value]="value()" [options]="options()" />
        <p-diagram-raster-export [value]="value()" [options]="options()" [raster]="{ format: 'png', background: '#ffffff' }" />
        <p-diagram-print [value]="value()" [options]="options()" />
    </p-diagram-root>\`,
    styles: \`
        p-diagram-viewport {
            display: block;
            width: 960px;
            height: 600px;
        }
        .card {
            box-sizing: border-box;
            width: 100%;
            height: 100%;
            padding: 8px;
            border: 1px solid #1e293b;
            background: #e0f2fe;
            color: #0f172a;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class HeadlessExportPage {
    readonly value = signal<DiagramModel>(emptyModel);
    readonly options = signal<DiagramExportOptions>({ pageIds: ['page'], padding: 0 });
    private readonly svg = viewChild.required(DiagramSvgExport);
    private readonly raster = viewChild.required(DiagramRasterExport);
    private readonly print = viewChild.required(DiagramPrint);
    private readonly injector = inject(Injector);
    private readonly application = inject(ApplicationRef);
    private readonly controller = new AbortController();
    private loaded = false;
    private busy = false;

    constructor() {
        const bridge = { run: (format: 'svg' | 'png' | 'print', options: DiagramExportOptions = {}) => this.run(format, options) };
        const host = window as Window & { diagramHeadless?: typeof bridge };

        host.diagramHeadless = bridge;
        inject(DestroyRef).onDestroy(() => {
            this.controller.abort();
            if (host.diagramHeadless === bridge) delete host.diagramHeadless;
        });
    }

    private async run(format: 'svg' | 'png' | 'print', options: DiagramExportOptions) {
        if (this.busy) throw new Error('Run one export at a time.');

        this.busy = true;

        try {
            if (!this.loaded) {
                const response = await fetch('/diagram-headless-model.json', { signal: this.controller.signal });
                const checked = deserializeDiagramModel(await response.text());

                if (checked.ok === false) throw new Error(JSON.stringify(checked.diagnostics));

                this.value.set(checked.value);
                this.loaded = true;
            }

            this.options.set({ pageIds: ['page'], padding: 0, ...options });
            await new Promise<void>((resolve) => afterNextRender(resolve, { injector: this.injector }));
            await this.application.whenStable();

            if (format === 'svg') {
                const result = await this.svg().export();

                if (result.ok === false) throw new Error(JSON.stringify(result.diagnostics));

                return { svg: result.value[0].svg };
            }

            if (format === 'png') {
                let bytes: number[] | undefined;
                const result = await this.raster().export(async ({ blob }) => {
                    bytes = Array.from(new Uint8Array(await blob.arrayBuffer()));
                });

                if (result.ok === false) throw new Error(JSON.stringify(result.diagnostics));

                return { png: bytes };
            }

            const result = await this.print().prepare();

            if (result.ok === false) throw new Error(JSON.stringify(result.diagnostics));

            const prepared = await prepareDiagramPrintDocument(result.value, { resources: [], fonts: [] }, document, this.controller.signal);

            try {
                return { html: '<!doctype html>\\n' + prepared.frame.contentDocument?.documentElement.outerHTML, pageCount: prepared.pageCount };
            } finally {
                prepared.close();
                this.print().cancel();
            }
        } finally {
            this.busy = false;
        }
    }
}`
    };

    scriptCode = {
        typescript: `import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const [url, directory = 'diagram-output'] = process.argv.slice(2);
const browser = await chromium.launch({ headless: true });

try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });

    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof window.diagramHeadless?.run === 'function');
    await mkdir(directory, { recursive: true });

    for (const format of ['svg', 'png']) {
        const result = await page.evaluate((kind) => window.diagramHeadless.run(kind), format);

        await writeFile(resolve(directory, 'diagram.' + format), format === 'svg' ? result.svg : Buffer.from(result.png));
    }
} finally {
    await browser.close();
}`
    };
}
