import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-activity-profiles-reference-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The editing API of the profiles.</p>
        </app-docsectiontext>
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>API / form action</th>
                            <th>Purpose and defaults</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>updateEvent(id, trigger)</i></td>
                            <td>Changes the trigger and the result pin atomically; removing a connected result rejects.</td>
                        </tr>
                        <tr>
                            <td><i>moveContents(ids, scopeId)</i></td>
                            <td>Moves nodes with their pins and descendants, and the flows between them, to the Activity or a structured node; world positions are kept.</td>
                        </tr>
                        <tr>
                            <td><i>connectHandler</i>, <i>updateHandler</i></td>
                            <td>Create or describe an exception handler through the connection controller.</td>
                        </tr>
                        <tr>
                            <td><i>annotate</i>, <i>updateAnnotation</i></td>
                            <td>Create or describe a note relation with explicit note and target IDs.</td>
                        </tr>
                        <tr>
                            <td><i>createDiagramActivityRelation</i>, <i>activityRelationText</i>, <i>activityRelationAppearance</i>, <i>validateActivityProfiles</i></td>
                            <td>Build and inspect the presentation and the profile constraints of relations. Factories do not commit.</td>
                        </tr>
                        <tr>
                            <td>Form actions</td>
                            <td>
                                <i>signalDetails</i>, <i>eventDetails</i>, <i>partitionDetails</i>, <i>noteText</i>, <i>moveScope</i>, <i>handlerDetails</i>, <i>annotationDetails</i>; the shared state comes from <i>DiagramActivityInspectorModel</i>.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                These actions use the same version-1 <i>activity</i> module as the basic flows. Selection and navigation stay available in read-only mode; writes, dependent port placement, approval and history check the current permissions again, and
                pending is distinct from committed. Copy and paste keep or remap ownership and relation identities through the module, and a copy with a missing dependency is rejected instead of silently rebound.
            </p>
            <p>Expansion regions, interruptible regions, token execution, call behavior resolution, executable expressions and a general type system are outside this profile.</p>
        </app-docsectiontext>
    `
})
export class ActivityProfilesReferenceDoc {}
