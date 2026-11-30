import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-sequence-basics-editing-reference-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>API</th>
                            <th>Purpose and defaults</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>sequenceEnvelope, readDiagramSequence, validDiagramSequence, validateDiagramSequence, diagramSequenceWarnings</td>
                            <td>Version-1 semantics, supported reads, errors and the separate completeness warnings.</td>
                        </tr>
                        <tr>
                            <td>createDiagramSequencePage, createDiagramSequenceNode(id, pageId, layerId, data, bounds)</td>
                            <td>Construct portable page and node records. The factories neither allocate a complete exchange nor commit an edit.</td>
                        </tr>
                        <tr>
                            <td>projectDiagramSequence(model)</td>
                            <td>The canonical geometry for existing semantic identities; it never invents ownership. sequenceMessageText and sequenceMessageAppearance derive the display text and markers.</td>
                        </tr>
                        <tr>
                            <td>DIAGRAM_SEQUENCE_MESSAGE_SORTS</td>
                            <td>The six message sorts: synchCall, asynchCall, asynchSignal, reply, create and delete.</td>
                        </tr>
                        <tr>
                            <td>DiagramSequenceEditor.createInteraction / updateInteraction</td>
                            <td>Create the frame; update its name and, optionally, its width and height.</td>
                        </tr>
                        <tr>
                            <td>createParticipant(id, interactionId, name, typeName, profile, x, lifelineId?)</td>
                            <td>Creates the participant and its reciprocal lifeline together; the default lifeline ID is id + ':lifeline'. updateParticipant edits name, type, profile and, optionally, the column X.</td>
                        </tr>
                        <tr>
                            <td>createMessage(id, data, send, receive)</td>
                            <td>End inputs are &#123; lifelineId, position &#125;. It generates id + ':send', id + ':receive' and distinct physical port IDs atomically.</td>
                        </tr>
                        <tr>
                            <td>updateMessage(id, values, ends?) / updateOccurrence(id, position)</td>
                            <td>Keep message and occurrence identity while the sort, name, arguments, reply binding or positions change. The values are the complete desired message description.</td>
                        </tr>
                        <tr>
                            <td>createExecution / createStandaloneExecution / updateExecution</td>
                            <td>Bind existing occurrences or create owned boundaries; the offset defaults to 0. A standalone scope is optional and otherwise the owner of the lifeline.</td>
                        </tr>
                        <tr>
                            <td>remove(id)</td>
                            <td>Removes through the semantic owner: a message removes its occurrences, an execution its standalone boundaries. Dependent references still have to stay valid.</td>
                        </tr>
                        <tr>
                            <td>DiagramSequenceRoot</td>
                            <td>editor, warnings, a writable status, busy and run. showDefaultStatus defaults to true; set it to false when you show your own feedback.</td>
                        </tr>
                        <tr>
                            <td>DiagramSequenceInspectorModel</td>
                            <td>
                                The explicit entityId, the selected semantic data and choices, draft values, readOnly, disabled, feedback and warnings; the actions participant, interaction, message, execution, occurrence and remove, and the fragment
                                actions of the next guide.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Semantic Sequence edits use the shared connection and notation operation path, including approval, veto and controlled acknowledgement, and produce one complete history operation. Undo and Redo check the current permissions again. A
                rejection preserves the graph, a noop adds no edit, and a pending proposal belongs to the live store or connection that owns it. The form keeps its draft fields apart from the saved records and reconciles them when the owner or the
                selection changes.
            </p>
            <p>
                Gates, found and lost messages, general ordering constraints, timed traces, arbitrary rotation and executable Interaction behavior are outside this profile. The <i>fragments guide</i> covers alt and loop, nested operand membership and
                self-contained reuse.
            </p>
        </app-docsectiontext>
    `
})
export class SequenceBasicsEditingReferenceDoc {}
