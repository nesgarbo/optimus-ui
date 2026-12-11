import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttReferenceSlotsContextsImportsDoc } from '@/doc/gantt/sections/reference-slots-contexts/imports-doc';
import { GanttReferenceSlotsContextsCompositionRegionsDoc } from '@/doc/gantt/sections/reference-slots-contexts/composition-regions-doc';
import { GanttReferenceSlotsContextsSemanticDefinitionsDoc } from '@/doc/gantt/sections/reference-slots-contexts/semantic-definitions-doc';
import { GanttReferenceSlotsContextsScopeOrderDoc } from '@/doc/gantt/sections/reference-slots-contexts/scope-order-doc';
import { GanttReferenceSlotsContextsContextInjectionDoc } from '@/doc/gantt/sections/reference-slots-contexts/context-injection-doc';
import { GanttReferenceSlotsContextsOwnershipRulesDoc } from '@/doc/gantt/sections/reference-slots-contexts/ownership-rules-doc';
import { GanttReferenceSlotsContextsAcceptedSnapshotsAndRollupProgressDoc } from '@/doc/gantt/sections/reference-slots-contexts/accepted-snapshots-and-rollup-progress-doc';
import { GanttReferenceSlotsContextsObserveATemplateMatchDoc } from '@/doc/gantt/sections/reference-slots-contexts/observe-a-template-match-doc';
import { GanttReferenceSlotsContextsRelatedDocsDoc } from '@/doc/gantt/sections/reference-slots-contexts/related-docs-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Slots and contexts - Optimus UI" header="Slots and contexts" description="Look up Angular structural definitions, payloads, and their nearest-owner tokens." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttReferenceSlotsContextsDemo {
    docs = [
        { id: 'imports', label: 'Imports', component: GanttReferenceSlotsContextsImportsDoc },
        { id: 'composition-regions', label: 'Composition Regions', component: GanttReferenceSlotsContextsCompositionRegionsDoc },
        { id: 'definitions-and-payloads', label: 'Semantic Definitions', component: GanttReferenceSlotsContextsSemanticDefinitionsDoc },
        { id: 'scope-order', label: 'Scope Order', component: GanttReferenceSlotsContextsScopeOrderDoc },
        { id: 'context-injection', label: 'Context Injection', component: GanttReferenceSlotsContextsContextInjectionDoc },
        { id: 'ownership-rules', label: 'Ownership Rules', component: GanttReferenceSlotsContextsOwnershipRulesDoc },
        { id: 'accepted-snapshots-and-rollup-progress', label: 'Accepted snapshots and rollup progress', component: GanttReferenceSlotsContextsAcceptedSnapshotsAndRollupProgressDoc },
        { id: 'observe-a-template-match', label: 'Observe a template match', component: GanttReferenceSlotsContextsObserveATemplateMatchDoc },
        { id: 'related-docs', label: 'Related Docs', component: GanttReferenceSlotsContextsRelatedDocsDoc }
    ];
}
