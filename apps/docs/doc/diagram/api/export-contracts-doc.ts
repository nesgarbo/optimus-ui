import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-api-export-contracts-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Rendered-template export is part of the library. Its controls, options, results and the source type are exported from <i>&#64;openng/optimus-ui/diagram</i>.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>API</th>
                            <th>Contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DiagramRenderedExportSource</i></td>
                            <td>An opaque handle of a viewport instance, with no public fields, constructor, DOM access or serialization.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramViewport.exportSource()</i></td>
                            <td>Returns the stable handle of the viewport without starting a capture. A capture needs a mounted source, and destroying the viewport expires the handle.</td>
                        </tr>
                        <tr>
                            <td><i>source?: DiagramRenderedExportSource</i></td>
                            <td>An input of <i>DiagramSvgExport</i>, <i>DiagramRasterExport</i>, <i>DiagramPrint</i> and <i>DiagramOutputModel</i>, inherited by <i>DiagramOutputHost</i> and <i>DiagramOutputUI</i>.</td>
                        </tr>
                        <tr>
                            <td><i>exportDiagramSvg(value, options?, source?)</i></td>
                            <td>Returns <i>Promise&lt;DiagramExportResult&lt;DiagramSvgDocument[]&gt;&gt;</i>. Without <i>source</i> it exports the detached scene, with it the rendered one.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramExportOptions.colorScheme?: 'light' | 'dark'</i></td>
                            <td>Omission follows the CSS of the source. Explicit values select isolated CSS modes for SVG, PNG and print. Detached explicit modes fail with <i>render-source-required</i>.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramExportOptions.theme?: Partial&lt;DiagramExportTheme&gt;</i></td>
                            <td>The portable paint object. Source-backed objects, including <i>&#123;&#125;</i>, fail with <i>render-unsupported-theme</i>.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramOutputModel.colorScheme</i></td>
                            <td>A <i>WritableSignal&lt;'light' | 'dark' | undefined&gt;</i> that follows the initial and later <i>baseOptions.colorScheme</i>, including its removal. Follow app removes the effective override.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramOutputModel.background</i></td>
                            <td>
                                A <i>WritableSignal&lt;string | undefined&gt;</i>, initially <i>undefined</i>. The canvas default keeps an explicit base background or uses the export canvas after the mode selection, and a user choice overrides the
                                base background.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                An explicit <i>source</i> wins. Output controls under a root otherwise select the unique viewport that the root owns directly. Independent controls and function calls without a source stay detached. Source-backed <i>geometry</i>,
                <i>measureText</i>, <i>styles</i> and <i>symbols</i> overrides fail with <i>render-unsupported-option</i>, and a change of the source or the options cancels the preparation and invalidates the prepared print output.
            </p>
            <p>
                Mounted content is cloned with its captured state. Missing Angular templates are staged automatically from the acquired model and the current application bindings. Offscreen templates must use read-only bindings and directives: export
                evaluates their expressions, constructors and lifecycle hooks, and isolates its DOM and CSS work, but it does not sandbox impure application code or roll back writes to services, globals or unrelated DOM. Unknown nested components and
                all unmounted registered components fail before construction. See <a routerLink="/diagram" fragment="export-rendered-templates" class="doc-link">Export</a> for the staging requirement, the CSS theme scope, the captured application
                bindings, the background precedence, the strict resource failures and the lifetime of a source.
            </p>
        </app-docsectiontext>
    `
})
export class ApiExportContractsDoc {}
