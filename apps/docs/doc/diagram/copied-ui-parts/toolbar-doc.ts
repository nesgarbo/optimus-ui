import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-copied-ui-parts-toolbar-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The complete toolbar composes the independent parts: tools (Select, Pan, Connect), the connection path choice, the drawing choices, the zoom controls, and the aid toggles. Place them separately to choose the layout without copying
                command logic.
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
                            <td><i>DiagramToolbarUI</i></td>
                            <td><i>p-diagram-toolbar-ui</i> / <i>pDiagramToolbarUI</i></td>
                            <td>A <i>p-diagram-root</i>; provides <i>DiagramToolbarModel</i></td>
                            <td><i>title</i> <i>string | undefined</i>, default <i>undefined</i>; <i>drawingOptions</i> <i>readonly DiagramDrawingOption[]</i>, default <i>[]</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramToolsUI</i></td>
                            <td><i>p-diagram-tools-ui</i> / <i>pDiagramToolsUI</i></td>
                            <td>A <i>p-diagram-root</i></td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramConnectionPathUI</i></td>
                            <td><i>p-diagram-connection-path-ui</i> / <i>pDiagramConnectionPathUI</i></td>
                            <td>A <i>p-diagram-root</i></td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramDrawingUI</i></td>
                            <td><i>p-diagram-drawing-ui</i> / <i>pDiagramDrawingUI</i></td>
                            <td>A <i>p-diagram-root</i></td>
                            <td><i>drawingOptions</i> <i>readonly DiagramDrawingOption[]</i>, default <i>[]</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramZoomControlsUI</i></td>
                            <td><i>p-diagram-zoom-controls-ui</i> / <i>pDiagramZoomControlsUI</i></td>
                            <td>A <i>p-diagram-root</i></td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramAidsUI</i></td>
                            <td><i>p-diagram-aids-ui</i> / <i>pDiagramAidsUI</i></td>
                            <td>A <i>p-diagram-root</i></td>
                            <td><i>aidOptions</i> required two-way <i>DiagramAidOptions</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramViewControlsUI</i></td>
                            <td><i>p-diagram-view-controls-ui</i> / <i>pDiagramViewControlsUI</i></td>
                            <td>A <i>p-diagram-root</i>; provides <i>DiagramToolbarModel</i></td>
                            <td><i>aidOptions</i> required two-way <i>DiagramAidOptions</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramCommandGroupUI</i></td>
                            <td><i>p-diagram-command-group-ui</i> / <i>pDiagramCommandGroupUI</i></td>
                            <td>A <i>p-diagram-root</i></td>
                            <td>
                                <i>label</i> <i>string | undefined</i>, default <i>undefined</i>; <i>commandIds</i> <i>readonly string[]</i>, default <i>['undo', 'redo', 'fit']</i>; <i>size</i> <i>'small' | 'large' | undefined</i>, default
                                <i>undefined</i>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class CopiedUiPartsToolbarDoc {}
