import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-print-detached-preparation-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                With the direct functions the application follows this sequence. First capture the saved model and any approved measured or routed geometry together, and create a detached export scene with an explicit theme, adapters and resource
                providers. Then call <i>createDiagramPrintPlan</i> and inspect the diagnostics and the sheet count; it runs without a browser.
            </p>
            <p>
                In a browser, await <i>prepareDiagramPrintDocument(plan, scene, document, signal, onClosed?, onBefore?)</i>. It validates the embedded images and fonts, waits for the isolated document and its fonts, and returns a
                <i>DiagramPreparedPrint</i> with <i>frame</i>, <i>pageCount</i>, <i>print()</i> and <i>close()</i>. Call the returned <i>print()</i> directly from a separate user action and keep the handle until it closes. Close it and abort its
                signal on cancellation, replacement or teardown, and treat <i>onClosed</i> as the release of resources, with print or save completion unknown.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The isolated frame holds the clipped SVG sheets with explicit millimeter CSS; every sheet is its own image, so fragment IDs never collide. Detached HTML content needs portable export adapters, while a source-backed preparation
                captures the templates and resources of the selected viewport through the shared rendered export. A preparation deadline bounds the scene and provider work, the pagination and the browser resource readiness; keep one overall deadline
                instead of restarting a full budget at each stage. Decoded-resource estimates are admission control, not a prediction of browser memory.
            </p>
            <p>
                <i>close()</i> is idempotent. The handle closes on abort or <i>afterprint</i>, removes its iframe and listeners and calls <i>onClosed</i>. After a print request a 120-second timer releases an orphaned document when a blocked dialog
                supplies no event. A prepared handle that is never used still needs application cleanup. Do not read <i>afterprint</i>, the timer, <i>close()</i> or the return of <i>print()</i> as proof that the user printed or saved anything.
            </p>
        </app-docsectiontext>
    `
})
export class PrintDetachedPreparationDoc {
    code = {
        typescript: `import { createDiagramExportScene, createDiagramPrintPlan, prepareDiagramPrintDocument } from '@openng/optimus-ui/diagram';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';

async function prepare(snapshot: DiagramModel, signal: AbortSignal) {
    const scene = await createDiagramExportScene(snapshot, { pageIds: ['page'], limits: { timeoutMs: 10000 }, signal });

    if (scene.ok === false) throw new Error(scene.diagnostics[0].message);

    const plan = createDiagramPrintPlan(scene.value, { mode: 'fit' });

    if (plan.ok === false) throw new Error(plan.diagnostics[0].message);

    return prepareDiagramPrintDocument(plan.value, scene.value, document, signal, () => console.log('released'));
}`
    };
}
