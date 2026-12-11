import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttReferenceThemingStylesDoc } from '@/doc/gantt/sections/reference-theming/styles-doc';
import { GanttReferenceThemingCustomThemeDoc } from '@/doc/gantt/sections/reference-theming/custom-theme-doc';
import { GanttReferenceThemingColorModesDoc } from '@/doc/gantt/sections/reference-theming/color-modes-doc';
import { GanttReferenceThemingCssVariablesDoc } from '@/doc/gantt/sections/reference-theming/css-variables-doc';
import { GanttReferenceThemingSelectorStrategyDoc } from '@/doc/gantt/sections/reference-theming/selector-strategy-doc';
import { GanttReferenceThemingRelatedDocsDoc } from '@/doc/gantt/sections/reference-theming/related-docs-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Theming - Optimus UI" header="Theming" description="Look up the Angular Gantt styles and variables used by the structural CSS." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttReferenceThemingDemo {
    docs = [
        { id: 'styles', label: 'Styles', component: GanttReferenceThemingStylesDoc },
        { id: 'preview-a-root-override', label: 'Custom Theme', component: GanttReferenceThemingCustomThemeDoc },
        { id: 'color-modes', label: 'Color Modes', component: GanttReferenceThemingColorModesDoc },
        { id: 'css-variables', label: 'CSS Variables', component: GanttReferenceThemingCssVariablesDoc },
        { id: 'selector-strategy', label: 'Selector Strategy', component: GanttReferenceThemingSelectorStrategyDoc },
        { id: 'related-docs', label: 'Related Docs', component: GanttReferenceThemingRelatedDocsDoc }
    ];
}
