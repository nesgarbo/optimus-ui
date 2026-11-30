import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-xml-writer-options-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Pass these options to <i>writeDiagramBpmnXml(model, options)</i>, or to the <i>options</i> input of <i>DiagramBpmnXmlExport</i>.</p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Default and behavior</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>targetNamespace</i></td>
                            <td><i>urn:primeui:diagram:bpmn</i>; an absolute namespace URI used as identity and never fetched.</td>
                        </tr>
                        <tr>
                            <td><i>extensions</i></td>
                            <td><i>true</i>; validated per-element identity, presentation and inert descriptors. Standard elements still contain the semantic graph.</td>
                        </tr>
                        <tr>
                            <td><i>descriptors</i></td>
                            <td><i>'preserve'</i>; retain unresolved inert QName and timer descriptors in the owned extensions. <i>'reject'</i> blocks them. Disabling the extensions rejects the descriptors that have no standard representation.</td>
                        </tr>
                        <tr>
                            <td><i>curves</i></td>
                            <td><i>'flatten'</i>; authored cubic paths become waypoint polylines with approximation diagnostics. <i>'reject'</i> requires repairing the curves first.</td>
                        </tr>
                        <tr>
                            <td><i>curveError</i></td>
                            <td><i>0.25</i> drawing units; allowed range 0.01 to 10, an absolute flattening error bound.</td>
                        </tr>
                        <tr>
                            <td><i>maxBytes</i> / <i>maxRecords</i> / <i>maxWaypoints</i></td>
                            <td>Lower the ceilings of 8 MiB of UTF-8 output, 5,000 nodes plus connectors, and 4,096 waypoints per edge.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                The writer uses the authored model geometry. It does not substitute current viewport measurements or interactive derived routes. Collapsed containers use a private expanded projection for the internal endpoints, while the DI retains
                the expansion flag. Label bounds are portable estimates. Styling, extra labels, ports and ancillary data require owned metadata or produce explicit loss notes.
            </p>
        </app-docsectiontext>
    `
})
export class BpmnXmlWriterOptionsDoc {}
