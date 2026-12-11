import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttGettingStartedLlmsOverviewDoc } from '@/doc/gantt/sections/getting-started-llms/overview-doc';
import { GanttGettingStartedLlmsUsageDoc } from '@/doc/gantt/sections/getting-started-llms/usage-doc';
import { GanttGettingStartedLlmsGanttPagesDoc } from '@/doc/gantt/sections/getting-started-llms/gantt-pages-doc';
import { GanttGettingStartedLlmsContextPacksDoc } from '@/doc/gantt/sections/getting-started-llms/context-packs-doc';
import { GanttGettingStartedLlmsDemoSourceDoc } from '@/doc/gantt/sections/getting-started-llms/demo-source-doc';
import { GanttGettingStartedLlmsGuardrailsDoc } from '@/doc/gantt/sections/getting-started-llms/guardrails-doc';
import { GanttGettingStartedLlmsPromptingPatternDoc } from '@/doc/gantt/sections/getting-started-llms/prompting-pattern-doc';
import { GanttGettingStartedLlmsOutputChecklistDoc } from '@/doc/gantt/sections/getting-started-llms/output-checklist-doc';
import { GanttGettingStartedLlmsRelatedDocsDoc } from '@/doc/gantt/sections/getting-started-llms/related-docs-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Gantt - LLMs - Optimus UI" header="Gantt - LLMs" description="Give an assistant current Angular Gantt documentation and the source of matching demos." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttGettingStartedLlmsDemo {
    docs = [
        { id: 'overview', label: 'Overview', component: GanttGettingStartedLlmsOverviewDoc },
        { id: 'choose-the-documentation', label: 'Usage', component: GanttGettingStartedLlmsUsageDoc },
        { id: 'gantt-pages', label: 'Gantt Pages', component: GanttGettingStartedLlmsGanttPagesDoc },
        { id: 'context-packs', label: 'Context Packs', component: GanttGettingStartedLlmsContextPacksDoc },
        { id: 'include-the-example-and-api', label: 'Demo Source', component: GanttGettingStartedLlmsDemoSourceDoc },
        { id: 'guardrails', label: 'Guardrails', component: GanttGettingStartedLlmsGuardrailsDoc },
        { id: 'ask-for-the-contract-you-need', label: 'Prompting Pattern', component: GanttGettingStartedLlmsPromptingPatternDoc },
        { id: 'output-checklist', label: 'Output Checklist', component: GanttGettingStartedLlmsOutputChecklistDoc },
        { id: 'related-docs', label: 'Related Docs', component: GanttGettingStartedLlmsRelatedDocsDoc }
    ];
}
