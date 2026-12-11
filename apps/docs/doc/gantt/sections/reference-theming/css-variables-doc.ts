import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-theming-css-variables-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Surface</th>
                            <th>Variables</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Container and text</td>
                            <td><i>--p-gantt-background</i>, <i>--p-gantt-color</i>, <i>--p-gantt-muted-color</i>, <i>--p-gantt-border-color</i>, <i>--p-gantt-border-radius</i></td>
                        </tr>
                        <tr>
                            <td>Headers and time cells</td>
                            <td><i>--p-gantt-header-background</i>, <i>--p-gantt-nonworking-background</i>, <i>--p-gantt-today-color</i></td>
                        </tr>
                        <tr>
                            <td>Task bars</td>
                            <td>
                                <i>--p-gantt-task-background</i>, <i>--p-gantt-task-color</i>, <i>--p-gantt-summary-background</i>, <i>--p-gantt-milestone-background</i>, <i>--p-gantt-progress-background</i>, <i>--p-gantt-baseline-color</i>,
                                <i>--p-gantt-task-radius</i>
                            </td>
                        </tr>
                        <tr>
                            <td>Dependencies</td>
                            <td><i>--p-gantt-dependency-color</i></td>
                        </tr>
                        <tr>
                            <td>Interaction</td>
                            <td><i>--p-gantt-selected-background</i>, <i>--p-gantt-focus-color</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                <i>--p-gantt-task-radius</i> accepts CSS <i>border-radius</i> values, including <i>0</i>, percentages, and multiple radii. The defaults are <i>4px</i> for the shell, ordinary bars, segments, and the ordinary drag ghost, <i>0</i> for
                the painted summary bracket, and <i>2px</i> for the milestone diamond and its ghost. The summary keeps its clip shape. Shellless artwork supplies its own paint. Tooltip corners can be styled with
                <i>[data-slot="gantt-task-tooltip"]</i>.
            </p>
            <p>
                <i>--p-gantt-dependency-color</i> sets the resting link stroke and its shared arrowhead. It defaults to <i>var(--p-gantt-muted-color, #64748b)</i>. <i>--p-gantt-focus-color</i> continues to control hover, related links, valid or
                calculating previews, and the focus halo. The invalid preview and preview arrowhead use the muted color. The focus halo uses the system Highlight color in forced colors.
            </p>
            <p>
                Set <i>--p-gantt-header-tier-height</i> on the Gantt root to adjust both the grid and timeline headers. It defaults to <i>32px</i> per tier, so each complete header is <i>64px</i> tall. Set the <i>[rowHeight]</i> input for task rows.
            </p>
            <p>The structural sheet includes rules for forced colors and reduced motion.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceThemingCssVariablesDoc {}
