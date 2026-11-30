import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-performance-measured-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                These figures were measured on the development machine with the 10,000-node fixture of the demo above (20,000 straight connectors), running the framework-free core in Node.js without a browser. They are single runs of one fixture and
                come with no guarantee: your content, browser and device decide the real result.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Operation</th>
                            <th>1,000 nodes, 2,000 connectors</th>
                            <th>5,000 nodes, 10,000 connectors</th>
                            <th>10,000 nodes, 20,000 connectors</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>createDiagramStore</i> (validation and indexing)</td>
                            <td>11 ms</td>
                            <td>42 ms</td>
                            <td>74 ms</td>
                        </tr>
                        <tr>
                            <td><i>createDiagramSession</i> (scene and spatial index)</td>
                            <td>17 ms</td>
                            <td>45 ms</td>
                            <td>81 ms</td>
                        </tr>
                        <tr>
                            <td>One committed node edit</td>
                            <td>5 ms</td>
                            <td>20 ms</td>
                            <td>37 ms</td>
                        </tr>
                        <tr>
                            <td>Undo of that edit</td>
                            <td>3 ms</td>
                            <td>12 ms</td>
                            <td>25 ms</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The demo shows the store creation time of your own browser in its header, and the mount counters stay at or below the caps whatever the zoom. Measure paint and interaction in the browser with your real node templates, because these
                numbers include neither DOM work nor your content.
            </p>
        </app-docsectiontext>
    `
})
export class PerformanceMeasuredDoc {}
