import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-customization-ui-parts-cli-add-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Run one command from the Angular project root. Both write to <i>src/app/components/primeui/gantt</i> with the same widget names.</p>
            <h3 id="primeone">PrimeOne</h3>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="tailwind">Tailwind</h3>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>See <a [routerLink]="'/gantt/getting-started/setup'" fragment="ui-parts" class="doc-link">Setup</a> for the CLI release requirement, dependencies, theme setup, and stylesheet order.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationUiPartsCliAddDoc {
    readonly code1: Code = {
        command: `npx -y @primeui/cli@latest add gantt --framework angular --ui primeone --output-dir ./src/app/components/primeui`
    };
    readonly code2: Code = {
        command: `npx -y @primeui/cli@latest add gantt --framework angular --ui tailwind --output-dir ./src/app/components/primeui`
    };
}
