import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-architecture-data-model-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p><i>DiagramModel</i> contains JSON-safe records. Keep Angular templates and components in application code, and put display values such as titles in the <i>data</i> field of a record.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Field</th>
                            <th>Meaning in the example</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>schemaVersion</i></td>
                            <td>The model schema version, currently <i>1</i>.</td>
                        </tr>
                        <tr>
                            <td><i>id</i></td>
                            <td>A caller-assigned, case-sensitive ID. Record, port and label IDs must be unique across the model.</td>
                        </tr>
                        <tr>
                            <td><i>pageId</i>, <i>layerId</i></td>
                            <td>An existing page and a layer that belongs to that page.</td>
                        </tr>
                        <tr>
                            <td><i>bounds</i></td>
                            <td>Position and positive width and height, in page world units for unparented nodes.</td>
                        </tr>
                        <tr>
                            <td><i>rotation</i></td>
                            <td>Degrees, initially <i>0</i>.</td>
                        </tr>
                        <tr>
                            <td><i>ports</i>, <i>labels</i></td>
                            <td>Explicit empty arrays when the node has no authored ports or labels.</td>
                        </tr>
                        <tr>
                            <td><i>data</i></td>
                            <td>JSON-safe application values, such as the displayed title.</td>
                        </tr>
                        <tr>
                            <td>Connector endpoints</td>
                            <td>Existing node IDs; an optional port ID names a port on that node.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                A connector is a model record, not an HTML element you position. The types of the model are imported from <i>&#64;openng/optimus-ui/types/diagram</i>. See <a routerLink="/diagram" fragment="model-usage" class="doc-link">Model</a> for
                the full record structure and the validation rules.
            </p>
        </app-docsectiontext>
    `
})
export class ArchitectureDataModelDoc {}
