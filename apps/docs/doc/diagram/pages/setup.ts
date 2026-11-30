import { SetupDependenciesDoc } from '@/doc/diagram/setup/dependencies-doc';
import { SetupImportDoc } from '@/doc/diagram/setup/import-doc';
import { SetupInstallationDoc } from '@/doc/diagram/setup/installation-doc';
import { SetupNextStepsDoc } from '@/doc/diagram/setup/next-steps-doc';
import { SetupStylesDoc } from '@/doc/diagram/setup/styles-doc';
import { SetupUiPartsDoc } from '@/doc/diagram/setup/ui-parts-doc';
import { SetupUsageDoc } from '@/doc/diagram/setup/usage-doc';

/**
 * Page "Setup" of the Diagram docs (getting-started). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/setup/`.
 */
export const SETUP_PAGE = {
    id: 'setup',
    label: 'Setup',
    group: 'getting-started',
    description: 'Install Optimus UI, choose a theme preset, import the Diagram parts and add the optional editor parts.',
    children: [
        { id: 'setup-installation', label: 'Installation', component: SetupInstallationDoc },
        { id: 'setup-dependencies', label: 'Dependencies', component: SetupDependenciesDoc },
        { id: 'setup-styles', label: 'Theme and styles', component: SetupStylesDoc },
        { id: 'setup-import', label: 'Import', component: SetupImportDoc },
        { id: 'setup-ui-parts', label: 'Editor parts', component: SetupUiPartsDoc },
        { id: 'setup-usage', label: 'First canvas', component: SetupUsageDoc },
        { id: 'setup-next-steps', label: 'Next steps', component: SetupNextStepsDoc }
    ] as { id: string; label: string; component: unknown }[]
};
