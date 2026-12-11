import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-tree-shaking-route-level-loading-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Put the Gantt feature behind Angular Router's <i>loadComponent</i> when the first screen can load without it. Import optional entries inside that feature. The application's bundler determines the final chunks.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceTreeShakingRouteLevelLoadingDoc {}
