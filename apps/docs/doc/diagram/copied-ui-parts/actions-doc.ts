import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-copied-ui-parts-actions-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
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
                            <td><i>DiagramSelectionActionsUI</i></td>
                            <td><i>p-diagram-selection-actions-ui</i> / <i>pDiagramSelectionActionsUI</i></td>
                            <td>A <i>p-diagram-root</i></td>
                            <td><i>commandIds</i> <i>readonly string[]</i>, default <i>['duplicate']</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramContextActionsUI</i></td>
                            <td><i>p-diagram-context-actions-ui</i> / <i>pDiagramContextActionsUI</i></td>
                            <td>A <i>p-diagram-root</i></td>
                            <td><i>label</i> <i>string | undefined</i>, default <i>undefined</i>; <i>commandIds</i> <i>readonly string[]</i>, default see the type</td>
                        </tr>
                        <tr>
                            <td><i>DiagramQuickActionsUI</i></td>
                            <td><i>p-diagram-quick-actions-ui</i> / <i>pDiagramQuickActionsUI</i></td>
                            <td>A <i>p-diagram-root</i>; provides <i>DiagramToolbarModel</i></td>
                            <td>
                                <i>selectionCommandIds</i> <i>readonly string[]</i>, default <i>['duplicate']</i>; <i>menuCommandIds</i> <i>readonly string[]</i>, default see the type; <i>menuLabel</i> <i>string | undefined</i>, default
                                <i>undefined</i>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class CopiedUiPartsActionsDoc {}
