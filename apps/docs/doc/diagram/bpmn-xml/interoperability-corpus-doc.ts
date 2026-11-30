import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-xml-interoperability-corpus-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                This library ships no downloadable fixture files. The checks of the XML engine use synthetic inputs in the families below, so a supported-profile result applies to these families and to the documented profile, not to every file
                produced by a modeling tool.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Fixture family</th>
                            <th>Exercised behavior</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Independent process and unprefixed references</td>
                            <td>A standalone process, namespaced elements and typed local references.</td>
                        </tr>
                        <tr>
                            <td>Process with every supported family</td>
                            <td>Tasks, Call Activities, subprocesses, loops, events, gateways, flows, data, catalogs, IO associations and Category Groups, written, read and reopened natively.</td>
                        </tr>
                        <tr>
                            <td>Nested DI planes</td>
                            <td>Two nested coordinate frames, boundary attachment, label centers and edge bends.</td>
                        </tr>
                        <tr>
                            <td>Externally edited process</td>
                            <td>Names, geometry and references edited by an independent modeler override the stale owned presentation, because the standard graph and DI are authoritative.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                The following representative inputs reject even with <i>unsupported: 'omit'</i>, without changing the active model. They require an ownership or view representation outside the current native model, and omitting them would change the
                graph. Because the engine has no collaboration support, any input that contains a collaboration rejects as well, whether its pools have explicit lanes or none.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Rejected profile</th>
                            <th>Representation boundary</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Black-box participant</td>
                            <td>Native participants each own a process; a participant without <i>processRef</i> does not.</td>
                        </tr>
                        <tr>
                            <td>Shared process</td>
                            <td>Two participants cannot share the same native process owner.</td>
                        </tr>
                        <tr>
                            <td>Standalone process lanes</td>
                            <td>Lanes belong to participant pools, not directly to process pages; a <i>laneSet</i> is rejected.</td>
                        </tr>
                        <tr>
                            <td>Alternate DI views</td>
                            <td>One semantic root has one native view; separate nested subprocess frames are supported, alternate root views are not.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class BpmnXmlInteroperabilityCorpusDoc {}
