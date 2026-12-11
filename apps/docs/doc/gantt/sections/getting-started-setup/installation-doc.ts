import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-getting-started-setup-installation-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Install Optimus UI and its themes package. The Gantt is the <i>&#64;openng/optimus-ui/gantt</i> entry point of the package, and the styles and design tokens come with the themes.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttGettingStartedSetupInstallationDoc {
    readonly code1: Code = { command: `npm install @openng/optimus-ui @openng/optimus-ui-themes` };
}
