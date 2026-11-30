import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-copied-ui-parts-output-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramOutputUI</i> offers SVG, PNG, JPEG and Print, the scope page, selection or all pages, the scale, an optional background, the color scheme and the paper and orientation. The defaults are scale 1, an unset background, Follow
                app for the color scheme, and A4 portrait. <i>DiagramOutputHost</i> provides the same model to the independent settings, actions and status parts. All pages is supported for SVG and print, not as one raster download. Printing is the
                browser print, not a PDF engine. Both the background and the color scheme choices are described in <a routerLink="/diagram" fragment="api-export-contracts" class="doc-link">API</a>.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Class</th>
                            <th>Selector, exportAs</th>
                            <th>Required ancestor or provider</th>
                            <th>Bindings</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DiagramOutputUI</i></td>
                            <td><i>p-diagram-output-ui</i> / <i>pDiagramOutputUI</i></td>
                            <td>A <i>p-diagram-root</i>; provides the output context</td>
                            <td><i>baseOptions</i> <i>DiagramOutputExportOptions</i>, default <i>&#123;&#125;</i>; <i>source</i> <i>DiagramRenderedExportSource | undefined</i>, default <i>undefined</i>; <i>filename</i>, default <i>'diagram'</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramOutputHost</i></td>
                            <td><i>p-diagram-output-host</i> / <i>pDiagramOutputHost</i></td>
                            <td>A <i>p-diagram-root</i>; provides the output context</td>
                            <td><i>baseOptions</i> <i>DiagramOutputExportOptions</i>, default <i>&#123;&#125;</i>; <i>source</i> <i>DiagramRenderedExportSource | undefined</i>, default <i>undefined</i>; <i>filename</i>, default <i>'diagram'</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramOutputFormatScopeUI</i></td>
                            <td><i>p-diagram-output-format-scope-ui</i> / <i>pDiagramOutputFormatScopeUI</i></td>
                            <td>The output context</td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramOutputExportSettingsUI</i></td>
                            <td><i>p-diagram-output-export-settings-ui</i> / <i>pDiagramOutputExportSettingsUI</i></td>
                            <td>The output context</td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramOutputPrintSettingsUI</i></td>
                            <td><i>p-diagram-output-print-settings-ui</i> / <i>pDiagramOutputPrintSettingsUI</i></td>
                            <td>The output context</td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramOutputActionsUI</i></td>
                            <td><i>p-diagram-output-actions-ui</i> / <i>pDiagramOutputActionsUI</i></td>
                            <td>The output context</td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramOutputStatusUI</i></td>
                            <td><i>p-diagram-output-status-ui</i> / <i>pDiagramOutputStatusUI</i></td>
                            <td>The output context</td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramSvgExport</i></td>
                            <td><i>p-diagram-svg-export</i> / <i>diagramSvgExport</i></td>
                            <td>Optional root; otherwise bind <i>source</i></td>
                            <td>
                                <i>value</i> <i>unknown</i>, default <i>null</i>; <i>options</i> <i>DiagramExportOptions</i>, default <i>&#123;&#125;</i>; <i>source</i> <i>DiagramRenderedExportSource | undefined</i>, default <i>undefined</i>;
                                <i>filename</i>, default <i>'diagram.svg'</i>; <i>exported</i> output <i>SvgResult</i>; <i>downloaded</i> output <i>DiagramDownloaded</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramRasterExport</i></td>
                            <td><i>p-diagram-raster-export</i> / <i>diagramRasterExport</i></td>
                            <td>Optional root; otherwise bind <i>source</i></td>
                            <td>
                                <i>value</i> <i>unknown</i>, default <i>null</i>; <i>options</i> <i>DiagramExportOptions</i>, default <i>&#123;&#125;</i>; <i>source</i> <i>DiagramRenderedExportSource | undefined</i>, default <i>undefined</i>;
                                <i>raster</i> <i>DiagramRasterOptions</i>, default <i>&#123; format: 'png' &#125;</i>; <i>filename</i>, default <i>'diagram'</i>; <i>exported</i> output <i>RasterResult</i>; <i>downloaded</i> output
                                <i>DiagramDownloaded</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramPrint</i></td>
                            <td><i>p-diagram-print</i> / <i>diagramPrint</i></td>
                            <td>Optional root; otherwise bind <i>source</i></td>
                            <td>
                                <i>value</i> <i>unknown</i>, default <i>null</i>; <i>options</i> <i>DiagramExportOptions</i>, default <i>&#123;&#125;</i>; <i>source</i> <i>DiagramRenderedExportSource | undefined</i>, default <i>undefined</i>;
                                <i>printOptions</i> <i>DiagramPrintOptions</i>, default <i>&#123;&#125;</i>; <i>prepared</i> output <i>PrintResult</i>; <i>requested</i> output <i>&#123; pages: number &#125;</i>; <i>rendering</i> output
                                <i>&#123; pages: number &#125;</i>; <i>closed</i> output <i>void</i>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class CopiedUiPartsOutputDoc {}
