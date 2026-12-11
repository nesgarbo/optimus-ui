import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttFeaturesCustomizationTaskbarTemplatesDefineContentByTaskKindDoc } from '@/doc/gantt/sections/features-customization-taskbar-templates/define-content-by-task-kind-doc';
import { GanttFeaturesCustomizationTaskbarTemplatesDrawAPhaseRollupBracketDoc } from '@/doc/gantt/sections/features-customization-taskbar-templates/draw-a-phase-rollup-bracket-doc';
import { GanttFeaturesCustomizationTaskbarTemplatesPaintAnIndividualTaskKindDoc } from '@/doc/gantt/sections/features-customization-taskbar-templates/paint-an-individual-task-kind-doc';
import { GanttFeaturesCustomizationTaskbarTemplatesBindACustomBarToAReportDoc } from '@/doc/gantt/sections/features-customization-taskbar-templates/bind-a-custom-bar-to-a-report-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Task bar templates - Optimus UI" header="Task bar templates" description="Customize the content and shape of work, summary, and milestone bars." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttFeaturesCustomizationTaskbarTemplatesDemo {
    docs = [
        { id: 'define-content-by-task-kind', label: 'Define content by task kind', component: GanttFeaturesCustomizationTaskbarTemplatesDefineContentByTaskKindDoc },
        { id: 'draw-a-phase-rollup-bracket', label: 'Draw a phase rollup bracket', component: GanttFeaturesCustomizationTaskbarTemplatesDrawAPhaseRollupBracketDoc },
        { id: 'paint-an-individual-task-kind', label: 'Paint an individual task kind', component: GanttFeaturesCustomizationTaskbarTemplatesPaintAnIndividualTaskKindDoc },
        { id: 'bind-a-custom-bar-to-a-report', label: 'Bind a custom bar to a report', component: GanttFeaturesCustomizationTaskbarTemplatesBindACustomBarToAReportDoc }
    ];
}
