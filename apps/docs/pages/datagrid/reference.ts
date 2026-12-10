import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { DgReferencePluginsDoc } from '@/doc/datagrid/sections/reference/plugins-doc';
import { DgReferenceAiDoc } from '@/doc/datagrid/sections/reference/ai-doc';
import { DgReferenceClipboardDoc } from '@/doc/datagrid/sections/reference/clipboard-doc';
import { DgReferenceColumnsDoc } from '@/doc/datagrid/sections/reference/columns-doc';
import { DgReferenceCustomizationDoc } from '@/doc/datagrid/sections/reference/customization-doc';
import { DgReferenceDataDoc } from '@/doc/datagrid/sections/reference/data-doc';
import { DgReferenceExportDoc } from '@/doc/datagrid/sections/reference/export-doc';
import { DgReferenceFilteringDoc } from '@/doc/datagrid/sections/reference/filtering-doc';
import { DgReferenceImportsDoc } from '@/doc/datagrid/sections/reference/imports-doc';
import { DgReferenceLicensingDoc } from '@/doc/datagrid/sections/reference/licensing-doc';
import { DgReferenceRowsDoc } from '@/doc/datagrid/sections/reference/rows-doc';
import { DgReferenceSecurityDoc } from '@/doc/datagrid/sections/reference/security-doc';
import { DgReferenceSelectionDoc } from '@/doc/datagrid/sections/reference/selection-doc';
import { DgReferenceTroubleshootingDoc } from '@/doc/datagrid/sections/reference/troubleshooting-doc';
import { DgReferenceVersioningDoc } from '@/doc/datagrid/sections/reference/versioning-doc';
import { DgReferenceAccessibilityDoc } from '@/doc/datagrid/sections/reference/accessibility-doc';
import { DgReferenceDataAttributesDoc } from '@/doc/datagrid/sections/reference/data-attributes-doc';
import { DgReferenceEventsDoc } from '@/doc/datagrid/sections/reference/events-doc';
import { DgReferencePerformanceDoc } from '@/doc/datagrid/sections/reference/performance-doc';
import { DgReferenceSlotsContextsDoc } from '@/doc/datagrid/sections/reference/slots-contexts-doc';
import { DgReferenceThemingDoc } from '@/doc/datagrid/sections/reference/theming-doc';
import { DgReferenceTreeShakingDoc } from '@/doc/datagrid/sections/reference/tree-shaking-doc';
import { DgReferenceWritingAHostDoc } from '@/doc/datagrid/sections/reference/writing-a-host-doc';
import { DgReferenceAccessibilitySupportDoc } from '@/doc/datagrid/sections/reference/accessibility-support-doc';
import { DgReferenceAccessibilityKeyboardDoc } from '@/doc/datagrid/sections/reference/accessibility-keyboard-doc';
import { DgReferenceAccessibilityAnnouncementsDoc } from '@/doc/datagrid/sections/reference/accessibility-announcements-doc';

@Component({
    template: `<app-doc docTitle="Angular DataGrid Reference - Optimus UI" header="DataGrid - Reference" description="DataGrid Reference." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridReferenceDemo {
    docs = [
        { id: 'plugins', label: 'Plugins', component: DgReferencePluginsDoc },
        { id: 'ai', label: 'AI Behavior', component: DgReferenceAiDoc },
        { id: 'clipboard', label: 'Clipboard Behavior', component: DgReferenceClipboardDoc },
        { id: 'columns', label: 'Columns Behavior', component: DgReferenceColumnsDoc },
        { id: 'customization', label: 'Customization Behavior', component: DgReferenceCustomizationDoc },
        { id: 'data', label: 'Data Behavior', component: DgReferenceDataDoc },
        { id: 'export', label: 'Export Behavior', component: DgReferenceExportDoc },
        { id: 'filtering', label: 'Filtering Behavior', component: DgReferenceFilteringDoc },
        { id: 'imports', label: 'Imports', component: DgReferenceImportsDoc },
        { id: 'licensing', label: 'Licensing', component: DgReferenceLicensingDoc },
        { id: 'rows', label: 'Footer and Frozen Rows Behavior', component: DgReferenceRowsDoc },
        { id: 'security', label: 'Security', component: DgReferenceSecurityDoc },
        { id: 'selection', label: 'Selection Behavior', component: DgReferenceSelectionDoc },
        { id: 'troubleshooting', label: 'Troubleshooting', component: DgReferenceTroubleshootingDoc },
        { id: 'versioning', label: 'Versioning', component: DgReferenceVersioningDoc },
        { id: 'accessibility', label: 'Accessibility', component: DgReferenceAccessibilityDoc },
        { id: 'data-attributes', label: 'Data Attributes', component: DgReferenceDataAttributesDoc },
        { id: 'events', label: 'Events', component: DgReferenceEventsDoc },
        { id: 'performance', label: 'Performance', component: DgReferencePerformanceDoc },
        { id: 'slots-contexts', label: 'Slots and Contexts', component: DgReferenceSlotsContextsDoc },
        { id: 'theming', label: 'Theming', component: DgReferenceThemingDoc },
        { id: 'tree-shaking', label: 'Tree Shaking', component: DgReferenceTreeShakingDoc },
        { id: 'writing-a-host', label: 'Writing a host', component: DgReferenceWritingAHostDoc },
        { id: 'accessibility-support', label: 'WCAG Support', component: DgReferenceAccessibilitySupportDoc },
        { id: 'accessibility-keyboard', label: 'Keyboard Map', component: DgReferenceAccessibilityKeyboardDoc },
        { id: 'accessibility-announcements', label: 'Announcements', component: DgReferenceAccessibilityAnnouncementsDoc }
    ];
}
