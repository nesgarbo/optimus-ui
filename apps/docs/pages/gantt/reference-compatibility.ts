import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttReferenceCompatibilityNativeDocumentDoc } from '@/doc/gantt/sections/reference-compatibility/native-document-doc';
import { GanttReferenceCompatibilityInterchangeProfilesDoc } from '@/doc/gantt/sections/reference-compatibility/interchange-profiles-doc';
import { GanttReferenceCompatibilityCompletePlanOutputDoc } from '@/doc/gantt/sections/reference-compatibility/complete-plan-output-doc';
import { GanttReferenceCompatibilityPackageEntriesDoc } from '@/doc/gantt/sections/reference-compatibility/package-entries-doc';
import { GanttReferenceCompatibilityDeferredBehaviorDoc } from '@/doc/gantt/sections/reference-compatibility/deferred-behavior-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Compatibility - Optimus UI" header="Compatibility" description="Native preservation, interchange profiles, output limits, optional entries, and deferred capabilities." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttReferenceCompatibilityDemo {
    docs = [
        { id: 'native-document', label: 'Native document', component: GanttReferenceCompatibilityNativeDocumentDoc },
        { id: 'interchange-profiles', label: 'Interchange profiles', component: GanttReferenceCompatibilityInterchangeProfilesDoc },
        { id: 'complete-plan-output', label: 'Complete-plan output', component: GanttReferenceCompatibilityCompletePlanOutputDoc },
        { id: 'package-entries', label: 'Package entries', component: GanttReferenceCompatibilityPackageEntriesDoc },
        { id: 'deferred-behavior', label: 'Deferred behavior', component: GanttReferenceCompatibilityDeferredBehaviorDoc }
    ];
}
