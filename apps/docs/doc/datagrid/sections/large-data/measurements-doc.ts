import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-large-data-measurements-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                This page lists what ten million rows cost: time to render, to sort and filter, and the memory beyond the data arrays. The rows are a columnar source of 15 columns, measured in Chromium. The first render ran with the CPU slowed 4
                times, as the median and the worst of ten runs; the sort and filter times are the range over several runs.
            </p>
            <p>The machine was busy, so read the times as an upper bound. The shape matters more than the numbers: sorting and filtering run in the worker, and the page keeps scrolling while they do.</p>
            <h3 id="measurements-times-and-memory">Times and memory</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>What</th>
                            <th>Result</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>First render, data in memory</td>
                            <td>143 to 147 ms median, 385 to 396 ms worst of ten</td>
                        </tr>
                        <tr>
                            <td>Sort by a number, in the worker</td>
                            <td>303 to 451 ms</td>
                        </tr>
                        <tr>
                            <td>Sort by a text (dictionary codes)</td>
                            <td>164 to 222 ms</td>
                        </tr>
                        <tr>
                            <td>Filter</td>
                            <td>53 to 72 ms</td>
                        </tr>
                        <tr>
                            <td>Long tasks while sorting and filtering</td>
                            <td>none</td>
                        </tr>
                        <tr>
                            <td>Select all</td>
                            <td>under 1 ms; the selection holds <i>all</i></td>
                        </tr>
                        <tr>
                            <td><i>scrollToRow</i></td>
                            <td>lands on the exact row</td>
                        </tr>
                        <tr>
                            <td>Main thread memory added by the first sort</td>
                            <td>4 bytes a row, the order on show</td>
                        </tr>
                        <tr>
                            <td>V8 heap after 20 mounts and unmounts</td>
                            <td>+1.4 MB</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="measurements-what-the-worker-keeps">What the worker keeps</h3>
            <p>
                The worker holds a copy of the columns it sorts by for <i>retainMs</i> after its last job, 10 seconds by default. For one number column at ten million rows that measured 121 MB between jobs, 12 bytes a row, and 321 MB while the first
                sort ran. After <i>retainMs</i> it fell to 0.7 MB. A page that is cross-origin isolated can share the arrays and avoid the copy.
            </p>
            <h3 id="measurements-without-the-worker">Without the worker</h3>
            <p>
                With <i>worker: false</i> the work runs on the main thread in slices of <i>sliceMs</i> (5 ms by default), so the page stays responsive. Without the plugin a sort blocks the page until it ends. See
                <a [routerLink]="'/datagrid/large-data'" fragment="worker" class="doc-link">Sorting and filtering in a worker</a>.
            </p>
        </app-docsectiontext>
    `
})
export class DgLargeDataMeasurementsDoc {}
