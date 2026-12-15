import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { OverviewDoc } from '@/doc/datagrid/overview-doc';
import { DgAiAiColumnsDoc } from '@/doc/datagrid/sections/ai/ai-columns-doc';
import { DgAiAskTheGridDoc } from '@/doc/datagrid/sections/ai/ask-the-grid-doc';
import { DgAiModelConnectionDoc } from '@/doc/datagrid/sections/ai/model-connection-doc';
import { DgAiOverviewDoc } from '@/doc/datagrid/sections/ai/overview-doc';
import { DgAiWhyHiddenDoc } from '@/doc/datagrid/sections/ai/why-hidden-doc';
import { DgClipboardCopyDoc } from '@/doc/datagrid/sections/clipboard/copy-doc';
import { DgClipboardFillHandleDoc } from '@/doc/datagrid/sections/clipboard/fill-handle-doc';
import { DgClipboardOverviewDoc } from '@/doc/datagrid/sections/clipboard/overview-doc';
import { DgClipboardPasteDoc } from '@/doc/datagrid/sections/clipboard/paste-doc';
import { DgColumnsApiPerformanceDoc } from '@/doc/datagrid/sections/columns/api-performance-doc';
import { DgColumnsColumnsAsDataDoc } from '@/doc/datagrid/sections/columns/columns-as-data-doc';
import { DgColumnsFormattingDoc } from '@/doc/datagrid/sections/columns/formatting-doc';
import { DgColumnsFrozenDoc } from '@/doc/datagrid/sections/columns/frozen-doc';
import { DgColumnsGroupMoveDoc } from '@/doc/datagrid/sections/columns/group-move-doc';
import { DgColumnsGroupsDoc } from '@/doc/datagrid/sections/columns/groups-doc';
import { DgColumnsHeaderDoc } from '@/doc/datagrid/sections/columns/header-doc';
import { DgColumnsMetadataDoc } from '@/doc/datagrid/sections/columns/metadata-doc';
import { DgColumnsOverviewDoc } from '@/doc/datagrid/sections/columns/overview-doc';
import { DgColumnsReorderDoc } from '@/doc/datagrid/sections/columns/reorder-doc';
import { DgColumnsResizeDoc } from '@/doc/datagrid/sections/columns/resize-doc';
import { DgColumnsSavingLayoutDoc } from '@/doc/datagrid/sections/columns/saving-layout-doc';
import { DgColumnsSizingDoc } from '@/doc/datagrid/sections/columns/sizing-doc';
import { DgColumnsToggleDoc } from '@/doc/datagrid/sections/columns/toggle-doc';
import { DgColumnsTreeDoc } from '@/doc/datagrid/sections/columns/tree-doc';
import { DgCustomizationCustomPartsDoc } from '@/doc/datagrid/sections/customization/custom-parts-doc';
import { DgCustomizationHeadlessDoc } from '@/doc/datagrid/sections/customization/headless-doc';
import { DgCustomizationOverviewDoc } from '@/doc/datagrid/sections/customization/overview-doc';
import { DgCustomizationPassThroughDoc } from '@/doc/datagrid/sections/customization/pass-through-doc';
import { DgCustomizationStylesDoc } from '@/doc/datagrid/sections/customization/styles-doc';
import { DgCustomizationUiPartsDoc } from '@/doc/datagrid/sections/customization/ui-parts-doc';
import { DgCustomizationUnstyledDoc } from '@/doc/datagrid/sections/customization/unstyled-doc';
import { DgDataBindingColumnarSourcesDoc } from '@/doc/datagrid/sections/data-binding/columnar-sources-doc';
import { DgDataBindingOverviewDoc } from '@/doc/datagrid/sections/data-binding/overview-doc';
import { DgDataBindingReadingRowsDoc } from '@/doc/datagrid/sections/data-binding/reading-rows-doc';
import { DgDataBindingUpdatingDataDoc } from '@/doc/datagrid/sections/data-binding/updating-data-doc';
import { DgEditingAccessibilityDoc } from '@/doc/datagrid/sections/editing/accessibility-doc';
import { DgEditingAddRemoveDoc } from '@/doc/datagrid/sections/editing/add-remove-doc';
import { DgEditingApplyDoc } from '@/doc/datagrid/sections/editing/apply-doc';
import { DgEditingCellDoc } from '@/doc/datagrid/sections/editing/cell-doc';
import { DgEditingChangesDoc } from '@/doc/datagrid/sections/editing/changes-doc';
import { DgEditingEditorComponentsDoc } from '@/doc/datagrid/sections/editing/editor-components-doc';
import { DgEditingEditorsDoc } from '@/doc/datagrid/sections/editing/editors-doc';
import { DgEditingFromCodeDoc } from '@/doc/datagrid/sections/editing/from-code-doc';
import { DgEditingLockedCellsDoc } from '@/doc/datagrid/sections/editing/locked-cells-doc';
import { DgEditingOptionsDoc } from '@/doc/datagrid/sections/editing/options-doc';
import { DgEditingOverviewDoc } from '@/doc/datagrid/sections/editing/overview-doc';
import { DgEditingPasteDoc } from '@/doc/datagrid/sections/editing/paste-doc';
import { DgEditingRowDoc } from '@/doc/datagrid/sections/editing/row-doc';
import { DgEditingUndoRedoDoc } from '@/doc/datagrid/sections/editing/undo-redo-doc';
import { DgEditingValidationDoc } from '@/doc/datagrid/sections/editing/validation-doc';
import { DgExamplesAgentTracesDoc } from '@/doc/datagrid/sections/examples/agent-traces-doc';
import { DgExamplesAirlineOpsDoc } from '@/doc/datagrid/sections/examples/airline-ops-doc';
import { DgExamplesBrandedInvoicesDoc } from '@/doc/datagrid/sections/examples/branded-invoices-doc';
import { DgExamplesBudgetWorkbookDoc } from '@/doc/datagrid/sections/examples/budget-workbook-doc';
import { DgExamplesCaseRecordsDoc } from '@/doc/datagrid/sections/examples/case-records-doc';
import { DgExamplesCrmAccountsDoc } from '@/doc/datagrid/sections/examples/crm-accounts-doc';
import { DgExamplesDataProfilerDoc } from '@/doc/datagrid/sections/examples/data-profiler-doc';
import { DgExamplesDemandForecastDoc } from '@/doc/datagrid/sections/examples/demand-forecast-doc';
import { DgExamplesDeploymentsDoc } from '@/doc/datagrid/sections/examples/deployments-doc';
import { DgExamplesEngineeringOrgDoc } from '@/doc/datagrid/sections/examples/engineering-org-doc';
import { DgExamplesErpOrdersDoc } from '@/doc/datagrid/sections/examples/erp-orders-doc';
import { DgExamplesFinanceBlotterDoc } from '@/doc/datagrid/sections/examples/finance-blotter-doc';
import { DgExamplesFleetTelematicsDoc } from '@/doc/datagrid/sections/examples/fleet-telematics-doc';
import { DgExamplesFleetTelemetryDoc } from '@/doc/datagrid/sections/examples/fleet-telemetry-doc';
import { DgExamplesIcuMonitorDoc } from '@/doc/datagrid/sections/examples/icu-monitor-doc';
import { DgExamplesInventoryDoc } from '@/doc/datagrid/sections/examples/inventory-doc';
import { DgExamplesLivePortfolioDoc } from '@/doc/datagrid/sections/examples/live-portfolio-doc';
import { DgExamplesLlmEvalsDoc } from '@/doc/datagrid/sections/examples/llm-evals-doc';
import { DgExamplesLogViewerDoc } from '@/doc/datagrid/sections/examples/log-viewer-doc';
import { DgExamplesMissionControlDoc } from '@/doc/datagrid/sections/examples/mission-control-doc';
import { DgExamplesNetworkOpsDoc } from '@/doc/datagrid/sections/examples/network-ops-doc';
import { DgExamplesOrderManagementDoc } from '@/doc/datagrid/sections/examples/order-management-doc';
import { DgExamplesParcelNetworkDoc } from '@/doc/datagrid/sections/examples/parcel-network-doc';
import { DgExamplesPaymentsDeskDoc } from '@/doc/datagrid/sections/examples/payments-desk-doc';
import { DgExamplesPortScheduleDoc } from '@/doc/datagrid/sections/examples/port-schedule-doc';
import { DgExamplesProductionLineDoc } from '@/doc/datagrid/sections/examples/production-line-doc';
import { DgExamplesProjectPlanDoc } from '@/doc/datagrid/sections/examples/project-plan-doc';
import { DgExamplesRiskCubeDoc } from '@/doc/datagrid/sections/examples/risk-cube-doc';
import { DgExamplesSalesAnalysisDoc } from '@/doc/datagrid/sections/examples/sales-analysis-doc';
import { DgExamplesSalesPipelineDoc } from '@/doc/datagrid/sections/examples/sales-pipeline-doc';
import { DgExamplesServerRollupsDoc } from '@/doc/datagrid/sections/examples/server-rollups-doc';
import { DgExamplesStudentRecordsDoc } from '@/doc/datagrid/sections/examples/student-records-doc';
import { DgExamplesTableEditorDoc } from '@/doc/datagrid/sections/examples/table-editor-doc';
import { DgExamplesTradingDeskDoc } from '@/doc/datagrid/sections/examples/trading-desk-doc';
import { DgExamplesTrainingJobsDoc } from '@/doc/datagrid/sections/examples/training-jobs-doc';
import { DgExportCsvDoc } from '@/doc/datagrid/sections/export/csv-doc';
import { DgExportExcelDoc } from '@/doc/datagrid/sections/export/excel-doc';
import { DgExportExportPartDoc } from '@/doc/datagrid/sections/export/export-part-doc';
import { DgExportHtmlPdfDoc } from '@/doc/datagrid/sections/export/html-pdf-doc';
import { DgExportImportDoc } from '@/doc/datagrid/sections/export/import-doc';
import { DgExportOptionsDoc } from '@/doc/datagrid/sections/export/options-doc';
import { DgExportOverviewDoc } from '@/doc/datagrid/sections/export/overview-doc';
import { DgExportPrintDoc } from '@/doc/datagrid/sections/export/print-doc';
import { DgFilteringAccessibilityDoc } from '@/doc/datagrid/sections/filtering/accessibility-doc';
import { DgFilteringColumnFilterDoc } from '@/doc/datagrid/sections/filtering/column-filter-doc';
import { DgFilteringEmptyDoc } from '@/doc/datagrid/sections/filtering/empty-doc';
import { DgFilteringFilterMenuDoc } from '@/doc/datagrid/sections/filtering/filter-menu-doc';
import { DgFilteringFilterRowDoc } from '@/doc/datagrid/sections/filtering/filter-row-doc';
import { DgFilteringFindReplaceDoc } from '@/doc/datagrid/sections/filtering/find-replace-doc';
import { DgFilteringGlobalFilterDoc } from '@/doc/datagrid/sections/filtering/global-filter-doc';
import { DgFilteringMatchModesDoc } from '@/doc/datagrid/sections/filtering/match-modes-doc';
import { DgFilteringModelDoc } from '@/doc/datagrid/sections/filtering/model-doc';
import { DgFilteringOverviewDoc } from '@/doc/datagrid/sections/filtering/overview-doc';
import { DgFilteringQueryDoc } from '@/doc/datagrid/sections/filtering/query-doc';
import { DgFilteringSetFilterDoc } from '@/doc/datagrid/sections/filtering/set-filter-doc';
import { DgFooterFooterRowsDoc } from '@/doc/datagrid/sections/footer/footer-rows-doc';
import { DgFooterGroupFooterDoc } from '@/doc/datagrid/sections/footer/group-footer-doc';
import { DgFooterOverviewDoc } from '@/doc/datagrid/sections/footer/overview-doc';
import { DgFrozenRowsBottomDoc } from '@/doc/datagrid/sections/frozen-rows/bottom-doc';
import { DgFrozenRowsOverviewDoc } from '@/doc/datagrid/sections/frozen-rows/overview-doc';
import { DgFrozenRowsWithFeaturesDoc } from '@/doc/datagrid/sections/frozen-rows/with-features-doc';
import { DgGettingStartedArchitectureDoc } from '@/doc/datagrid/sections/getting-started/architecture-doc';
import { DgGettingStartedBrowserSupportDoc } from '@/doc/datagrid/sections/getting-started/browser-support-doc';
import { DgGettingStartedDataGridUiDoc } from '@/doc/datagrid/sections/getting-started/data-grid-ui-doc';
import { DgGettingStartedFaqDoc } from '@/doc/datagrid/sections/getting-started/faq-doc';
import { DgGettingStartedFirstGridDoc } from '@/doc/datagrid/sections/getting-started/first-grid-doc';
import { DgGettingStartedLlmsDoc } from '@/doc/datagrid/sections/getting-started/llms-doc';
import { DgGettingStartedPartsAndDirectivesDoc } from '@/doc/datagrid/sections/getting-started/parts-and-directives-doc';
import { DgGettingStartedPhonesAndTouchDoc } from '@/doc/datagrid/sections/getting-started/phones-and-touch-doc';
import { DgGettingStartedServerSideRenderingDoc } from '@/doc/datagrid/sections/getting-started/server-side-rendering-doc';
import { DgGettingStartedSetupDoc } from '@/doc/datagrid/sections/getting-started/setup-doc';
import { DgGettingStartedTestingDoc } from '@/doc/datagrid/sections/getting-started/testing-doc';
import { DgGettingStartedTypedRowsDoc } from '@/doc/datagrid/sections/getting-started/typed-rows-doc';
import { DgGroupingAggregatesDoc } from '@/doc/datagrid/sections/grouping/aggregates-doc';
import { DgGroupingCustomRowsDoc } from '@/doc/datagrid/sections/grouping/custom-rows-doc';
import { DgGroupingExpandDoc } from '@/doc/datagrid/sections/grouping/expand-doc';
import { DgGroupingGroupFieldDoc } from '@/doc/datagrid/sections/grouping/group-field-doc';
import { DgGroupingGroupPanelDoc } from '@/doc/datagrid/sections/grouping/group-panel-doc';
import { DgGroupingNestedDoc } from '@/doc/datagrid/sections/grouping/nested-doc';
import { DgGroupingOverviewDoc } from '@/doc/datagrid/sections/grouping/overview-doc';
import { DgGroupingStickyDoc } from '@/doc/datagrid/sections/grouping/sticky-doc';
import { DgInternationalizationLocaleDoc } from '@/doc/datagrid/sections/internationalization/locale-doc';
import { DgInternationalizationLocaleTextDoc } from '@/doc/datagrid/sections/internationalization/locale-text-doc';
import { DgInternationalizationOverviewDoc } from '@/doc/datagrid/sections/internationalization/overview-doc';
import { DgInternationalizationRtlDoc } from '@/doc/datagrid/sections/internationalization/rtl-doc';
import { DgKeyboardFocusDoc } from '@/doc/datagrid/sections/keyboard/focus-doc';
import { DgKeyboardKeysDoc } from '@/doc/datagrid/sections/keyboard/keys-doc';
import { DgKeyboardOverviewDoc } from '@/doc/datagrid/sections/keyboard/overview-doc';
import { DgKeyboardStructuresDoc } from '@/doc/datagrid/sections/keyboard/structures-doc';
import { DgLargeDataArrowDoc } from '@/doc/datagrid/sections/large-data/arrow-doc';
import { DgLargeDataFindingRowsDoc } from '@/doc/datagrid/sections/large-data/finding-rows-doc';
import { DgLargeDataMeasurementsDoc } from '@/doc/datagrid/sections/large-data/measurements-doc';
import { DgLargeDataOverviewDoc } from '@/doc/datagrid/sections/large-data/overview-doc';
import { DgLargeDataWorkerDoc } from '@/doc/datagrid/sections/large-data/worker-doc';
import { DgLiveDataEverythingDoc } from '@/doc/datagrid/sections/live-data/everything-doc';
import { DgLiveDataFlashDoc } from '@/doc/datagrid/sections/live-data/flash-doc';
import { DgLiveDataMovingRowsDoc } from '@/doc/datagrid/sections/live-data/moving-rows-doc';
import { DgLiveDataOverviewDoc } from '@/doc/datagrid/sections/live-data/overview-doc';
import { DgLiveDataStreamsDoc } from '@/doc/datagrid/sections/live-data/streams-doc';
import { DgLiveDataTransactionsDoc } from '@/doc/datagrid/sections/live-data/transactions-doc';
import { DgMoreChartsDoc } from '@/doc/datagrid/sections/more/charts-doc';
import { DgMoreInfiniteDoc } from '@/doc/datagrid/sections/more/infinite-doc';
import { DgMoreMotionDoc } from '@/doc/datagrid/sections/more/motion-doc';
import { DgMoreStatePersistenceDoc } from '@/doc/datagrid/sections/more/state-persistence-doc';
import { DgMoreStatusBarDoc } from '@/doc/datagrid/sections/more/status-bar-doc';
import { DgPaginationOverviewDoc } from '@/doc/datagrid/sections/pagination/overview-doc';
import { DgPaginationPaginatorDoc } from '@/doc/datagrid/sections/pagination/paginator-doc';
import { DgPaginationRowIndicesDoc } from '@/doc/datagrid/sections/pagination/row-indices-doc';
import { DgPaginationServerDoc } from '@/doc/datagrid/sections/pagination/server-doc';
import { DgPaginationWithFeaturesDoc } from '@/doc/datagrid/sections/pagination/with-features-doc';
import { DgPivotExportLimitsDoc } from '@/doc/datagrid/sections/pivot/export-limits-doc';
import { DgPivotFieldsDoc } from '@/doc/datagrid/sections/pivot/fields-doc';
import { DgPivotOptionsDoc } from '@/doc/datagrid/sections/pivot/options-doc';
import { DgPivotOverviewDoc } from '@/doc/datagrid/sections/pivot/overview-doc';
import { DgPivotPanelDoc } from '@/doc/datagrid/sections/pivot/panel-doc';
import { DgPivotSortFilterDoc } from '@/doc/datagrid/sections/pivot/sort-filter-doc';
import { DgPivotTextsDoc } from '@/doc/datagrid/sections/pivot/texts-doc';
import { DgPivotTotalsDoc } from '@/doc/datagrid/sections/pivot/totals-doc';
import { DgReferenceAccessibilityAnnouncementsDoc } from '@/doc/datagrid/sections/reference/accessibility-announcements-doc';
import { DgReferenceAccessibilityDoc } from '@/doc/datagrid/sections/reference/accessibility-doc';
import { DgReferenceAccessibilityKeyboardDoc } from '@/doc/datagrid/sections/reference/accessibility-keyboard-doc';
import { DgReferenceAccessibilitySupportDoc } from '@/doc/datagrid/sections/reference/accessibility-support-doc';
import { DgReferenceAiDoc } from '@/doc/datagrid/sections/reference/ai-doc';
import { DgReferenceClipboardDoc } from '@/doc/datagrid/sections/reference/clipboard-doc';
import { DgReferenceColumnsDoc } from '@/doc/datagrid/sections/reference/columns-doc';
import { DgReferenceCustomizationDoc } from '@/doc/datagrid/sections/reference/customization-doc';
import { DgReferenceDataAttributesDoc } from '@/doc/datagrid/sections/reference/data-attributes-doc';
import { DgReferenceDataDoc } from '@/doc/datagrid/sections/reference/data-doc';
import { DgReferenceEventsDoc } from '@/doc/datagrid/sections/reference/events-doc';
import { DgReferenceExportDoc } from '@/doc/datagrid/sections/reference/export-doc';
import { DgReferenceFilteringDoc } from '@/doc/datagrid/sections/reference/filtering-doc';
import { DgReferenceImportsDoc } from '@/doc/datagrid/sections/reference/imports-doc';
import { DgReferenceLicensingDoc } from '@/doc/datagrid/sections/reference/licensing-doc';
import { DgReferencePerformanceDoc } from '@/doc/datagrid/sections/reference/performance-doc';
import { DgReferencePluginsDoc } from '@/doc/datagrid/sections/reference/plugins-doc';
import { DgReferenceRowsDoc } from '@/doc/datagrid/sections/reference/rows-doc';
import { DgReferenceSecurityDoc } from '@/doc/datagrid/sections/reference/security-doc';
import { DgReferenceSelectionDoc } from '@/doc/datagrid/sections/reference/selection-doc';
import { DgReferenceSlotsContextsDoc } from '@/doc/datagrid/sections/reference/slots-contexts-doc';
import { DgReferenceThemingDoc } from '@/doc/datagrid/sections/reference/theming-doc';
import { DgReferenceTreeShakingDoc } from '@/doc/datagrid/sections/reference/tree-shaking-doc';
import { DgReferenceTroubleshootingDoc } from '@/doc/datagrid/sections/reference/troubleshooting-doc';
import { DgReferenceVersioningDoc } from '@/doc/datagrid/sections/reference/versioning-doc';
import { DgReferenceWritingAHostDoc } from '@/doc/datagrid/sections/reference/writing-a-host-doc';
import { DgRowDetailHeightKeysDoc } from '@/doc/datagrid/sections/row-detail/height-keys-doc';
import { DgRowDetailMasterDetailDoc } from '@/doc/datagrid/sections/row-detail/master-detail-doc';
import { DgRowDetailOverviewDoc } from '@/doc/datagrid/sections/row-detail/overview-doc';
import { DgRowReorderBetweenGridsDoc } from '@/doc/datagrid/sections/row-reorder/between-grids-doc';
import { DgRowReorderKeyboardDoc } from '@/doc/datagrid/sections/row-reorder/keyboard-doc';
import { DgRowReorderOptionsDoc } from '@/doc/datagrid/sections/row-reorder/options-doc';
import { DgRowReorderOverviewDoc } from '@/doc/datagrid/sections/row-reorder/overview-doc';
import { DgRowReorderTreesDoc } from '@/doc/datagrid/sections/row-reorder/trees-doc';
import { DgRowsContextMenuDoc } from '@/doc/datagrid/sections/rows/context-menu-doc';
import { DgRowsEventsDoc } from '@/doc/datagrid/sections/rows/events-doc';
import { DgRowsNamesDoc } from '@/doc/datagrid/sections/rows/names-doc';
import { DgRowsNotesDoc } from '@/doc/datagrid/sections/rows/notes-doc';
import { DgRowsOverviewDoc } from '@/doc/datagrid/sections/rows/overview-doc';
import { DgRowsRowNumbersDoc } from '@/doc/datagrid/sections/rows/row-numbers-doc';
import { DgRowsStylingDoc } from '@/doc/datagrid/sections/rows/styling-doc';
import { DgSelectionAccessibilityDoc } from '@/doc/datagrid/sections/selection/accessibility-doc';
import { DgSelectionCellsDoc } from '@/doc/datagrid/sections/selection/cells-doc';
import { DgSelectionCheckboxDoc } from '@/doc/datagrid/sections/selection/checkbox-doc';
import { DgSelectionColumnsDoc } from '@/doc/datagrid/sections/selection/columns-doc';
import { DgSelectionLockedDoc } from '@/doc/datagrid/sections/selection/locked-doc';
import { DgSelectionMultipleDoc } from '@/doc/datagrid/sections/selection/multiple-doc';
import { DgSelectionOverviewDoc } from '@/doc/datagrid/sections/selection/overview-doc';
import { DgSelectionSingleDoc } from '@/doc/datagrid/sections/selection/single-doc';
import { DgSelectionValueDoc } from '@/doc/datagrid/sections/selection/value-doc';
import { DgSelectionWithFeaturesDoc } from '@/doc/datagrid/sections/selection/with-features-doc';
import { DgServerSideCachingDoc } from '@/doc/datagrid/sections/server-side/caching-doc';
import { DgServerSideGroupingDoc } from '@/doc/datagrid/sections/server-side/grouping-doc';
import { DgServerSideLimitsDoc } from '@/doc/datagrid/sections/server-side/limits-doc';
import { DgServerSideLoadingDoc } from '@/doc/datagrid/sections/server-side/loading-doc';
import { DgServerSideOdataDoc } from '@/doc/datagrid/sections/server-side/odata-doc';
import { DgServerSideOverviewDoc } from '@/doc/datagrid/sections/server-side/overview-doc';
import { DgServerSidePivotDoc } from '@/doc/datagrid/sections/server-side/pivot-doc';
import { DgServerSideTransactionsDoc } from '@/doc/datagrid/sections/server-side/transactions-doc';
import { DgServerSideTreeDoc } from '@/doc/datagrid/sections/server-side/tree-doc';
import { DgServerSideWithFeaturesDoc } from '@/doc/datagrid/sections/server-side/with-features-doc';
import { DgSortingAccessibilityDoc } from '@/doc/datagrid/sections/sorting/accessibility-doc';
import { DgSortingComparatorDoc } from '@/doc/datagrid/sections/sorting/comparator-doc';
import { DgSortingControlledDoc } from '@/doc/datagrid/sections/sorting/controlled-doc';
import { DgSortingIndicatorsDoc } from '@/doc/datagrid/sections/sorting/indicators-doc';
import { DgSortingLargeDataDoc } from '@/doc/datagrid/sections/sorting/large-data-doc';
import { DgSortingMultipleDoc } from '@/doc/datagrid/sections/sorting/multiple-doc';
import { DgSortingNullOrderDoc } from '@/doc/datagrid/sections/sorting/null-order-doc';
import { DgSortingOverviewDoc } from '@/doc/datagrid/sections/sorting/overview-doc';
import { DgSortingRemovableDoc } from '@/doc/datagrid/sections/sorting/removable-doc';
import { DgSortingWithFeaturesDoc } from '@/doc/datagrid/sections/sorting/with-features-doc';
import { DgSpansBodyDoc } from '@/doc/datagrid/sections/spans/body-doc';
import { DgSpansFooterDoc } from '@/doc/datagrid/sections/spans/footer-doc';
import { DgSpansHeaderDoc } from '@/doc/datagrid/sections/spans/header-doc';
import { DgSpansOverviewDoc } from '@/doc/datagrid/sections/spans/overview-doc';
import { DgSpansRowspanDoc } from '@/doc/datagrid/sections/spans/rowspan-doc';
import { DgToolbarColumnMenuDoc } from '@/doc/datagrid/sections/toolbar/column-menu-doc';
import { DgToolbarColumnToggleDoc } from '@/doc/datagrid/sections/toolbar/column-toggle-doc';
import { DgToolbarCommandsDoc } from '@/doc/datagrid/sections/toolbar/commands-doc';
import { DgToolbarOverviewDoc } from '@/doc/datagrid/sections/toolbar/overview-doc';
import { DgToolbarToolPanelDoc } from '@/doc/datagrid/sections/toolbar/tool-panel-doc';
import { DgToolbarToolbarDoc } from '@/doc/datagrid/sections/toolbar/toolbar-doc';
import { DgTreeLazyDoc } from '@/doc/datagrid/sections/tree/lazy-doc';
import { DgTreeNestedChildrenDoc } from '@/doc/datagrid/sections/tree/nested-children-doc';
import { DgTreeOverviewDoc } from '@/doc/datagrid/sections/tree/overview-doc';
import { DgTreeSelectionDoc } from '@/doc/datagrid/sections/tree/selection-doc';
import { DgTreeSortFilterDoc } from '@/doc/datagrid/sections/tree/sort-filter-doc';
import { DgTreeWithFeaturesDoc } from '@/doc/datagrid/sections/tree/with-features-doc';
import { DgVirtualizationManyColumnsDoc } from '@/doc/datagrid/sections/virtualization/many-columns-doc';
import { DgVirtualizationManyRowsDoc } from '@/doc/datagrid/sections/virtualization/many-rows-doc';
import { DgVirtualizationOverviewDoc } from '@/doc/datagrid/sections/virtualization/overview-doc';
import { DgVirtualizationTestingDoc } from '@/doc/datagrid/sections/virtualization/testing-doc';
import { DgVirtualizationVariableHeightDoc } from '@/doc/datagrid/sections/virtualization/variable-height-doc';

@Component({
    template: `<app-doc
        docTitle="Angular DataGrid Component - Optimus UI"
        header="DataGrid"
        description="Data grid with sorting, filtering, selection, editing, grouping, pivot, virtualization and server-side data."
        [docs]="docs"
        [apiDocs]="['DataGrid']"
        themeDocs="datagrid"
        [lazySections]="true"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class DataGridDemo {
    docs = [
        {
            id: 'getting-started',
            label: 'Getting Started',
            children: [
                { id: 'getting-started-overview', label: 'Overview', component: OverviewDoc },
                { id: 'getting-started-setup', label: 'Setup', component: DgGettingStartedSetupDoc },
                { id: 'getting-started-data-grid-ui', label: 'Ready-made Grid', component: DgGettingStartedDataGridUiDoc },
                { id: 'getting-started-first-grid', label: 'Quick Start', component: DgGettingStartedFirstGridDoc },
                { id: 'getting-started-architecture', label: 'Architecture', component: DgGettingStartedArchitectureDoc },
                { id: 'getting-started-llms', label: 'LLMs', component: DgGettingStartedLlmsDoc },
                { id: 'getting-started-parts-and-directives', label: 'Composition', component: DgGettingStartedPartsAndDirectivesDoc },
                { id: 'getting-started-typed-rows', label: 'Typed Rows', component: DgGettingStartedTypedRowsDoc },
                { id: 'getting-started-testing', label: 'Testing', component: DgGettingStartedTestingDoc },
                { id: 'getting-started-browser-support', label: 'Browser Support', component: DgGettingStartedBrowserSupportDoc },
                { id: 'getting-started-server-side-rendering', label: 'SSR and Lifecycle', component: DgGettingStartedServerSideRenderingDoc },
                { id: 'getting-started-faq', label: 'FAQ', component: DgGettingStartedFaqDoc },
                { id: 'getting-started-phones-and-touch', label: 'Responsive Behavior', component: DgGettingStartedPhonesAndTouchDoc }
            ]
        },
        {
            id: 'columns',
            label: 'Columns',
            children: [
                { id: 'columns-overview', label: 'Columns', component: DgColumnsOverviewDoc },
                { id: 'columns-api-performance', label: 'API and Performance', component: DgColumnsApiPerformanceDoc },
                { id: 'columns-columns-as-data', label: 'Columns as Data', component: DgColumnsColumnsAsDataDoc },
                { id: 'columns-formatting', label: 'Formatting', component: DgColumnsFormattingDoc },
                { id: 'columns-frozen', label: 'Frozen Columns', component: DgColumnsFrozenDoc },
                { id: 'columns-group-move', label: 'Move and Resize Groups', component: DgColumnsGroupMoveDoc },
                { id: 'columns-groups', label: 'Column Groups', component: DgColumnsGroupsDoc },
                { id: 'columns-header', label: 'Header Options', component: DgColumnsHeaderDoc },
                { id: 'columns-metadata', label: 'Columns from Metadata', component: DgColumnsMetadataDoc },
                { id: 'columns-reorder', label: 'Reorder', component: DgColumnsReorderDoc },
                { id: 'columns-resize', label: 'Resize', component: DgColumnsResizeDoc },
                { id: 'columns-saving-layout', label: 'Column Layout', component: DgColumnsSavingLayoutDoc },
                { id: 'columns-sizing', label: 'Sizing', component: DgColumnsSizingDoc },
                { id: 'columns-toggle', label: 'Show and Hide', component: DgColumnsToggleDoc },
                { id: 'columns-tree', label: 'Column Tree', component: DgColumnsTreeDoc }
            ]
        },
        {
            id: 'sorting',
            label: 'Sorting',
            children: [
                { id: 'sorting-overview', label: 'Sorting', component: DgSortingOverviewDoc },
                { id: 'sorting-accessibility', label: 'Sort Accessibility', component: DgSortingAccessibilityDoc },
                { id: 'sorting-comparator', label: 'Custom Comparator', component: DgSortingComparatorDoc },
                { id: 'sorting-controlled', label: 'Controlled Sort', component: DgSortingControlledDoc },
                { id: 'sorting-indicators', label: 'Custom Indicators', component: DgSortingIndicatorsDoc },
                { id: 'sorting-large-data', label: 'Sorting Large Data', component: DgSortingLargeDataDoc },
                { id: 'sorting-multiple', label: 'Multiple Columns', component: DgSortingMultipleDoc },
                { id: 'sorting-null-order', label: 'Empty Values and Locale', component: DgSortingNullOrderDoc },
                { id: 'sorting-removable', label: 'Removable Sort', component: DgSortingRemovableDoc },
                { id: 'sorting-with-features', label: 'Sorting with Other Features', component: DgSortingWithFeaturesDoc }
            ]
        },
        {
            id: 'filtering',
            label: 'Filtering',
            children: [
                { id: 'filtering-overview', label: 'Filtering', component: DgFilteringOverviewDoc },
                { id: 'filtering-accessibility', label: 'Filter Accessibility', component: DgFilteringAccessibilityDoc },
                { id: 'filtering-column-filter', label: 'Custom Column Filter', component: DgFilteringColumnFilterDoc },
                { id: 'filtering-empty', label: 'Empty State', component: DgFilteringEmptyDoc },
                { id: 'filtering-filter-menu', label: 'Filter Menu', component: DgFilteringFilterMenuDoc },
                { id: 'filtering-filter-row', label: 'Filter Row', component: DgFilteringFilterRowDoc },
                { id: 'filtering-find-replace', label: 'Find and Replace', component: DgFilteringFindReplaceDoc },
                { id: 'filtering-global-filter', label: 'Global Filter', component: DgFilteringGlobalFilterDoc },
                { id: 'filtering-match-modes', label: 'Match Modes', component: DgFilteringMatchModesDoc },
                { id: 'filtering-model', label: 'Filters as a Model', component: DgFilteringModelDoc },
                { id: 'filtering-query', label: 'Filter Query', component: DgFilteringQueryDoc },
                { id: 'filtering-set-filter', label: 'Set Filter', component: DgFilteringSetFilterDoc }
            ]
        },
        {
            id: 'selection',
            label: 'Selection',
            children: [
                { id: 'selection-overview', label: 'Selection', component: DgSelectionOverviewDoc },
                { id: 'selection-accessibility', label: 'Selection Accessibility', component: DgSelectionAccessibilityDoc },
                { id: 'selection-cells', label: 'Cells and Ranges', component: DgSelectionCellsDoc },
                { id: 'selection-checkbox', label: 'Checkbox Selection', component: DgSelectionCheckboxDoc },
                { id: 'selection-columns', label: 'Column Selection', component: DgSelectionColumnsDoc },
                { id: 'selection-locked', label: 'Locked Rows', component: DgSelectionLockedDoc },
                { id: 'selection-multiple', label: 'Multiple Selection', component: DgSelectionMultipleDoc },
                { id: 'selection-single', label: 'Single Selection', component: DgSelectionSingleDoc },
                { id: 'selection-value', label: 'Selection Value', component: DgSelectionValueDoc },
                { id: 'selection-with-features', label: 'Selection with Other Features', component: DgSelectionWithFeaturesDoc }
            ]
        },
        {
            id: 'editing',
            label: 'Editing',
            children: [
                { id: 'editing-overview', label: 'Editing', component: DgEditingOverviewDoc },
                { id: 'editing-accessibility', label: 'Editing Accessibility', component: DgEditingAccessibilityDoc },
                { id: 'editing-add-remove', label: 'Add and Remove Rows', component: DgEditingAddRemoveDoc },
                { id: 'editing-apply', label: 'Applying Changes', component: DgEditingApplyDoc },
                { id: 'editing-cell', label: 'Cell Edit', component: DgEditingCellDoc },
                { id: 'editing-changes', label: 'Unsaved Changes', component: DgEditingChangesDoc },
                { id: 'editing-editor-components', label: 'Editor Components', component: DgEditingEditorComponentsDoc },
                { id: 'editing-editors', label: 'Custom Editors', component: DgEditingEditorsDoc },
                { id: 'editing-from-code', label: 'Editing from Code', component: DgEditingFromCodeDoc },
                { id: 'editing-locked-cells', label: 'Read-only Cells', component: DgEditingLockedCellsDoc },
                { id: 'editing-options', label: 'Options and Events', component: DgEditingOptionsDoc },
                { id: 'editing-paste', label: 'Pasting into Cells', component: DgEditingPasteDoc },
                { id: 'editing-row', label: 'Row Edit', component: DgEditingRowDoc },
                { id: 'editing-undo-redo', label: 'Undo and Redo', component: DgEditingUndoRedoDoc },
                { id: 'editing-validation', label: 'Validation', component: DgEditingValidationDoc }
            ]
        },
        {
            id: 'clipboard',
            label: 'Clipboard',
            children: [
                { id: 'clipboard-overview', label: 'Clipboard', component: DgClipboardOverviewDoc },
                { id: 'clipboard-copy', label: 'Copy', component: DgClipboardCopyDoc },
                { id: 'clipboard-fill-handle', label: 'Fill Handle', component: DgClipboardFillHandleDoc },
                { id: 'clipboard-paste', label: 'Paste', component: DgClipboardPasteDoc }
            ]
        },
        {
            id: 'export',
            label: 'Export',
            children: [
                { id: 'export-overview', label: 'Export', component: DgExportOverviewDoc },
                { id: 'export-csv', label: 'CSV Export', component: DgExportCsvDoc },
                { id: 'export-excel', label: 'Excel Export', component: DgExportExcelDoc },
                { id: 'export-export-part', label: 'The Export Button', component: DgExportExportPartDoc },
                { id: 'export-html-pdf', label: 'HTML and PDF Export', component: DgExportHtmlPdfDoc },
                { id: 'export-import', label: 'Excel Import', component: DgExportImportDoc },
                { id: 'export-options', label: 'Scope and Columns', component: DgExportOptionsDoc },
                { id: 'export-print', label: 'Print', component: DgExportPrintDoc }
            ]
        },
        {
            id: 'pagination',
            label: 'Pagination',
            children: [
                { id: 'pagination-overview', label: 'Pagination', component: DgPaginationOverviewDoc },
                { id: 'pagination-paginator', label: 'Paginator', component: DgPaginationPaginatorDoc },
                { id: 'pagination-row-indices', label: 'Row Indices', component: DgPaginationRowIndicesDoc },
                { id: 'pagination-server', label: 'Server Pages', component: DgPaginationServerDoc },
                { id: 'pagination-with-features', label: 'Pages and Other Features', component: DgPaginationWithFeaturesDoc }
            ]
        },
        {
            id: 'rows',
            label: 'Rows',
            children: [
                { id: 'rows-overview', label: 'Rows', component: DgRowsOverviewDoc },
                { id: 'rows-context-menu', label: 'Context Menu', component: DgRowsContextMenuDoc },
                { id: 'rows-events', label: 'Row Events', component: DgRowsEventsDoc },
                { id: 'rows-names', label: 'Accessible Names', component: DgRowsNamesDoc },
                { id: 'rows-notes', label: 'Cell Notes', component: DgRowsNotesDoc },
                { id: 'rows-row-numbers', label: 'Row Numbers', component: DgRowsRowNumbersDoc },
                { id: 'rows-styling', label: 'Gridlines and Stripes', component: DgRowsStylingDoc }
            ]
        },
        {
            id: 'frozen-rows',
            label: 'Frozen Rows',
            children: [
                { id: 'frozen-rows-overview', label: 'Frozen Rows', component: DgFrozenRowsOverviewDoc },
                { id: 'frozen-rows-bottom', label: 'Rows at the Bottom', component: DgFrozenRowsBottomDoc },
                { id: 'frozen-rows-with-features', label: 'Frozen Rows with Other Features', component: DgFrozenRowsWithFeaturesDoc }
            ]
        },
        {
            id: 'footer',
            label: 'Footer',
            children: [
                { id: 'footer-overview', label: 'Footer', component: DgFooterOverviewDoc },
                { id: 'footer-footer-rows', label: 'Footer Rows', component: DgFooterFooterRowsDoc },
                { id: 'footer-group-footer', label: 'Group Footers', component: DgFooterGroupFooterDoc }
            ]
        },
        {
            id: 'row-grouping',
            label: 'Row Grouping',
            children: [
                { id: 'row-grouping-overview', label: 'Row Grouping', component: DgGroupingOverviewDoc },
                { id: 'row-grouping-aggregates', label: 'Aggregates', component: DgGroupingAggregatesDoc },
                { id: 'row-grouping-custom-rows', label: 'Custom Group Rows', component: DgGroupingCustomRowsDoc },
                { id: 'row-grouping-expand', label: 'Expand and Collapse', component: DgGroupingExpandDoc },
                { id: 'row-grouping-group-field', label: 'Grouping without Group Rows', component: DgGroupingGroupFieldDoc },
                { id: 'row-grouping-group-panel', label: 'Group Panel', component: DgGroupingGroupPanelDoc },
                { id: 'row-grouping-nested', label: 'Nested Groups', component: DgGroupingNestedDoc },
                { id: 'row-grouping-sticky', label: 'Sticky Group Rows', component: DgGroupingStickyDoc }
            ]
        },
        {
            id: 'tree',
            label: 'Tree',
            children: [
                { id: 'tree-overview', label: 'Tree', component: DgTreeOverviewDoc },
                { id: 'tree-lazy', label: 'Lazy Loading', component: DgTreeLazyDoc },
                { id: 'tree-nested-children', label: 'Nested Children', component: DgTreeNestedChildrenDoc },
                { id: 'tree-selection', label: 'Pagination and Selection', component: DgTreeSelectionDoc },
                { id: 'tree-sort-filter', label: 'Sort and Filter', component: DgTreeSortFilterDoc },
                { id: 'tree-with-features', label: 'Tree with Other Features', component: DgTreeWithFeaturesDoc }
            ]
        },
        {
            id: 'pivot',
            label: 'Pivot',
            children: [
                { id: 'pivot-overview', label: 'Pivot', component: DgPivotOverviewDoc },
                { id: 'pivot-export-limits', label: 'Pivot Export and Limits', component: DgPivotExportLimitsDoc },
                { id: 'pivot-fields', label: 'Pivot Rows, Columns and Values', component: DgPivotFieldsDoc },
                { id: 'pivot-options', label: 'Pivot Options and API', component: DgPivotOptionsDoc },
                { id: 'pivot-panel', label: 'Pivot Panel and Header', component: DgPivotPanelDoc },
                { id: 'pivot-sort-filter', label: 'Sorting and Filtering a Pivot', component: DgPivotSortFilterDoc },
                { id: 'pivot-texts', label: 'Pivot Texts and Direction', component: DgPivotTextsDoc },
                { id: 'pivot-totals', label: 'Pivot Totals and Subtotals', component: DgPivotTotalsDoc }
            ]
        },
        {
            id: 'row-expansion',
            label: 'Row Expansion',
            children: [
                { id: 'row-expansion-overview', label: 'Row Expansion', component: DgRowDetailOverviewDoc },
                { id: 'row-expansion-height-keys', label: 'Height and Keys', component: DgRowDetailHeightKeysDoc },
                { id: 'row-expansion-master-detail', label: 'Master and Detail', component: DgRowDetailMasterDetailDoc }
            ]
        },
        {
            id: 'row-reordering',
            label: 'Row Reordering',
            children: [
                { id: 'row-reordering-overview', label: 'Row Reordering', component: DgRowReorderOverviewDoc },
                { id: 'row-reordering-between-grids', label: 'Between Grids', component: DgRowReorderBetweenGridsDoc },
                { id: 'row-reordering-keyboard', label: 'Keyboard and Buttons', component: DgRowReorderKeyboardDoc },
                { id: 'row-reordering-options', label: 'Options', component: DgRowReorderOptionsDoc },
                { id: 'row-reordering-trees', label: 'Trees', component: DgRowReorderTreesDoc }
            ]
        },
        {
            id: 'keyboard',
            label: 'Keyboard',
            children: [
                { id: 'keyboard-overview', label: 'Keyboard', component: DgKeyboardOverviewDoc },
                { id: 'keyboard-focus', label: 'Focus', component: DgKeyboardFocusDoc },
                { id: 'keyboard-keys', label: 'Keys', component: DgKeyboardKeysDoc },
                { id: 'keyboard-structures', label: 'Groups, Trees and RTL', component: DgKeyboardStructuresDoc }
            ]
        },
        {
            id: 'virtualization',
            label: 'Virtualization',
            children: [
                { id: 'virtualization-overview', label: 'Scrolling and Virtualization', component: DgVirtualizationOverviewDoc },
                { id: 'virtualization-many-columns', label: 'Scrolling Thousands of Columns', component: DgVirtualizationManyColumnsDoc },
                { id: 'virtualization-many-rows', label: 'Million Rows', component: DgVirtualizationManyRowsDoc },
                { id: 'virtualization-testing', label: 'Virtual Rows in Tests', component: DgVirtualizationTestingDoc },
                { id: 'virtualization-variable-height', label: 'Variable Row Height', component: DgVirtualizationVariableHeightDoc }
            ]
        },
        {
            id: 'data-binding',
            label: 'Data Binding',
            children: [
                { id: 'data-binding-overview', label: 'Data Binding', component: DgDataBindingOverviewDoc },
                { id: 'data-binding-columnar-sources', label: 'Columnar Sources', component: DgDataBindingColumnarSourcesDoc },
                { id: 'data-binding-reading-rows', label: 'Reading Rows', component: DgDataBindingReadingRowsDoc },
                { id: 'data-binding-updating-data', label: 'Updating Data', component: DgDataBindingUpdatingDataDoc }
            ]
        },
        {
            id: 'customization',
            label: 'Customization',
            children: [
                { id: 'customization-overview', label: 'Customization', component: DgCustomizationOverviewDoc },
                { id: 'customization-custom-parts', label: 'Custom Parts', component: DgCustomizationCustomPartsDoc },
                { id: 'customization-headless', label: 'Headless Parts', component: DgCustomizationHeadlessDoc },
                { id: 'customization-pass-through', label: 'Pass Through', component: DgCustomizationPassThroughDoc },
                { id: 'customization-styles', label: 'Custom Styles', component: DgCustomizationStylesDoc },
                { id: 'customization-ui-parts', label: 'UI Parts', component: DgCustomizationUiPartsDoc },
                { id: 'customization-unstyled', label: 'Unstyled', component: DgCustomizationUnstyledDoc }
            ]
        },
        {
            id: 'internationalization',
            label: 'Internationalization',
            children: [
                { id: 'internationalization-overview', label: 'Internationalization', component: DgInternationalizationOverviewDoc },
                { id: 'internationalization-locale', label: 'Locale', component: DgInternationalizationLocaleDoc },
                { id: 'internationalization-locale-text', label: 'Texts and Translations', component: DgInternationalizationLocaleTextDoc },
                { id: 'internationalization-rtl', label: 'Right to Left', component: DgInternationalizationRtlDoc }
            ]
        },
        {
            id: 'toolbar',
            label: 'Toolbar',
            children: [
                { id: 'toolbar-overview', label: 'Toolbar and Menus', component: DgToolbarOverviewDoc },
                { id: 'toolbar-column-menu', label: 'Column Menu', component: DgToolbarColumnMenuDoc },
                { id: 'toolbar-column-toggle', label: 'Column Toggle', component: DgToolbarColumnToggleDoc },
                { id: 'toolbar-commands', label: 'Commands', component: DgToolbarCommandsDoc },
                { id: 'toolbar-section', label: 'Toolbar', component: DgToolbarToolbarDoc },
                { id: 'toolbar-tool-panel', label: 'Tool Panel', component: DgToolbarToolPanelDoc }
            ]
        },
        {
            id: 'spans',
            label: 'Spans',
            children: [
                { id: 'spans-overview', label: 'Spans', component: DgSpansOverviewDoc },
                { id: 'spans-body', label: 'Body Cells', component: DgSpansBodyDoc },
                { id: 'spans-footer', label: 'Footer Cells', component: DgSpansFooterDoc },
                { id: 'spans-header', label: 'Header Cells', component: DgSpansHeaderDoc },
                { id: 'spans-rowspan', label: 'Rowspan by Value', component: DgSpansRowspanDoc }
            ]
        },
        {
            id: 'more-features',
            label: 'More Features',
            children: [
                { id: 'more-features-charts', label: 'Charts in Cells', component: DgMoreChartsDoc },
                { id: 'more-features-infinite', label: 'Infinite Scroll', component: DgMoreInfiniteDoc },
                { id: 'more-features-motion', label: 'Motion', component: DgMoreMotionDoc },
                { id: 'more-features-state-persistence', label: 'State Persistence', component: DgMoreStatePersistenceDoc },
                { id: 'more-features-status-bar', label: 'Status Bar', component: DgMoreStatusBarDoc }
            ]
        },
        {
            id: 'reference',
            label: 'Reference',
            children: [
                { id: 'reference-plugins', label: 'Plugins', component: DgReferencePluginsDoc },
                { id: 'reference-ai', label: 'AI Behavior', component: DgReferenceAiDoc },
                { id: 'reference-clipboard', label: 'Clipboard Behavior', component: DgReferenceClipboardDoc },
                { id: 'reference-columns', label: 'Columns Behavior', component: DgReferenceColumnsDoc },
                { id: 'reference-customization', label: 'Customization Behavior', component: DgReferenceCustomizationDoc },
                { id: 'reference-data', label: 'Data Behavior', component: DgReferenceDataDoc },
                { id: 'reference-export', label: 'Export Behavior', component: DgReferenceExportDoc },
                { id: 'reference-filtering', label: 'Filtering Behavior', component: DgReferenceFilteringDoc },
                { id: 'reference-imports', label: 'Imports', component: DgReferenceImportsDoc },
                { id: 'reference-licensing', label: 'Licensing', component: DgReferenceLicensingDoc },
                { id: 'reference-rows', label: 'Footer and Frozen Rows Behavior', component: DgReferenceRowsDoc },
                { id: 'reference-security', label: 'Security', component: DgReferenceSecurityDoc },
                { id: 'reference-selection', label: 'Selection Behavior', component: DgReferenceSelectionDoc },
                { id: 'reference-troubleshooting', label: 'Troubleshooting', component: DgReferenceTroubleshootingDoc },
                { id: 'reference-versioning', label: 'Versioning', component: DgReferenceVersioningDoc },
                { id: 'reference-accessibility', label: 'Accessibility', component: DgReferenceAccessibilityDoc },
                { id: 'reference-data-attributes', label: 'Data Attributes', component: DgReferenceDataAttributesDoc },
                { id: 'reference-events', label: 'Events', component: DgReferenceEventsDoc },
                { id: 'reference-performance', label: 'Performance', component: DgReferencePerformanceDoc },
                { id: 'reference-slots-contexts', label: 'Slots and Contexts', component: DgReferenceSlotsContextsDoc },
                { id: 'reference-theming', label: 'Theming', component: DgReferenceThemingDoc },
                { id: 'reference-tree-shaking', label: 'Tree Shaking', component: DgReferenceTreeShakingDoc },
                { id: 'reference-writing-a-host', label: 'Writing a host', component: DgReferenceWritingAHostDoc },
                { id: 'reference-accessibility-support', label: 'WCAG Support', component: DgReferenceAccessibilitySupportDoc },
                { id: 'reference-accessibility-keyboard', label: 'Keyboard Map', component: DgReferenceAccessibilityKeyboardDoc },
                { id: 'reference-accessibility-announcements', label: 'Announcements', component: DgReferenceAccessibilityAnnouncementsDoc }
            ]
        },
        {
            id: 'examples',
            label: 'Examples',
            children: [
                { id: 'examples-agent-traces', label: 'Agent Trace Explorer', description: 'Agent runs as a tree of spans on a shared timeline, with tokens, cost and the input and output of each span.', component: DgExamplesAgentTracesDoc },
                {
                    id: 'examples-airline-ops',
                    label: 'Airline Operations Board',
                    description: 'One day of flights under grouped Departure and Arrival headers. A clock moves the board, the cancelled and most delayed flights stay pinned under the header, and the crew fill the last columns.',
                    component: DgExamplesAirlineOpsDoc
                },
                {
                    id: 'examples-branded-invoices',
                    label: 'Branded Invoices',
                    description: 'Two thousand invoices in Arabic from right to left or in German from left to right, with column titles, dates and amounts in the chosen language, on an unstyled grid drawn in the colors of the page.',
                    component: DgExamplesBrandedInvoicesDoc
                },
                {
                    id: 'examples-budget-workbook',
                    label: 'Budget Workbook',
                    description: 'An Excel workbook of three sheets and 36,000 budget lines read in the browser, checked cell by cell, corrected in the grid and written back as a workbook that lists every edit.',
                    component: DgExamplesBudgetWorkbookDoc
                },
                {
                    id: 'examples-case-records',
                    label: 'Case Records',
                    description: 'Two hundred thousand agency cases in typed arrays. The clearance level decides which columns show, which values are masked and which cells are locked; every edit goes into an audit history with undo and redo.',
                    component: DgExamplesCaseRecordsDoc
                },
                {
                    id: 'examples-crm-accounts',
                    label: 'CRM Accounts',
                    description: 'Fifty thousand accounts with grouping and aggregates, cell editing with validation, filters in the toolbar, saved views, pages and a status bar, built from the preset parts.',
                    component: DgExamplesCrmAccountsDoc
                },
                {
                    id: 'examples-data-profiler',
                    label: 'Data Profiler',
                    description: 'One million card payments with a distribution for every column above the grid. Press a bar to filter, and every other distribution redraws over the rows that pass. A button loads ten million rows.',
                    component: DgExamplesDataProfilerDoc
                },
                {
                    id: 'examples-demand-forecast',
                    label: 'Demand Forecast',
                    description:
                        "Thirty thousand products by store, twelve weeks of sales against the model's forecast and its confidence band. Error and bias roll up by category and region, planners override with undo, and a retrain streams new forecasts in.",
                    component: DgExamplesDemandForecastDoc
                },
                {
                    id: 'examples-deployments',
                    label: 'Deployments',
                    description:
                        'Four thousand builds streaming from queued to ready or error, each with its commit and author, and redeploy, roll back and promote on the row. A second grid totals thirty days of cost and requests for every project by team.',
                    component: DgExamplesDeploymentsDoc
                },
                {
                    id: 'examples-engineering-org',
                    label: 'Engineering Organization',
                    description: 'Four departments, eleven teams and seventy people as one tree, with headcount and budget rolled up to every team and department and twelve weeks of velocity drawn in every row.',
                    component: DgExamplesEngineeringOrgDoc
                },
                {
                    id: 'examples-erp-orders',
                    label: 'ERP Orders',
                    description: 'Five thousand sales orders with one to forty lines each. The lines of an order are edited in a grid inside its row, a quantity or a discount out of range is refused, and the order total follows every saved edit.',
                    component: DgExamplesErpOrdersDoc
                },
                {
                    id: 'examples-finance-blotter',
                    label: 'Market Watch',
                    description: 'Twenty thousand quotes updated two thousand times a second, sorted by change with deferred moves, flashing cells, range statistics and export.',
                    component: DgExamplesFinanceBlotterDoc
                },
                {
                    id: 'examples-fleet-telematics',
                    label: 'Delivery Fleet',
                    description: 'Five thousand electric vans reporting battery, range and speed while the dispatcher reassigns drivers and writes notes, every edit kept apart from the telemetry.',
                    component: DgExamplesFleetTelematicsDoc
                },
                {
                    id: 'examples-fleet-telemetry',
                    label: 'Datacenter Telemetry',
                    description: 'Forty thousand servers grouped by region, hall and rack. Four hundred of them report load, memory and inlet temperature every 100 ms, which is 4,000 readings a second, and every level shows its averages and peaks.',
                    component: DgExamplesFleetTelemetryDoc
                },
                {
                    id: 'examples-icu-monitor',
                    label: 'ICU Monitor',
                    description: 'Three hospitals, their wards and every bed as a tree, the vitals of each patient read twice a second with the last thirty seconds drawn beside them, and alarms to acknowledge.',
                    component: DgExamplesIcuMonitorDoc
                },
                { id: 'examples-inventory', label: 'Inventory Editor', description: 'Thirty thousand stock items edited with validation, undo and redo, paste from a spreadsheet, pages of a hundred and export.', component: DgExamplesInventoryDoc },
                {
                    id: 'examples-live-portfolio',
                    label: 'Live Portfolio',
                    description: 'Forty-six positions across five asset classes, prices moving about a hundred times a second, a trend line in every row and the day P&L totalled above the grid.',
                    component: DgExamplesLivePortfolioDoc
                },
                {
                    id: 'examples-llm-evals',
                    label: 'LLM Evaluation Runs',
                    description: 'Sixty thousand judged samples across six models and five datasets, a run streaming in while the desk reads, and the same rows pivoted into a model by dataset scorecard.',
                    component: DgExamplesLlmEvalsDoc
                },
                {
                    id: 'examples-log-viewer',
                    label: 'Log Viewer',
                    description: 'Ten million log lines from typed arrays: filter by level and service, search the messages, sort any column and jump to the newest line, with the sorting and filtering in a worker.',
                    component: DgExamplesLogViewerDoc
                },
                {
                    id: 'examples-mission-control',
                    label: 'Mission Control',
                    description:
                        'Six hundred telemetry channels of a launch vehicle, read four times a second and grouped by subsystem. Red and yellow limits, a countdown clock and a trend in every row; channels out of limit wait in an alarm stack until a controller acknowledges them.',
                    component: DgExamplesMissionControlDoc
                },
                {
                    id: 'examples-network-ops',
                    label: 'Network Operations',
                    description:
                        'Twelve thousand ports over fourteen sites. Three hundred of them report traffic, latency and loss every 100 ms, which is 3,000 readings a second, with a trend in each row and links that go down and come back under the feed.',
                    component: DgExamplesNetworkOpsDoc
                },
                {
                    id: 'examples-order-management',
                    label: 'Order Management',
                    description: 'A million orders that live on a server: the grid asks for the rows it shows, sends every sort and filter with the request, and keeps a bounded cache of what came back.',
                    component: DgExamplesOrderManagementDoc
                },
                {
                    id: 'examples-parcel-network',
                    label: 'Parcel Network',
                    description: 'Half a million shipments in typed arrays, live scan events from the hubs, the time left on every delivery promise, set filters, grouping by hub or service and an exception queue cleared from the rows.',
                    component: DgExamplesParcelNetworkDoc
                },
                {
                    id: 'examples-payments-desk',
                    label: 'Payments Desk',
                    description: "Two hundred thousand payments, new ones arriving while the desk works, risk scores and trends in every row, and the reviewer's decisions written back beside the feed.",
                    component: DgExamplesPaymentsDeskDoc
                },
                {
                    id: 'examples-port-schedule',
                    label: 'Port Schedule',
                    description:
                        'About two hundred vessel calls of one week across three terminals, under grouped arrival, berth and departure headers. A clock moves every call from approach to sailing, and each call shows its crane productivity hour by hour.',
                    component: DgExamplesPortScheduleDoc
                },
                {
                    id: 'examples-production-line',
                    label: 'Assembly Line',
                    description: 'Twelve hundred build orders moving station by station along two assembly lines. Each station logs the defects it finds, and a supervisor puts vehicles on hold and releases them, with validation and undo.',
                    component: DgExamplesProductionLineDoc
                },
                {
                    id: 'examples-project-plan',
                    label: 'Project Plan',
                    description: 'A launch plan as a tree with a timeline drawn in every row: five phases, twenty-eight tasks and five milestones over sixteen weeks, with dates and progress edited in place and rolled up to each phase.',
                    component: DgExamplesProjectPlanDoc
                },
                {
                    id: 'examples-risk-cube',
                    label: 'Risk Cube',
                    description: 'Two million positions and their daily profit and loss on 16,378 days, in one grid in the browser: nearly 33 billion cells, of which the grid draws the few hundred in view.',
                    component: DgExamplesRiskCubeDoc
                },
                {
                    id: 'examples-sales-analysis',
                    label: 'Sales Analysis',
                    description: 'Two hundred thousand sales in a pivot of revenue by region, country, year and quarter, where any revenue cell, subtotal or total opens the sales behind it in a second grid below.',
                    component: DgExamplesSalesAnalysisDoc
                },
                {
                    id: 'examples-sales-pipeline',
                    label: 'Sales Pipeline',
                    description: 'Four hundred and twenty deals from lead to won, grouped by region and owner, with the amount, the weighted amount and the average probability on every group row.',
                    component: DgExamplesSalesPipelineDoc
                },
                {
                    id: 'examples-server-rollups',
                    label: 'Server Rollups',
                    description:
                        'Half a million sales kept by a mock server in the page, grouped by region, country and product. The server returns one level of groups at a time with its sums, and the grid asks for the rows of a group only when it opens.',
                    component: DgExamplesServerRollupsDoc
                },
                {
                    id: 'examples-student-records',
                    label: 'Student Records',
                    description: "Six thousand students grouped by program and year, with this term's grades edited against the grade scale, weekly attendance in every row, holds and standing flagged, and the courses under each student.",
                    component: DgExamplesStudentRecordsDoc
                },
                {
                    id: 'examples-table-editor',
                    label: 'Table Editor',
                    description:
                        'A Postgres table editor on DataGrid: three related tables, typed cell editors with constraint checks, pending changes with a diff, undo of every step, spreadsheet ranges and fill, a realtime feed, saved views and grouping.',
                    component: DgExamplesTableEditorDoc
                },
                {
                    id: 'examples-trading-desk',
                    label: 'Trading Desk',
                    description: 'A watchlist of 5,000 live symbols next to an order book: drag a symbol to place an order, and watch it fill when the price reaches the limit.',
                    component: DgExamplesTradingDeskDoc
                },
                {
                    id: 'examples-training-jobs',
                    label: 'Training Job Queue',
                    description: 'Four hundred training jobs over three GPU fleets, their loss and GPU load drawn live, a drag that reorders the queue, a priority and a note edited in place, and undo over the edits alone.',
                    component: DgExamplesTrainingJobsDoc
                }
            ]
        },
        {
            id: 'server-side-data',
            label: 'Server-side Data',
            children: [
                { id: 'server-side-data-overview', label: 'Server-side Data', component: DgServerSideOverviewDoc },
                { id: 'server-side-data-loading', label: 'Loading Rows and Errors', component: DgServerSideLoadingDoc },
                { id: 'server-side-data-caching', label: 'Blocks, Cancellation and Caching', component: DgServerSideCachingDoc },
                { id: 'server-side-data-limits', label: 'Server-side Limits', component: DgServerSideLimitsDoc },
                { id: 'server-side-data-transactions', label: 'Changes from the Server', component: DgServerSideTransactionsDoc },
                { id: 'server-side-data-odata', label: 'A Source for an OData Service', component: DgServerSideOdataDoc },
                { id: 'server-side-data-with-features', label: 'Server Data with Selection, Editing and Export', component: DgServerSideWithFeaturesDoc },
                { id: 'server-side-data-grouping', label: 'Grouping on the Server', component: DgServerSideGroupingDoc },
                { id: 'server-side-data-tree', label: 'Tree on the Server', component: DgServerSideTreeDoc },
                { id: 'server-side-data-pivot', label: 'Pivot on the Server', component: DgServerSidePivotDoc }
            ]
        },
        {
            id: 'live-data',
            label: 'Live Data',
            children: [
                { id: 'live-data-overview', label: 'Live Data', component: DgLiveDataOverviewDoc },
                { id: 'live-data-transactions', label: 'Transactions', component: DgLiveDataTransactionsDoc },
                { id: 'live-data-streams', label: 'Streaming Updates', component: DgLiveDataStreamsDoc },
                { id: 'live-data-flash', label: 'Flashing Changed Cells', component: DgLiveDataFlashDoc },
                { id: 'live-data-moving-rows', label: 'Live Sort and Scroll Position', component: DgLiveDataMovingRowsDoc },
                { id: 'live-data-everything', label: 'Live Data With Other Features', component: DgLiveDataEverythingDoc }
            ]
        },
        {
            id: 'large-data',
            label: 'Large Data',
            children: [
                { id: 'large-data-overview', label: 'Large Data', component: DgLargeDataOverviewDoc },
                { id: 'large-data-worker', label: 'Sorting and Filtering in a Worker', component: DgLargeDataWorkerDoc },
                { id: 'large-data-arrow', label: 'Apache Arrow', component: DgLargeDataArrowDoc },
                { id: 'large-data-finding-rows', label: 'Row Lookup by Key', component: DgLargeDataFindingRowsDoc },
                { id: 'large-data-measurements', label: 'Large Data Measurements', component: DgLargeDataMeasurementsDoc }
            ]
        },
        {
            id: 'ai',
            label: 'AI',
            children: [
                { id: 'ai-overview', label: 'AI', component: DgAiOverviewDoc },
                { id: 'ai-ai-columns', label: 'AI Columns', component: DgAiAiColumnsDoc },
                { id: 'ai-ask-the-grid', label: 'Ask the Grid', component: DgAiAskTheGridDoc },
                { id: 'ai-model-connection', label: 'Model Connection', component: DgAiModelConnectionDoc },
                { id: 'ai-why-hidden', label: 'Why a Row Is Hidden', component: DgAiWhyHiddenDoc }
            ]
        }
    ];
}
