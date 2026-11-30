import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-slots-and-contexts-diagnostic-and-palette-feedback-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>*pDiagramDiagnosticsDef</i> replaces the diagnostic content of the root. Its context has <i>diagnostics</i>, with the <i>$implicit</i> and <i>context</i> aliases. The root wraps this content in one alert only when diagnostics
                exist, so do not add another alert inside it. Set <i>showDefaultDiagnostics</i> to <i>false</i>, without a definition, when the application renders and announces those diagnostics elsewhere.
            </p>
            <p>The palette has three template definitions, all <i>ng-template</i> directives used inside <i>DiagramPaletteUI</i> or the palette items and feedback parts:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Definition</th>
                            <th>Context</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>pDiagramPaletteItemDef</i></td>
                            <td><i>item</i>, <i>scene</i>, <i>disabled</i>, <i>reason</i> and <i>insert</i>.</td>
                        </tr>
                        <tr>
                            <td><i>pDiagramPaletteEmptyDef</i></td>
                            <td><i>query</i> and <i>total</i>.</td>
                        </tr>
                        <tr>
                            <td><i>pDiagramPaletteStatusDef</i></td>
                            <td><i>feedback</i>, with <i>reasons</i>, <i>resultReason</i>, <i>state</i>, <i>total</i> and <i>message</i>, also as <i>$implicit</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The status owner keeps one polite live region, so keep replacement content free of additional live regions. <i>DiagramPaletteRoot</i> exposes the same current data through its feedback.</p>
        </app-docsectiontext>
    `
})
export class SlotsAndContextsDiagnosticAndPaletteFeedbackDoc {}
