import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-print-usage-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramPrint</i> prepares physical sheets from rendered templates. Prepare first, then request the browser dialog from a separate user action. Closure and print events do not confirm that the user printed or saved a file. This
                skeleton assumes an initialized <i>store</i> with the page <i>page</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                An explicit <i>source</i> selects a viewport. A print control inside a Diagram root otherwise selects the unique viewport that root owns directly, and a control outside the root without <i>source</i> uses a detached export.
                <i>options.colorScheme</i> accepts <i>light</i> or <i>dark</i> for isolated CSS mode selection; omission follows the source, and rooted output panels use <i>baseOptions.colorScheme</i>. An absent <i>options.background</i> uses the
                export canvas after theme selection, and an explicit one replaces it without changing content paint. A portable <i>theme</i> object next to a source fails with <i>render-unsupported-theme</i>. Missing fonts or images, fallback fonts,
                failed decoding, unavailable content and stale sources fail preparation, and a change of the source, theme or options invalidates the prepared output and releases what it owns. See the export page for source lifetime and the failure
                contracts.
            </p>
            <p>The browser controls the final destination, paper settings and user cancellation. <b>Save as PDF is browser functionality</b>: Diagram exports SVG and raster images (PNG and JPEG), and has no direct PDF export.</p>
        </app-docsectiontext>
    `
})
export class PrintUsageDoc {
    code = {
        html: `<p-diagram-root [store]="store" pageId="page">
    <!-- Keep your node definitions here. -->
    <p-diagram-viewport #view="pDiagramViewport" />
</p-diagram-root>
<p-diagram-print #print="diagramPrint" [value]="store.getSnapshot()" [source]="view.exportSource()" [options]="{ pageIds: ['page'] }" [printOptions]="{ mode: 'fit' }">
    <button type="button" (click)="print.prepare()">Prepare print</button>
    <button type="button" [disabled]="print.state() !== 'ready'" (click)="print.print()">Print</button>
</p-diagram-print>`,
        typescript: `import { DiagramModule, DiagramPrint } from '@openng/optimus-ui/diagram';`
    };
}
