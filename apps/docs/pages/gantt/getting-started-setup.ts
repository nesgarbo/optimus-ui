import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttGettingStartedSetupInstallationDoc } from '@/doc/gantt/sections/getting-started-setup/installation-doc';
import { GanttGettingStartedSetupImportDoc } from '@/doc/gantt/sections/getting-started-setup/import-doc';
import { GanttGettingStartedSetupDependenciesDoc } from '@/doc/gantt/sections/getting-started-setup/dependencies-doc';
import { GanttGettingStartedSetupLicenseDoc } from '@/doc/gantt/sections/getting-started-setup/license-doc';
import { GanttGettingStartedSetupStylesDoc } from '@/doc/gantt/sections/getting-started-setup/styles-doc';
import { GanttGettingStartedSetupFirstGanttPlanDoc } from '@/doc/gantt/sections/getting-started-setup/first-gantt-plan-doc';
import { GanttGettingStartedSetupUiPartsDoc } from '@/doc/gantt/sections/getting-started-setup/ui-parts-doc';
import { GanttGettingStartedSetupUsageDoc } from '@/doc/gantt/sections/getting-started-setup/usage-doc';
import { GanttGettingStartedSetupQuickstartsDoc } from '@/doc/gantt/sections/getting-started-setup/quickstarts-doc';
import { GanttGettingStartedSetupNextStepsDoc } from '@/doc/gantt/sections/getting-started-setup/next-steps-doc';
import { GanttGettingStartedSetupRelatedDocsDoc } from '@/doc/gantt/sections/getting-started-setup/related-docs-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Gantt - Setup - Optimus UI" header="Gantt - Setup" description="Install Angular Gantt, register a license, load styles, and add optional copied UI parts." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttGettingStartedSetupDemo {
    docs = [
        { id: 'install-the-runtime', label: 'Installation', component: GanttGettingStartedSetupInstallationDoc },
        { id: 'import', label: 'Import', component: GanttGettingStartedSetupImportDoc },
        { id: 'dependencies', label: 'Dependencies', component: GanttGettingStartedSetupDependenciesDoc },
        { id: 'register-your-license', label: 'License', component: GanttGettingStartedSetupLicenseDoc },
        { id: 'load-styles-and-providers', label: 'Styles', component: GanttGettingStartedSetupStylesDoc },
        { id: 'first-gantt-plan', label: 'First Gantt Plan', component: GanttGettingStartedSetupFirstGanttPlanDoc },
        { id: 'ui-parts', label: 'UI Parts', component: GanttGettingStartedSetupUiPartsDoc },
        { id: 'usage', label: 'Usage', component: GanttGettingStartedSetupUsageDoc },
        { id: 'quickstarts', label: 'Quickstarts', component: GanttGettingStartedSetupQuickstartsDoc },
        { id: 'next-steps', label: 'Next Steps', component: GanttGettingStartedSetupNextStepsDoc },
        { id: 'related-docs', label: 'Related Docs', component: GanttGettingStartedSetupRelatedDocsDoc }
    ];
}
