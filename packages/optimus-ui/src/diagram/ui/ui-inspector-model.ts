import { computed, inject, Injectable, signal } from '@angular/core';
import type {
    DiagramConnectionCommand,
    DiagramConnectionPathType,
    DiagramConnectorRecord,
    DiagramContentCommand,
    DiagramDecorator,
    DiagramEditCommand,
    DiagramLabelRecord,
    DiagramNodeRecord,
    DiagramReadonly,
    DiagramStoreDiagnostic
} from '@openng/optimus-ui/types/diagram';
import { DIAGRAM_CONTEXT } from '../context';
import { createDiagramId } from '../core/ids';
import { DIAGRAM_PATH_TYPES } from './ui-toolbar-model';
import { fillDiagramText, resolveDiagramMessages, type DiagramUIMessages } from './ui-text';

type Node = DiagramReadonly<DiagramNodeRecord>;
type Connector = DiagramReadonly<DiagramConnectorRecord>;
type Label = DiagramReadonly<DiagramLabelRecord>;
type Option<T = string> = { label: string; value: T };

export type DiagramDecoratorChoice = 'none' | DiagramDecorator['kind'];

/** The properties of one saved label the inspector edits. */
export type DiagramLabelProperty = 'text' | 'x' | 'y' | 'rotation' | 'align' | 'verticalAlign' | 'layout' | 'stacking' | 'fontFamily' | 'fontSize' | 'fontWeight' | 'fontColor' | 'pathFraction' | 'pathOffset' | 'pathTangentOffset' | 'pathRotate';

const DECORATOR_KEYS: Readonly<Record<DiagramDecoratorChoice, keyof DiagramUIMessages>> = {
    none: 'decoratorNone',
    arrow: 'decoratorArrow',
    diamond: 'decoratorDiamond',
    circle: 'decoratorCircle',
    'open-arrow': 'decoratorOpenArrow',
    'open-diamond': 'decoratorOpenDiamond',
    'open-circle': 'decoratorOpenCircle',
    slash: 'decoratorSlash',
    'hollow-triangle': 'decoratorHollowTriangle',
    'hollow-diamond': 'decoratorHollowDiamond',
    'crow-foot': 'decoratorCrowFoot'
};

const round = (value: number): number => Math.round(value * 100) / 100;

/**
 * What the inspector sections edit: the selected shape or connector. Every edit goes through the session's editors, so policy, history and
 * controlled approval apply; every setter returns the value the model shows afterwards, which is the previous one when the edit was refused
 * (the control writes it back: the rollback).
 */
@Injectable()
export class DiagramSelectionInspectorModel {
    private readonly diagram = inject(DIAGRAM_CONTEXT);
    private readonly texts = computed<DiagramUIMessages>(() => resolveDiagramMessages(this.diagram.text()));
    private readonly busyModel = signal<unknown>(null);

    /** The outcome of the last edit that was refused or is waiting, for a polite live region. */
    readonly status = signal('');
    readonly selectedCount = computed(() => this.diagram.interaction().selectedIds.length);
    /** The selected records, in selection order. */
    readonly selection = computed(() => {
        const store = this.diagram.store();

        this.diagram.model();

        return this.diagram
            .interaction()
            .selectedIds.map((id) => store.getEntity(id))
            .filter((entity): entity is NonNullable<typeof entity> => !!entity);
    });
    /** The selected shape, when exactly one shape is selected. */
    readonly node = computed<Node | null>(() => {
        const [only, ...rest] = this.selection();

        return only && !rest.length && this.diagram.store().getRecord('nodes', only.id) ? (only as Node) : null;
    });
    /** The selected connector, when exactly one connector is selected. */
    readonly connector = computed<Connector | null>(() => {
        const [only, ...rest] = this.selection();

        return only && !rest.length && this.diagram.store().getRecord('connectors', only.id) ? (only as Connector) : null;
    });
    readonly connectorPathTypes: readonly Option<DiagramConnectionPathType>[] = DIAGRAM_PATH_TYPES;
    readonly decoratorTypes: readonly Option<DiagramDecoratorChoice>[] = (Object.keys(DECORATOR_KEYS) as DiagramDecoratorChoice[]).map((value) => ({ label: resolveDiagramMessages()[DECORATOR_KEYS[value]] as string, value }));
    readonly sourceDecoratorOptions = computed(() => this.decoratorOptions());
    readonly targetDecoratorOptions = computed(() => this.decoratorOptions());
    readonly selectionSummary = computed(() => {
        const count = this.selectedCount();
        const t = this.texts();

        return count > 1 ? fillDiagramText(t.multipleSelection, { count }) : count === 1 ? fillDiagramText(t.selectionSummary, { count }) : t.noSelection;
    });

    // Availability

    /** Whether the edit would be accepted for the selection right now. */
    can(command: DiagramEditCommand): boolean {
        this.watch();

        return this.diagram.session().availability(command).available;
    }

    /** Whether labels or content of the owner can be edited. */
    canContent(ownerId: string, operation: 'labels' | 'content' = 'labels'): boolean {
        this.watch();

        return this.diagram.session().editor.permission([ownerId], operation).available;
    }

    /** Whether a command of the registry (align, group, order...) is available for the selection. */
    canSelection(commandId: string): boolean {
        this.watch();

        return this.diagram.session().commands.state(commandId).available;
    }

    // Geometry

    /** The position of a shape in page-world coordinates, as drawn now. */
    worldPosition(node: Node, axis: 'x' | 'y'): number {
        this.watch();

        const world = this.diagram.session().geometry.nodes.get(node.id)?.worldBounds ?? node.bounds;

        return world[axis];
    }

    /** A number as the inspector shows it: two decimals at most. */
    displayNumber(value: number): number {
        return Number.isFinite(value) ? round(value) : 0;
    }

    /** Runs a geometry command for the selection. True when it was committed. */
    apply(command: DiagramEditCommand): boolean {
        const result = this.diagram.session().edit(command);

        return this.report(result.status, result.diagnostics);
    }

    /** Runs a registry command (align, distribute, order, group) for the selection. */
    applySelection(commandId: string): boolean {
        const result = this.diagram.session().commands.execute(commandId);

        return this.report(result.status, result.diagnostics);
    }

    /** Returns the committed display value, or null when the edited selection is stale. */
    setName(ownerId: string, value: string): string | null {
        const owner = this.recordOf(ownerId);

        if (!owner) return this.stale();

        const next = value.trim() === '' ? '' : value;

        if (next !== this.titleOf(owner)) {
            const state = this.diagram.session().content.execute({ kind: 'data', ownerId, changes: { title: next } });

            this.report(state.status, state.diagnostics);
        }

        return this.titleOf(this.recordOf(ownerId) ?? owner);
    }

    setCoordinate(nodeId: string, axis: 'x' | 'y', value: number): number | null {
        const node = this.diagram.store().getRecord('nodes', nodeId);

        if (!node) return this.stale();

        const delta = value - this.worldPosition(node, axis);

        if (Number.isFinite(value) && Math.abs(delta) > 1e-9) this.edit({ kind: 'move', delta: axis === 'x' ? { x: delta, y: 0 } : { x: 0, y: delta } }, [nodeId]);

        const after = this.diagram.store().getRecord('nodes', nodeId) ?? node;

        return this.displayNumber(this.worldPosition(after, axis));
    }

    setSize(nodeId: string, dimension: 'width' | 'height', value: number): number | null {
        const node = this.diagram.store().getRecord('nodes', nodeId);

        if (!node) return this.stale();

        const current = node.bounds[dimension];

        if (Number.isFinite(value) && value > 0 && Math.abs(value - current) > 1e-9) {
            const factor = value / current;

            this.edit({ kind: 'resize', scaleX: dimension === 'width' ? factor : 1, scaleY: dimension === 'height' ? factor : 1, anchor: 'nw' }, [nodeId]);
        } else if (!(value > 0)) {
            this.status.set(fillDiagramText(this.texts().rejected, { reason: this.texts().invalidNumber }));
        }

        return this.displayNumber((this.diagram.store().getRecord('nodes', nodeId) ?? node).bounds[dimension]);
    }

    setRotation(nodeId: string, degrees: number): number | null {
        const node = this.diagram.store().getRecord('nodes', nodeId);

        if (!node) return this.stale();

        if (Number.isFinite(degrees) && Math.abs(degrees - node.rotation) > 1e-9) this.edit({ kind: 'rotate', degrees: degrees - node.rotation }, [nodeId]);

        return this.displayNumber((this.diagram.store().getRecord('nodes', nodeId) ?? node).rotation);
    }

    // Native input adapters: the same rollback for an `<input>` the application supplies.

    rename(ownerId: string, input: HTMLInputElement): void {
        const shown = this.setName(ownerId, input.value);

        if (shown !== null) input.value = shown;
    }

    coordinate(nodeId: string, axis: 'x' | 'y', input: HTMLInputElement): void {
        const shown = this.setCoordinate(nodeId, axis, Number(input.value));

        if (shown !== null) input.value = String(shown);
    }

    size(nodeId: string, dimension: 'width' | 'height', input: HTMLInputElement): void {
        const shown = this.setSize(nodeId, dimension, Number(input.value));

        if (shown !== null) input.value = String(shown);
    }

    rotation(nodeId: string, input: HTMLInputElement): void {
        const shown = this.setRotation(nodeId, Number(input.value));

        if (shown !== null) input.value = String(shown);
    }

    // Connectors

    canConnectorPath(id: string): boolean {
        this.watch();

        return this.diagram.session().connections.availability({ kind: 'path', id }).available;
    }

    resetConnectorPath(id: string): boolean {
        return this.connect({ kind: 'path', id, waypoints: [], controls: null });
    }

    canReconnect(id: string): boolean {
        this.watch();

        return this.diagram.session().editor.connectionPermission([id], 'reconnect').available;
    }

    /** Starts moving one end of the connector; the viewport shows the preview. True when the gesture started. */
    startReconnect(id: string, end: 'source' | 'target'): boolean {
        const state = this.diagram.session().connections.beginReconnect(id, end);
        const started = state.status === 'preview';

        if (!started) this.report(state.status === 'rejected' ? 'rejected' : 'cancelled', state.diagnostics);

        return started;
    }

    /** Returns the displayed path type, including the rollback when the edit is rejected or waits for approval. */
    setConnectorPath(id: string, type: DiagramConnectionPathType): DiagramConnectionPathType | null {
        const connector = this.diagram.store().getRecord('connectors', id);

        if (!connector) return this.stale();

        if (connector.type !== type) this.connect({ kind: 'path', id, type });

        return this.pathTypeOf(this.diagram.store().getRecord('connectors', id) ?? connector);
    }

    canConnectorDecorator(id: string): boolean {
        this.watch();

        return this.diagram.session().connections.availability({ kind: 'decorate', id, end: 'target', decorator: null }).available;
    }

    setConnectorDecorator(id: string, end: 'source' | 'target', value: DiagramDecoratorChoice): DiagramDecoratorChoice | null {
        const connector = this.diagram.store().getRecord('connectors', id);

        if (!connector) return this.stale();

        const current = end === 'source' ? connector.sourceDecorator : connector.targetDecorator;

        if ((current?.kind ?? 'none') !== value) this.connect({ kind: 'decorate', id, end, decorator: value === 'none' ? null : { kind: value, size: current?.size ?? 10 } });

        const after = this.diagram.store().getRecord('connectors', id) ?? connector;

        return (end === 'source' ? after.sourceDecorator : after.targetDecorator)?.kind ?? 'none';
    }

    // Labels

    /** The only selected shape or connector: the owner of the labels the controls edit. */
    readonly labelOwner = computed<Node | Connector | null>(() => this.node() ?? this.connector());
    readonly labelOptions = computed<Option[]>(() => (this.labelOwner()?.labels ?? []).map((label, index) => ({ label: label.text || `${this.texts().label} ${index + 1}`, value: label.id })));
    /** The label the canvas selected: label identity is local to the current selection. */
    readonly selectedLabelId = computed(() => {
        const selected = this.diagram.interaction().selectedLabel;
        const owner = this.labelOwner();

        return selected && owner && selected.ownerId === owner.id && owner.labels.some((label) => label.id === selected.labelId) ? selected.labelId : null;
    });
    /** The label the controls show: the selected one, else the first of the owner. */
    readonly chosenLabelId = computed(() => this.selectedLabelId() ?? this.labelOwner()?.labels[0]?.id ?? '');
    readonly selectedLabel = computed<Label | null>(() => this.labelOwner()?.labels.find((label) => label.id === this.chosenLabelId()) ?? null);
    /** True while a label edit waits for an approval. */
    readonly labelBusy = computed(() => this.busyModel() !== null && this.busyModel() === this.diagram.model());
    readonly labelAlignmentOptions = computed(() =>
        this.options([
            ['alignStart', 'start'],
            ['labelCenter', 'center'],
            ['alignEnd', 'end']
        ])
    );
    readonly labelVerticalAlignmentOptions = computed(() =>
        this.options([
            ['verticalBaseline', 'baseline'],
            ['verticalTop', 'top'],
            ['verticalMiddle', 'middle'],
            ['verticalBottom', 'bottom']
        ])
    );
    readonly labelLayoutOptions = computed(() =>
        this.options([
            ['layoutFree', ''],
            ['layoutCentered', 'centered-inside']
        ])
    );
    readonly labelOrientationOptions = computed(() =>
        this.options([
            ['orientationNone', 'none'],
            ['orientationTangent', 'tangent'],
            ['orientationUpright', 'upright']
        ])
    );
    readonly labelStackingOptions = computed(() =>
        this.options([
            ['stackingOwner', 'owner'],
            ['stackingLayer', 'layer']
        ])
    );

    selectLabel(id: string): void {
        const owner = this.labelOwner();

        if (owner && owner.labels.some((label) => label.id === id)) this.diagram.session().selectLabel(owner.id, id);
    }

    canSelectedLabel(): boolean {
        const owner = this.labelOwner();

        return !!owner && !!this.selectedLabel() && this.canContent(owner.id, 'labels');
    }

    /** The value of one property of a label, as the control shows it. */
    labelValue(label: Label | null, property: DiagramLabelProperty): string | number {
        if (!label) return '';

        switch (property) {
            case 'text':
                return label.text;
            case 'x':
                return round(label.position.x);
            case 'y':
                return round(label.position.y);
            case 'rotation':
                return round(label.rotation ?? 0);
            case 'align':
                return label.align ?? 'center';
            case 'verticalAlign':
                return label.verticalAlign ?? 'baseline';
            case 'layout':
                return label.layout ?? '';
            case 'stacking':
                return label.stacking ?? (this.connector() ? 'layer' : 'owner');
            case 'fontFamily':
                return label.font?.family ?? '';
            case 'fontSize':
                return label.font?.size ?? 0;
            case 'fontWeight':
                return label.font?.weight ?? 0;
            case 'fontColor':
                return label.font?.color ?? '';
            case 'pathFraction':
                return label.path?.fraction ?? 0.5;
            case 'pathOffset':
                return label.path?.offset ?? 0;
            case 'pathTangentOffset':
                return label.path?.tangentOffset ?? 0;
            case 'pathRotate':
                return label.path?.rotate ?? 'none';
        }
    }

    selectedLabelProperty(property: DiagramLabelProperty): string | number {
        return this.labelValue(this.selectedLabel(), property);
    }

    /** Returns committed presentation state, including rollback during approval or rejection; null when the target is stale. */
    setSelectedLabelProperty(ownerId: string, labelId: string, property: DiagramLabelProperty, value: string | number | null): string | number | null {
        const label = this.labelOf(ownerId, labelId);

        if (!label) return this.stale();

        const next = this.withProperty(label, property, value);

        if (next && JSON.stringify(next) !== JSON.stringify(label)) this.content({ kind: 'label', ownerId, label: next });

        return this.labelValue(this.labelOf(ownerId, labelId) ?? label, property);
    }

    canConnectorLabel(): boolean {
        const connector = this.connector();

        return !!connector && this.canContent(connector.id, 'labels');
    }

    canNodeLabel(): boolean {
        const node = this.node();

        return !!node && this.canContent(node.id, 'labels');
    }

    /** The text of the first label of the shape. */
    nodeLabel(): string {
        return this.node()?.labels[0]?.text ?? '';
    }

    /** Edits the first label of a shape, or creates it centered inside the body; an empty text removes it. */
    setNodeLabel(nodeId: string, text: string): string | null {
        const node = this.diagram.store().getRecord('nodes', nodeId);

        if (!node) return this.stale();

        this.writeFirstLabel(node, text, { layout: 'centered-inside' });

        return this.diagram.store().getRecord('nodes', nodeId)?.labels[0]?.text ?? '';
    }

    connectorLabel(): string {
        return this.connector()?.labels[0]?.text ?? '';
    }

    /** Edits the first label of a connector, or creates it at the middle of the path; an empty text removes it. */
    setConnectorLabel(connectorId: string, text: string): string | null {
        const connector = this.diagram.store().getRecord('connectors', connectorId);

        if (!connector) return this.stale();

        this.writeFirstLabel(connector, text, { path: { fraction: 0.5, rotate: 'none' } });

        return this.diagram.store().getRecord('connectors', connectorId)?.labels[0]?.text ?? '';
    }

    // Internals

    private edit(command: DiagramEditCommand, ids: readonly string[]): boolean {
        const result = this.diagram.session().edit(command, ids);

        return this.report(result.status, result.diagnostics);
    }

    private connect(command: DiagramConnectionCommand): boolean {
        const state = this.diagram.session().connections.execute(command);

        return this.report(state.status === 'committed' ? 'committed' : state.status === 'pending-approval' || state.status === 'pending-store' ? 'pending' : state.status === 'stale' ? 'stale' : 'rejected', state.diagnostics);
    }

    private content(command: DiagramContentCommand): boolean {
        const state = this.diagram.session().content.execute(command);

        return this.report(state.status, state.diagnostics);
    }

    private report(status: string, diagnostics: readonly DiagramStoreDiagnostic[]): boolean {
        const t = this.texts();

        if (status === 'committed' || status === 'noop') {
            this.status.set('');

            return status === 'committed';
        }

        if (status === 'pending') {
            this.busyModel.set(this.diagram.model());
            this.status.set(t.pending);
        } else if (status === 'stale') this.status.set(t.stale);
        else this.status.set(fillDiagramText(t.rejected, { reason: diagnostics[0]?.message ?? '' }));

        return false;
    }

    private stale(): null {
        this.status.set(this.texts().stale);

        return null;
    }

    /** Reading these makes a caller follow what changes availability. */
    private watch(): void {
        this.diagram.interaction();
        this.diagram.model();
    }

    private recordOf(id: string): Node | Connector | undefined {
        const store = this.diagram.store();

        return store.getRecord('nodes', id) ?? store.getRecord('connectors', id);
    }

    private titleOf(owner: Node | Connector): string {
        const title = owner.data?.['title'];

        return typeof title === 'string' ? title : '';
    }

    private labelOf(ownerId: string, labelId: string): Label | undefined {
        return this.recordOf(ownerId)?.labels.find((label) => label.id === labelId);
    }

    private pathTypeOf(connector: Connector): DiagramConnectionPathType {
        return (this.connectorPathTypes.some((choice) => choice.value === connector.type) ? connector.type : 'straight') as DiagramConnectionPathType;
    }

    private decoratorOptions(): Option<DiagramDecoratorChoice>[] {
        const t = this.texts();

        return (Object.keys(DECORATOR_KEYS) as DiagramDecoratorChoice[]).map((value) => ({ label: t[DECORATOR_KEYS[value]] as string, value }));
    }

    private options(pairs: readonly (readonly [keyof DiagramUIMessages, string])[]): Option[] {
        const t = this.texts();

        return pairs.map(([key, value]) => ({ label: t[key] as string, value }));
    }

    private writeFirstLabel(owner: Node | Connector, text: string, creation: Partial<DiagramLabelRecord>): void {
        const first = owner.labels[0];

        if (first) {
            if (text === first.text) return;

            this.content(text === '' ? { kind: 'remove-label', ownerId: owner.id, labelId: first.id } : { kind: 'label', ownerId: owner.id, label: { ...(first as DiagramLabelRecord), text } });

            return;
        }

        if (text === '') return;

        const id = createDiagramId('label', new Set(owner.labels.map((label) => label.id)));

        this.content({ kind: 'label', ownerId: owner.id, label: { id, text, position: { x: 0, y: 0 }, ...creation } });
    }

    private withProperty(label: Label, property: DiagramLabelProperty, value: string | number | null): DiagramLabelRecord | null {
        const next = JSON.parse(JSON.stringify(label)) as DiagramLabelRecord;
        const text = value === null ? '' : String(value);
        const number = typeof value === 'number' ? value : Number(value);
        const finite = value !== null && value !== '' && Number.isFinite(number);
        const font = (key: 'family' | 'size' | 'weight' | 'color', v: string | number | undefined): void => {
            const merged = { ...next.font, [key]: v };

            if (v === undefined || v === '') delete (merged as Record<string, unknown>)[key];

            if (Object.keys(merged).length) next.font = merged;
            else delete next.font;
        };
        const path = (key: 'fraction' | 'offset' | 'tangentOffset' | 'rotate', v: string | number): void => {
            if (!next.path) return;

            next.path = { ...next.path, [key]: v };
        };

        switch (property) {
            case 'text':
                next.text = text;
                break;
            case 'x':
            case 'y':
                if (!finite) return null;

                next.position = { ...next.position, [property]: number };
                break;
            case 'rotation':
                if (!finite) return null;

                if (number === 0) delete next.rotation;
                else next.rotation = number;

                break;
            case 'align':
                next.align = text as DiagramLabelRecord['align'];
                break;
            case 'verticalAlign':
                next.verticalAlign = text as DiagramLabelRecord['verticalAlign'];
                break;
            case 'layout':
                if (text === '') delete next.layout;
                else next.layout = 'centered-inside';

                break;
            case 'stacking':
                next.stacking = text as DiagramLabelRecord['stacking'];
                break;
            case 'fontFamily':
                font('family', text || undefined);
                break;
            case 'fontSize':
                font('size', finite && number > 0 ? number : undefined);
                break;
            case 'fontWeight':
                font('weight', finite && number > 0 ? number : undefined);
                break;
            case 'fontColor':
                font('color', text || undefined);
                break;
            case 'pathFraction':
                if (!finite) return null;

                path('fraction', Math.min(1, Math.max(0, number)));
                break;
            case 'pathOffset':
                if (!finite) return null;

                path('offset', number);
                break;
            case 'pathTangentOffset':
                if (!finite) return null;

                path('tangentOffset', number);
                break;
            case 'pathRotate':
                path('rotate', text);
                break;
        }

        return next;
    }
}

/** The inspector model of the root, or a model of the caller's own when the root provides none. Call it where `inject` is allowed. */
export function injectDiagramSelectionInspectorModel(): DiagramSelectionInspectorModel {
    return inject(DiagramSelectionInspectorModel, { optional: true }) ?? new DiagramSelectionInspectorModel();
}
