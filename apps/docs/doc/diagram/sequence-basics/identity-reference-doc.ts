import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-sequence-basics-identity-reference-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Record</th>
                            <th>Required data and supported bounds</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Sequence page</td>
                            <td>kind: 'page'; the page marker does not become the Interaction ID.</td>
                        </tr>
                        <tr>
                            <td>interaction</td>
                            <td>name; a root fixed sd frame of at least 240 by 220 drawing units.</td>
                        </tr>
                        <tr>
                            <td>participant</td>
                            <td>interactionId, root scopeId, name, typeName, profile: 'object' | 'actor' and the reciprocal lifelineId; at least the name or the type text is not blank. The header column fits inside its Interaction.</td>
                        </tr>
                        <tr>
                            <td>lifeline</td>
                            <td>Ownership, the reciprocal participantId and the ordered, distinct occurrences IDs (up to 1000); its authority stays at Interaction scope.</td>
                        </tr>
                        <tr>
                            <td>occurrence</td>
                            <td>Ownership, lifelineId, a finite position from 0 to 100000, an independent portId, role: 'send' | 'receive' and the reciprocal messageId.</td>
                        </tr>
                        <tr>
                            <td>executionOccurrence</td>
                            <td>Ownership, lifeline and position, and the reciprocal executionId; a boundary belongs to its explicit execution.</td>
                        </tr>
                        <tr>
                            <td>execution</td>
                            <td>Ownership, name, lifelineId, startId, finishId and an integer offset from 0 to 8. The boundaries use the same lifeline and scope.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Every owned record names an actual Interaction and its enclosing Interaction or operand scope. A node ID, a lifeline ID, an occurrence ID and its physical port ID are separate identities, so changing a friendly name never allocates
                replacements. IDs use the 128-character alphanumeric plus <i>_ . : -</i> syntax. Names and type text are at most 128 characters, message arguments at most 512. Omit unset optional fields: unknown properties, unsupported versions and
                unresolved active payloads need an explicit repair.
            </p>
        </app-docsectiontext>
    `
})
export class SequenceBasicsIdentityReferenceDoc {}
