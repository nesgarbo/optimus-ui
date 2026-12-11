import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-getting-started-setup-styles-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Register a theme once with <i>provideOptimus</i> in your existing <i>app.config.ts</i>. The Gantt styles load with the component and read the <i>gantt</i> design tokens of the theme, so there is no stylesheet to import. This example
                uses Aura and zoneless change detection.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Override the <i>gantt</i> tokens in the theme, or the <i>--p-gantt-*</i> variables on the chart or an ancestor, to change colors. See <a [routerLink]="'/gantt/reference/theming'" class="doc-link">Theming</a>.</p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedSetupStylesDoc {
    readonly code1: Code = {
        typescript: `import { provideZonelessChangeDetection, type ApplicationConfig } from '@angular/core';
import { provideOptimus } from '@openng/optimus-ui/config';
import Aura from '@openng/optimus-ui-themes/aura';

export const appConfig: ApplicationConfig = {
    providers: [provideZonelessChangeDetection(), provideOptimus({ theme: { preset: Aura } })]
};`
    };
}
