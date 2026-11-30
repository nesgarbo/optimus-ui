import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-supported-profiles-bpmn-xml-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Format</th>
                            <th>Representation and limits</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>BPMN XML and DI</td>
                            <td>The supported descriptive semantic graph plus the required DI; a detached reader candidate with explicit acceptance; no schema, service or resource fetching.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                BPMN XML distinguishes standard, extension, approximation, loss and incomplete representation. The reader option <i>unsupported</i> defaults to <i>'reject'</i>, and explicitly omitting content cannot repair invalid required
                references. The writer flattens curves with bounds by default. The hard limits include an 8 MiB XML ceiling, 5,000 canvas records, a nesting depth of 64, 200,000 markup tokens and 4,096 waypoints; the options are in
                <a routerLink="/diagram" fragment="bpmn-xml-usage" class="doc-link">BPMN XML</a>. Supported round trips are not byte-identical XML and say nothing about the correctness of an executable process.
            </p>
        </app-docsectiontext>
    `
})
export class SupportedProfilesBpmnXmlDoc {}
