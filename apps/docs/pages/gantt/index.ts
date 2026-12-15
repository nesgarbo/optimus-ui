import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttExamplesAccessibleLargePlanAccessibleLargePlanDoc } from '@/doc/gantt/sections/examples-accessible-large-plan/accessible-large-plan-doc';
import { GanttExamplesAccessibleLargePlanBundleTheCalculationWorkerDoc } from '@/doc/gantt/sections/examples-accessible-large-plan/bundle-the-calculation-worker-doc';
import { GanttExamplesAccessibleLargePlanCompareIndependentAxesDoc } from '@/doc/gantt/sections/examples-accessible-large-plan/compare-independent-axes-doc';
import { GanttExamplesAccessibleLargePlanExportAnotherPlanDoc } from '@/doc/gantt/sections/examples-accessible-large-plan/export-another-plan-doc';
import { GanttExamplesAccessibleLargePlanLoadACompleteGraphDoc } from '@/doc/gantt/sections/examples-accessible-large-plan/load-a-complete-graph-doc';
import { GanttExamplesAccessibleLargePlanRevealOffscreenWorkDoc } from '@/doc/gantt/sections/examples-accessible-large-plan/reveal-offscreen-work-doc';
import { GanttExamplesEngineeringDeliveryChangeTheReleaseDoc } from '@/doc/gantt/sections/examples-engineering-delivery/change-the-release-doc';
import { GanttExamplesEngineeringDeliveryExploreTheCompletePlanDoc } from '@/doc/gantt/sections/examples-engineering-delivery/explore-the-complete-plan-doc';
import { GanttExamplesEngineeringDeliveryInspectRelationshipsDoc } from '@/doc/gantt/sections/examples-engineering-delivery/inspect-relationships-doc';
import { GanttExamplesEpisodeDeliveryEditTheDeliveryScheduleDoc } from '@/doc/gantt/sections/examples-episode-delivery/edit-the-delivery-schedule-doc';
import { GanttExamplesEpisodeDeliveryEpisodeDeliveryDoc } from '@/doc/gantt/sections/examples-episode-delivery/episode-delivery-doc';
import { GanttExamplesFieldPersistenceAcknowledgeASaveDoc } from '@/doc/gantt/sections/examples-field-persistence/acknowledge-a-save-doc';
import { GanttExamplesFieldPersistenceEditAFieldRecordDoc } from '@/doc/gantt/sections/examples-field-persistence/edit-a-field-record-doc';
import { GanttExamplesFieldPersistencePreviewAPasteDoc } from '@/doc/gantt/sections/examples-field-persistence/preview-a-paste-doc';
import { GanttExamplesFieldPersistenceReviewAProposalDoc } from '@/doc/gantt/sections/examples-field-persistence/review-a-proposal-doc';
import { GanttExamplesFixedDatePermitHandoverProtectTheHandoverDateDoc } from '@/doc/gantt/sections/examples-fixed-date-permit-handover/protect-the-handover-date-doc';
import { GanttExamplesFollowTheSunMaintenanceChangeLanguageAndDirectionDoc } from '@/doc/gantt/sections/examples-follow-the-sun-maintenance/change-language-and-direction-doc';
import { GanttExamplesFollowTheSunMaintenanceCompareTheHandoffClocksDoc } from '@/doc/gantt/sections/examples-follow-the-sun-maintenance/compare-the-handoff-clocks-doc';
import { GanttExamplesMuseumInstallationMuseumInstallationDoc } from '@/doc/gantt/sections/examples-museum-installation/museum-installation-doc';
import { GanttExamplesMuseumInstallationReviewCrewAssignmentsAndObjectChecksDoc } from '@/doc/gantt/sections/examples-museum-installation/review-crew-assignments-and-object-checks-doc';
import { GanttExamplesPackagingLineRestartRecoverTheRestartDoc } from '@/doc/gantt/sections/examples-packaging-line-restart/recover-the-restart-doc';
import { GanttExamplesPrivateReportingPreserveTheNativeDocumentDoc } from '@/doc/gantt/sections/examples-private-reporting/preserve-the-native-document-doc';
import { GanttExamplesPrivateReportingProduceTheCompleteReportDoc } from '@/doc/gantt/sections/examples-private-reporting/produce-the-complete-report-doc';
import { GanttExamplesPrivateReportingReviewInterchangeDoc } from '@/doc/gantt/sections/examples-private-reporting/review-interchange-doc';
import { GanttExamplesRailPossessionsAdjustTheEngineeringWindowDoc } from '@/doc/gantt/sections/examples-rail-possessions/adjust-the-engineering-window-doc';
import { GanttExamplesRailPossessionsRailPossessionsDoc } from '@/doc/gantt/sections/examples-rail-possessions/rail-possessions-doc';
import { GanttExamplesServiceMigrationReforecastTheCutoverDoc } from '@/doc/gantt/sections/examples-service-migration/reforecast-the-cutover-doc';
import { GanttExamplesServiceMigrationServiceMigrationDoc } from '@/doc/gantt/sections/examples-service-migration/service-migration-doc';
import { GanttExamplesShiftResourcePlanningInspectTheOverbookedBerlinShiftDoc } from '@/doc/gantt/sections/examples-shift-resource-planning/inspect-the-overbooked-berlin-shift-doc';
import { GanttExamplesShiftResourcePlanningRecoverFromAConflictDoc } from '@/doc/gantt/sections/examples-shift-resource-planning/recover-from-a-conflict-doc';
import { GanttExamplesShiftResourcePlanningShiftResourcePlanningDoc } from '@/doc/gantt/sections/examples-shift-resource-planning/shift-resource-planning-doc';
import { GanttExamplesStoreRolloutReviewTheOpeningDaysDoc } from '@/doc/gantt/sections/examples-store-rollout/review-the-opening-days-doc';
import { GanttExamplesStoreRolloutStoreRolloutDoc } from '@/doc/gantt/sections/examples-store-rollout/store-rollout-doc';
import { GanttExamplesUtilityCrewDispatchDispatchTheDayShiftDoc } from '@/doc/gantt/sections/examples-utility-crew-dispatch/dispatch-the-day-shift-doc';
import { GanttExamplesUtilityCrewDispatchMoveOneWorkOrderDoc } from '@/doc/gantt/sections/examples-utility-crew-dispatch/move-one-work-order-doc';
import { GanttExamplesVenueReadinessFindChecksThatNeedSignOffDoc } from '@/doc/gantt/sections/examples-venue-readiness/find-checks-that-need-sign-off-doc';
import { GanttExamplesVenueReadinessVenueReadinessDoc } from '@/doc/gantt/sections/examples-venue-readiness/venue-readiness-doc';
import { GanttExamplesPage } from '@/doc/gantt/sections/examples/gallery';
import { GanttFeaturesAvailabilityCalendarExceptionsAddAnOverrideDoc } from '@/doc/gantt/sections/features-availability-calendar-exceptions/add-an-override-doc';
import { GanttFeaturesAvailabilityCalendarExceptionsCheckTheAcceptedScheduleDoc } from '@/doc/gantt/sections/features-availability-calendar-exceptions/check-the-accepted-schedule-doc';
import { GanttFeaturesAvailabilityShiftsAndWorkingTimeEnterAShiftDoc } from '@/doc/gantt/sections/features-availability-shifts-and-working-time/enter-a-shift-doc';
import { GanttFeaturesAvailabilityShiftsAndWorkingTimeReadTheQuantitiesDoc } from '@/doc/gantt/sections/features-availability-shifts-and-working-time/read-the-quantities-doc';
import { GanttFeaturesAvailabilityWorkingCalendarsCompareCalendarPrecedenceDoc } from '@/doc/gantt/sections/features-availability-working-calendars/compare-calendar-precedence-doc';
import { GanttFeaturesAvailabilityWorkingCalendarsPickTheCalendarsDoc } from '@/doc/gantt/sections/features-availability-working-calendars/pick-the-calendars-doc';
import { GanttFeaturesAvailabilityWorkingCalendarsResolveInheritedRulesDoc } from '@/doc/gantt/sections/features-availability-working-calendars/resolve-inherited-rules-doc';
import { GanttFeaturesCustomizationCellsHeadersAddPhasesToTheTimelineHeaderDoc } from '@/doc/gantt/sections/features-customization-cells-headers/add-phases-to-the-timeline-header-doc';
import { GanttFeaturesCustomizationCellsHeadersDeclareColumnsDoc } from '@/doc/gantt/sections/features-customization-cells-headers/declare-columns-doc';
import { GanttFeaturesCustomizationCellsHeadersDefineInnerContentDoc } from '@/doc/gantt/sections/features-customization-cells-headers/define-inner-content-doc';
import { GanttFeaturesCustomizationDefinitionMatchingMatchEditorFieldsDoc } from '@/doc/gantt/sections/features-customization-definition-matching/match-editor-fields-doc';
import { GanttFeaturesCustomizationDefinitionMatchingPickTheSelectorKeyDoc } from '@/doc/gantt/sections/features-customization-definition-matching/pick-the-selector-key-doc';
import { GanttFeaturesCustomizationDefinitionMatchingReadTheNearestOwnersContextDoc } from '@/doc/gantt/sections/features-customization-definition-matching/read-the-nearest-owners-context-doc';
import { GanttFeaturesCustomizationDefinitionMatchingResolveTwoDefinitionsForTheSameColumnDoc } from '@/doc/gantt/sections/features-customization-definition-matching/resolve-two-definitions-for-the-same-column-doc';
import { GanttFeaturesCustomizationDiagnosticsResolveADeadlineWarningFromAReviewQueueDoc } from '@/doc/gantt/sections/features-customization-diagnostics/resolve-a-deadline-warning-from-a-review-queue-doc';
import { GanttFeaturesCustomizationDiagnosticsRevealTheAffectedTaskDoc } from '@/doc/gantt/sections/features-customization-diagnostics/reveal-the-affected-task-doc';
import { GanttFeaturesCustomizationEditorBuildAnEditorFromAFormModelDoc } from '@/doc/gantt/sections/features-customization-editor/build-an-editor-from-a-form-model-doc';
import { GanttFeaturesCustomizationEditorEditATaskNameDoc } from '@/doc/gantt/sections/features-customization-editor/edit-a-task-name-doc';
import { GanttFeaturesCustomizationEditorUpdatePhysicalCompletionDoc } from '@/doc/gantt/sections/features-customization-editor/update-physical-completion-doc';
import { GanttFeaturesCustomizationResourceUiAddDispatchDetailsByResourceKindDoc } from '@/doc/gantt/sections/features-customization-resource-ui/add-dispatch-details-by-resource-kind-doc';
import { GanttFeaturesCustomizationResourceUiDefineAResourceRowDoc } from '@/doc/gantt/sections/features-customization-resource-ui/define-a-resource-row-doc';
import { GanttFeaturesCustomizationStyleApplyAnOverrideToOneChartDoc } from '@/doc/gantt/sections/features-customization-style/apply-an-override-to-one-chart-doc';
import { GanttFeaturesCustomizationStyleDistinguishApprovedDatesFromTheForecastDoc } from '@/doc/gantt/sections/features-customization-style/distinguish-approved-dates-from-the-forecast-doc';
import { GanttFeaturesCustomizationStylePinTheTimelineMarkerDoc } from '@/doc/gantt/sections/features-customization-style/pin-the-timeline-marker-doc';
import { GanttFeaturesCustomizationStyleStyleTasksAndDependenciesDoc } from '@/doc/gantt/sections/features-customization-style/style-tasks-and-dependencies-doc';
import { GanttFeaturesCustomizationTaskbarTemplatesBindACustomBarToAReportDoc } from '@/doc/gantt/sections/features-customization-taskbar-templates/bind-a-custom-bar-to-a-report-doc';
import { GanttFeaturesCustomizationTaskbarTemplatesDefineContentByTaskKindDoc } from '@/doc/gantt/sections/features-customization-taskbar-templates/define-content-by-task-kind-doc';
import { GanttFeaturesCustomizationTaskbarTemplatesDrawAPhaseRollupBracketDoc } from '@/doc/gantt/sections/features-customization-taskbar-templates/draw-a-phase-rollup-bracket-doc';
import { GanttFeaturesCustomizationTaskbarTemplatesPaintAnIndividualTaskKindDoc } from '@/doc/gantt/sections/features-customization-taskbar-templates/paint-an-individual-task-kind-doc';
import { GanttFeaturesCustomizationToolbarAddACopiedToolbarDoc } from '@/doc/gantt/sections/features-customization-toolbar/add-a-copied-toolbar-doc';
import { GanttFeaturesCustomizationToolbarFilterThePlanFromTheToolbarDoc } from '@/doc/gantt/sections/features-customization-toolbar/filter-the-plan-from-the-toolbar-doc';
import { GanttFeaturesCustomizationToolbarSupplyADefinitionDoc } from '@/doc/gantt/sections/features-customization-toolbar/supply-a-definition-doc';
import { GanttFeaturesCustomizationTooltipsAddAReviewTooltipDoc } from '@/doc/gantt/sections/features-customization-tooltips/add-a-review-tooltip-doc';
import { GanttFeaturesCustomizationTooltipsShowTheMilestoneHandoffDoc } from '@/doc/gantt/sections/features-customization-tooltips/show-the-milestone-handoff-doc';
import { GanttFeaturesCustomizationTooltipsStyleTheTooltipPanelDoc } from '@/doc/gantt/sections/features-customization-tooltips/style-the-tooltip-panel-doc';
import { GanttFeaturesCustomizationUiPartsChooseALayerDoc } from '@/doc/gantt/sections/features-customization-ui-parts/choose-a-layer-doc';
import { GanttFeaturesCustomizationUiPartsCliAddDoc } from '@/doc/gantt/sections/features-customization-ui-parts/cli-add-doc';
import { GanttFeaturesCustomizationUiPartsInstallablePartsDoc } from '@/doc/gantt/sections/features-customization-ui-parts/installable-parts-doc';
import { GanttFeaturesCustomizationUiPartsRelatedDocsDoc } from '@/doc/gantt/sections/features-customization-ui-parts/related-docs-doc';
import { GanttFeaturesCustomizationUiPartsStylesDoc } from '@/doc/gantt/sections/features-customization-ui-parts/styles-doc';
import { GanttFeaturesCustomizationUiPartsTaskEditorTabsDoc } from '@/doc/gantt/sections/features-customization-ui-parts/task-editor-tabs-doc';
import { GanttFeaturesCustomizationUiPartsToolbarControlsDoc } from '@/doc/gantt/sections/features-customization-ui-parts/toolbar-controls-doc';
import { GanttFeaturesCustomizationUiPartsTryThePartsDoc } from '@/doc/gantt/sections/features-customization-ui-parts/try-the-parts-doc';
import { GanttFeaturesCustomizationUiPartsUsageDoc } from '@/doc/gantt/sections/features-customization-ui-parts/usage-doc';
import { GanttFeaturesDataExportInterchangeBoundParsingAndCancelWorkDoc } from '@/doc/gantt/sections/features-data-export-interchange/bound-parsing-and-cancel-work-doc';
import { GanttFeaturesDataExportInterchangeMapACsvTableDoc } from '@/doc/gantt/sections/features-data-export-interchange/map-a-csv-table-doc';
import { GanttFeaturesDataExportInterchangeMicrosoftProjectXmlFieldProfileDoc } from '@/doc/gantt/sections/features-data-export-interchange/microsoft-project-xml-field-profile-doc';
import { GanttFeaturesDataExportInterchangePreviewAndApplyAFileDoc } from '@/doc/gantt/sections/features-data-export-interchange/preview-and-apply-a-file-doc';
import { GanttFeaturesDataExportInterchangeXlsxDataWorkbookDoc } from '@/doc/gantt/sections/features-data-export-interchange/xlsx-data-workbook-doc';
import { GanttFeaturesDataExportPortableContentBindALiveTemplateToAProviderDoc } from '@/doc/gantt/sections/features-data-export-portable-content/bind-a-live-template-to-a-provider-doc';
import { GanttFeaturesDataExportPortableContentBindRepresentationIdsDoc } from '@/doc/gantt/sections/features-data-export-portable-content/bind-representation-ids-doc';
import { GanttFeaturesDataExportPortableContentReviewWhatLeavesTheApplicationDoc } from '@/doc/gantt/sections/features-data-export-portable-content/review-what-leaves-the-application-doc';
import { GanttFeaturesDataExportPrintPrintAndCloseExplicitlyDoc } from '@/doc/gantt/sections/features-data-export-print/print-and-close-explicitly-doc';
import { GanttFeaturesDataExportPrintReviewPrintingBeforeOpeningTheDialogDoc } from '@/doc/gantt/sections/features-data-export-print/review-printing-before-opening-the-dialog-doc';
import { GanttFeaturesDataExportVisualOutputCaptureOneRootAndRevisionDoc } from '@/doc/gantt/sections/features-data-export-visual-output/capture-one-root-and-revision-doc';
import { GanttFeaturesDataExportVisualOutputFormatProfileAndLimitsDoc } from '@/doc/gantt/sections/features-data-export-visual-output/format-profile-and-limits-doc';
import { GanttFeaturesDataExportVisualOutputPortableContentAndPrivateOperationDoc } from '@/doc/gantt/sections/features-data-export-visual-output/portable-content-and-private-operation-doc';
import { GanttFeaturesDataExportVisualOutputPrepareAndClosePrintDoc } from '@/doc/gantt/sections/features-data-export-visual-output/prepare-and-close-print-doc';
import { GanttFeaturesDataExportVisualOutputReviewTheCompleteReportDoc } from '@/doc/gantt/sections/features-data-export-visual-output/review-the-complete-report-doc';
import { GanttFeaturesInteractionClipboardCaptureTheSelectedTasksDoc } from '@/doc/gantt/sections/features-interaction-clipboard/capture-the-selected-tasks-doc';
import { GanttFeaturesInteractionClipboardMapAndPreviewTextDoc } from '@/doc/gantt/sections/features-interaction-clipboard/map-and-preview-text-doc';
import { GanttFeaturesInteractionDragDropMoveATaskBarDoc } from '@/doc/gantt/sections/features-interaction-drag-drop/move-a-task-bar-doc';
import { GanttFeaturesInteractionDragDropObserveTheEditDoc } from '@/doc/gantt/sections/features-interaction-drag-drop/observe-the-edit-doc';
import { GanttFeaturesInteractionKeyboardCreateADependencyFromTheEditorDoc } from '@/doc/gantt/sections/features-interaction-keyboard/create-a-dependency-from-the-editor-doc';
import { GanttFeaturesInteractionKeyboardInsertDeleteAndMoveRowsDoc } from '@/doc/gantt/sections/features-interaction-keyboard/insert-delete-and-move-rows-doc';
import { GanttFeaturesInteractionKeyboardMoveOrResizeATaskBarDoc } from '@/doc/gantt/sections/features-interaction-keyboard/move-or-resize-a-task-bar-doc';
import { GanttFeaturesInteractionKeyboardRevealAndEditATaskDoc } from '@/doc/gantt/sections/features-interaction-keyboard/reveal-and-edit-a-task-doc';
import { GanttFeaturesInteractionKeyboardSelectSeveralTasksDoc } from '@/doc/gantt/sections/features-interaction-keyboard/select-several-tasks-doc';
import { GanttFeaturesInteractionResizeChangeOneEndpointDoc } from '@/doc/gantt/sections/features-interaction-resize/change-one-endpoint-doc';
import { GanttFeaturesInteractionResizeReadTheResultDoc } from '@/doc/gantt/sections/features-interaction-resize/read-the-result-doc';
import { GanttFeaturesInteractionTaskSelectionApplyABatchDeliberatelyDoc } from '@/doc/gantt/sections/features-interaction-task-selection/apply-a-batch-deliberately-doc';
import { GanttFeaturesInteractionTaskSelectionBindASelectionDoc } from '@/doc/gantt/sections/features-interaction-task-selection/bind-a-selection-doc';
import { GanttFeaturesInteractionTaskSelectionChooseASelectionModeDoc } from '@/doc/gantt/sections/features-interaction-task-selection/choose-a-selection-mode-doc';
import { GanttFeaturesInteractionTaskSelectionCollapsedAndFilteredTasksDoc } from '@/doc/gantt/sections/features-interaction-task-selection/collapsed-and-filtered-tasks-doc';
import { GanttFeaturesInternationalizationLocaleAddAColumnAndSwitchTheApplicationLocaleDoc } from '@/doc/gantt/sections/features-internationalization-locale/add-a-column-and-switch-the-application-locale-doc';
import { GanttFeaturesInternationalizationLocaleExportAScheduleDoc } from '@/doc/gantt/sections/features-internationalization-locale/export-a-schedule-doc';
import { GanttFeaturesInternationalizationLocaleOverrideAPhraseDoc } from '@/doc/gantt/sections/features-internationalization-locale/override-a-phrase-doc';
import { GanttFeaturesInternationalizationLocaleSetDisplayFormattingAndTextDoc } from '@/doc/gantt/sections/features-internationalization-locale/set-display-formatting-and-text-doc';
import { GanttFeaturesInternationalizationLocaleTryTheDemoDoc } from '@/doc/gantt/sections/features-internationalization-locale/try-the-demo-doc';
import { GanttFeaturesInternationalizationRtlChangeTheChronologyDoc } from '@/doc/gantt/sections/features-internationalization-rtl/change-the-chronology-doc';
import { GanttFeaturesInternationalizationRtlMirrorTheInterfaceDoc } from '@/doc/gantt/sections/features-internationalization-rtl/mirror-the-interface-doc';
import { GanttFeaturesInternationalizationTimeLabelsUseTheHeaderRangeDoc } from '@/doc/gantt/sections/features-internationalization-time-labels/use-the-header-range-doc';
import { GanttFeaturesInternationalizationTimezonesChooseATimeThatOccursTwiceOrNotAtAllDoc } from '@/doc/gantt/sections/features-internationalization-timezones/choose-a-time-that-occurs-twice-or-not-at-all-doc';
import { GanttFeaturesInternationalizationTimezonesEnterDatesInTheDisplayZoneDoc } from '@/doc/gantt/sections/features-internationalization-timezones/enter-dates-in-the-display-zone-doc';
import { GanttFeaturesInternationalizationTimezonesPickADisplayZoneDoc } from '@/doc/gantt/sections/features-internationalization-timezones/pick-a-display-zone-doc';
import { GanttFeaturesInternationalizationTimezonesReadAnOvernightShiftDoc } from '@/doc/gantt/sections/features-internationalization-timezones/read-an-overnight-shift-doc';
import { GanttFeaturesPerformanceVirtualizationNavigateALargePlanDoc } from '@/doc/gantt/sections/features-performance-virtualization/navigate-a-large-plan-doc';
import { GanttFeaturesPerformanceVirtualizationSetEachRenderingWindowDoc } from '@/doc/gantt/sections/features-performance-virtualization/set-each-rendering-window-doc';
import { GanttFeaturesPerformanceWorkerBundleAWorkerForAStoreYouOwnDoc } from '@/doc/gantt/sections/features-performance-worker/bundle-a-worker-for-a-store-you-own-doc';
import { GanttFeaturesPerformanceWorkerCancelCalculationAndDisposeTheStoreDoc } from '@/doc/gantt/sections/features-performance-worker/cancel-calculation-and-dispose-the-store-doc';
import { GanttFeaturesPerformanceWorkerOpenAManagedPlanDoc } from '@/doc/gantt/sections/features-performance-worker/open-a-managed-plan-doc';
import { GanttFeaturesPerformanceWorkerServeAnApplicationBuiltWorkerAsAStaticAssetDoc } from '@/doc/gantt/sections/features-performance-worker/serve-an-application-built-worker-as-a-static-asset-doc';
import { GanttFeaturesPerformanceWorkerWorkerApiReferenceDoc } from '@/doc/gantt/sections/features-performance-worker/worker-api-reference-doc';
import { GanttFeaturesResourcesAssignmentsAndEffortCompareEffortModesDoc } from '@/doc/gantt/sections/features-resources-assignments-and-effort/compare-effort-modes-doc';
import { GanttFeaturesResourcesAssignmentsAndEffortDistinguishDrivingEffortFromReportedDemandDoc } from '@/doc/gantt/sections/features-resources-assignments-and-effort/distinguish-driving-effort-from-reported-demand-doc';
import { GanttFeaturesResourcesAssignmentsAndEffortTryAnEffortEditDoc } from '@/doc/gantt/sections/features-resources-assignments-and-effort/try-an-effort-edit-doc';
import { GanttFeaturesSchedulingAutoManualChooseSchedulingAuthorityDoc } from '@/doc/gantt/sections/features-scheduling-auto-manual/choose-scheduling-authority-doc';
import { GanttFeaturesSchedulingAutoManualChooseTheIntentOfADateEditDoc } from '@/doc/gantt/sections/features-scheduling-auto-manual/choose-the-intent-of-a-date-edit-doc';
import { GanttFeaturesSchedulingConstraintsReviewAConflictDoc } from '@/doc/gantt/sections/features-scheduling-constraints/review-a-conflict-doc';
import { GanttFeaturesSchedulingConstraintsSetOneConstraintDoc } from '@/doc/gantt/sections/features-scheduling-constraints/set-one-constraint-doc';
import { GanttFeaturesSchedulingControlledStateAcceptAnEditDoc } from '@/doc/gantt/sections/features-scheduling-controlled-state/accept-an-edit-doc';
import { GanttFeaturesSchedulingControlledStateChooseASourceDoc } from '@/doc/gantt/sections/features-scheduling-controlled-state/choose-a-source-doc';
import { GanttFeaturesSchedulingControlledStateOwnSessionStateDoc } from '@/doc/gantt/sections/features-scheduling-controlled-state/own-session-state-doc';
import { GanttFeaturesSchedulingControlledStateSaveCapturedContentDoc } from '@/doc/gantt/sections/features-scheduling-controlled-state/save-captured-content-doc';
import { GanttFeaturesSchedulingControlledStateWaitForTheHostDecisionDoc } from '@/doc/gantt/sections/features-scheduling-controlled-state/wait-for-the-host-decision-doc';
import { GanttFeaturesSchedulingCriticalPathCompareSchedulingDecisionsDoc } from '@/doc/gantt/sections/features-scheduling-critical-path/compare-scheduling-decisions-doc';
import { GanttFeaturesSchedulingCriticalPathInterpretSlackDoc } from '@/doc/gantt/sections/features-scheduling-critical-path/interpret-slack-doc';
import { GanttFeaturesSchedulingCriticalPathReadACalculatedTaskDoc } from '@/doc/gantt/sections/features-scheduling-critical-path/read-a-calculated-task-doc';
import { GanttFeaturesSchedulingDependenciesChooseTheRelationshipDoc } from '@/doc/gantt/sections/features-scheduling-dependencies/choose-the-relationship-doc';
import { GanttFeaturesSchedulingDependenciesLinkSelectedTasksDoc } from '@/doc/gantt/sections/features-scheduling-dependencies/link-selected-tasks-doc';
import { GanttFeaturesSchedulingDependenciesReviewALinkBeforeApplyingItDoc } from '@/doc/gantt/sections/features-scheduling-dependencies/review-a-link-before-applying-it-doc';
import { GanttFeaturesSchedulingHistoryConnectApplicationControlsDoc } from '@/doc/gantt/sections/features-scheduling-history/connect-application-controls-doc';
import { GanttFeaturesSchedulingHistoryUndoAnAcceptedEditDoc } from '@/doc/gantt/sections/features-scheduling-history/undo-an-accepted-edit-doc';
import { GanttFeaturesSchedulingHistoryUseTheKeyboardDoc } from '@/doc/gantt/sections/features-scheduling-history/use-the-keyboard-doc';
import { GanttFeaturesSchedulingTaskAuthoringAddATaskDoc } from '@/doc/gantt/sections/features-scheduling-task-authoring/add-a-task-doc';
import { GanttFeaturesSchedulingTaskAuthoringEditATaskDoc } from '@/doc/gantt/sections/features-scheduling-task-authoring/edit-a-task-doc';
import { GanttFeaturesSchedulingTaskAuthoringTryTaskAuthoringDoc } from '@/doc/gantt/sections/features-scheduling-task-authoring/try-task-authoring-doc';
import { GanttFeaturesTasksActualsAndProgressChooseAProgressMeasureDoc } from '@/doc/gantt/sections/features-tasks-actuals-and-progress/choose-a-progress-measure-doc';
import { GanttFeaturesTasksActualsAndProgressCorrectProtectedWorkExplicitlyDoc } from '@/doc/gantt/sections/features-tasks-actuals-and-progress/correct-protected-work-explicitly-doc';
import { GanttFeaturesTasksBaselinesCaptureAndShowABaselineDoc } from '@/doc/gantt/sections/features-tasks-baselines/capture-and-show-a-baseline-doc';
import { GanttFeaturesTasksBaselinesReadVarianceDoc } from '@/doc/gantt/sections/features-tasks-baselines/read-variance-doc';
import { GanttFeaturesTasksHierarchyAuthorTheOutlineDoc } from '@/doc/gantt/sections/features-tasks-hierarchy/author-the-outline-doc';
import { GanttFeaturesTasksHierarchyReadTheCurrentTreeDoc } from '@/doc/gantt/sections/features-tasks-hierarchy/read-the-current-tree-doc';
import { GanttFeaturesTasksSplitsAndMilestonesMarkAMilestoneDoc } from '@/doc/gantt/sections/features-tasks-splits-and-milestones/mark-a-milestone-doc';
import { GanttFeaturesTasksSplitsAndMilestonesSplitATaskIntoSegmentsDoc } from '@/doc/gantt/sections/features-tasks-splits-and-milestones/split-a-task-into-segments-doc';
import { GanttFeaturesTasksTaskDataDefineATaskDoc } from '@/doc/gantt/sections/features-tasks-task-data/define-a-task-doc';
import { GanttFeaturesTasksTaskDataReadCalculatedFieldsSeparatelyDoc } from '@/doc/gantt/sections/features-tasks-task-data/read-calculated-fields-separately-doc';
import { GanttFeaturesTasksTaskEditorDialogCloseAfterAcceptanceDoc } from '@/doc/gantt/sections/features-tasks-task-editor-dialog/close-after-acceptance-doc';
import { GanttFeaturesTasksTaskEditorDialogOpenTheCurrentEditorInADialogDoc } from '@/doc/gantt/sections/features-tasks-task-editor-dialog/open-the-current-editor-in-a-dialog-doc';
import { GanttFeaturesTasksTaskTooltipsChooseTheTooltipContentDoc } from '@/doc/gantt/sections/features-tasks-task-tooltips/choose-the-tooltip-content-doc';
import { GanttFeaturesTasksTaskTooltipsReadATaskTooltipDoc } from '@/doc/gantt/sections/features-tasks-task-tooltips/read-a-task-tooltip-doc';
import { GanttFeaturesTasksTaskbarStylingChooseLocalColorsDoc } from '@/doc/gantt/sections/features-tasks-taskbar-styling/choose-local-colors-doc';
import { GanttFeaturesTasksTaskbarStylingReadTheDefaultMarksDoc } from '@/doc/gantt/sections/features-tasks-taskbar-styling/read-the-default-marks-doc';
import { GanttGettingStartedArchitectureCompoundAnatomyDoc } from '@/doc/gantt/sections/getting-started-architecture/compound-anatomy-doc';
import { GanttGettingStartedArchitectureDataModelDoc } from '@/doc/gantt/sections/getting-started-architecture/data-model-doc';
import { GanttGettingStartedArchitectureDefiningAPlanDoc } from '@/doc/gantt/sections/getting-started-architecture/defining-a-plan-doc';
import { GanttGettingStartedArchitectureFeatureSurfaceDoc } from '@/doc/gantt/sections/getting-started-architecture/feature-surface-doc';
import { GanttGettingStartedArchitectureFirstGanttPlanDoc } from '@/doc/gantt/sections/getting-started-architecture/first-gantt-plan-doc';
import { GanttGettingStartedArchitectureInitializeAndCleanUpDoc } from '@/doc/gantt/sections/getting-started-architecture/initialize-and-clean-up-doc';
import { GanttGettingStartedArchitectureRelatedDocsDoc } from '@/doc/gantt/sections/getting-started-architecture/related-docs-doc';
import { GanttGettingStartedArchitectureRuntimeModelDoc } from '@/doc/gantt/sections/getting-started-architecture/runtime-model-doc';
import { GanttGettingStartedArchitectureStateOwnershipDoc } from '@/doc/gantt/sections/getting-started-architecture/state-ownership-doc';
import { GanttGettingStartedArchitectureUsageDoc } from '@/doc/gantt/sections/getting-started-architecture/usage-doc';
import { GanttGettingStartedArchitectureViewStateAndRenderingDoc } from '@/doc/gantt/sections/getting-started-architecture/view-state-and-rendering-doc';
import { GanttGettingStartedLlmsContextPacksDoc } from '@/doc/gantt/sections/getting-started-llms/context-packs-doc';
import { GanttGettingStartedLlmsDemoSourceDoc } from '@/doc/gantt/sections/getting-started-llms/demo-source-doc';
import { GanttGettingStartedLlmsGanttPagesDoc } from '@/doc/gantt/sections/getting-started-llms/gantt-pages-doc';
import { GanttGettingStartedLlmsGuardrailsDoc } from '@/doc/gantt/sections/getting-started-llms/guardrails-doc';
import { GanttGettingStartedLlmsOutputChecklistDoc } from '@/doc/gantt/sections/getting-started-llms/output-checklist-doc';
import { GanttGettingStartedLlmsOverviewDoc } from '@/doc/gantt/sections/getting-started-llms/overview-doc';
import { GanttGettingStartedLlmsPromptingPatternDoc } from '@/doc/gantt/sections/getting-started-llms/prompting-pattern-doc';
import { GanttGettingStartedLlmsRelatedDocsDoc } from '@/doc/gantt/sections/getting-started-llms/related-docs-doc';
import { GanttGettingStartedLlmsUsageDoc } from '@/doc/gantt/sections/getting-started-llms/usage-doc';
import { GanttGettingStartedSetupDependenciesDoc } from '@/doc/gantt/sections/getting-started-setup/dependencies-doc';
import { GanttGettingStartedSetupFirstGanttPlanDoc } from '@/doc/gantt/sections/getting-started-setup/first-gantt-plan-doc';
import { GanttGettingStartedSetupImportDoc } from '@/doc/gantt/sections/getting-started-setup/import-doc';
import { GanttGettingStartedSetupInstallationDoc } from '@/doc/gantt/sections/getting-started-setup/installation-doc';
import { GanttGettingStartedSetupLicenseDoc } from '@/doc/gantt/sections/getting-started-setup/license-doc';
import { GanttGettingStartedSetupNextStepsDoc } from '@/doc/gantt/sections/getting-started-setup/next-steps-doc';
import { GanttGettingStartedSetupQuickstartsDoc } from '@/doc/gantt/sections/getting-started-setup/quickstarts-doc';
import { GanttGettingStartedSetupRelatedDocsDoc } from '@/doc/gantt/sections/getting-started-setup/related-docs-doc';
import { GanttGettingStartedSetupStylesDoc } from '@/doc/gantt/sections/getting-started-setup/styles-doc';
import { GanttGettingStartedSetupUiPartsDoc } from '@/doc/gantt/sections/getting-started-setup/ui-parts-doc';
import { GanttGettingStartedSetupUsageDoc } from '@/doc/gantt/sections/getting-started-setup/usage-doc';
import { GanttGroupingResourceRecordsChooseAResourceScopeDoc } from '@/doc/gantt/sections/grouping-resource-records/choose-a-resource-scope-doc';
import { GanttGroupingResourceRecordsDescribeAvailabilityAndCapacityDoc } from '@/doc/gantt/sections/grouping-resource-records/describe-availability-and-capacity-doc';
import { GanttGroupingTaskProjectionChangeTheViewDoc } from '@/doc/gantt/sections/grouping-task-projection/change-the-view-doc';
import { GanttGroupingTaskProjectionFilterByAColumnValueDoc } from '@/doc/gantt/sections/grouping-task-projection/filter-by-a-column-value-doc';
import { GanttGroupingTaskProjectionPreserveAValidLayoutDoc } from '@/doc/gantt/sections/grouping-task-projection/preserve-a-valid-layout-doc';
import { GanttOverviewGanttDoc } from '@/doc/gantt/sections/overview/gantt-doc';
import { GanttReferenceAccessibilityAriaOwnershipDoc } from '@/doc/gantt/sections/reference-accessibility/aria-ownership-doc';
import { GanttReferenceAccessibilityCustomUiChecklistDoc } from '@/doc/gantt/sections/reference-accessibility/custom-ui-checklist-doc';
import { GanttReferenceAccessibilityDiagnosticsAndPersistenceDoc } from '@/doc/gantt/sections/reference-accessibility/diagnostics-and-persistence-doc';
import { GanttReferenceAccessibilityFocusDoc } from '@/doc/gantt/sections/reference-accessibility/focus-doc';
import { GanttReferenceAccessibilityImportDoc } from '@/doc/gantt/sections/reference-accessibility/import-doc';
import { GanttReferenceAccessibilityKeyboardDoc } from '@/doc/gantt/sections/reference-accessibility/keyboard-doc';
import { GanttReferenceAccessibilityLabelsDoc } from '@/doc/gantt/sections/reference-accessibility/labels-doc';
import { GanttReferenceAccessibilityOverlaysDoc } from '@/doc/gantt/sections/reference-accessibility/overlays-doc';
import { GanttReferenceAccessibilityQualificationBoundaryDoc } from '@/doc/gantt/sections/reference-accessibility/qualification-boundary-doc';
import { GanttReferenceAccessibilityRelatedDocsDoc } from '@/doc/gantt/sections/reference-accessibility/related-docs-doc';
import { GanttReferenceAccessibilityTryVirtualFocusDoc } from '@/doc/gantt/sections/reference-accessibility/try-virtual-focus-doc';
import { GanttReferenceApiApiDoc } from '@/doc/gantt/sections/reference-api/api-doc';
import { GanttReferenceApiContextActionsAndHandlesDoc } from '@/doc/gantt/sections/reference-api/context-actions-and-handles-doc';
import { GanttReferenceApiDefaultGridColumnsDoc } from '@/doc/gantt/sections/reference-api/default-grid-columns-doc';
import { GanttReferenceApiEntriesDoc } from '@/doc/gantt/sections/reference-api/entries-doc';
import { GanttReferenceApiFormModelsDoc } from '@/doc/gantt/sections/reference-api/form-models-doc';
import { GanttReferenceApiImportDoc } from '@/doc/gantt/sections/reference-api/import-doc';
import { GanttReferenceApiNotificationsDoc } from '@/doc/gantt/sections/reference-api/notifications-doc';
import { GanttReferenceApiRelatedDocsDoc } from '@/doc/gantt/sections/reference-api/related-docs-doc';
import { GanttReferenceApiRootBindingsDoc } from '@/doc/gantt/sections/reference-api/root-bindings-doc';
import { GanttReferenceApiTemplateSelectorsDoc } from '@/doc/gantt/sections/reference-api/template-selectors-doc';
import { GanttReferenceApiWorkingCompositionDoc } from '@/doc/gantt/sections/reference-api/working-composition-doc';
import { GanttReferenceCalendarsQuantitiesActualsProgressAndBaselinesDoc } from '@/doc/gantt/sections/reference-calendars-quantities/actuals-progress-and-baselines-doc';
import { GanttReferenceCalendarsQuantitiesCalendarsAndZonesDoc } from '@/doc/gantt/sections/reference-calendars-quantities/calendars-and-zones-doc';
import { GanttReferenceCalendarsQuantitiesConflictsAndReadinessDoc } from '@/doc/gantt/sections/reference-calendars-quantities/conflicts-and-readiness-doc';
import { GanttReferenceCalendarsQuantitiesDurationAndWorkDoc } from '@/doc/gantt/sections/reference-calendars-quantities/duration-and-work-doc';
import { GanttReferenceCalendarsQuantitiesResourcesAndEffortDoc } from '@/doc/gantt/sections/reference-calendars-quantities/resources-and-effort-doc';
import { GanttReferenceCompatibilityCompletePlanOutputDoc } from '@/doc/gantt/sections/reference-compatibility/complete-plan-output-doc';
import { GanttReferenceCompatibilityDeferredBehaviorDoc } from '@/doc/gantt/sections/reference-compatibility/deferred-behavior-doc';
import { GanttReferenceCompatibilityInterchangeProfilesDoc } from '@/doc/gantt/sections/reference-compatibility/interchange-profiles-doc';
import { GanttReferenceCompatibilityNativeDocumentDoc } from '@/doc/gantt/sections/reference-compatibility/native-document-doc';
import { GanttReferenceCompatibilityPackageEntriesDoc } from '@/doc/gantt/sections/reference-compatibility/package-entries-doc';
import { GanttReferenceDataAttributesDataAttributesDoc } from '@/doc/gantt/sections/reference-data-attributes/data-attributes-doc';
import { GanttReferenceDataAttributesImportDoc } from '@/doc/gantt/sections/reference-data-attributes/import-doc';
import { GanttReferenceDataAttributesRelatedDocsDoc } from '@/doc/gantt/sections/reference-data-attributes/related-docs-doc';
import { GanttReferenceDataAttributesStateAttributesDoc } from '@/doc/gantt/sections/reference-data-attributes/state-attributes-doc';
import { GanttReferenceDataAttributesStylingDoc } from '@/doc/gantt/sections/reference-data-attributes/styling-doc';
import { GanttReferenceDataAttributesTestingDoc } from '@/doc/gantt/sections/reference-data-attributes/testing-doc';
import { GanttReferenceEventsDataChangesDoc } from '@/doc/gantt/sections/reference-events/data-changes-doc';
import { GanttReferenceEventsEditingDoc } from '@/doc/gantt/sections/reference-events/editing-doc';
import { GanttReferenceEventsEventsDoc } from '@/doc/gantt/sections/reference-events/events-doc';
import { GanttReferenceEventsImportDoc } from '@/doc/gantt/sections/reference-events/import-doc';
import { GanttReferenceEventsInteractionDoc } from '@/doc/gantt/sections/reference-events/interaction-doc';
import { GanttReferenceEventsNavigationDoc } from '@/doc/gantt/sections/reference-events/navigation-doc';
import { GanttReferenceEventsObserveALinkReviewDoc } from '@/doc/gantt/sections/reference-events/observe-a-link-review-doc';
import { GanttReferenceEventsRelatedDocsDoc } from '@/doc/gantt/sections/reference-events/related-docs-doc';
import { GanttReferenceInternationalizationCompareDisplaySettingsDoc } from '@/doc/gantt/sections/reference-internationalization/compare-display-settings-doc';
import { GanttReferenceInternationalizationRootSettingsDoc } from '@/doc/gantt/sections/reference-internationalization/root-settings-doc';
import { GanttReferenceInternationalizationRuntimeAndExportTextDoc } from '@/doc/gantt/sections/reference-internationalization/runtime-and-export-text-doc';
import { GanttReferenceKeyboardEditorDoc } from '@/doc/gantt/sections/reference-keyboard/editor-doc';
import { GanttReferenceKeyboardExpandOrCollapseTasksInTheGridDoc } from '@/doc/gantt/sections/reference-keyboard/expand-or-collapse-tasks-in-the-grid-doc';
import { GanttReferenceKeyboardGridAndTimelineNavigationDoc } from '@/doc/gantt/sections/reference-keyboard/grid-and-timeline-navigation-doc';
import { GanttReferenceKeyboardInsertDeleteAndMoveRowsDoc } from '@/doc/gantt/sections/reference-keyboard/insert-delete-and-move-rows-doc';
import { GanttReferenceKeyboardLastColumnHeaderDoc } from '@/doc/gantt/sections/reference-keyboard/last-column-header-doc';
import { GanttReferenceKeyboardMoveOrResizeTaskBarsInTheTimelineDoc } from '@/doc/gantt/sections/reference-keyboard/move-or-resize-task-bars-in-the-timeline-doc';
import { GanttReferenceKeyboardNavigateTimelineDependenciesDoc } from '@/doc/gantt/sections/reference-keyboard/navigate-timeline-dependencies-doc';
import { GanttReferenceKeyboardResizeColumnsAndPanesDoc } from '@/doc/gantt/sections/reference-keyboard/resize-columns-and-panes-doc';
import { GanttReferenceKeyboardSelectTasksDoc } from '@/doc/gantt/sections/reference-keyboard/select-tasks-doc';
import { GanttReferenceKeyboardToolbarDoc } from '@/doc/gantt/sections/reference-keyboard/toolbar-doc';
import { GanttReferenceKeyboardTryTheShortcutsDoc } from '@/doc/gantt/sections/reference-keyboard/try-the-shortcuts-doc';
import { GanttReferenceKeyboardUndoAndRedoDoc } from '@/doc/gantt/sections/reference-keyboard/undo-and-redo-doc';
import { GanttReferencePerformanceAcceptedTaskUpdatesDoc } from '@/doc/gantt/sections/reference-performance/accepted-task-updates-doc';
import { GanttReferencePerformanceInspectTheRenderingWindowDoc } from '@/doc/gantt/sections/reference-performance/inspect-the-rendering-window-doc';
import { GanttReferencePerformanceMeasurementBoundariesDoc } from '@/doc/gantt/sections/reference-performance/measurement-boundaries-doc';
import { GanttReferencePerformancePerformanceDoc } from '@/doc/gantt/sections/reference-performance/performance-doc';
import { GanttReferencePerformanceRelatedDocsDoc } from '@/doc/gantt/sections/reference-performance/related-docs-doc';
import { GanttReferencePerformanceUsageDoc } from '@/doc/gantt/sections/reference-performance/usage-doc';
import { GanttReferencePerformanceWorkerOwnershipDoc } from '@/doc/gantt/sections/reference-performance/worker-ownership-doc';
import { GanttReferenceResponsiveBehaviorColumnWidthsDoc } from '@/doc/gantt/sections/reference-responsive-behavior/column-widths-doc';
import { GanttReferenceResponsiveBehaviorImportDoc } from '@/doc/gantt/sections/reference-responsive-behavior/import-doc';
import { GanttReferenceResponsiveBehaviorInspectALockedColumnDoc } from '@/doc/gantt/sections/reference-responsive-behavior/inspect-a-locked-column-doc';
import { GanttReferenceResponsiveBehaviorLayoutRulesDoc } from '@/doc/gantt/sections/reference-responsive-behavior/layout-rules-doc';
import { GanttReferenceResponsiveBehaviorMobileGuidanceDoc } from '@/doc/gantt/sections/reference-responsive-behavior/mobile-guidance-doc';
import { GanttReferenceResponsiveBehaviorRelatedDocsDoc } from '@/doc/gantt/sections/reference-responsive-behavior/related-docs-doc';
import { GanttReferenceResponsiveBehaviorScrollOwnershipDoc } from '@/doc/gantt/sections/reference-responsive-behavior/scroll-ownership-doc';
import { GanttReferenceResponsiveBehaviorTimelineDoc } from '@/doc/gantt/sections/reference-responsive-behavior/timeline-doc';
import { GanttReferenceSlotsContextsAcceptedSnapshotsAndRollupProgressDoc } from '@/doc/gantt/sections/reference-slots-contexts/accepted-snapshots-and-rollup-progress-doc';
import { GanttReferenceSlotsContextsCompositionRegionsDoc } from '@/doc/gantt/sections/reference-slots-contexts/composition-regions-doc';
import { GanttReferenceSlotsContextsContextInjectionDoc } from '@/doc/gantt/sections/reference-slots-contexts/context-injection-doc';
import { GanttReferenceSlotsContextsImportsDoc } from '@/doc/gantt/sections/reference-slots-contexts/imports-doc';
import { GanttReferenceSlotsContextsObserveATemplateMatchDoc } from '@/doc/gantt/sections/reference-slots-contexts/observe-a-template-match-doc';
import { GanttReferenceSlotsContextsOwnershipRulesDoc } from '@/doc/gantt/sections/reference-slots-contexts/ownership-rules-doc';
import { GanttReferenceSlotsContextsRelatedDocsDoc } from '@/doc/gantt/sections/reference-slots-contexts/related-docs-doc';
import { GanttReferenceSlotsContextsScopeOrderDoc } from '@/doc/gantt/sections/reference-slots-contexts/scope-order-doc';
import { GanttReferenceSlotsContextsSemanticDefinitionsDoc } from '@/doc/gantt/sections/reference-slots-contexts/semantic-definitions-doc';
import { GanttReferenceThemingColorModesDoc } from '@/doc/gantt/sections/reference-theming/color-modes-doc';
import { GanttReferenceThemingCssVariablesDoc } from '@/doc/gantt/sections/reference-theming/css-variables-doc';
import { GanttReferenceThemingCustomThemeDoc } from '@/doc/gantt/sections/reference-theming/custom-theme-doc';
import { GanttReferenceThemingRelatedDocsDoc } from '@/doc/gantt/sections/reference-theming/related-docs-doc';
import { GanttReferenceThemingSelectorStrategyDoc } from '@/doc/gantt/sections/reference-theming/selector-strategy-doc';
import { GanttReferenceThemingStylesDoc } from '@/doc/gantt/sections/reference-theming/styles-doc';
import { GanttReferenceTreeShakingCompleteGanttDoc } from '@/doc/gantt/sections/reference-tree-shaking/complete-gantt-doc';
import { GanttReferenceTreeShakingMeasureTheResultDoc } from '@/doc/gantt/sections/reference-tree-shaking/measure-the-result-doc';
import { GanttReferenceTreeShakingOptionalEntriesDoc } from '@/doc/gantt/sections/reference-tree-shaking/optional-entries-doc';
import { GanttReferenceTreeShakingPickAnImportStrategyDoc } from '@/doc/gantt/sections/reference-tree-shaking/pick-an-import-strategy-doc';
import { GanttReferenceTreeShakingRelatedDocsDoc } from '@/doc/gantt/sections/reference-tree-shaking/related-docs-doc';
import { GanttReferenceTreeShakingRouteLevelLoadingDoc } from '@/doc/gantt/sections/reference-tree-shaking/route-level-loading-doc';
import { GanttReferenceTreeShakingStandalonePartsDoc } from '@/doc/gantt/sections/reference-tree-shaking/standalone-parts-doc';
import { GanttReferenceTreeShakingUiPartsDoc } from '@/doc/gantt/sections/reference-tree-shaking/ui-parts-doc';
import { GanttViewsResourceWorkloadReadTheWorkloadDoc } from '@/doc/gantt/sections/views-resource-workload/read-the-workload-doc';
import { GanttViewsResourceWorkloadSwitchViewsDoc } from '@/doc/gantt/sections/views-resource-workload/switch-views-doc';
import { GanttViewsTaskWorkspaceComposeTheWorkspaceDoc } from '@/doc/gantt/sections/views-task-workspace/compose-the-workspace-doc';
import { GanttViewsTaskWorkspaceControlExpansionDoc } from '@/doc/gantt/sections/views-task-workspace/control-expansion-doc';
import { GanttViewsTimelineScalesFindATaskOutsideTheVisibleTimeWindowDoc } from '@/doc/gantt/sections/views-timeline-scales/find-a-task-outside-the-visible-time-window-doc';
import { GanttViewsTimelineScalesSetTheScaleAndWidthDoc } from '@/doc/gantt/sections/views-timeline-scales/set-the-scale-and-width-doc';

@Component({
    template: `<app-doc
        docTitle="Angular Gantt Component - Optimus UI"
        header="Gantt"
        description="Plan projects with a synchronized task grid and timeline, scheduling dependencies, and resource views."
        [docs]="docs"
        [apiDocs]="['Gantt']"
        themeDocs="gantt"
        [lazySections]="true"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttDemo {
    docs = [
        {
            id: 'overview',
            label: 'Overview',
            children: [{ id: 'overview-section', label: 'Gantt', component: GanttOverviewGanttDoc }]
        },
        {
            id: 'getting-started',
            label: 'Getting Started',
            children: [
                { id: 'getting-started-architecture-usage', label: 'Architecture: Usage', component: GanttGettingStartedArchitectureUsageDoc },
                { id: 'getting-started-architecture-runtime-model', label: 'Architecture: Runtime Model', component: GanttGettingStartedArchitectureRuntimeModelDoc },
                { id: 'getting-started-architecture-first-gantt-plan', label: 'Architecture: First Gantt Plan', component: GanttGettingStartedArchitectureFirstGanttPlanDoc },
                { id: 'getting-started-architecture-defining-a-plan', label: 'Architecture: Defining a plan', component: GanttGettingStartedArchitectureDefiningAPlanDoc },
                { id: 'getting-started-architecture-data-model', label: 'Architecture: Data Model', component: GanttGettingStartedArchitectureDataModelDoc },
                { id: 'getting-started-architecture-state-ownership', label: 'Architecture: State Ownership', component: GanttGettingStartedArchitectureStateOwnershipDoc },
                { id: 'getting-started-architecture-compound-anatomy', label: 'Architecture: Compound Anatomy', component: GanttGettingStartedArchitectureCompoundAnatomyDoc },
                { id: 'getting-started-architecture-lifecycle-and-view-state', label: 'Architecture: View State and Rendering', component: GanttGettingStartedArchitectureViewStateAndRenderingDoc },
                { id: 'getting-started-architecture-initialize-and-clean-up', label: 'Architecture: Initialize and Clean Up', component: GanttGettingStartedArchitectureInitializeAndCleanUpDoc },
                { id: 'getting-started-architecture-feature-surface', label: 'Architecture: Feature Surface', component: GanttGettingStartedArchitectureFeatureSurfaceDoc },
                { id: 'getting-started-architecture-related-docs', label: 'Architecture: Related Docs', component: GanttGettingStartedArchitectureRelatedDocsDoc },
                { id: 'getting-started-llms-overview', label: 'LLMs: Overview', component: GanttGettingStartedLlmsOverviewDoc },
                { id: 'getting-started-llms-choose-the-documentation', label: 'LLMs: Usage', component: GanttGettingStartedLlmsUsageDoc },
                { id: 'getting-started-llms-gantt-pages', label: 'LLMs: Gantt Pages', component: GanttGettingStartedLlmsGanttPagesDoc },
                { id: 'getting-started-llms-context-packs', label: 'LLMs: Context Packs', component: GanttGettingStartedLlmsContextPacksDoc },
                { id: 'getting-started-llms-include-the-example-and-api', label: 'LLMs: Demo Source', component: GanttGettingStartedLlmsDemoSourceDoc },
                { id: 'getting-started-llms-guardrails', label: 'LLMs: Guardrails', component: GanttGettingStartedLlmsGuardrailsDoc },
                { id: 'getting-started-llms-ask-for-the-contract-you-need', label: 'LLMs: Prompting Pattern', component: GanttGettingStartedLlmsPromptingPatternDoc },
                { id: 'getting-started-llms-output-checklist', label: 'LLMs: Output Checklist', component: GanttGettingStartedLlmsOutputChecklistDoc },
                { id: 'getting-started-llms-related-docs', label: 'LLMs: Related Docs', component: GanttGettingStartedLlmsRelatedDocsDoc },
                { id: 'getting-started-setup-install-the-runtime', label: 'Setup: Installation', component: GanttGettingStartedSetupInstallationDoc },
                { id: 'getting-started-setup-import', label: 'Setup: Import', component: GanttGettingStartedSetupImportDoc },
                { id: 'getting-started-setup-dependencies', label: 'Setup: Dependencies', component: GanttGettingStartedSetupDependenciesDoc },
                { id: 'getting-started-setup-register-your-license', label: 'Setup: License', component: GanttGettingStartedSetupLicenseDoc },
                { id: 'getting-started-setup-load-styles-and-providers', label: 'Setup: Styles', component: GanttGettingStartedSetupStylesDoc },
                { id: 'getting-started-setup-first-gantt-plan', label: 'Setup: First Gantt Plan', component: GanttGettingStartedSetupFirstGanttPlanDoc },
                { id: 'getting-started-setup-ui-parts', label: 'Setup: UI Parts', component: GanttGettingStartedSetupUiPartsDoc },
                { id: 'getting-started-setup-usage', label: 'Setup: Usage', component: GanttGettingStartedSetupUsageDoc },
                { id: 'getting-started-setup-quickstarts', label: 'Setup: Quickstarts', component: GanttGettingStartedSetupQuickstartsDoc },
                { id: 'getting-started-setup-next-steps', label: 'Setup: Next Steps', component: GanttGettingStartedSetupNextStepsDoc },
                { id: 'getting-started-setup-related-docs', label: 'Setup: Related Docs', component: GanttGettingStartedSetupRelatedDocsDoc }
            ]
        },
        {
            id: 'features-availability',
            label: 'Features - Availability',
            children: [
                { id: 'features-availability-calendar-exceptions-add-an-override', label: 'Calendar exceptions: Add an override', component: GanttFeaturesAvailabilityCalendarExceptionsAddAnOverrideDoc },
                { id: 'features-availability-calendar-exceptions-check-the-accepted-schedule', label: 'Calendar exceptions: Check the accepted schedule', component: GanttFeaturesAvailabilityCalendarExceptionsCheckTheAcceptedScheduleDoc },
                { id: 'features-availability-shifts-and-working-time-enter-a-shift', label: 'Shifts and working time: Enter a shift', component: GanttFeaturesAvailabilityShiftsAndWorkingTimeEnterAShiftDoc },
                { id: 'features-availability-shifts-and-working-time-read-the-quantities', label: 'Shifts and working time: Read the quantities', component: GanttFeaturesAvailabilityShiftsAndWorkingTimeReadTheQuantitiesDoc },
                { id: 'features-availability-working-calendars-pick-the-calendars', label: 'Working calendars: Pick the calendars', component: GanttFeaturesAvailabilityWorkingCalendarsPickTheCalendarsDoc },
                { id: 'features-availability-working-calendars-resolve-inherited-rules', label: 'Working calendars: Resolve inherited rules', component: GanttFeaturesAvailabilityWorkingCalendarsResolveInheritedRulesDoc },
                { id: 'features-availability-working-calendars-compare-calendar-precedence', label: 'Working calendars: Compare calendar precedence', component: GanttFeaturesAvailabilityWorkingCalendarsCompareCalendarPrecedenceDoc }
            ]
        },
        {
            id: 'features-customization',
            label: 'Features - Customization',
            children: [
                { id: 'features-customization-cells-headers-declare-columns', label: 'Customize columns, cells, and headers: Declare columns', component: GanttFeaturesCustomizationCellsHeadersDeclareColumnsDoc },
                { id: 'features-customization-cells-headers-define-inner-content', label: 'Customize columns, cells, and headers: Define inner content', component: GanttFeaturesCustomizationCellsHeadersDefineInnerContentDoc },
                {
                    id: 'features-customization-cells-headers-add-phases-to-the-timeline-header',
                    label: 'Customize columns, cells, and headers: Add phases to the timeline header',
                    component: GanttFeaturesCustomizationCellsHeadersAddPhasesToTheTimelineHeaderDoc
                },
                { id: 'features-customization-definition-matching-pick-the-selector-key', label: 'Choose a template and fallback: Pick the selector key', component: GanttFeaturesCustomizationDefinitionMatchingPickTheSelectorKeyDoc },
                {
                    id: 'features-customization-definition-matching-resolve-two-definitions-for-the-same-column',
                    label: 'Choose a template and fallback: Resolve two definitions for the same column',
                    component: GanttFeaturesCustomizationDefinitionMatchingResolveTwoDefinitionsForTheSameColumnDoc
                },
                { id: 'features-customization-definition-matching-match-editor-fields', label: 'Choose a template and fallback: Match editor fields', component: GanttFeaturesCustomizationDefinitionMatchingMatchEditorFieldsDoc },
                {
                    id: 'features-customization-definition-matching-read-the-nearest-owners-context',
                    label: "Choose a template and fallback: Read the nearest owner's context",
                    component: GanttFeaturesCustomizationDefinitionMatchingReadTheNearestOwnersContextDoc
                },
                { id: 'features-customization-diagnostics-reveal-the-affected-task', label: 'Customize plan diagnostics: Reveal the affected task', component: GanttFeaturesCustomizationDiagnosticsRevealTheAffectedTaskDoc },
                {
                    id: 'features-customization-diagnostics-resolve-a-deadline-warning-from-a-review-queue',
                    label: 'Customize plan diagnostics: Resolve a deadline warning from a review queue',
                    component: GanttFeaturesCustomizationDiagnosticsResolveADeadlineWarningFromAReviewQueueDoc
                },
                { id: 'features-customization-editor-edit-a-task-name', label: 'Customize the task editor: Edit a task name', component: GanttFeaturesCustomizationEditorEditATaskNameDoc },
                { id: 'features-customization-editor-update-physical-completion', label: 'Customize the task editor: Update physical completion', component: GanttFeaturesCustomizationEditorUpdatePhysicalCompletionDoc },
                { id: 'features-customization-editor-build-an-editor-from-a-form-model', label: 'Customize the task editor: Build an editor from a form model', component: GanttFeaturesCustomizationEditorBuildAnEditorFromAFormModelDoc },
                { id: 'features-customization-resource-ui-define-a-resource-row', label: 'Customize resource rows: Define a resource row', component: GanttFeaturesCustomizationResourceUiDefineAResourceRowDoc },
                {
                    id: 'features-customization-resource-ui-add-dispatch-details-by-resource-kind',
                    label: 'Customize resource rows: Add dispatch details by resource kind',
                    component: GanttFeaturesCustomizationResourceUiAddDispatchDetailsByResourceKindDoc
                },
                { id: 'features-customization-style-apply-an-override-to-one-chart', label: 'Scope style overrides: Apply an override to one chart', component: GanttFeaturesCustomizationStyleApplyAnOverrideToOneChartDoc },
                { id: 'features-customization-style-pin-the-timeline-marker', label: 'Scope style overrides: Pin the timeline marker', component: GanttFeaturesCustomizationStylePinTheTimelineMarkerDoc },
                { id: 'features-customization-style-style-tasks-and-dependencies', label: 'Scope style overrides: Style tasks and dependencies', component: GanttFeaturesCustomizationStyleStyleTasksAndDependenciesDoc },
                {
                    id: 'features-customization-style-distinguish-approved-dates-from-the-forecast',
                    label: 'Scope style overrides: Distinguish approved dates from the forecast',
                    component: GanttFeaturesCustomizationStyleDistinguishApprovedDatesFromTheForecastDoc
                },
                { id: 'features-customization-taskbar-templates-define-content-by-task-kind', label: 'Task bar templates: Define content by task kind', component: GanttFeaturesCustomizationTaskbarTemplatesDefineContentByTaskKindDoc },
                { id: 'features-customization-taskbar-templates-draw-a-phase-rollup-bracket', label: 'Task bar templates: Draw a phase rollup bracket', component: GanttFeaturesCustomizationTaskbarTemplatesDrawAPhaseRollupBracketDoc },
                { id: 'features-customization-taskbar-templates-paint-an-individual-task-kind', label: 'Task bar templates: Paint an individual task kind', component: GanttFeaturesCustomizationTaskbarTemplatesPaintAnIndividualTaskKindDoc },
                { id: 'features-customization-taskbar-templates-bind-a-custom-bar-to-a-report', label: 'Task bar templates: Bind a custom bar to a report', component: GanttFeaturesCustomizationTaskbarTemplatesBindACustomBarToAReportDoc },
                { id: 'features-customization-toolbar-add-a-copied-toolbar', label: 'Customize the toolbar: Add a copied toolbar', component: GanttFeaturesCustomizationToolbarAddACopiedToolbarDoc },
                { id: 'features-customization-toolbar-supply-a-definition', label: 'Customize the toolbar: Supply a definition', component: GanttFeaturesCustomizationToolbarSupplyADefinitionDoc },
                { id: 'features-customization-toolbar-filter-the-plan-from-the-toolbar', label: 'Customize the toolbar: Filter the plan from the toolbar', component: GanttFeaturesCustomizationToolbarFilterThePlanFromTheToolbarDoc },
                { id: 'features-customization-tooltips-add-a-review-tooltip', label: 'Customize task tooltips: Add a review tooltip', component: GanttFeaturesCustomizationTooltipsAddAReviewTooltipDoc },
                { id: 'features-customization-tooltips-style-the-tooltip-panel', label: 'Customize task tooltips: Style the tooltip panel', component: GanttFeaturesCustomizationTooltipsStyleTheTooltipPanelDoc },
                { id: 'features-customization-tooltips-show-the-milestone-handoff', label: 'Customize task tooltips: Show the milestone handoff', component: GanttFeaturesCustomizationTooltipsShowTheMilestoneHandoffDoc },
                { id: 'features-customization-ui-parts-usage', label: 'UI Parts: Usage', component: GanttFeaturesCustomizationUiPartsUsageDoc },
                { id: 'features-customization-ui-parts-choose-a-layer', label: 'UI Parts: Choose a Layer', component: GanttFeaturesCustomizationUiPartsChooseALayerDoc },
                { id: 'features-customization-ui-parts-cli-add', label: 'UI Parts: CLI Add', component: GanttFeaturesCustomizationUiPartsCliAddDoc },
                { id: 'features-customization-ui-parts-installable-parts', label: 'UI Parts: Installable Parts', component: GanttFeaturesCustomizationUiPartsInstallablePartsDoc },
                { id: 'features-customization-ui-parts-toolbar-controls', label: 'UI Parts: Toolbar controls', component: GanttFeaturesCustomizationUiPartsToolbarControlsDoc },
                { id: 'features-customization-ui-parts-task-editor-tabs', label: 'UI Parts: Task editor tabs', component: GanttFeaturesCustomizationUiPartsTaskEditorTabsDoc },
                { id: 'features-customization-ui-parts-styles', label: 'UI Parts: Styles', component: GanttFeaturesCustomizationUiPartsStylesDoc },
                { id: 'features-customization-ui-parts-try-the-parts', label: 'UI Parts: Try the Parts', component: GanttFeaturesCustomizationUiPartsTryThePartsDoc },
                { id: 'features-customization-ui-parts-related-docs', label: 'UI Parts: Related Docs', component: GanttFeaturesCustomizationUiPartsRelatedDocsDoc }
            ]
        },
        {
            id: 'features-data-export',
            label: 'Features - Data Export',
            children: [
                { id: 'features-data-export-interchange-preview-and-apply-a-file', label: 'Import and export data: Preview and apply a file', component: GanttFeaturesDataExportInterchangePreviewAndApplyAFileDoc },
                { id: 'features-data-export-interchange-microsoft-project-xml-field-profile', label: 'Import and export data: Microsoft Project XML field profile', component: GanttFeaturesDataExportInterchangeMicrosoftProjectXmlFieldProfileDoc },
                { id: 'features-data-export-interchange-xlsx-data-workbook', label: 'Import and export data: XLSX data workbook', component: GanttFeaturesDataExportInterchangeXlsxDataWorkbookDoc },
                { id: 'features-data-export-interchange-map-a-csv-table', label: 'Import and export data: Map a CSV table', component: GanttFeaturesDataExportInterchangeMapACsvTableDoc },
                { id: 'features-data-export-interchange-bound-parsing-and-cancel-work', label: 'Import and export data: Bound parsing and cancel work', component: GanttFeaturesDataExportInterchangeBoundParsingAndCancelWorkDoc },
                { id: 'features-data-export-portable-content-bind-representation-ids', label: 'Include custom content in reports: Bind representation IDs', component: GanttFeaturesDataExportPortableContentBindRepresentationIdsDoc },
                {
                    id: 'features-data-export-portable-content-review-what-leaves-the-application',
                    label: 'Include custom content in reports: Review what leaves the application',
                    component: GanttFeaturesDataExportPortableContentReviewWhatLeavesTheApplicationDoc
                },
                {
                    id: 'features-data-export-portable-content-bind-a-live-template-to-a-provider',
                    label: 'Include custom content in reports: Bind a live template to a provider',
                    component: GanttFeaturesDataExportPortableContentBindALiveTemplateToAProviderDoc
                },
                {
                    id: 'features-data-export-print-review-printing-before-opening-the-dialog',
                    label: 'Prepare a printable plan: Review printing before opening the dialog',
                    component: GanttFeaturesDataExportPrintReviewPrintingBeforeOpeningTheDialogDoc
                },
                { id: 'features-data-export-print-print-and-close-explicitly', label: 'Prepare a printable plan: Print and close explicitly', component: GanttFeaturesDataExportPrintPrintAndCloseExplicitlyDoc },
                { id: 'features-data-export-visual-output-review-the-complete-report', label: 'Export a visual report: Review the complete report', component: GanttFeaturesDataExportVisualOutputReviewTheCompleteReportDoc },
                { id: 'features-data-export-visual-output-capture-one-root-and-revision', label: 'Export a visual report: Capture one root and revision', component: GanttFeaturesDataExportVisualOutputCaptureOneRootAndRevisionDoc },
                {
                    id: 'features-data-export-visual-output-portable-content-and-private-operation',
                    label: 'Export a visual report: Portable content and private operation',
                    component: GanttFeaturesDataExportVisualOutputPortableContentAndPrivateOperationDoc
                },
                { id: 'features-data-export-visual-output-format-profile-and-limits', label: 'Export a visual report: Format profile and limits', component: GanttFeaturesDataExportVisualOutputFormatProfileAndLimitsDoc },
                { id: 'features-data-export-visual-output-prepare-and-close-print', label: 'Export a visual report: Prepare and close print', component: GanttFeaturesDataExportVisualOutputPrepareAndClosePrintDoc }
            ]
        },
        {
            id: 'features-interaction',
            label: 'Features - Interaction',
            children: [
                { id: 'features-interaction-clipboard-capture-the-selected-tasks', label: 'Copy tasks and preview a paste: Capture the selected tasks', component: GanttFeaturesInteractionClipboardCaptureTheSelectedTasksDoc },
                { id: 'features-interaction-clipboard-map-and-preview-text', label: 'Copy tasks and preview a paste: Map and preview text', component: GanttFeaturesInteractionClipboardMapAndPreviewTextDoc },
                { id: 'features-interaction-drag-drop-move-a-task-bar', label: 'Move tasks: Move a task bar', component: GanttFeaturesInteractionDragDropMoveATaskBarDoc },
                { id: 'features-interaction-drag-drop-observe-the-edit', label: 'Move tasks: Observe the edit', component: GanttFeaturesInteractionDragDropObserveTheEditDoc },
                { id: 'features-interaction-keyboard-reveal-and-edit-a-task', label: 'Work with a plan using the keyboard: Reveal and edit a task', component: GanttFeaturesInteractionKeyboardRevealAndEditATaskDoc },
                { id: 'features-interaction-keyboard-select-several-tasks', label: 'Work with a plan using the keyboard: Select several tasks', component: GanttFeaturesInteractionKeyboardSelectSeveralTasksDoc },
                { id: 'features-interaction-keyboard-move-or-resize-a-task-bar', label: 'Work with a plan using the keyboard: Move or resize a task bar', component: GanttFeaturesInteractionKeyboardMoveOrResizeATaskBarDoc },
                { id: 'features-interaction-keyboard-insert-delete-and-move-rows', label: 'Work with a plan using the keyboard: Insert, delete, and move rows', component: GanttFeaturesInteractionKeyboardInsertDeleteAndMoveRowsDoc },
                {
                    id: 'features-interaction-keyboard-create-a-dependency-from-the-editor',
                    label: 'Work with a plan using the keyboard: Create a dependency from the editor',
                    component: GanttFeaturesInteractionKeyboardCreateADependencyFromTheEditorDoc
                },
                { id: 'features-interaction-resize-change-one-endpoint', label: 'Resize tasks: Change one endpoint', component: GanttFeaturesInteractionResizeChangeOneEndpointDoc },
                { id: 'features-interaction-resize-read-the-result', label: 'Resize tasks: Read the result', component: GanttFeaturesInteractionResizeReadTheResultDoc },
                { id: 'features-interaction-task-selection-bind-a-selection', label: 'Select tasks and apply batch changes: Bind a selection', component: GanttFeaturesInteractionTaskSelectionBindASelectionDoc },
                { id: 'features-interaction-task-selection-choose-a-selection-mode', label: 'Select tasks and apply batch changes: Choose a selection mode', component: GanttFeaturesInteractionTaskSelectionChooseASelectionModeDoc },
                { id: 'features-interaction-task-selection-collapsed-and-filtered-tasks', label: 'Select tasks and apply batch changes: Collapsed and filtered tasks', component: GanttFeaturesInteractionTaskSelectionCollapsedAndFilteredTasksDoc },
                { id: 'features-interaction-task-selection-apply-a-batch-deliberately', label: 'Select tasks and apply batch changes: Apply a batch deliberately', component: GanttFeaturesInteractionTaskSelectionApplyABatchDeliberatelyDoc }
            ]
        },
        {
            id: 'features-internationalization',
            label: 'Features - Internationalization',
            children: [
                { id: 'features-internationalization-locale-set-display-formatting-and-text', label: 'Locale and interface text: Set display formatting and text', component: GanttFeaturesInternationalizationLocaleSetDisplayFormattingAndTextDoc },
                {
                    id: 'features-internationalization-locale-add-a-column-and-switch-the-application-locale',
                    label: 'Locale and interface text: Add a column and switch the application locale',
                    component: GanttFeaturesInternationalizationLocaleAddAColumnAndSwitchTheApplicationLocaleDoc
                },
                { id: 'features-internationalization-locale-override-a-phrase', label: 'Locale and interface text: Override a phrase', component: GanttFeaturesInternationalizationLocaleOverrideAPhraseDoc },
                { id: 'features-internationalization-locale-export-a-schedule', label: 'Locale and interface text: Export a schedule', component: GanttFeaturesInternationalizationLocaleExportAScheduleDoc },
                { id: 'features-internationalization-locale-try-the-demo', label: 'Locale and interface text: Try the demo', component: GanttFeaturesInternationalizationLocaleTryTheDemoDoc },
                { id: 'features-internationalization-rtl-mirror-the-interface', label: 'RTL and reverse time: Mirror the interface', component: GanttFeaturesInternationalizationRtlMirrorTheInterfaceDoc },
                { id: 'features-internationalization-rtl-change-the-chronology', label: 'RTL and reverse time: Change the chronology', component: GanttFeaturesInternationalizationRtlChangeTheChronologyDoc },
                {
                    id: 'features-internationalization-time-labels-use-the-header-range',
                    label: 'Format time labels',
                    description: 'Read Timeline labels in the current locale and display zone.',
                    component: GanttFeaturesInternationalizationTimeLabelsUseTheHeaderRangeDoc
                },
                { id: 'features-internationalization-timezones-pick-a-display-zone', label: 'Display zones and civil time: Pick a display zone', component: GanttFeaturesInternationalizationTimezonesPickADisplayZoneDoc },
                { id: 'features-internationalization-timezones-read-an-overnight-shift', label: 'Display zones and civil time: Read an overnight shift', component: GanttFeaturesInternationalizationTimezonesReadAnOvernightShiftDoc },
                {
                    id: 'features-internationalization-timezones-enter-dates-in-the-display-zone',
                    label: 'Display zones and civil time: Enter dates in the display zone',
                    component: GanttFeaturesInternationalizationTimezonesEnterDatesInTheDisplayZoneDoc
                },
                {
                    id: 'features-internationalization-timezones-choose-a-time-that-occurs-twice-or-not-at-all',
                    label: 'Display zones and civil time: Choose a time that occurs twice or not at all',
                    component: GanttFeaturesInternationalizationTimezonesChooseATimeThatOccursTwiceOrNotAtAllDoc
                }
            ]
        },
        {
            id: 'features-performance',
            label: 'Features - Performance',
            children: [
                { id: 'features-performance-virtualization-navigate-a-large-plan', label: 'Configure virtualization: Navigate a large plan', component: GanttFeaturesPerformanceVirtualizationNavigateALargePlanDoc },
                { id: 'features-performance-virtualization-set-each-rendering-window', label: 'Configure virtualization: Set each rendering window', component: GanttFeaturesPerformanceVirtualizationSetEachRenderingWindowDoc },
                { id: 'features-performance-worker-open-a-managed-plan', label: 'Run calculation in a Worker: Open a managed plan', component: GanttFeaturesPerformanceWorkerOpenAManagedPlanDoc },
                { id: 'features-performance-worker-bundle-a-worker-for-a-store-you-own', label: 'Run calculation in a Worker: Bundle a Worker for a Store you own', component: GanttFeaturesPerformanceWorkerBundleAWorkerForAStoreYouOwnDoc },
                {
                    id: 'features-performance-worker-serve-an-application-built-worker-as-a-static-asset',
                    label: 'Run calculation in a Worker: Serve an application-built Worker as a static asset',
                    component: GanttFeaturesPerformanceWorkerServeAnApplicationBuiltWorkerAsAStaticAssetDoc
                },
                {
                    id: 'features-performance-worker-cancel-calculation-and-dispose-the-store',
                    label: 'Run calculation in a Worker: Cancel calculation and dispose the Store',
                    component: GanttFeaturesPerformanceWorkerCancelCalculationAndDisposeTheStoreDoc
                },
                { id: 'features-performance-worker-worker-api-reference', label: 'Run calculation in a Worker: Worker API reference', component: GanttFeaturesPerformanceWorkerWorkerApiReferenceDoc }
            ]
        },
        {
            id: 'features-resources',
            label: 'Features - Resources',
            children: [
                { id: 'features-resources-compare-effort-modes', label: 'Compare effort modes', component: GanttFeaturesResourcesAssignmentsAndEffortCompareEffortModesDoc },
                {
                    id: 'features-resources-distinguish-driving-effort-from-reported-demand',
                    label: 'Distinguish driving effort from reported demand',
                    component: GanttFeaturesResourcesAssignmentsAndEffortDistinguishDrivingEffortFromReportedDemandDoc
                },
                { id: 'features-resources-try-an-effort-edit', label: 'Try an effort edit', component: GanttFeaturesResourcesAssignmentsAndEffortTryAnEffortEditDoc }
            ]
        },
        {
            id: 'features-scheduling',
            label: 'Features - Scheduling',
            children: [
                { id: 'features-scheduling-auto-manual-choose-scheduling-authority', label: 'Automatic and manual scheduling: Choose scheduling authority', component: GanttFeaturesSchedulingAutoManualChooseSchedulingAuthorityDoc },
                { id: 'features-scheduling-auto-manual-choose-the-intent-of-a-date-edit', label: 'Automatic and manual scheduling: Choose the intent of a date edit', component: GanttFeaturesSchedulingAutoManualChooseTheIntentOfADateEditDoc },
                { id: 'features-scheduling-constraints-set-one-constraint', label: 'Constraints and deadlines: Set one constraint', component: GanttFeaturesSchedulingConstraintsSetOneConstraintDoc },
                { id: 'features-scheduling-constraints-review-a-conflict', label: 'Constraints and deadlines: Review a conflict', component: GanttFeaturesSchedulingConstraintsReviewAConflictDoc },
                { id: 'features-scheduling-controlled-state-choose-a-source', label: 'Controlled view and Store ownership: Choose a source', component: GanttFeaturesSchedulingControlledStateChooseASourceDoc },
                { id: 'features-scheduling-controlled-state-own-session-state', label: 'Controlled view and Store ownership: Own session state', component: GanttFeaturesSchedulingControlledStateOwnSessionStateDoc },
                { id: 'features-scheduling-controlled-state-accept-an-edit', label: 'Controlled view and Store ownership: Accept an edit', component: GanttFeaturesSchedulingControlledStateAcceptAnEditDoc },
                { id: 'features-scheduling-controlled-state-wait-for-the-host-decision', label: 'Controlled view and Store ownership: Wait for the host decision', component: GanttFeaturesSchedulingControlledStateWaitForTheHostDecisionDoc },
                { id: 'features-scheduling-controlled-state-save-captured-content', label: 'Controlled view and Store ownership: Save captured content', component: GanttFeaturesSchedulingControlledStateSaveCapturedContentDoc },
                { id: 'features-scheduling-critical-path-read-a-calculated-task', label: 'Critical path and slack: Read a calculated task', component: GanttFeaturesSchedulingCriticalPathReadACalculatedTaskDoc },
                { id: 'features-scheduling-critical-path-interpret-slack', label: 'Critical path and slack: Interpret slack', component: GanttFeaturesSchedulingCriticalPathInterpretSlackDoc },
                { id: 'features-scheduling-critical-path-compare-scheduling-decisions', label: 'Critical path and slack: Compare scheduling decisions', component: GanttFeaturesSchedulingCriticalPathCompareSchedulingDecisionsDoc },
                { id: 'features-scheduling-dependencies-choose-the-relationship', label: 'Dependencies and lag: Choose the relationship', component: GanttFeaturesSchedulingDependenciesChooseTheRelationshipDoc },
                { id: 'features-scheduling-dependencies-link-selected-tasks', label: 'Dependencies and lag: Link selected tasks', component: GanttFeaturesSchedulingDependenciesLinkSelectedTasksDoc },
                { id: 'features-scheduling-dependencies-review-a-link-before-applying-it', label: 'Dependencies and lag: Review a link before applying it', component: GanttFeaturesSchedulingDependenciesReviewALinkBeforeApplyingItDoc },
                { id: 'features-scheduling-history-undo-an-accepted-edit', label: 'Undo and redo: Undo an accepted edit', component: GanttFeaturesSchedulingHistoryUndoAnAcceptedEditDoc },
                { id: 'features-scheduling-history-use-the-keyboard', label: 'Undo and redo: Use the keyboard', component: GanttFeaturesSchedulingHistoryUseTheKeyboardDoc },
                { id: 'features-scheduling-history-connect-application-controls', label: 'Undo and redo: Connect application controls', component: GanttFeaturesSchedulingHistoryConnectApplicationControlsDoc },
                { id: 'features-scheduling-task-authoring-add-a-task', label: 'Add and edit tasks: Add a task', component: GanttFeaturesSchedulingTaskAuthoringAddATaskDoc },
                { id: 'features-scheduling-task-authoring-edit-a-task', label: 'Add and edit tasks: Edit a task', component: GanttFeaturesSchedulingTaskAuthoringEditATaskDoc },
                { id: 'features-scheduling-task-authoring-try-task-authoring', label: 'Add and edit tasks: Try task authoring', component: GanttFeaturesSchedulingTaskAuthoringTryTaskAuthoringDoc }
            ]
        },
        {
            id: 'features-tasks',
            label: 'Features - Tasks',
            children: [
                { id: 'features-tasks-actuals-and-progress-choose-a-progress-measure', label: 'Actuals and progress: Choose a progress measure', component: GanttFeaturesTasksActualsAndProgressChooseAProgressMeasureDoc },
                { id: 'features-tasks-actuals-and-progress-correct-protected-work-explicitly', label: 'Actuals and progress: Correct protected work explicitly', component: GanttFeaturesTasksActualsAndProgressCorrectProtectedWorkExplicitlyDoc },
                { id: 'features-tasks-baselines-capture-and-show-a-baseline', label: 'Baselines and variance: Capture and show a baseline', component: GanttFeaturesTasksBaselinesCaptureAndShowABaselineDoc },
                { id: 'features-tasks-baselines-read-variance', label: 'Baselines and variance: Read variance', component: GanttFeaturesTasksBaselinesReadVarianceDoc },
                { id: 'features-tasks-hierarchy-author-the-outline', label: 'Task hierarchy: Author the outline', component: GanttFeaturesTasksHierarchyAuthorTheOutlineDoc },
                { id: 'features-tasks-hierarchy-read-the-current-tree', label: 'Task hierarchy: Read the current tree', component: GanttFeaturesTasksHierarchyReadTheCurrentTreeDoc },
                { id: 'features-tasks-splits-and-milestones-split-a-task-into-segments', label: 'Splits and milestones: Split a task into segments', component: GanttFeaturesTasksSplitsAndMilestonesSplitATaskIntoSegmentsDoc },
                { id: 'features-tasks-splits-and-milestones-mark-a-milestone', label: 'Splits and milestones: Mark a milestone', component: GanttFeaturesTasksSplitsAndMilestonesMarkAMilestoneDoc },
                { id: 'features-tasks-task-data-define-a-task', label: 'Task records: Define a task', component: GanttFeaturesTasksTaskDataDefineATaskDoc },
                { id: 'features-tasks-task-data-read-calculated-fields-separately', label: 'Task records: Read calculated fields separately', component: GanttFeaturesTasksTaskDataReadCalculatedFieldsSeparatelyDoc },
                { id: 'features-tasks-task-editor-dialog-open-the-current-editor-in-a-dialog', label: 'Open an editor in a dialog: Open the current editor in a dialog', component: GanttFeaturesTasksTaskEditorDialogOpenTheCurrentEditorInADialogDoc },
                { id: 'features-tasks-task-editor-dialog-close-after-acceptance', label: 'Open an editor in a dialog: Close after acceptance', component: GanttFeaturesTasksTaskEditorDialogCloseAfterAcceptanceDoc },
                { id: 'features-tasks-task-tooltips-read-a-task-tooltip', label: 'Task tooltips: Read a task tooltip', component: GanttFeaturesTasksTaskTooltipsReadATaskTooltipDoc },
                { id: 'features-tasks-task-tooltips-choose-the-tooltip-content', label: 'Task tooltips: Choose the tooltip content', component: GanttFeaturesTasksTaskTooltipsChooseTheTooltipContentDoc },
                { id: 'features-tasks-taskbar-styling-read-the-default-marks', label: 'Style task bars: Read the default marks', component: GanttFeaturesTasksTaskbarStylingReadTheDefaultMarksDoc },
                { id: 'features-tasks-taskbar-styling-choose-local-colors', label: 'Style task bars: Choose local colors', component: GanttFeaturesTasksTaskbarStylingChooseLocalColorsDoc }
            ]
        },
        {
            id: 'grouping',
            label: 'Grouping',
            children: [
                { id: 'grouping-resource-records-choose-a-resource-scope', label: 'Resource records: Choose a resource scope', component: GanttGroupingResourceRecordsChooseAResourceScopeDoc },
                { id: 'grouping-resource-records-describe-availability-and-capacity', label: 'Resource records: Describe availability and capacity', component: GanttGroupingResourceRecordsDescribeAvailabilityAndCapacityDoc },
                { id: 'grouping-task-projection-change-the-view', label: 'Group and filter task rows: Change the view', component: GanttGroupingTaskProjectionChangeTheViewDoc },
                { id: 'grouping-task-projection-filter-by-a-column-value', label: 'Group and filter task rows: Filter by a column value', component: GanttGroupingTaskProjectionFilterByAColumnValueDoc },
                { id: 'grouping-task-projection-preserve-a-valid-layout', label: 'Group and filter task rows: Preserve a valid layout', component: GanttGroupingTaskProjectionPreserveAValidLayoutDoc }
            ]
        },
        {
            id: 'views',
            label: 'Views',
            children: [
                { id: 'views-resource-workload-switch-views', label: 'Resource and assignment views: Switch views', component: GanttViewsResourceWorkloadSwitchViewsDoc },
                { id: 'views-resource-workload-read-the-workload', label: 'Resource and assignment views: Read the workload', component: GanttViewsResourceWorkloadReadTheWorkloadDoc },
                { id: 'views-task-workspace-compose-the-workspace', label: 'Task workspace: Compose the workspace', component: GanttViewsTaskWorkspaceComposeTheWorkspaceDoc },
                { id: 'views-task-workspace-control-expansion', label: 'Task workspace: Control expansion', component: GanttViewsTaskWorkspaceControlExpansionDoc },
                { id: 'views-timeline-scales-set-the-scale-and-width', label: 'Timeline scales: Set the scale and width', component: GanttViewsTimelineScalesSetTheScaleAndWidthDoc },
                { id: 'views-timeline-scales-find-a-task-outside-the-visible-time-window', label: 'Timeline scales: Find a task outside the visible time window', component: GanttViewsTimelineScalesFindATaskOutsideTheVisibleTimeWindowDoc }
            ]
        },
        {
            id: 'examples',
            label: 'Examples',
            children: [
                { id: 'examples-overview', label: 'Examples overview', component: GanttExamplesPage },
                { id: 'examples-accessible-large-plan-overview', label: 'Accessible large plan', component: GanttExamplesAccessibleLargePlanAccessibleLargePlanDoc },
                { id: 'examples-accessible-large-plan-reveal-offscreen-work', label: 'Accessible large plan: Reveal offscreen work', component: GanttExamplesAccessibleLargePlanRevealOffscreenWorkDoc },
                { id: 'examples-accessible-large-plan-load-a-complete-graph', label: 'Accessible large plan: Load a complete graph', component: GanttExamplesAccessibleLargePlanLoadACompleteGraphDoc },
                { id: 'examples-accessible-large-plan-bundle-the-calculation-worker', label: 'Accessible large plan: Bundle the calculation Worker', component: GanttExamplesAccessibleLargePlanBundleTheCalculationWorkerDoc },
                { id: 'examples-accessible-large-plan-compare-independent-axes', label: 'Accessible large plan: Compare independent axes', component: GanttExamplesAccessibleLargePlanCompareIndependentAxesDoc },
                { id: 'examples-accessible-large-plan-export-another-plan', label: 'Accessible large plan: Export another plan', component: GanttExamplesAccessibleLargePlanExportAnotherPlanDoc },
                { id: 'examples-engineering-delivery-explore-the-complete-plan', label: 'Engineering delivery: Explore the complete plan', component: GanttExamplesEngineeringDeliveryExploreTheCompletePlanDoc },
                { id: 'examples-engineering-delivery-change-the-release', label: 'Engineering delivery: Change the release', component: GanttExamplesEngineeringDeliveryChangeTheReleaseDoc },
                { id: 'examples-engineering-delivery-inspect-relationships', label: 'Engineering delivery: Inspect relationships', component: GanttExamplesEngineeringDeliveryInspectRelationshipsDoc },
                { id: 'examples-episode-delivery-overview', label: 'Episode delivery', component: GanttExamplesEpisodeDeliveryEpisodeDeliveryDoc },
                { id: 'examples-episode-delivery-edit-the-delivery-schedule', label: 'Episode delivery: Edit the delivery schedule', component: GanttExamplesEpisodeDeliveryEditTheDeliveryScheduleDoc },
                { id: 'examples-field-persistence-edit-a-field-record', label: 'Field persistence: Edit a field record', component: GanttExamplesFieldPersistenceEditAFieldRecordDoc },
                { id: 'examples-field-persistence-review-a-proposal', label: 'Field persistence: Review a proposal', component: GanttExamplesFieldPersistenceReviewAProposalDoc },
                { id: 'examples-field-persistence-preview-a-paste', label: 'Field persistence: Preview a paste', component: GanttExamplesFieldPersistencePreviewAPasteDoc },
                { id: 'examples-field-persistence-acknowledge-a-save', label: 'Field persistence: Acknowledge a save', component: GanttExamplesFieldPersistenceAcknowledgeASaveDoc },
                {
                    id: 'examples-fixed-date-permit-handover-protect-the-handover-date',
                    label: 'Fixed-date permit handover',
                    description: 'Plan inspections backward from a statutory handover, then resolve a late inspection that violates the notice period.',
                    component: GanttExamplesFixedDatePermitHandoverProtectTheHandoverDateDoc
                },
                { id: 'examples-follow-the-sun-maintenance-compare-the-handoff-clocks', label: 'Follow-the-sun maintenance: Compare the handoff clocks', component: GanttExamplesFollowTheSunMaintenanceCompareTheHandoffClocksDoc },
                { id: 'examples-follow-the-sun-maintenance-change-language-and-direction', label: 'Follow-the-sun maintenance: Change language and direction', component: GanttExamplesFollowTheSunMaintenanceChangeLanguageAndDirectionDoc },
                { id: 'examples-museum-installation-overview', label: 'Museum installation', component: GanttExamplesMuseumInstallationMuseumInstallationDoc },
                {
                    id: 'examples-museum-installation-review-crew-assignments-and-object-checks',
                    label: 'Museum installation: Review crew assignments and object checks',
                    component: GanttExamplesMuseumInstallationReviewCrewAssignmentsAndObjectChecksDoc
                },
                {
                    id: 'examples-packaging-line-restart-recover-the-restart',
                    label: 'Packaging line restart',
                    description: 'Recover a missed restart deadline by shortening the acceptance test and comparing the new finish with two signed plans.',
                    component: GanttExamplesPackagingLineRestartRecoverTheRestartDoc
                },
                { id: 'examples-private-reporting-preserve-the-native-document', label: 'Private reporting: Preserve the native document', component: GanttExamplesPrivateReportingPreserveTheNativeDocumentDoc },
                { id: 'examples-private-reporting-review-interchange', label: 'Private reporting: Review interchange', component: GanttExamplesPrivateReportingReviewInterchangeDoc },
                { id: 'examples-private-reporting-produce-the-complete-report', label: 'Private reporting: Produce the complete report', component: GanttExamplesPrivateReportingProduceTheCompleteReportDoc },
                { id: 'examples-rail-possessions-overview', label: 'Rail possessions', component: GanttExamplesRailPossessionsRailPossessionsDoc },
                { id: 'examples-rail-possessions-adjust-the-engineering-window', label: 'Rail possessions: Adjust the engineering window', component: GanttExamplesRailPossessionsAdjustTheEngineeringWindowDoc },
                { id: 'examples-service-migration-overview', label: 'Service migration', component: GanttExamplesServiceMigrationServiceMigrationDoc },
                { id: 'examples-service-migration-reforecast-the-cutover', label: 'Service migration: Reforecast the cutover', component: GanttExamplesServiceMigrationReforecastTheCutoverDoc },
                { id: 'examples-shift-resource-planning-overview', label: 'Shift resource planning', component: GanttExamplesShiftResourcePlanningShiftResourcePlanningDoc },
                { id: 'examples-shift-resource-planning-inspect-the-overbooked-berlin-shift', label: 'Shift resource planning: Inspect the overbooked Berlin shift', component: GanttExamplesShiftResourcePlanningInspectTheOverbookedBerlinShiftDoc },
                { id: 'examples-shift-resource-planning-recover-from-a-conflict', label: 'Shift resource planning: Recover from a conflict', component: GanttExamplesShiftResourcePlanningRecoverFromAConflictDoc },
                { id: 'examples-store-rollout-overview', label: 'Store rollout', component: GanttExamplesStoreRolloutStoreRolloutDoc },
                { id: 'examples-store-rollout-review-the-opening-days', label: 'Store rollout: Review the opening days', component: GanttExamplesStoreRolloutReviewTheOpeningDaysDoc },
                { id: 'examples-utility-crew-dispatch-dispatch-the-day-shift', label: 'Utility crew dispatch: Dispatch the day shift', component: GanttExamplesUtilityCrewDispatchDispatchTheDayShiftDoc },
                { id: 'examples-utility-crew-dispatch-move-one-work-order', label: 'Utility crew dispatch: Move one work order', component: GanttExamplesUtilityCrewDispatchMoveOneWorkOrderDoc },
                { id: 'examples-venue-readiness-overview', label: 'Venue readiness', component: GanttExamplesVenueReadinessVenueReadinessDoc },
                { id: 'examples-venue-readiness-find-checks-that-need-sign-off', label: 'Venue readiness: Find checks that need sign-off', component: GanttExamplesVenueReadinessFindChecksThatNeedSignOffDoc }
            ]
        },
        {
            id: 'reference',
            label: 'Reference',
            children: [
                { id: 'reference-accessibility-import', label: 'Accessibility: Import', component: GanttReferenceAccessibilityImportDoc },
                { id: 'reference-accessibility-runtime-authoring', label: 'Accessibility: Keyboard', component: GanttReferenceAccessibilityKeyboardDoc },
                { id: 'reference-accessibility-labels', label: 'Accessibility: Labels', component: GanttReferenceAccessibilityLabelsDoc },
                { id: 'reference-accessibility-focus', label: 'Accessibility: Focus', component: GanttReferenceAccessibilityFocusDoc },
                { id: 'reference-accessibility-overlays', label: 'Accessibility: Overlays', component: GanttReferenceAccessibilityOverlaysDoc },
                { id: 'reference-accessibility-custom-content-responsibilities', label: 'Accessibility: ARIA Ownership', component: GanttReferenceAccessibilityAriaOwnershipDoc },
                { id: 'reference-accessibility-diagnostics-and-persistence', label: 'Accessibility: Diagnostics and persistence', component: GanttReferenceAccessibilityDiagnosticsAndPersistenceDoc },
                { id: 'reference-accessibility-custom-ui-checklist', label: 'Accessibility: Custom UI Checklist', component: GanttReferenceAccessibilityCustomUiChecklistDoc },
                { id: 'reference-accessibility-qualification-boundary', label: 'Accessibility: Qualification boundary', component: GanttReferenceAccessibilityQualificationBoundaryDoc },
                { id: 'reference-accessibility-try-virtual-focus', label: 'Accessibility: Try virtual focus', component: GanttReferenceAccessibilityTryVirtualFocusDoc },
                { id: 'reference-accessibility-related-docs', label: 'Accessibility: Related Docs', component: GanttReferenceAccessibilityRelatedDocsDoc },
                { id: 'reference-api-import', label: 'Gantt API: Import', component: GanttReferenceApiImportDoc },
                { id: 'reference-api-entries', label: 'Gantt API: Entries', component: GanttReferenceApiEntriesDoc },
                { id: 'reference-api-form-models', label: 'Gantt API: Form models', component: GanttReferenceApiFormModelsDoc },
                { id: 'reference-api-root-bindings', label: 'Gantt API: Root bindings', component: GanttReferenceApiRootBindingsDoc },
                { id: 'reference-api-default-grid-columns', label: 'Gantt API: Default grid columns', component: GanttReferenceApiDefaultGridColumnsDoc },
                { id: 'reference-api-context-actions-and-handles', label: 'Gantt API: Context actions and handles', component: GanttReferenceApiContextActionsAndHandlesDoc },
                { id: 'reference-api-notifications', label: 'Gantt API: Notifications', component: GanttReferenceApiNotificationsDoc },
                { id: 'reference-api-template-selectors', label: 'Gantt API: Template selectors', component: GanttReferenceApiTemplateSelectorsDoc },
                { id: 'reference-api-working-composition', label: 'Gantt API: Working composition', component: GanttReferenceApiWorkingCompositionDoc },
                { id: 'reference-api-generated-declarations', label: 'Gantt API: API', component: GanttReferenceApiApiDoc },
                { id: 'reference-api-related-docs', label: 'Gantt API: Related Docs', component: GanttReferenceApiRelatedDocsDoc },
                { id: 'reference-calendars-quantities-duration-and-work', label: 'Calendars and quantities: Duration and work', component: GanttReferenceCalendarsQuantitiesDurationAndWorkDoc },
                { id: 'reference-calendars-quantities-calendars-and-zones', label: 'Calendars and quantities: Calendars and zones', component: GanttReferenceCalendarsQuantitiesCalendarsAndZonesDoc },
                { id: 'reference-calendars-quantities-resources-and-effort', label: 'Calendars and quantities: Resources and effort', component: GanttReferenceCalendarsQuantitiesResourcesAndEffortDoc },
                { id: 'reference-calendars-quantities-actuals-progress-and-baselines', label: 'Calendars and quantities: Actuals, progress, and baselines', component: GanttReferenceCalendarsQuantitiesActualsProgressAndBaselinesDoc },
                { id: 'reference-calendars-quantities-conflicts-and-readiness', label: 'Calendars and quantities: Conflicts and readiness', component: GanttReferenceCalendarsQuantitiesConflictsAndReadinessDoc },
                { id: 'reference-compatibility-native-document', label: 'Compatibility: Native document', component: GanttReferenceCompatibilityNativeDocumentDoc },
                { id: 'reference-compatibility-interchange-profiles', label: 'Compatibility: Interchange profiles', component: GanttReferenceCompatibilityInterchangeProfilesDoc },
                { id: 'reference-compatibility-complete-plan-output', label: 'Compatibility: Complete-plan output', component: GanttReferenceCompatibilityCompletePlanOutputDoc },
                { id: 'reference-compatibility-package-entries', label: 'Compatibility: Package entries', component: GanttReferenceCompatibilityPackageEntriesDoc },
                { id: 'reference-compatibility-deferred-behavior', label: 'Compatibility: Deferred behavior', component: GanttReferenceCompatibilityDeferredBehaviorDoc },
                { id: 'reference-data-attributes-import', label: 'Data attributes: Import', component: GanttReferenceDataAttributesImportDoc },
                { id: 'reference-data-attributes-grid-and-timeline', label: 'Data attributes', component: GanttReferenceDataAttributesDataAttributesDoc },
                { id: 'reference-data-attributes-state-attributes', label: 'Data attributes: State Attributes', component: GanttReferenceDataAttributesStateAttributesDoc },
                { id: 'reference-data-attributes-styling-and-testing', label: 'Data attributes: Styling', component: GanttReferenceDataAttributesStylingDoc },
                { id: 'reference-data-attributes-testing', label: 'Data attributes: Testing', component: GanttReferenceDataAttributesTestingDoc },
                { id: 'reference-data-attributes-related-docs', label: 'Data attributes: Related Docs', component: GanttReferenceDataAttributesRelatedDocsDoc },
                { id: 'reference-events-import', label: 'Events: Import', component: GanttReferenceEventsImportDoc },
                { id: 'reference-events-events', label: 'Events', component: GanttReferenceEventsEventsDoc },
                { id: 'reference-events-view-and-source', label: 'Events: Navigation', component: GanttReferenceEventsNavigationDoc },
                { id: 'reference-events-interaction', label: 'Events: Interaction', component: GanttReferenceEventsInteractionDoc },
                { id: 'reference-events-editing', label: 'Events: Editing', component: GanttReferenceEventsEditingDoc },
                { id: 'reference-events-accepted-changes', label: 'Events: Data Changes', component: GanttReferenceEventsDataChangesDoc },
                { id: 'reference-events-observe-a-link-review', label: 'Events: Observe a link review', component: GanttReferenceEventsObserveALinkReviewDoc },
                { id: 'reference-events-related-docs', label: 'Events: Related Docs', component: GanttReferenceEventsRelatedDocsDoc },
                { id: 'reference-internationalization-root-settings', label: 'Internationalization reference: Root settings', component: GanttReferenceInternationalizationRootSettingsDoc },
                { id: 'reference-internationalization-runtime-and-export-text', label: 'Internationalization reference: Runtime and export text', component: GanttReferenceInternationalizationRuntimeAndExportTextDoc },
                { id: 'reference-internationalization-compare-display-settings', label: 'Internationalization reference: Compare display settings', component: GanttReferenceInternationalizationCompareDisplaySettingsDoc },
                { id: 'reference-keyboard-grid-and-timeline-navigation', label: 'Keyboard reference: Grid and Timeline navigation', component: GanttReferenceKeyboardGridAndTimelineNavigationDoc },
                { id: 'reference-keyboard-select-tasks', label: 'Keyboard reference: Select tasks', component: GanttReferenceKeyboardSelectTasksDoc },
                { id: 'reference-keyboard-insert-delete-and-move-rows', label: 'Keyboard reference: Insert, delete, and move rows', component: GanttReferenceKeyboardInsertDeleteAndMoveRowsDoc },
                { id: 'reference-keyboard-move-or-resize-task-bars-in-the-timeline', label: 'Keyboard reference: Move or resize task bars in the Timeline', component: GanttReferenceKeyboardMoveOrResizeTaskBarsInTheTimelineDoc },
                { id: 'reference-keyboard-expand-or-collapse-tasks-in-the-grid', label: 'Keyboard reference: Expand or collapse tasks in the Grid', component: GanttReferenceKeyboardExpandOrCollapseTasksInTheGridDoc },
                { id: 'reference-keyboard-resize-columns-and-panes', label: 'Keyboard reference: Resize columns and panes', component: GanttReferenceKeyboardResizeColumnsAndPanesDoc },
                { id: 'reference-keyboard-last-column-header', label: 'Keyboard reference: Last column header', component: GanttReferenceKeyboardLastColumnHeaderDoc },
                { id: 'reference-keyboard-toolbar', label: 'Keyboard reference: Toolbar', component: GanttReferenceKeyboardToolbarDoc },
                { id: 'reference-keyboard-undo-and-redo', label: 'Keyboard reference: Undo and redo', component: GanttReferenceKeyboardUndoAndRedoDoc },
                { id: 'reference-keyboard-navigate-timeline-dependencies', label: 'Keyboard reference: Navigate Timeline dependencies', component: GanttReferenceKeyboardNavigateTimelineDependenciesDoc },
                { id: 'reference-keyboard-editor-and-links', label: 'Keyboard reference: Editor', component: GanttReferenceKeyboardEditorDoc },
                { id: 'reference-keyboard-try-the-shortcuts', label: 'Keyboard reference: Try the shortcuts', component: GanttReferenceKeyboardTryTheShortcutsDoc },
                { id: 'reference-performance-usage', label: 'Performance: Usage', component: GanttReferencePerformanceUsageDoc },
                { id: 'reference-performance-complete-data-and-bounded-rendering', label: 'Performance', component: GanttReferencePerformancePerformanceDoc },
                { id: 'reference-performance-accepted-task-updates', label: 'Performance: Accepted task updates', component: GanttReferencePerformanceAcceptedTaskUpdatesDoc },
                { id: 'reference-performance-worker-ownership', label: 'Performance: Worker ownership', component: GanttReferencePerformanceWorkerOwnershipDoc },
                { id: 'reference-performance-measurement-boundaries', label: 'Performance: Measurement boundaries', component: GanttReferencePerformanceMeasurementBoundariesDoc },
                { id: 'reference-performance-inspect-the-rendering-window', label: 'Performance: Inspect the rendering window', component: GanttReferencePerformanceInspectTheRenderingWindowDoc },
                { id: 'reference-performance-related-docs', label: 'Performance: Related Docs', component: GanttReferencePerformanceRelatedDocsDoc },
                { id: 'reference-responsive-behavior-import', label: 'Responsive behavior: Import', component: GanttReferenceResponsiveBehaviorImportDoc },
                { id: 'reference-responsive-behavior-height-and-scrolling', label: 'Responsive behavior: Layout Rules', component: GanttReferenceResponsiveBehaviorLayoutRulesDoc },
                { id: 'reference-responsive-behavior-scroll-ownership', label: 'Responsive behavior: Scroll Ownership', component: GanttReferenceResponsiveBehaviorScrollOwnershipDoc },
                { id: 'reference-responsive-behavior-width-and-locking', label: 'Responsive behavior: Column Widths', component: GanttReferenceResponsiveBehaviorColumnWidthsDoc },
                { id: 'reference-responsive-behavior-timeline', label: 'Responsive behavior: Timeline', component: GanttReferenceResponsiveBehaviorTimelineDoc },
                { id: 'reference-responsive-behavior-mobile-guidance', label: 'Responsive behavior: Mobile Guidance', component: GanttReferenceResponsiveBehaviorMobileGuidanceDoc },
                { id: 'reference-responsive-behavior-inspect-a-locked-column', label: 'Responsive behavior: Inspect a locked column', component: GanttReferenceResponsiveBehaviorInspectALockedColumnDoc },
                { id: 'reference-responsive-behavior-related-docs', label: 'Responsive behavior: Related Docs', component: GanttReferenceResponsiveBehaviorRelatedDocsDoc },
                { id: 'reference-slots-contexts-imports', label: 'Slots and contexts: Imports', component: GanttReferenceSlotsContextsImportsDoc },
                { id: 'reference-slots-contexts-composition-regions', label: 'Slots and contexts: Composition Regions', component: GanttReferenceSlotsContextsCompositionRegionsDoc },
                { id: 'reference-slots-contexts-definitions-and-payloads', label: 'Slots and contexts: Semantic Definitions', component: GanttReferenceSlotsContextsSemanticDefinitionsDoc },
                { id: 'reference-slots-contexts-scope-order', label: 'Slots and contexts: Scope Order', component: GanttReferenceSlotsContextsScopeOrderDoc },
                { id: 'reference-slots-contexts-context-injection', label: 'Slots and contexts: Context Injection', component: GanttReferenceSlotsContextsContextInjectionDoc },
                { id: 'reference-slots-contexts-ownership-rules', label: 'Slots and contexts: Ownership Rules', component: GanttReferenceSlotsContextsOwnershipRulesDoc },
                { id: 'reference-slots-contexts-accepted-snapshots-and-rollup-progress', label: 'Slots and contexts: Accepted snapshots and rollup progress', component: GanttReferenceSlotsContextsAcceptedSnapshotsAndRollupProgressDoc },
                { id: 'reference-slots-contexts-observe-a-template-match', label: 'Slots and contexts: Observe a template match', component: GanttReferenceSlotsContextsObserveATemplateMatchDoc },
                { id: 'reference-slots-contexts-related-docs', label: 'Slots and contexts: Related Docs', component: GanttReferenceSlotsContextsRelatedDocsDoc },
                { id: 'reference-theming-styles', label: 'Theming: Styles', component: GanttReferenceThemingStylesDoc },
                { id: 'reference-theming-preview-a-root-override', label: 'Theming: Custom Theme', component: GanttReferenceThemingCustomThemeDoc },
                { id: 'reference-theming-color-modes', label: 'Theming: Color Modes', component: GanttReferenceThemingColorModesDoc },
                { id: 'reference-theming-css-variables', label: 'Theming: CSS Variables', component: GanttReferenceThemingCssVariablesDoc },
                { id: 'reference-theming-selector-strategy', label: 'Theming: Selector Strategy', component: GanttReferenceThemingSelectorStrategyDoc },
                { id: 'reference-theming-related-docs', label: 'Theming: Related Docs', component: GanttReferenceThemingRelatedDocsDoc },
                { id: 'reference-tree-shaking-import-the-composition-you-need', label: 'Tree shaking: Pick an Import Strategy', component: GanttReferenceTreeShakingPickAnImportStrategyDoc },
                { id: 'reference-tree-shaking-complete-gantt', label: 'Tree shaking: Complete Gantt', component: GanttReferenceTreeShakingCompleteGanttDoc },
                { id: 'reference-tree-shaking-standalone-parts', label: 'Tree shaking: Standalone Parts', component: GanttReferenceTreeShakingStandalonePartsDoc },
                { id: 'reference-tree-shaking-load-optional-entries-where-used', label: 'Tree shaking: Optional Entries', component: GanttReferenceTreeShakingOptionalEntriesDoc },
                { id: 'reference-tree-shaking-route-level-loading', label: 'Tree shaking: Route-Level Loading', component: GanttReferenceTreeShakingRouteLevelLoadingDoc },
                { id: 'reference-tree-shaking-ui-parts', label: 'Tree shaking: UI Parts', component: GanttReferenceTreeShakingUiPartsDoc },
                { id: 'reference-tree-shaking-check-the-production-budget', label: 'Tree shaking: Measure the Result', component: GanttReferenceTreeShakingMeasureTheResultDoc },
                { id: 'reference-tree-shaking-related-docs', label: 'Tree shaking: Related Docs', component: GanttReferenceTreeShakingRelatedDocsDoc }
            ]
        }
    ];
}
