import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-supported-profiles-descriptive-notation-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Install each semantic module when you create its store, register its visual symbols and mount its matching notation root and inspector. The module validates the portable ownership and identity, and the symbols provide the appearance.
                Descriptors, expressions, message arguments, class signatures and guards are inert text and data.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Profile</th>
                            <th>Supported authoring</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>BPMN</td>
                            <td>
                                Process and participant ownership, the supported tasks and Call Activity, nested subprocesses and loops, events, gateways, sequence and message flows, data, catalog and IO associations, and groups. See
                                <a routerLink="/diagram" fragment="bpmn-basics-usage" class="doc-link">BPMN basics</a>.
                            </td>
                        </tr>
                        <tr>
                            <td>UML Class</td>
                            <td>Class, interface and enumeration presentation, members and compartments, and typed relationships. See <a routerLink="/diagram" fragment="uml-class-usage" class="doc-link">UML Class</a>.</td>
                        </tr>
                        <tr>
                            <td>ER</td>
                            <td>Fields and keys, row ports, cardinality and relationship editing. See <a routerLink="/diagram" fragment="entity-relationship-usage" class="doc-link">Entity relationship</a>.</td>
                        </tr>
                        <tr>
                            <td>UML Activity</td>
                            <td>
                                Typed activities and scopes, actions, pins and flows, partitions and the supported structured profiles. See <a routerLink="/diagram" fragment="activity-basics-usage" class="doc-link">Activity basics</a> and
                                <a routerLink="/diagram" fragment="activity-profiles-usage" class="doc-link">Activity profiles</a>.
                            </td>
                        </tr>
                        <tr>
                            <td>UML Sequence</td>
                            <td>
                                Participants and lifelines, reciprocal occurrences, message sorts, activations, and bounded fragment, operand and reference authoring. See
                                <a routerLink="/diagram" fragment="sequence-basics-usage" class="doc-link">Sequence basics</a> and <a routerLink="/diagram" fragment="sequence-fragments-usage" class="doc-link">Sequence fragments</a>.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The exact union variants, nested fields and result types are in the types of <i>&#64;openng/optimus-ui/types/diagram</i>. The owning guides state the bounds, the constraints and the diagnostics of unfinished authoring for each family.
                BPMN collaboration notation describes the relations between participants and messages in a single-user model, and it does not implement real-time collaborative editing.
            </p>
        </app-docsectiontext>
    `
})
export class SupportedProfilesDescriptiveNotationDoc {}
