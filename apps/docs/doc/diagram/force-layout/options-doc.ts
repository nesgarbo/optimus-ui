import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-force-layout-options-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Default</th>
                            <th>Valid input and effect</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>force.seed</i></td>
                            <td>1</td>
                            <td>An unsigned 32-bit integer, 0 to 4,294,967,295; no global random state.</td>
                        </tr>
                        <tr>
                            <td><i>force.iterations</i></td>
                            <td>150</td>
                            <td>An integer from 1 to 500; a maximum iteration count, not a performance guarantee.</td>
                        </tr>
                        <tr>
                            <td><i>force.idealLength</i></td>
                            <td>120</td>
                            <td>A finite number from 1 to 10,000; the preferred spring length, not an exact final edge length.</td>
                        </tr>
                        <tr>
                            <td><i>force.convergence</i></td>
                            <td>0.1</td>
                            <td>A finite number from 0 to 10; the movement threshold for stopping early.</td>
                        </tr>
                        <tr>
                            <td><i>nodeGap</i></td>
                            <td>32</td>
                            <td>The minimum footprint clearance; measured connector-label extents can raise it.</td>
                        </tr>
                        <tr>
                            <td><i>componentGap</i></td>
                            <td>96</td>
                            <td>The clearance when packing disconnected components, never less than the effective unit clearance.</td>
                        </tr>
                        <tr>
                            <td><i>incremental</i></td>
                            <td>false</td>
                            <td>Start from the current positions instead of the deterministic seeded initialization.</td>
                        </tr>
                        <tr>
                            <td><i>pinnedIds</i></td>
                            <td>Empty</td>
                            <td>Exact fixed positions; anchored components stay subject to spacing and containment.</td>
                        </tr>
                        <tr>
                            <td><i>parentId</i></td>
                            <td>Omitted</td>
                            <td>The direct units of the page; the local scope of an expanded container is supported with rigid compounds.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Do not pass <i>direction</i>, <i>rankGap</i> or <i>branchSides</i>: Force has no ranked direction. Domain, structured, specialized and Venn data need their own providers. Fixed bodies with conflicting overlaps cannot be separated; the
                provider reports a diagnostic and the controller leaves the saved positions intact.
            </p>
        </app-docsectiontext>
    `
})
export class ForceLayoutOptionsDoc {}
