import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-responsive-behavior-column-widths-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>GanttWorkspace.gridWidth</i> accepts a positive pixel width, used exactly. Omit it or set it to <i>undefined</i> to auto-fit: the Grid pane takes the widest run of complete columns that fits in half the workspace beside a Timeline.
                The splitter lets users allocate space between the panes, and the pane keeps a dragged width until <i>gridWidth</i> changes. Columns render at their declared width and never below their minimum; the last visible column stretches to
                fill the rest of the pane. When the locked columns are as wide as the Grid pane or wider, locking pauses and all columns scroll together until the pane grows.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceResponsiveBehaviorColumnWidthsDoc {}
