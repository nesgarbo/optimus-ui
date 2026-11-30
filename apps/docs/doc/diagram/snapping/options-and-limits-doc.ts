import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-snapping-options-and-limits-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The session applies these defaults when the root input is an empty object:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Member</th>
                            <th>Default</th>
                            <th>Units / meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>grid</i>, <i>rulers</i>, <i>snap</i></td>
                            <td>false</td>
                            <td>Independent local switches. Snap must be on for any correction.</td>
                        </tr>
                        <tr>
                            <td><i>gridSize</i></td>
                            <td>20</td>
                            <td>Positive finite world spacing; grid correction also needs grid on.</td>
                        </tr>
                        <tr>
                            <td><i>tolerance</i></td>
                            <td>6</td>
                            <td>Nonnegative finite CSS pixels, converted through current zoom.</td>
                        </tr>
                        <tr>
                            <td><i>geometry</i>, <i>ports</i></td>
                            <td>true</td>
                            <td>Candidate kinds used when snap is on.</td>
                        </tr>
                        <tr>
                            <td><i>maxCandidates</i></td>
                            <td>128</td>
                            <td>Finite value at least 1, floored and capped at 512.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The candidate search uses bounded geometry-index strips and target proximity. It can omit a nearer target when its budget is exhausted; it is not an exhaustive nearest-neighbor search over the page. Increasing the budget is a
                preference, not a performance guarantee.
            </p>
            <p>
                Snapping applies during supported pointer edits. Numeric move or align/distribute commands perform their explicit requested operation. They do not simulate a drag or create live guides. Editor policy and target ownership still govern
                commit and Undo.
            </p>
        </app-docsectiontext>
    `
})
export class SnappingOptionsAndLimitsDoc {}
