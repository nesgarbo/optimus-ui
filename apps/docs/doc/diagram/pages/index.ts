import { EDITOR_COMPOSITION_PAGE } from '@/doc/diagram/pages/editor-composition';
import { GEOMETRY_AND_MEASUREMENT_PAGE } from '@/doc/diagram/pages/geometry-and-measurement';
import { INSPECTOR_COMPOSITION_PAGE } from '@/doc/diagram/pages/inspector-composition';
import { LOCALE_AND_RTL_PAGE } from '@/doc/diagram/pages/locale-and-rtl';
import { NODE_UI_AND_NATIVE_FIELDS_PAGE } from '@/doc/diagram/pages/node-ui-and-native-fields';
import { OVERLAY_TEMPLATES_PAGE } from '@/doc/diagram/pages/overlay-templates';
import { SIDEBARS_AND_INDEPENDENT_PANELS_PAGE } from '@/doc/diagram/pages/sidebars-and-independent-panels';
import { STYLING_AND_THEMING_PAGE } from '@/doc/diagram/pages/styling-and-theming';
import { TOOLBAR_AND_ACTIONS_PAGE } from '@/doc/diagram/pages/toolbar-and-actions';
import { AIRCRAFT_CABIN_PAGE } from '@/doc/diagram/pages/aircraft-cabin';
import { DATA_PIPELINE_LAB_PAGE } from '@/doc/diagram/pages/data-pipeline-lab';
import { DEVICE_TEARDOWN_PAGE } from '@/doc/diagram/pages/device-teardown';
import { LASER_LAB_PAGE } from '@/doc/diagram/pages/laser-lab';
import { MOVEMENT_LAB_PAGE } from '@/doc/diagram/pages/movement-lab';
import { ORGANIZATION_CHART_PAGE } from '@/doc/diagram/pages/organization-chart';
import { PARCEL_SORTER_PAGE } from '@/doc/diagram/pages/parcel-sorter';
import { RACK_BUILDER_PAGE } from '@/doc/diagram/pages/rack-builder';
import { SCHEMA_MODELER_PAGE } from '@/doc/diagram/pages/schema-modeler';
import { SIGNAL_STUDIO_PAGE } from '@/doc/diagram/pages/signal-studio';
import { WORKFLOW_EDITOR_PAGE } from '@/doc/diagram/pages/workflow-editor';
import { WORKSHOP_BOARD_PAGE } from '@/doc/diagram/pages/workshop-board';
import { WORKSPACE_PLANNER_PAGE } from '@/doc/diagram/pages/workspace-planner';
import { CREATE_CONNECTIONS_PAGE } from '@/doc/diagram/pages/create-connections';
import { CONNECTOR_DECORATORS_PAGE } from '@/doc/diagram/pages/connector-decorators';
import { EDIT_CONNECTORS_PAGE } from '@/doc/diagram/pages/edit-connectors';
import { CONNECTOR_PATHS_PAGE } from '@/doc/diagram/pages/connector-paths';
import { CONNECTOR_ROUTING_PAGE } from '@/doc/diagram/pages/connector-routing';
import { CONNECTION_RULES_AND_APPROVAL_PAGE } from '@/doc/diagram/pages/connection-rules-and-approval';
import { DATA_BINDING_PAGE } from '@/doc/diagram/pages/data-binding';
import { CLIPBOARD_PAGE } from '@/doc/diagram/pages/clipboard';
import { CONTROLLED_STATE_PAGE } from '@/doc/diagram/pages/controlled-state';
import { HISTORY_PAGE } from '@/doc/diagram/pages/history';
import { SAVE_AND_LOAD_PAGE } from '@/doc/diagram/pages/save-and-load';
import { ARRANGE_PAGE } from '@/doc/diagram/pages/arrange';
import { COMMANDS_PAGE } from '@/doc/diagram/pages/commands';
import { DRAG_AND_DROP_PAGE } from '@/doc/diagram/pages/drag-and-drop';
import { DRAWING_PAGE } from '@/doc/diagram/pages/drawing';
import { PAN_AND_ZOOM_PAGE } from '@/doc/diagram/pages/pan-and-zoom';
import { PERMISSIONS_PAGE } from '@/doc/diagram/pages/permissions';
import { RESIZE_PAGE } from '@/doc/diagram/pages/resize';
import { ROTATE_PAGE } from '@/doc/diagram/pages/rotate';
import { SELECTION_PAGE } from '@/doc/diagram/pages/selection';
import { SNAPPING_PAGE } from '@/doc/diagram/pages/snapping';
import { VIRTUALIZATION_PAGE } from '@/doc/diagram/pages/virtualization';
import { CONTENT_PAGE } from '@/doc/diagram/pages/content';
import { LABELS_PAGE } from '@/doc/diagram/pages/labels';
import { PALETTE_PAGE } from '@/doc/diagram/pages/palette';
import { PORTS_PAGE } from '@/doc/diagram/pages/ports';
import { SHAPES_PAGE } from '@/doc/diagram/pages/shapes';
import { SYMBOLS_PAGE } from '@/doc/diagram/pages/symbols';
import { GROUPS_AND_CONTAINERS_PAGE } from '@/doc/diagram/pages/groups-and-containers';
import { PAGE_LINKS_PAGE } from '@/doc/diagram/pages/page-links';
import { PAGES_AND_LAYERS_PAGE } from '@/doc/diagram/pages/pages-and-layers';
import { SEARCH_AND_REVEAL_PAGE } from '@/doc/diagram/pages/search-and-reveal';
import { SWIMLANES_PAGE } from '@/doc/diagram/pages/swimlanes';
import { ARCHITECTURE_PAGE } from '@/doc/diagram/pages/architecture';
import { LLMS_PAGE } from '@/doc/diagram/pages/llms';
import { SETUP_PAGE } from '@/doc/diagram/pages/setup';
import { BPMN_XML_PAGE } from '@/doc/diagram/pages/bpmn-xml';
import { EXPORT_PAGE } from '@/doc/diagram/pages/export';
import { PRINT_PAGE } from '@/doc/diagram/pages/print';
import { PERT_BRACKET_AND_FAMILY_LAYOUTS_PAGE } from '@/doc/diagram/pages/pert-bracket-and-family-layouts';
import { LAYOUT_EXECUTION_AND_OWNERSHIP_PAGE } from '@/doc/diagram/pages/layout-execution-and-ownership';
import { FORCE_LAYOUT_PAGE } from '@/doc/diagram/pages/force-layout';
import { HIERARCHICAL_LAYOUT_PAGE } from '@/doc/diagram/pages/hierarchical-layout';
import { CHOOSE_A_LAYOUT_PAGE } from '@/doc/diagram/pages/choose-a-layout';
import { SPIRAL_FUNNEL_AND_FISHBONE_LAYOUTS_PAGE } from '@/doc/diagram/pages/spiral-funnel-and-fishbone-layouts';
import { GRID_TIMELINE_SERPENTINE_AND_NEURAL_LAYOUTS_PAGE } from '@/doc/diagram/pages/grid-timeline-serpentine-and-neural-layouts';
import { TREE_MIND_MAP_AND_RADIAL_LAYOUTS_PAGE } from '@/doc/diagram/pages/tree-mind-map-and-radial-layouts';
import { QUALITATIVE_VENN_LAYOUT_PAGE } from '@/doc/diagram/pages/qualitative-venn-layout';
import { ACTIVITY_BASICS_PAGE } from '@/doc/diagram/pages/activity-basics';
import { ACTIVITY_PROFILES_PAGE } from '@/doc/diagram/pages/activity-profiles';
import { BPMN_ACTIVITIES_PAGE } from '@/doc/diagram/pages/bpmn-activities';
import { BPMN_BASICS_PAGE } from '@/doc/diagram/pages/bpmn-basics';
import { BPMN_DATA_AND_GROUPS_PAGE } from '@/doc/diagram/pages/bpmn-data-and-groups';
import { BPMN_EVENTS_PAGE } from '@/doc/diagram/pages/bpmn-events';
import { BPMN_GATEWAYS_PAGE } from '@/doc/diagram/pages/bpmn-gateways';
import { BPMN_POOLS_AND_MESSAGES_PAGE } from '@/doc/diagram/pages/bpmn-pools-and-messages';
import { BPMN_GRAPH_REUSE_PAGE } from '@/doc/diagram/pages/bpmn-graph-reuse';
import { ENTITY_RELATIONSHIP_PAGE } from '@/doc/diagram/pages/entity-relationship';
import { DOMAIN_NOTATION_PAGE } from '@/doc/diagram/pages/domain-notation';
import { SEQUENCE_BASICS_PAGE } from '@/doc/diagram/pages/sequence-basics';
import { SEQUENCE_FRAGMENTS_PAGE } from '@/doc/diagram/pages/sequence-fragments';
import { UML_CLASS_PAGE } from '@/doc/diagram/pages/uml-class';
import { ACCESSIBILITY_PAGE } from '@/doc/diagram/pages/accessibility';
import { API_PAGE } from '@/doc/diagram/pages/api';
import { DATA_ATTRIBUTES_PAGE } from '@/doc/diagram/pages/data-attributes';
import { MODEL_PAGE } from '@/doc/diagram/pages/model';
import { EVENTS_AND_COMMANDS_PAGE } from '@/doc/diagram/pages/events-and-commands';
import { IMPORTS_PAGE } from '@/doc/diagram/pages/imports';
import { KEYBOARD_AND_INPUT_PAGE } from '@/doc/diagram/pages/keyboard-and-input';
import { PERFORMANCE_PAGE } from '@/doc/diagram/pages/performance';
import { SLOTS_AND_CONTEXTS_PAGE } from '@/doc/diagram/pages/slots-and-contexts';
import { SSR_AND_LIFECYCLE_PAGE } from '@/doc/diagram/pages/ssr-and-lifecycle';
import { SUPPORTED_PROFILES_PAGE } from '@/doc/diagram/pages/supported-profiles';
import { THEMING_PAGE } from '@/doc/diagram/pages/theming';
import { TREE_SHAKING_PAGE } from '@/doc/diagram/pages/tree-shaking';
import { TROUBLESHOOTING_PAGE } from '@/doc/diagram/pages/troubleshooting';
import { COPIED_UI_PARTS_PAGE } from '@/doc/diagram/pages/copied-ui-parts';

/** Every page of the Diagram docs, in navigation order: the setup pages first and Accessibility last. */
export const DIAGRAM_PAGES = [
    SETUP_PAGE,
    ARCHITECTURE_PAGE,
    LLMS_PAGE,
    EDITOR_COMPOSITION_PAGE,
    GEOMETRY_AND_MEASUREMENT_PAGE,
    INSPECTOR_COMPOSITION_PAGE,
    LOCALE_AND_RTL_PAGE,
    NODE_UI_AND_NATIVE_FIELDS_PAGE,
    OVERLAY_TEMPLATES_PAGE,
    SIDEBARS_AND_INDEPENDENT_PANELS_PAGE,
    STYLING_AND_THEMING_PAGE,
    TOOLBAR_AND_ACTIONS_PAGE,
    AIRCRAFT_CABIN_PAGE,
    DATA_PIPELINE_LAB_PAGE,
    DEVICE_TEARDOWN_PAGE,
    LASER_LAB_PAGE,
    MOVEMENT_LAB_PAGE,
    ORGANIZATION_CHART_PAGE,
    PARCEL_SORTER_PAGE,
    RACK_BUILDER_PAGE,
    SCHEMA_MODELER_PAGE,
    SIGNAL_STUDIO_PAGE,
    WORKFLOW_EDITOR_PAGE,
    WORKSHOP_BOARD_PAGE,
    WORKSPACE_PLANNER_PAGE,
    CREATE_CONNECTIONS_PAGE,
    CONNECTOR_DECORATORS_PAGE,
    EDIT_CONNECTORS_PAGE,
    CONNECTOR_PATHS_PAGE,
    CONNECTOR_ROUTING_PAGE,
    CONNECTION_RULES_AND_APPROVAL_PAGE,
    DATA_BINDING_PAGE,
    CLIPBOARD_PAGE,
    CONTROLLED_STATE_PAGE,
    HISTORY_PAGE,
    SAVE_AND_LOAD_PAGE,
    ARRANGE_PAGE,
    COMMANDS_PAGE,
    DRAG_AND_DROP_PAGE,
    DRAWING_PAGE,
    PAN_AND_ZOOM_PAGE,
    PERMISSIONS_PAGE,
    RESIZE_PAGE,
    ROTATE_PAGE,
    SELECTION_PAGE,
    SNAPPING_PAGE,
    VIRTUALIZATION_PAGE,
    CONTENT_PAGE,
    LABELS_PAGE,
    PALETTE_PAGE,
    PORTS_PAGE,
    SHAPES_PAGE,
    SYMBOLS_PAGE,
    GROUPS_AND_CONTAINERS_PAGE,
    PAGE_LINKS_PAGE,
    PAGES_AND_LAYERS_PAGE,
    SEARCH_AND_REVEAL_PAGE,
    SWIMLANES_PAGE,
    BPMN_XML_PAGE,
    EXPORT_PAGE,
    PRINT_PAGE,
    PERT_BRACKET_AND_FAMILY_LAYOUTS_PAGE,
    LAYOUT_EXECUTION_AND_OWNERSHIP_PAGE,
    FORCE_LAYOUT_PAGE,
    HIERARCHICAL_LAYOUT_PAGE,
    CHOOSE_A_LAYOUT_PAGE,
    SPIRAL_FUNNEL_AND_FISHBONE_LAYOUTS_PAGE,
    GRID_TIMELINE_SERPENTINE_AND_NEURAL_LAYOUTS_PAGE,
    TREE_MIND_MAP_AND_RADIAL_LAYOUTS_PAGE,
    QUALITATIVE_VENN_LAYOUT_PAGE,
    ACTIVITY_BASICS_PAGE,
    ACTIVITY_PROFILES_PAGE,
    BPMN_ACTIVITIES_PAGE,
    BPMN_BASICS_PAGE,
    BPMN_DATA_AND_GROUPS_PAGE,
    BPMN_EVENTS_PAGE,
    BPMN_GATEWAYS_PAGE,
    BPMN_POOLS_AND_MESSAGES_PAGE,
    BPMN_GRAPH_REUSE_PAGE,
    ENTITY_RELATIONSHIP_PAGE,
    DOMAIN_NOTATION_PAGE,
    SEQUENCE_BASICS_PAGE,
    SEQUENCE_FRAGMENTS_PAGE,
    UML_CLASS_PAGE,
    API_PAGE,
    DATA_ATTRIBUTES_PAGE,
    MODEL_PAGE,
    EVENTS_AND_COMMANDS_PAGE,
    IMPORTS_PAGE,
    KEYBOARD_AND_INPUT_PAGE,
    PERFORMANCE_PAGE,
    SLOTS_AND_CONTEXTS_PAGE,
    SSR_AND_LIFECYCLE_PAGE,
    SUPPORTED_PROFILES_PAGE,
    THEMING_PAGE,
    TREE_SHAKING_PAGE,
    TROUBLESHOOTING_PAGE,
    COPIED_UI_PARTS_PAGE,
    ACCESSIBILITY_PAGE
];
