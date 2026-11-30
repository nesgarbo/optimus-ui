import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-choose-a-layout-capabilities-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Every built-in provider uses rigid scoped compounds and measured footprints. Venn has the stricter plain-leaf profile described on its page. All providers support pins; the input rules and the exact-pin rules vary by family.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Family</th>
                            <th>Directions</th>
                            <th>Cycles / disconnected</th>
                            <th>Incremental</th>
                            <th>Source resource cap</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Layered</td>
                            <td>Down, Up, Right, Left</td>
                            <td>Yes / yes</td>
                            <td>Yes</td>
                            <td>10,000 units / 40,000 edges</td>
                        </tr>
                        <tr>
                            <td>Tree, mind map, radial</td>
                            <td>All four</td>
                            <td>No (one parent) / yes</td>
                            <td>Yes</td>
                            <td>10,000 / 40,000</td>
                        </tr>
                        <tr>
                            <td>Force</td>
                            <td>No ranked direction</td>
                            <td>Yes / yes</td>
                            <td>Yes</td>
                            <td>2,000 / 10,000, plus work budgets</td>
                        </tr>
                        <tr>
                            <td>Bracket, family</td>
                            <td>All four</td>
                            <td>No (domain rules) / yes</td>
                            <td>Yes; explicit bracket seeds conflict with incremental</td>
                            <td>2,000 / 10,000</td>
                        </tr>
                        <tr>
                            <td>Structured</td>
                            <td>All four</td>
                            <td>Mode-dependent / explicit membership</td>
                            <td>No</td>
                            <td>2,000 / 10,000</td>
                        </tr>
                        <tr>
                            <td>Specialized</td>
                            <td>All four</td>
                            <td>Mode-dependent / explicit membership</td>
                            <td>No</td>
                            <td>500 / 2,000</td>
                        </tr>
                        <tr>
                            <td>Venn</td>
                            <td>All four</td>
                            <td>Connector-free / explicit regions</td>
                            <td>No</td>
                            <td>Two or three circles plus at most 24 region nodes</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                These are validation caps, not recommended interactive sizes and not latency promises. A worker moves the provider computation off the main thread, but preparation, transport, result validation and the commit still cost time. Start
                with small focused fixtures, and read the capacity notes of the execution page before you choose application limits.
            </p>
        </app-docsectiontext>
    `
})
export class ChooseALayoutCapabilitiesDoc {}
