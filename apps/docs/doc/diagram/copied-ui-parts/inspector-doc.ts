import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-copied-ui-parts-inspector-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramInspectorUI</i> composes the transform, arrange, label and connector sections. Use the sections independently to compose a different inspector under one <i>DiagramInspectorUI</i>, or provide your own content in
                <i>p-diagram-inspector</i> with <i>pDiagramInspectorDef</i>.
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
                            <td><i>DiagramInspectorUI</i></td>
                            <td><i>p-diagram-inspector-ui</i> / <i>pDiagramInspectorUI</i></td>
                            <td>A <i>p-diagram-root</i>; provides <i>DiagramSelectionInspectorModel</i></td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramTransformUI</i></td>
                            <td><i>p-diagram-transform-ui</i> / <i>pDiagramTransformUI</i></td>
                            <td>A <i>p-diagram-root</i>; shares the inspector model</td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramArrangeUI</i></td>
                            <td><i>p-diagram-arrange-ui</i> / <i>pDiagramArrangeUI</i></td>
                            <td>A <i>p-diagram-root</i>; shares the inspector model</td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramLabelUI</i></td>
                            <td><i>p-diagram-label-ui</i> / <i>pDiagramLabelUI</i></td>
                            <td>A <i>p-diagram-root</i>; shares the inspector model</td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramLabelListUI</i></td>
                            <td><i>p-diagram-label-list-ui</i> / <i>pDiagramLabelListUI</i></td>
                            <td>A <i>p-diagram-root</i>; shares the inspector model</td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramLabelPropertiesUI</i></td>
                            <td><i>p-diagram-label-properties-ui</i> / <i>pDiagramLabelPropertiesUI</i></td>
                            <td>A <i>p-diagram-root</i>; shares the inspector model</td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramConnectorPropertiesUI</i></td>
                            <td><i>p-diagram-connector-properties-ui</i> / <i>pDiagramConnectorPropertiesUI</i></td>
                            <td>A <i>p-diagram-root</i>; shares the inspector model</td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramNumberUI</i></td>
                            <td><i>p-diagram-number-ui</i> / <i>pDiagramNumberUI</i></td>
                            <td>None: a controlled number field</td>
                            <td>
                                <i>label</i> required <i>string</i>; <i>value</i> required <i>number</i>; <i>min</i> <i>number | undefined</i>, default <i>undefined</i>; <i>suffix</i> <i>string | undefined</i>, default <i>undefined</i>;
                                <i>disabled</i> <i>boolean</i>, default <i>false</i>; <i>committed</i> output <i>number</i>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class CopiedUiPartsInspectorDoc {}
