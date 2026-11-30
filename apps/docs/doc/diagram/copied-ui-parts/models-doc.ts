import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-copied-ui-parts-models-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                These are the public members of the models that the parts inherit or share. Read signals by calling them. The methods perform the existing checked operations, so consult the guide of the feature before you call a semantic mutation:
                this inventory does not turn arbitrary data fields into valid forms.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Model</th>
                            <th>Public state, drafts and actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DiagramWorkspaceModel</i></td>
                            <td>
                                <i>activeLayerId</i>, <i>pageChange</i>, <i>layerChange</i>, <i>feedback</i>, <i>drafts</i>, <i>pageId</i>, <i>model</i>, <i>pages</i>, <i>layers</i>, <i>currentPage</i>, <i>currentLayer</i>, <i>pageOptions</i>,
                                <i>layerOptions</i>, <i>relocationOptions</i>, <i>requestedRelocation</i>, <i>chosenRelocation</i>, <i>hasPending</i>, <i>pageHasContent</i>, <i>layerHasContent</i>, <i>draftValue()</i>, <i>setDraft()</i>,
                                <i>available()</i>, <i>reason()</i>, <i>canAddPage</i>, <i>canRenamePage</i>, <i>canRemovePage</i>, <i>canAddLayer</i>, <i>canRenameLayer</i>, <i>canSetVisibility</i>, <i>canSetLock</i>, <i>canMoveLayer</i>,
                                <i>canRemoveLayer</i>, <i>selectPage()</i>, <i>selectLayer()</i>, <i>addPage()</i>, <i>renamePage()</i>, <i>removePage()</i>, <i>addLayer()</i>, <i>renameLayer()</i>, <i>setVisibility()</i>, <i>setLock()</i>,
                                <i>moveLayer()</i>, <i>removeLayer()</i>, <i>contentOfLayer()</i>, <i>contentOfPage()</i>, <i>relocationFor()</i>, <i>pageOf()</i>, <i>layerOf()</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramPersistenceModel</i></td>
                            <td>
                                <i>store</i>, <i>controller</i>, <i>loader</i>, <i>saver</i>, <i>readOnly</i>, <i>persistedDirty</i>, <i>state</i>, <i>dirty</i>, <i>pending</i>, <i>busy</i>, <i>canRetry</i>, <i>message</i>, <i>save()</i>,
                                <i>load()</i>, <i>import()</i>, <i>retry()</i>, <i>cancel()</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramSelectionInspectorModel</i></td>
                            <td>
                                <i>status</i>, <i>selectedCount</i>, <i>selection</i>, <i>node</i>, <i>connector</i>, <i>connectorPathTypes</i>, <i>decoratorTypes</i>, <i>sourceDecoratorOptions</i>, <i>targetDecoratorOptions</i>,
                                <i>selectionSummary</i>, <i>can()</i>, <i>canContent()</i>, <i>canSelection()</i>, <i>worldPosition()</i>, <i>displayNumber()</i>, <i>apply()</i>, <i>applySelection()</i>, <i>setName()</i>, <i>setCoordinate()</i>,
                                <i>setSize()</i>, <i>setRotation()</i>, <i>rename()</i>, <i>coordinate()</i>, <i>size()</i>, <i>rotation()</i>, <i>canConnectorPath()</i>, <i>resetConnectorPath()</i>, <i>canReconnect()</i>, <i>startReconnect()</i>,
                                <i>setConnectorPath()</i>, <i>canConnectorDecorator()</i>, <i>setConnectorDecorator()</i>, <i>labelOwner</i>, <i>labelOptions</i>, <i>selectedLabelId</i>, <i>chosenLabelId</i>, <i>selectedLabel</i>, <i>labelBusy</i>,
                                <i>labelAlignmentOptions</i>, <i>labelVerticalAlignmentOptions</i>, <i>labelLayoutOptions</i>, <i>labelOrientationOptions</i>, <i>labelStackingOptions</i>, <i>selectLabel()</i>, <i>canSelectedLabel()</i>,
                                <i>labelValue()</i>, <i>selectedLabelProperty()</i>, <i>setSelectedLabelProperty()</i>, <i>canConnectorLabel()</i>, <i>canNodeLabel()</i>, <i>nodeLabel()</i>, <i>setNodeLabel()</i>, <i>connectorLabel()</i>,
                                <i>setConnectorLabel()</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramOutputModel</i></td>
                            <td>
                                <i>baseOptions</i>, <i>source</i>, <i>filename</i>, <i>format</i>, <i>scope</i>, <i>scale</i>, <i>background</i>, <i>colorScheme</i>, <i>paper</i>, <i>orientation</i>, <i>status</i>, <i>diagnostics</i>,
                                <i>downloadPage</i>, <i>svgExport</i>, <i>rasterExport</i>, <i>printExport</i>, <i>transportsReady</i>, <i>busy</i>, <i>printState</i>, <i>printError</i>, <i>canCancel</i>, <i>model</i>, <i>pageId</i>,
                                <i>selectedIds</i>, <i>pageOptions</i>, <i>chosenDownloadPage</i>, <i>formatChoices</i>, <i>outputScopeChoices</i>, <i>scaleChoices</i>, <i>backgroundChoices</i>, <i>colorSchemeChoices</i>, <i>paperChoices</i>,
                                <i>orientationChoices</i>, <i>options</i>, <i>rasterOptions</i>, <i>printOptions</i>, <i>outputFilename</i>, <i>createOutput()</i>, <i>downloadOutput()</i>, <i>cancelOutput()</i>, <i>openPrintPreview()</i>,
                                <i>setFormat()</i>, <i>setScope()</i>, <i>cancel</i>, <i>create</i>, <i>download</i>, <i>downloaded()</i>, <i>printRequested()</i>, <i>printClosed()</i>
                            </td>
                        </tr>
                        <tr>
                            <td><i>DiagramExplorerModel</i></td>
                            <td><i>search</i>, <i>offset</i>, <i>feedback</i>, <i>pageSize</i>, <i>result</i>, <i>selected</i>, <i>setSearch()</i>, <i>next()</i>, <i>previous()</i>, <i>select()</i>, <i>reveal()</i></td>
                        </tr>
                        <tr>
                            <td><i>DiagramToolbarModel</i></td>
                            <td>
                                <i>feedback</i>, <i>pending</i>, <i>drawingSpec</i>, <i>drawType</i>, <i>activeTool</i>, <i>connectionType</i>, <i>selectedCount</i>, <i>zoom</i>, <i>pathTypes</i>, <i>state()</i>, <i>run</i>, <i>setTool()</i>,
                                <i>setConnectionType()</i>, <i>setDrawing()</i>, <i>reconcileDrawingOptions()</i>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The BPMN, UML Class, ER, Activity and Sequence inspector models share the same shape: <i>entityId</i>, <i>readOnly</i>, <i>disabled</i>, <i>feedback</i>, the warnings, <i>drafts</i> with <i>draftValue()</i> and <i>setDraft()</i>, the
                lists of choices for their forms, and the authoring actions of their notation. Their complete member lists are in the source files <i>ui-bpmn-inspector-model.ts</i>, <i>ui-uml-inspector-model.ts</i>, <i>ui-er-inspector-model.ts</i>,
                <i>ui-activity-inspector-model.ts</i> and <i>ui-sequence-model.ts</i>. <i>DiagramPersistenceModel</i> defaults <i>readOnly</i> to <i>false</i>, accepts <i>persistedDirty</i> as <i>undefined</i> for model-based dirty state, and
                respects the read-only policy and the ownership of operations. The application owns the lifetime of its persistence controller.
            </p>
            <p>
                The <i>DiagramOutputModel</i> signals <i>background</i> (<i>WritableSignal&lt;string | undefined&gt;</i>) and <i>colorScheme</i> (<i>WritableSignal&lt;'light' | 'dark' | undefined&gt;</i>) start as described in
                <a routerLink="/diagram" fragment="api-export-contracts" class="doc-link">API</a>, and a change of the color scheme invalidates the prepared output.
            </p>
        </app-docsectiontext>
    `
})
export class CopiedUiPartsModelsDoc {}
