/**
 * The framework-free engine of the diagram: model, store, clipboard, persistence, geometry, scene, session, editors and the symbol library.
 * Nothing here depends on Angular or the DOM.
 */
export { DIAGRAM_MODEL_LIMITS, DIAGRAM_SCHEMA_VERSION, createDiagramModel, deserializeDiagramModel, normalizeDiagramModel, serializeDiagramModel, validateDiagramModel } from './model';
export { createDiagramStore } from './store';
export { DIAGRAM_CLIPBOARD_LIMITS, captureDiagramClipboard, createDiagramClipboardController, parseDiagramClipboard, planDiagramDuplicate, planDiagramPaste } from './clipboard';
export { DiagramJsonCodec, DiagramPersistenceCodec, DiagramPersistenceController, createDiagramPersistenceCodec, createDiagramPersistenceController } from './persistence';
export { diagramNodeContentIssues, inspectDiagramRecovery, isDiagramNodeContentUnavailable } from './state-recovery';
export { createDiagramBrowserClipboardTransport } from './state-clipboard-browser';
export { createDiagramAbortController } from './abort';
export { createDiagramId, isValidDiagramId } from './ids';
export { planDiagramRemoval } from './references';

// Geometry, routing and scene
export {
    applyMatrix,
    boundsCenter,
    boundsContain,
    boundsContainPoint,
    boundsFromPoints,
    boundsIntersect,
    createDiagramSpatialIndex,
    identityMatrix,
    inflateBounds,
    intersectBounds,
    invertMatrix,
    matrixToSvg,
    multiplyMatrix,
    rotateMatrix,
    scaleMatrix,
    transformBounds,
    translateMatrix,
    unionAllBounds,
    unionBounds
} from './geometry';
export { DIAGRAM_SHAPES, diagramShapeBoundaryPoint, diagramShapeOutline, diagramShapePath, diagramShapePolygon, isKnownDiagramShape, pointInDiagramShape, type DiagramShapeName, type DiagramShapeOutline } from './shapes';
export { createDiagramPath, diagramPathBounds, diagramPathLength, diagramPathPointAt, diagramPathToSvg, flattenDiagramPath, orthogonalPoints, pathFromPoints } from './routing-path';
export { diagramDecoratorGeometry, diagramPathDecorators, DIAGRAM_CARDINALITIES, isValidDiagramDecorator } from './routing-decorators';
export { DEFAULT_ROUTING, inflateDiagramObstacle, normalizeDiagramRouting, normalizeRoutingOptions, routeDiagramOrthogonal } from './routing';
export { bridgeDiagramRoute } from './routing-bridge';
export { createDiagramScene, createDiagramSceneCache, diagramPaintOrder, hitTestDiagramScene, queryDiagramRect } from './scene';
export { estimateLabelMetrics } from './scene-label';
export { DEFAULT_AIDS, normalizeAidOptions, snapDiagramBounds, snapDiagramPoint } from './snap';
export { DEFAULT_EXPORT_LIMITS, DEFAULT_EXPORT_THEME, createDiagramExportScene, exportDiagramSvg, serializeDiagramSvg } from './export-svg';
export { DIAGRAM_RASTER_LIMITS, createDiagramRasterPlan, getDiagramRasterTile } from './raster-plan';
export { renderDiagramRaster } from './raster-render';
export { createDiagramPrintPlan, prepareDiagramPrintDocument } from './print-plan';
export { clampZoom, fitView, normalizeWheelDelta, screenToWorld, worldToScreen } from './viewport';

// Session, editors and commands
export { createDiagramSession } from './session';
export { createDiagramCommandRegistry } from './commands';
export { DEFAULT_COMMAND_SHORTCUTS } from './shortcuts';
export { checkConnection } from './connection-editor-rules';
export { connectionHandleId } from './connection-editor';
export { resolveDiagramPorts } from './ports';

// Symbols, libraries and the palette
export {
    DIAGRAM_SYMBOL_LIMITS,
    createDiagramSymbolNode,
    createDiagramSymbolRegistry,
    diagnoseDiagramSymbol,
    diagramSymbolReference,
    diagramSymbolsEqual,
    importDiagramSymbolSvg,
    resolveDiagramSymbol,
    validateDiagramSymbol,
    validateDiagramSymbolConfig,
    validateDiagramSymbolImage
} from './symbols';
export { applyDiagramSymbolsToExportScene, compileDiagramSymbolPrimitives, diagramSymbolPlacements, diagramSymbolSceneOptions, diagramSymbolShapes, resolveDiagramNodeSymbol } from './symbols-scene';
export { createDiagramBasicLibrary, createDiagramElectricalLibrary, createDiagramFlowchartLibrary, createDiagramLibraryPalette, createDiagramNetworkLibrary, createDiagramProcessLibrary, createDiagramWorkflowLibrary } from './libraries';
export {
    DIAGRAM_PALETTE_LIMITS,
    captureDiagramPaletteItem,
    createDiagramPaletteCollection,
    createDiagramPaletteModel,
    parseDiagramPalette,
    planDiagramPaletteInsert,
    prepareDiagramPaletteItem,
    queryDiagramPalette,
    registerDiagramPaletteSymbols,
    serializeDiagramPalette,
    validateDiagramPalette
} from './palette';

// Search and reveal
export { queryDiagramSemanticPage } from './semantic-query';

// Notations: compartments and the shared support of the semantic profiles
export { fitCompartmentText, layoutDiagramCompartments } from './compartments';
export {
    DiagramNotationEditorBase,
    NOTATION_EXTENSION,
    NotationIssues,
    cloneNotationData,
    createNotationEnvelope,
    describeNotationOutcome,
    issuesToDiagnostics,
    jsonEqual,
    notationCommitted,
    notationDiagnostic,
    notationEnvelopeOf,
    notationOutcomeMessage,
    notationOutcomeResult,
    notationRecords,
    ownsNotation,
    readNotationData,
    type DiagramNotationOutcome,
    type NotationIssue
} from './notation-support';

// Data binding
export { DiagramDataController } from './data-controller';
export { diagramDataIdentity } from './data-identity';

// Layout
export { layeredDiagramLayout } from './layout-layered';
export { mindMapDiagramLayout, radialDiagramLayout, treeDiagramLayout } from './layout-tree';
export { forceDiagramLayout } from './layout-force';
export { structuredDiagramLayout } from './layout-structured';
export { specializedDiagramLayout } from './layout-specialized';
export { bracketDiagramLayout, familyDiagramLayout } from './layout-domain';
export { vennDiagramLayout } from './layout-venn';
export { createDiagramFunnelGeometry } from './layout-funnel';
export { createDiagramLayoutWorkerExecutor, executeDiagramLayout, runDiagramLayoutWorker } from './layout-execute';
export { prepareDiagramLayout } from './layout-prepare';
export { DiagramLayoutController } from './layout-controller';

// Swimlanes
export { hitDiagramPool, layoutDiagramPool } from './swimlane-layout';
export { createDiagramSwimlaneEditor } from './swimlane-editor';
export { createDiagramGeometryError, createDiagramGeometryIndex } from './geometry-index';

// BPMN notation
export { diagramAttachmentBounds } from './attachment';
export {
    BPMN_BOUNDARY_TRIGGERS,
    BPMN_EVENT_TRIGGERS,
    BPMN_GATEWAYS,
    BPMN_SUBPROCESSES,
    BPMN_TASKS,
    bpmnCategoryCatalogValid,
    bpmnCategoryMember,
    bpmnCategoryMembership,
    bpmnDataCatalogValid,
    bpmnDataNodeValid,
    bpmnDataPresentation,
    bpmnEnvelope,
    bpmnGroupLabel,
    bpmnIOValid,
    diagramBpmnCategoryCatalog,
    diagramBpmnCategoryValue,
    diagramBpmnDataCatalog,
    diagramBpmnDestination,
    diagramBpmnIOIdentity,
    diagramBpmnProfiles,
    readDiagramBpmn
} from './bpmn-model';
export { bpmnFlowAppearance, bpmnSymbolId, createDiagramBpmnFlow, createDiagramBpmnLibrary, createDiagramBpmnNode, createDiagramBpmnPalette, createDiagramBpmnSymbol } from './bpmn-factory';
export { bpmnCategoryPermissionIds, bpmnDataAssociationValid, bpmnGroupHistoryPermissions, inspectDiagramBpmn, validateBpmnData, validateBpmnGroups, validateDiagramBpmn } from './bpmn-validate';
export { createDiagramBpmnModule } from './bpmn-module';
export { DiagramBpmnEditor } from './bpmn-editor';

// UML Sequence
export {
    DIAGRAM_SEQUENCE_MESSAGE_SORTS,
    DIAGRAM_SEQUENCE_OPERATORS,
    SEQUENCE_LIMITS,
    createDiagramSequencePage,
    readDiagramSequence,
    sequenceEnvelope,
    sequenceKinds,
    sequenceMessageAppearance,
    sequenceMessageText,
    validDiagramSequence
} from './sequence-model';
export { SEQUENCE_LAYOUT, projectDiagramSequence, sequenceParticipantText, sequenceScopeAncestors, sequenceStructure, type SequenceScope, type SequenceStructure } from './sequence-structure';
export { diagramSequenceWarnings, validateDiagramSequence } from './sequence-validate';
export { DiagramSequenceEditor, type DiagramSequenceEditResult } from './sequence-editor';
export { captureDiagramSequenceFragment, createDiagramSequenceModule, createDiagramSequenceNode } from './sequence-module';
export { createDiagramSequenceSymbols } from './sequence-symbols';

// Notations: UML Activity
export {
    ACTIVITY_LIMITS,
    DIAGRAM_ACTIVITY_NODE_KINDS,
    activityEnvelope,
    activityFlowText,
    activityHasPins,
    activityInterior,
    activityNodeText,
    activityRelationText,
    activitySymbolId,
    activityTriggerText,
    isActivityRelation,
    readDiagramActivity,
    validDiagramActivity
} from './activity-model';
export {
    activityFlowAppearance,
    activityNamePosition,
    activityPinPort,
    activityPinPorts,
    activityRelationAppearance,
    createDiagramActivityFlow,
    createDiagramActivityNode,
    createDiagramActivityPage,
    createDiagramActivityRelation
} from './activity-factory';
export { createDiagramActivitySymbol, createDiagramActivitySymbols } from './activity-art';
export { diagramActivityWarnings, validateActivityProfiles, validateDiagramActivity } from './activity-validate';
export { createDiagramActivityModule } from './activity-module';
export { DiagramActivityEditor, activityPinSlots } from './activity-editor';

// BPMN XML interchange
export { diagramBpmnXmlId } from './bpmn-xml-common';
export { writeDiagramBpmnXml } from './bpmn-xml-write';
export { readDiagramBpmnXml } from './bpmn-xml-read';
export { DiagramBpmnXmlImportController } from './bpmn-xml-import';

// Notations: UML Class and ER
export { DIAGRAM_UML_LIMITS, createDiagramUmlNode, createDiagramUmlRelationship, formatDiagramUmlRow, readDiagramUml, umlCompartments, umlEnvelope, umlRelationshipAppearance } from './uml-model';
export { diagramUmlWarnings, validateDiagramUml } from './uml-validate';
export { createDiagramUmlModule } from './uml-module';
export { DiagramUmlEditor } from './uml-editor';
export { DIAGRAM_ER_CARDINALITIES, createDiagramErNode, createDiagramErRelationship, erCompartments, erEnvelope, erRelationshipAppearance, formatDiagramErField, readDiagramEr } from './er-model';
export { diagramErWarnings, validateDiagramEr } from './er-validate';
export { createDiagramErModule } from './er-module';
export { DiagramErEditor } from './er-editor';
