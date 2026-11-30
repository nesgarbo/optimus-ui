import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-graph-reuse-dependency-capture-and-remapping-reference-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The table lists what a reused fragment retains for each kind of dependency.</p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Source relationship</th>
                            <th>What reuse retains</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Bound data references</td>
                            <td>The required object and store definitions and their referenced item definitions; shared references get one shared fresh definition.</td>
                        </tr>
                        <tr>
                            <td>Captured participant or subprocess</td>
                            <td>The object definitions owned by that scope, even before a visual reference exists; duplicate dependencies are copied once.</td>
                        </tr>
                        <tr>
                            <td>Captured owner-local IO or process IO</td>
                            <td>The referenced item definitions; local IO names stay local, and associations remap their owner and endpoints.</td>
                        </tr>
                        <tr>
                            <td>Captured frame or categorized member</td>
                            <td>The required categories and values with only the captured memberships. Several frames can share one new value, and a frame-only copy has an empty membership.</td>
                        </tr>
                        <tr>
                            <td>Symbols, state, collection, capacity</td>
                            <td>Safe saved presentation and model data retained alongside the graph and metadata identities.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                Unrelated definitions and category members are not required in a partial fragment, while required missing dependencies are rejected. Metadata IDs have their own allocation map and do not adopt matching foreign canvas or destination
                IDs. A copied member without a frame still receives a fresh categorization, and original memberships never point to copies. The explicit <i>duplicateDataReference</i> and <i>duplicateGroup</i> operations instead share the existing
                same-page metadata by design.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                Copied local object definitions follow their copied scope. If the defining scope is absent, a root definition maps to the destination process and a local definition maps to the chosen destination scope. Shared references must have one
                compatible ownership mapping. Groups remain page-root artifacts, so structural-parent placement is rejected. Cut preserves the definitions that are still owned or shared, removes the declarations whose process or subprocess owner is
                cut, and removes the cut IDs from category values.
            </p>
        </app-docsectiontext>
    `
})
export class BpmnGraphReuseDependencyCaptureAndRemappingReferenceDoc {}
