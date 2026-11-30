import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-copied-ui-parts-explore-doc',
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
                            <td><i>DiagramExplorerUI</i></td>
                            <td><i>p-diagram-explorer-ui</i> / <i>pDiagramExplorerUI</i></td>
                            <td>A <i>p-diagram-root</i></td>
                            <td><i>canvas</i> required <i>DiagramViewport</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramExplorerFocus</i></td>
                            <td><i>[pDiagramExplorerFocus]</i></td>
                            <td>A <i>DiagramExplorerModel</i></td>
                            <td><i>pDiagramExplorerFocus</i> required <i>DiagramExplorerModel</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramOverviewUI</i></td>
                            <td><i>p-diagram-overview-ui</i> / <i>pDiagramOverviewUI</i></td>
                            <td>A <i>p-diagram-root</i></td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td><i>DiagramSwimlanePropertiesUI</i></td>
                            <td><i>p-diagram-swimlane-properties-ui</i> / <i>pDiagramSwimlanePropertiesUI</i></td>
                            <td>None: controlled by the host, which executes the swimlane commands</td>
                            <td>
                                <i>laneOptions</i> <i>readonly &#123; id: string; name: string &#125;[]</i>, default <i>[]</i>; <i>lane</i> two-way <i>string</i>, default <i>''</i>; <i>size</i> two-way <i>number | null</i>, default <i>null</i>;
                                <i>minSize</i> <i>number</i>, default <i>32</i>; <i>maxSize</i> <i>number | undefined</i>, default <i>undefined</i>; <i>applyDisabled</i> <i>boolean</i>, default <i>false</i>; <i>applyReason</i>, default <i>''</i>;
                                <i>applySize</i> output <i>void</i>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class CopiedUiPartsExploreDoc {}
