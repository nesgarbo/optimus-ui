import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-basics-create-records-and-flows-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>createDiagramBpmnNode(data, creation, name = '', model?)</i> constructs one node. <i>creation</i> supplies <i>id</i>, <i>pageId</i>, <i>layerId</i>, <i>bounds</i> and the optional parent and symbol creation fields. Pass the model
                as the fourth argument when names or collection markers depend on page catalogs. Events and gateways use square bounds, subprocesses receive fixed containers and boundaries receive attachment geometry.
            </p>
            <p>
                Generated titles are saved as ordinary labels of the node: inside tasks and collapsed subprocesses (centered, wrapped at word boundaries when the node is created), in the header of expanded subprocesses and below events, gateways and
                data nodes. The label is plain model data, so you can edit its text and position with the content editor, and canvas, SVG and print use the same placement.
            </p>
            <p>
                <i>createDiagramBpmnFlow(model, id, sourceId, targetId, data)</i> requires existing endpoints and constructs the appropriate saved appearance. Factories do not commit or authorize an edit. For live insertion, use
                <i>DiagramBpmnEditor.create</i> and <i>connect</i> through the semantic root, so that the editing and connection policy participates. IDs use letters, numbers and the supported <i>_.:-</i> punctuation, never spaces; display labels are
                separate. Omit optional JSON fields when they are unset.
            </p>
            <p>
                <i>bpmnEnvelope(data)</i> produces the version-1 BPMN envelope. <i>readDiagramBpmn(record)</i> reads the supported resolved semantics. <i>validateDiagramBpmn(model)</i> returns errors and <i>inspectDiagramBpmn(model)</i> returns
                <i>&#123; errors, warnings &#125;</i>. Keep the diagnostics visible rather than catching an invalid fixture and showing an empty canvas.
            </p>
        </app-docsectiontext>
    `
})
export class BpmnBasicsCreateRecordsAndFlowsDoc {}
