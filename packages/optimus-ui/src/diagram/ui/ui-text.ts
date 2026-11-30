/**
 * The texts of the editor parts. The root's `text` record and each part's `messages` input replace entries; entries left out keep the English default.
 * `{name}` placeholders are replaced where an entry lists them.
 */
export interface DiagramUIMessages {
    // Shell
    canvasHint: string;
    expandPanel: string;
    collapsePanel: string;
    statusReady: string;
    statusPending: string;
    // Toolbar
    toolbar: string;
    toolbarTitle: string;
    tools: string;
    select: string;
    pan: string;
    connect: string;
    draw: string;
    connectionPath: string;
    pathStraight: string;
    pathPolyline: string;
    pathOrthogonal: string;
    pathBezier: string;
    drawing: string;
    zoomControls: string;
    zoomOut: string;
    zoomIn: string;
    zoomLevel: string;
    fit: string;
    aids: string;
    grid: string;
    snap: string;
    rulers: string;
    commands: string;
    quickActions: string;
    selectionActions: string;
    /** Labels of the commands, by command ID; a command left out shows the label the registry gives it. */
    commandLabels: Readonly<Record<string, string>>;
    // Inspector
    inspector: string;
    noSelection: string;
    multipleSelection: string;
    selectionSummary: string;
    name: string;
    namePlaceholder: string;
    transform: string;
    x: string;
    y: string;
    width: string;
    height: string;
    rotation: string;
    arrange: string;
    alignLeft: string;
    alignCenter: string;
    alignRight: string;
    alignTop: string;
    alignMiddle: string;
    alignBottom: string;
    distributeHorizontal: string;
    distributeVertical: string;
    order: string;
    group: string;
    ungroup: string;
    connector: string;
    path: string;
    resetPath: string;
    reconnectSource: string;
    reconnectTarget: string;
    sourceDecorator: string;
    targetDecorator: string;
    decoratorNone: string;
    decoratorArrow: string;
    decoratorDiamond: string;
    decoratorCircle: string;
    decoratorOpenArrow: string;
    decoratorOpenDiamond: string;
    decoratorOpenCircle: string;
    decoratorSlash: string;
    decoratorHollowTriangle: string;
    decoratorHollowDiamond: string;
    decoratorCrowFoot: string;
    label: string;
    labels: string;
    labelText: string;
    labelTextPlaceholder: string;
    labelAlignment: string;
    labelVerticalAlignment: string;
    labelLayout: string;
    labelOrientation: string;
    labelStacking: string;
    labelCenter: string;
    fontSize: string;
    fontColor: string;
    useThemeColor: string;
    pathFraction: string;
    pathOffset: string;
    pathTangentOffset: string;
    invalidNumber: string;
    alignStart: string;
    alignEnd: string;
    verticalBaseline: string;
    verticalTop: string;
    verticalMiddle: string;
    verticalBottom: string;
    layoutFree: string;
    layoutCentered: string;
    orientationNone: string;
    orientationTangent: string;
    orientationUpright: string;
    stackingOwner: string;
    stackingLayer: string;
    noLabels: string;
    committed: string;
    rejected: string;
    pending: string;
    stale: string;
    // Workspace
    workspace: string;
    pages: string;
    layers: string;
    page: string;
    layer: string;
    managePages: string;
    manageLayers: string;
    addPage: string;
    addLayer: string;
    renamePage: string;
    renameLayer: string;
    removePage: string;
    removeLayer: string;
    pageName: string;
    layerName: string;
    newPage: string;
    newLayer: string;
    showLayer: string;
    hideLayer: string;
    lockLayer: string;
    unlockLayer: string;
    moveLayerUp: string;
    moveLayerDown: string;
    insertionLayer: string;
    relocateTo: string;
    done: string;
    save: string;
    // Persistence
    persistence: string;
    load: string;
    retry: string;
    cancel: string;
    import: string;
    importJson: string;
    importPlaceholder: string;
    dirty: string;
    clean: string;
    idle: string;
    loading: string;
    saving: string;
    saved: string;
    loaded: string;
    imported: string;
    failed: string;
    cancelled: string;
    // Output
    output: string;
    format: string;
    formatSvg: string;
    formatPng: string;
    formatJpeg: string;
    formatPrint: string;
    scope: string;
    scopePage: string;
    scopeSelection: string;
    scopeAll: string;
    scale: string;
    background: string;
    canvasDefault: string;
    backgroundWhite: string;
    backgroundBlack: string;
    backgroundTransparent: string;
    colorScheme: string;
    followApp: string;
    light: string;
    dark: string;
    paper: string;
    orientation: string;
    portrait: string;
    landscape: string;
    create: string;
    download: string;
    downloadPage: string;
    print: string;
    ready: string;
    outputReady: string;
    outputFailed: string;
    diagnostics: string;
    downloadedFile: string;
    printRequested: string;
    printClosed: string;
    printPreparing: string;
    // Palette
    palette: string;
    paletteTitle: string;
    search: string;
    allCategories: string;
    previousPage: string;
    nextPage: string;
    paginationRange: string;
    paletteEmpty: string;
    paletteInserted: string;
    paletteUnavailable: string;
    insert: string;
    expandGroup: string;
    collapseGroup: string;
    // Explorer and overview
    explorer: string;
    searchPage: string;
    explorerResults: string;
    explorerEmpty: string;
    selectResult: string;
    reveal: string;
    revealResult: string;
    explorerSelected: string;
    explorerRevealed: string;
    explorerChanged: string;
    explorerUnavailable: string;
    overview: string;
    overviewMap: string;
}

export const DIAGRAM_UI_MESSAGES: Readonly<DiagramUIMessages> = Object.freeze({
    canvasHint: 'Drag nodes to move · drag a handle to resize · use Connect to link',
    expandPanel: 'Expand {title}',
    collapsePanel: 'Collapse {title}',
    statusReady: 'Ready',
    statusPending: 'Working…',
    toolbar: 'Diagram toolbar',
    toolbarTitle: 'Workflow editor',
    tools: 'Tools',
    select: 'Select',
    pan: 'Pan',
    connect: 'Connect',
    draw: 'Draw',
    connectionPath: 'New link',
    pathStraight: 'Straight',
    pathPolyline: 'Polyline',
    pathOrthogonal: 'Orthogonal',
    pathBezier: 'Curve',
    drawing: 'Shape to draw',
    zoomControls: 'Zoom',
    zoomOut: 'Zoom out',
    zoomIn: 'Zoom in',
    zoomLevel: 'Zoom level {percent}%',
    fit: 'Fit',
    aids: 'View aids',
    grid: 'Grid',
    snap: 'Snap',
    rulers: 'Rulers',
    commands: 'Diagram commands',
    quickActions: 'Diagram quick actions',
    selectionActions: 'Selection actions',
    commandLabels: {},
    inspector: 'Inspector',
    noSelection: 'Select one shape or connector to edit it.',
    multipleSelection: '{count} items selected',
    selectionSummary: '{count} selected',
    name: 'Name',
    namePlaceholder: 'Untitled',
    transform: 'Transform',
    x: 'X',
    y: 'Y',
    width: 'Width',
    height: 'Height',
    rotation: 'Rotation',
    arrange: 'Arrange',
    alignLeft: 'Align left',
    alignCenter: 'Align horizontal centers',
    alignRight: 'Align right',
    alignTop: 'Align top',
    alignMiddle: 'Align vertical centers',
    alignBottom: 'Align bottom',
    distributeHorizontal: 'Distribute horizontally',
    distributeVertical: 'Distribute vertically',
    order: 'Order',
    group: 'Group',
    ungroup: 'Ungroup',
    connector: 'Connector',
    path: 'Path',
    resetPath: 'Reset path',
    reconnectSource: 'Reconnect start',
    reconnectTarget: 'Reconnect end',
    sourceDecorator: 'Start marker',
    targetDecorator: 'End marker',
    decoratorNone: 'None',
    decoratorArrow: 'Arrow',
    decoratorDiamond: 'Diamond',
    decoratorCircle: 'Circle',
    decoratorOpenArrow: 'Open arrow',
    decoratorOpenDiamond: 'Open diamond',
    decoratorOpenCircle: 'Open circle',
    decoratorSlash: 'Slash',
    decoratorHollowTriangle: 'Hollow triangle',
    decoratorHollowDiamond: 'Hollow diamond',
    decoratorCrowFoot: 'Crow foot',
    label: 'Label',
    labels: 'Labels',
    labelText: 'Text',
    labelTextPlaceholder: 'Add a label',
    labelAlignment: 'Alignment',
    labelVerticalAlignment: 'Vertical alignment',
    labelLayout: 'Layout',
    labelOrientation: 'Orientation',
    labelStacking: 'Stacking',
    labelCenter: 'Center',
    fontSize: 'Font size',
    fontColor: 'Font color',
    useThemeColor: 'Use theme color',
    pathFraction: 'Position on the path',
    pathOffset: 'Offset',
    pathTangentOffset: 'Offset along the path',
    invalidNumber: 'Enter a valid number.',
    alignStart: 'Start',
    alignEnd: 'End',
    verticalBaseline: 'Baseline',
    verticalTop: 'Top',
    verticalMiddle: 'Middle',
    verticalBottom: 'Bottom',
    layoutFree: 'Free',
    layoutCentered: 'Centered inside',
    orientationNone: 'None',
    orientationTangent: 'Along the path',
    orientationUpright: 'Upright',
    stackingOwner: 'With the owner',
    stackingLayer: 'Above the layer',
    noLabels: 'There are no saved labels.',
    committed: 'Saved.',
    rejected: 'Not saved: {reason}',
    pending: 'Waiting for approval.',
    stale: 'The selection changed; nothing was saved.',
    workspace: 'Pages and layers',
    pages: 'Pages',
    layers: 'Layers',
    page: 'Page',
    layer: 'Layer',
    managePages: 'Manage pages',
    manageLayers: 'Manage layers',
    addPage: 'Add page',
    addLayer: 'Add layer',
    renamePage: 'Rename page',
    renameLayer: 'Rename layer',
    removePage: 'Remove page',
    removeLayer: 'Remove layer',
    pageName: 'Page name',
    layerName: 'Layer name',
    newPage: 'Page',
    newLayer: 'Layer',
    showLayer: 'Show layer',
    hideLayer: 'Hide layer',
    lockLayer: 'Lock layer',
    unlockLayer: 'Unlock layer',
    moveLayerUp: 'Move layer up',
    moveLayerDown: 'Move layer down',
    insertionLayer: 'Insertion layer',
    relocateTo: 'Move its content to',
    done: 'Done',
    save: 'Save',
    persistence: 'Save and load',
    load: 'Load',
    retry: 'Retry',
    cancel: 'Cancel',
    import: 'Import',
    importJson: 'Native JSON',
    importPlaceholder: 'Paste the JSON of a diagram',
    dirty: 'Unsaved changes',
    clean: 'No unsaved changes',
    idle: 'Nothing is running.',
    loading: 'Loading…',
    saving: 'Saving…',
    saved: 'Saved.',
    loaded: 'Loaded.',
    imported: 'Imported.',
    failed: 'Failed: {reason}',
    cancelled: 'Cancelled.',
    output: 'Output',
    format: 'Format',
    formatSvg: 'SVG',
    formatPng: 'PNG',
    formatJpeg: 'JPEG',
    formatPrint: 'Print',
    scope: 'Scope',
    scopePage: 'Current page',
    scopeSelection: 'Selection',
    scopeAll: 'All pages',
    scale: 'Scale',
    background: 'Background',
    canvasDefault: 'Canvas default',
    backgroundWhite: 'White',
    backgroundBlack: 'Black',
    backgroundTransparent: 'Transparent',
    colorScheme: 'Color scheme',
    followApp: 'Follow app',
    light: 'Light',
    dark: 'Dark',
    paper: 'Paper',
    orientation: 'Orientation',
    portrait: 'Portrait',
    landscape: 'Landscape',
    create: 'Create',
    download: 'Download',
    downloadPage: 'Page to download',
    print: 'Open browser print',
    ready: 'Ready',
    outputReady: 'Output ready.',
    outputFailed: 'The output failed: {reason}',
    diagnostics: 'Diagnostics',
    downloadedFile: 'Download requested: {filename}',
    printRequested: 'The browser print dialog was requested.',
    printClosed: 'The print document was released.',
    printPreparing: 'Preparing the sheets…',
    palette: 'Shape palette',
    paletteTitle: 'Shapes',
    search: 'Search shapes',
    allCategories: 'All categories',
    previousPage: 'Previous page',
    nextPage: 'Next page',
    paginationRange: '{start}-{end} of {total}',
    paletteEmpty: 'No shape matches "{query}". Clear the search to see them all.',
    paletteInserted: 'Inserted.',
    paletteUnavailable: 'Not available: {reason}',
    insert: 'Insert {name}',
    expandGroup: 'Expand {name}',
    collapseGroup: 'Collapse {name}',
    explorer: 'Graph explorer',
    searchPage: 'Search this page',
    explorerResults: 'Search results',
    explorerEmpty: 'No record matches "{query}". Clear the search to see them all.',
    selectResult: 'Select {name}',
    reveal: 'Reveal and focus',
    revealResult: 'Reveal and focus {name}',
    explorerSelected: '{name} selected.',
    explorerRevealed: '{name} revealed and focused.',
    explorerChanged: 'The result changed; search again.',
    explorerUnavailable: '{name} is not available: {reason}',
    overview: 'Overview',
    overviewMap: 'Nodes of the page'
});

/** The texts a part shows: the defaults, the string entries of the root's `text` record, then the part's own `messages`. */
export function resolveDiagramMessages(...layers: readonly (Readonly<Record<string, unknown>> | null | undefined)[]): DiagramUIMessages {
    const out: Record<string, unknown> = { ...DIAGRAM_UI_MESSAGES };

    for (const layer of layers) {
        if (!layer) continue;

        for (const [key, value] of Object.entries(layer)) {
            if (key === 'commandLabels' && value && typeof value === 'object') out[key] = { ...(out[key] as object), ...(value as object) };
            else if (typeof value === 'string' && key in DIAGRAM_UI_MESSAGES) out[key] = value;
        }
    }

    return out as unknown as DiagramUIMessages;
}

/** Replaces `{name}` placeholders. */
export function fillDiagramText(template: string, values: Readonly<Record<string, string | number>> = {}): string {
    return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}
