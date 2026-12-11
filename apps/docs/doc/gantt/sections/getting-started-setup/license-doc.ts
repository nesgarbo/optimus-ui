import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-getting-started-setup-license-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Optimus UI Gantt does not need a license key. There is nothing to register in <i>main.ts</i> and no license manager to install, so a plan renders without a banner.</p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedSetupLicenseDoc {}
