import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-print-paper-limits-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>paper</i> defaults to A4, <i>&#123; widthMm: 210, heightMm: 297 &#125;</i>, with dimensions given before the orientation; each custom dimension is a finite value from 50 to 1,200 mm and Letter is
                <i>&#123; widthMm: 215.9, heightMm: 279.4 &#125;</i>. <i>orientation</i> is portrait when omitted, and <i>landscape</i> swaps the supplied width and height, so do not pre-swap them. <i>marginsMm</i> defaults to 10 mm on each side,
                each from 0 to 100 mm, and the printable width and height must stay at least 10 mm.
            </p>
            <p>
                <i>mode</i> defaults to <i>fit</i>, and the actual-mode <i>scale</i> defaults to 1 with a range of 0.01 to 16 CSS pixels per world unit. <i>limits.pages</i> defaults to and is capped at 256 sheets; lower the scale or select fewer
                pages when pagination exceeds it. <i>limits.outputBytes</i> and <i>limits.decodedResourceBytes</i> are capped at 64,000,000 serialized bytes and a conservative decoded-resource estimate, and <i>limits.timeoutMs</i> defaults to and is
                capped at 30,000 ms, which callers may lower.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>createDiagramPrintPlan(scene, options)</i> returns a portable <i>DiagramPrintPlan</i> or diagnostics without a partial plan. <i>paperMm</i>, <i>marginsMm</i>, <i>printableMm</i>, <i>pages</i>, <i>outputBytes</i> and the resolved
                <i>limits</i> describe the result. Each page has <i>sourcePageId</i>, <i>sourcePageName</i>, the global <i>index</i>, the zero-based <i>row</i> and <i>column</i>, the clipped <i>world</i> rectangle, the print <i>scale</i> and a
                self-contained <i>svg</i> with its <i>bytes</i>. Content on a sheet boundary is clipped, not duplicated at another scale.
            </p>
            <p>
                Scene selection, explicit page bounds, padding, hidden and collapsed visibility and container clipping follow the export page; select all the source pages you want before planning. Offscreen visible content is included, and editor
                chrome and active editing previews are excluded. Printing does not change the store or its history and works in a read-only editor.
            </p>
        </app-docsectiontext>
    `
})
export class PrintPaperLimitsDoc {
    code = {
        typescript: `import { createDiagramPrintPlan } from '@openng/optimus-ui/diagram';
import type { DiagramExportScene, DiagramPrintOptions } from '@openng/optimus-ui/types/diagram';

const options: DiagramPrintOptions = { paper: { widthMm: 215.9, heightMm: 279.4 }, orientation: 'landscape', mode: 'actual', scale: 2, limits: { pages: 12 } };

function plan(scene: DiagramExportScene) {
    const result = createDiagramPrintPlan(scene, options);

    if (result.ok === false) return result.diagnostics;

    return result.value.pages.map((sheet) => [sheet.index, sheet.row, sheet.column]);
}`
    };
}
