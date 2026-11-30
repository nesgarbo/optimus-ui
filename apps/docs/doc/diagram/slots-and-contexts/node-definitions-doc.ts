import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-slots-and-contexts-node-definitions-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>*pDiagramNodeDef</i> takes an optional node type expression that defaults to <i>null</i> for the fallback content. A type-specific definition takes precedence over the fallback, and a later registration of a matching type wins.
                Destroying a definition unregisters it, and definitions are scoped to one root. Use the structural directive on a content element or a component, or on <i>ng-container</i> for siblings, text and control-flow blocks. Angular desugars
                it to a typed template, and an explicit <i>ng-template pDiagramNodeDef</i> also works.
            </p>
            <p>
                <i>[pDiagramNodeComponent]</i> on an <i>ng-container</i> registers a component class, with the required <i>nodeType</i>. The component is created in the injector of the node and can inject <i>DIAGRAM_NODE_CONTEXT</i>. The registration
                does not persist the component class into the model.
            </p>
            <p><i>DiagramNodeSlotProps</i> supplies:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Field</th>
                            <th>Contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>node</i></td>
                            <td>The readonly <i>DiagramNodeRecord</i>.</td>
                        </tr>
                        <tr>
                            <td><i>geometry</i></td>
                            <td>The readonly <i>DiagramSceneNode</i>, including the effective geometry.</td>
                        </tr>
                        <tr>
                            <td><i>actions.setData(changes)</i></td>
                            <td>A model-backed edit of the node data.</td>
                        </tr>
                        <tr>
                            <td><i>actions.content(command)</i></td>
                            <td>An explicit content command.</td>
                        </tr>
                        <tr>
                            <td><i>actions.rotate(degrees)</i></td>
                            <td>A rotation transaction; returns its result.</td>
                        </tr>
                        <tr>
                            <td><i>actions.edit(command)</i></td>
                            <td>An editor transaction; returns its result.</td>
                        </tr>
                        <tr>
                            <td><i>actions.availability(command)</i></td>
                            <td>The current policy diagnostics and availability.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                <i>DiagramNodeTemplateContext</i> extends those fields and exposes the same payload as <i>$implicit</i> and <i>context</i>, so <i>let node = node</i>, <i>let geometry = geometry</i> and <i>let context</i> refer to documented values,
                not to a mutable store entity. The injected <i>DiagramNodeContext</i> exposes <i>node</i> and <i>geometry</i> as signals and <i>actions</i> as an object: read <i>node()</i> in component code and <i>node</i> in the direct context field
                of a template definition.
            </p>
            <p>
                For saved native input values, use <i>pDiagramField</i> on an <i>input</i> or a <i>textarea</i>. It requires the name of the data field. The inputs <i>readonly</i> and <i>readOnly</i> default to <i>false</i> and combine with OR:
                either one makes the field read-only, and the effective editor policy can also prevent the edit. A form draft that lives in a component does not become saved node data until an action or the field adapter commits it.
            </p>
        </app-docsectiontext>
    `
})
export class SlotsAndContextsNodeDefinitionsDoc {}
