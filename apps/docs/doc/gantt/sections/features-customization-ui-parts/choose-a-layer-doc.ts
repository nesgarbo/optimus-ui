import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-customization-ui-parts-choose-a-layer-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Layer</th>
                            <th>Styling</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>PrimeOne</td>
                            <td>Optimus UI controls and component CSS follow the app's PrimeOne theme tokens.</td>
                        </tr>
                        <tr>
                            <td>Tailwind</td>
                            <td>Tailwind utilities are in the copied Angular templates. There is no copied stylesheet or Optimus UI dependency.</td>
                        </tr>
                        <tr>
                            <td>Custom</td>
                            <td>Project your own Angular components or templates into the runtime parts.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationUiPartsChooseALayerDoc {}
