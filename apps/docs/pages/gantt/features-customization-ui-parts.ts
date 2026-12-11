import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesCustomizationUiPartsUsageDoc } from '@/doc/gantt/sections/features-customization-ui-parts/usage-doc';
import { GanttFeaturesCustomizationUiPartsChooseALayerDoc } from '@/doc/gantt/sections/features-customization-ui-parts/choose-a-layer-doc';
import { GanttFeaturesCustomizationUiPartsCliAddDoc } from '@/doc/gantt/sections/features-customization-ui-parts/cli-add-doc';
import { GanttFeaturesCustomizationUiPartsInstallablePartsDoc } from '@/doc/gantt/sections/features-customization-ui-parts/installable-parts-doc';
import { GanttFeaturesCustomizationUiPartsToolbarControlsDoc } from '@/doc/gantt/sections/features-customization-ui-parts/toolbar-controls-doc';
import { GanttFeaturesCustomizationUiPartsTaskEditorTabsDoc } from '@/doc/gantt/sections/features-customization-ui-parts/task-editor-tabs-doc';
import { GanttFeaturesCustomizationUiPartsStylesDoc } from '@/doc/gantt/sections/features-customization-ui-parts/styles-doc';
import { GanttFeaturesCustomizationUiPartsTryThePartsDoc } from '@/doc/gantt/sections/features-customization-ui-parts/try-the-parts-doc';
import { GanttFeaturesCustomizationUiPartsRelatedDocsDoc } from '@/doc/gantt/sections/features-customization-ui-parts/related-docs-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Gantt - UI Parts - Optimus UI" header="Gantt - UI Parts" description="Install and use the copied PrimeOne or Tailwind Angular Gantt parts." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesCustomizationUiPartsDemo {
    docs = [
        { id: 'usage', label: 'Usage', component: GanttFeaturesCustomizationUiPartsUsageDoc },
        { id: 'choose-a-layer', label: 'Choose a Layer', component: GanttFeaturesCustomizationUiPartsChooseALayerDoc },
        { id: 'cli-add', label: 'CLI Add', component: GanttFeaturesCustomizationUiPartsCliAddDoc },
        { id: 'installable-parts', label: 'Installable Parts', component: GanttFeaturesCustomizationUiPartsInstallablePartsDoc },
        { id: 'toolbar-controls', label: 'Toolbar controls', component: GanttFeaturesCustomizationUiPartsToolbarControlsDoc },
        { id: 'task-editor-tabs', label: 'Task editor tabs', component: GanttFeaturesCustomizationUiPartsTaskEditorTabsDoc },
        { id: 'styles', label: 'Styles', component: GanttFeaturesCustomizationUiPartsStylesDoc },
        { id: 'try-the-parts', label: 'Try the Parts', component: GanttFeaturesCustomizationUiPartsTryThePartsDoc },
        { id: 'related-docs', label: 'Related Docs', component: GanttFeaturesCustomizationUiPartsRelatedDocsDoc }
    ];
}
