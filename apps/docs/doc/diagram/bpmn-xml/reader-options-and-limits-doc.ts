import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-xml-reader-options-and-limits-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>unsupported</i> defaults to <i>'reject'</i>. <i>'omit'</i> allows the diagnosed omission of unsupported elements and attributes, but broken required references and invalid ownership still reject. <i>extensions: true</i> restores
                only validated ancillary owned metadata, and the standard names, types, endpoints, bounds, scopes and waypoints remain authoritative. <i>extensions: false</i> ignores that metadata with diagnostics.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Reader ceiling</th>
                            <th>Default / hard maximum</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>maxBytes</i></td>
                            <td>8 MiB of UTF-8 text</td>
                        </tr>
                        <tr>
                            <td><i>maxDepth</i> / <i>maxTokens</i></td>
                            <td>64 XML levels / 200,000 markup, attribute and entity tokens</td>
                        </tr>
                        <tr>
                            <td><i>maxText</i></td>
                            <td>8,000,000 decoded UTF-16 text and attribute units</td>
                        </tr>
                        <tr>
                            <td><i>maxRecords</i> / <i>maxDiagnostics</i></td>
                            <td>5,000 canvas records / 1,000 distinct diagnostics</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                The format also bounds the pages to 64 and the waypoints to 4,096 per edge. Published options may lower their ceilings. Identical notices aggregate with <i>occurrences</i> and the first location, and a saturation of the diagnostics
                rejects. The record count alone does not establish that the bytes, the expanded IDs, the text and the tokens fit. A large standard-only import can exceed the output byte ceiling when it is rewritten with the default owned metadata.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                The first-party XML parser rejects DTDs, custom and external entities, malformed characters, illegal namespace bindings and duplicate expanded attributes. Predefined and numeric entities, comments, CDATA and namespace shadowing are
                handled, and processing instructions are inert and diagnosed as omitted. No schema, service or external resource is fetched.
            </p>
        </app-docsectiontext>
    `
})
export class BpmnXmlReaderOptionsAndLimitsDoc {}
