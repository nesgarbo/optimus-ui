import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttReferenceAccessibilityImportDoc } from '@/doc/gantt/sections/reference-accessibility/import-doc';
import { GanttReferenceAccessibilityKeyboardDoc } from '@/doc/gantt/sections/reference-accessibility/keyboard-doc';
import { GanttReferenceAccessibilityLabelsDoc } from '@/doc/gantt/sections/reference-accessibility/labels-doc';
import { GanttReferenceAccessibilityFocusDoc } from '@/doc/gantt/sections/reference-accessibility/focus-doc';
import { GanttReferenceAccessibilityOverlaysDoc } from '@/doc/gantt/sections/reference-accessibility/overlays-doc';
import { GanttReferenceAccessibilityAriaOwnershipDoc } from '@/doc/gantt/sections/reference-accessibility/aria-ownership-doc';
import { GanttReferenceAccessibilityDiagnosticsAndPersistenceDoc } from '@/doc/gantt/sections/reference-accessibility/diagnostics-and-persistence-doc';
import { GanttReferenceAccessibilityCustomUiChecklistDoc } from '@/doc/gantt/sections/reference-accessibility/custom-ui-checklist-doc';
import { GanttReferenceAccessibilityQualificationBoundaryDoc } from '@/doc/gantt/sections/reference-accessibility/qualification-boundary-doc';
import { GanttReferenceAccessibilityTryVirtualFocusDoc } from '@/doc/gantt/sections/reference-accessibility/try-virtual-focus-doc';
import { GanttReferenceAccessibilityRelatedDocsDoc } from '@/doc/gantt/sections/reference-accessibility/related-docs-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Accessibility - Optimus UI" header="Accessibility" description="Treegrid navigation, authoring alternatives, virtual focus, and custom-content responsibilities." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttReferenceAccessibilityDemo {
    docs = [
        { id: 'import', label: 'Import', component: GanttReferenceAccessibilityImportDoc },
        { id: 'runtime-authoring', label: 'Keyboard', component: GanttReferenceAccessibilityKeyboardDoc },
        { id: 'labels', label: 'Labels', component: GanttReferenceAccessibilityLabelsDoc },
        { id: 'focus', label: 'Focus', component: GanttReferenceAccessibilityFocusDoc },
        { id: 'overlays', label: 'Overlays', component: GanttReferenceAccessibilityOverlaysDoc },
        { id: 'custom-content-responsibilities', label: 'ARIA Ownership', component: GanttReferenceAccessibilityAriaOwnershipDoc },
        { id: 'diagnostics-and-persistence', label: 'Diagnostics and persistence', component: GanttReferenceAccessibilityDiagnosticsAndPersistenceDoc },
        { id: 'custom-ui-checklist', label: 'Custom UI Checklist', component: GanttReferenceAccessibilityCustomUiChecklistDoc },
        { id: 'qualification-boundary', label: 'Qualification boundary', component: GanttReferenceAccessibilityQualificationBoundaryDoc },
        { id: 'try-virtual-focus', label: 'Try virtual focus', component: GanttReferenceAccessibilityTryVirtualFocusDoc },
        { id: 'related-docs', label: 'Related Docs', component: GanttReferenceAccessibilityRelatedDocsDoc }
    ];
}
