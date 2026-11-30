import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-tree-shaking-route-level-loading-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Given the measurement above, the effective way to keep the diagram out of the first screen is a lazy route: it keeps the whole feature outside the initial import boundary.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Compare the output of the production analyzer for the actual feature before you make size claims. The number of declarations, the size of the package and the size of the resulting chunk of the application are different measurements.
            </p>
        </app-docsectiontext>
    `
})
export class TreeShakingRouteLevelLoadingDoc {
    code = {
        typescript: `import type { Routes } from '@angular/router';

export const routes: Routes = [
    {
        path: 'workflow',
        loadComponent: () => import('./workflow/workflow-page').then((module) => module.WorkflowPage)
    }
];`
    };
}
