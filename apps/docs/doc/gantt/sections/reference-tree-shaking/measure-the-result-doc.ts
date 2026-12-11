import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-tree-shaking-measure-the-result-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A Optimus UI theme registered at bootstrap, shared Angular code, and global styles contribute to the initial bundle. Run <i>ng build --configuration production</i> with your application's budgets and compare initial and lazy chunk
                sizes.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceTreeShakingMeasureTheResultDoc {}
