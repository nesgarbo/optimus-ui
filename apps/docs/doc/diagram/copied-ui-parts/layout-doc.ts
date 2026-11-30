import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-copied-ui-parts-layout-doc',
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
                            <td><i>DiagramLayoutSettingsUI</i></td>
                            <td><i>p-diagram-layout-settings-ui</i> / <i>pDiagramLayoutSettingsUI</i></td>
                            <td>None: controlled by the host; its Run uses the layout you pass in <i>layout</i></td>
                            <td>
                                <i>layout</i> required <i>DiagramLayout</i>; <i>options</i> required <i>DiagramLayoutOptions</i>; <i>optionsChange</i> output <i>DiagramLayoutOptions</i>; <i>runRequested</i> output <i>void</i>; <i>delegateRun</i>
                                <i>boolean</i>, default <i>false</i>; <i>runDisabled</i> <i>boolean</i>, default <i>false</i>; <i>scopeDisabled</i> <i>boolean</i>, default <i>false</i>; <i>pinId</i> <i>string | undefined</i>, default
                                <i>undefined</i>; <i>pinLabel</i>, default <i>'selection'</i>; <i>directions</i> <i>readonly &#123; label: string; value: DiagramLayoutDirection &#125;[]</i>, default <i>DIRECTIONS</i>; <i>scopes</i>
                                <i>readonly &#123; label: string; value: string &#125;[]</i>, default <i>[]</i>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                <i>directions</i> defaults to Down, Right, Up and Left (RTL). The component emits <i>optionsChange</i> and, when <i>delegateRun</i> is <i>true</i>, <i>runRequested</i>; otherwise its Run button uses the layout you pass. The scope and
                run disabled flags are independent.
            </p>
        </app-docsectiontext>
    `
})
export class CopiedUiPartsLayoutDoc {}
