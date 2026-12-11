import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-tasks-taskbar-styling-choose-local-colors-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use <a [routerLink]="'/gantt/features/customization/style'" class="doc-link">Style</a> to change the chart's colors or <a [routerLink]="'/gantt/features/customization/taskbar-templates'" class="doc-link">Task Bar Templates</a> to
                change the bar content.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesTasksTaskbarStylingChooseLocalColorsDoc {}
