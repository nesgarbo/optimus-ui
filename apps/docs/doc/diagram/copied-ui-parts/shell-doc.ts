import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-copied-ui-parts-shell-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                All the selectors are listed with the parts that are placed independently. A required Angular input must be bound by the host, <i>output</i> is an emitted event and "two-way" is a <i>model()</i> value that you bind with
                <i>[(name)]</i>.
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
                            <td><i>DiagramEditorUI</i></td>
                            <td><i>p-diagram-editor-ui</i> / <i>pDiagramEditorUI</i></td>
                            <td>None: projection only, place it under a root</td>
                            <td><i>density</i> <i>'comfortable' | 'compact'</i>, default <i>'comfortable'</i>; <i>dir</i> <i>'ltr' | 'rtl'</i>, default <i>'ltr'</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramSidebarUI</i></td>
                            <td><i>p-diagram-sidebar-ui</i> / <i>pDiagramSidebarUI</i></td>
                            <td>None: projection only</td>
                            <td><i>title</i> required <i>string</i>; <i>collapsible</i> <i>boolean</i>, default <i>false</i>; <i>collapsed</i> two-way <i>boolean</i>, default <i>false</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramCanvasUI</i></td>
                            <td><i>p-diagram-canvas-ui</i> / <i>pDiagramCanvasUI</i></td>
                            <td>None: projection only</td>
                            <td><i>hint</i> <i>string | undefined</i>, default <i>undefined</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramNodeContentUI</i></td>
                            <td><i>p-diagram-node-content-ui</i> / <i>pDiagramNodeContentUI</i></td>
                            <td>None: presentation only; a <i>pDiagramField</i> inside it needs the node view</td>
                            <td><i>align</i> <i>'center' | 'start'</i>, default <i>'center'</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramStatusUI</i></td>
                            <td><i>p-diagram-status-ui</i> / <i>pDiagramStatusUI</i></td>
                            <td>None: presentation only</td>
                            <td><i>message</i> <i>string | undefined</i>, default <i>undefined</i>; <i>pending</i> <i>boolean</i>, default <i>false</i>; <i>diagnostics</i> <i>readonly string[]</i>, default <i>[]</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class CopiedUiPartsShellDoc {}
