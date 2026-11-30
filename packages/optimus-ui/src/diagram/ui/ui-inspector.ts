import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ColorPicker } from '@openng/optimus-ui/colorpicker';
import { Fieldset } from '@openng/optimus-ui/fieldset';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Message } from '@openng/optimus-ui/message';
import { Select } from '@openng/optimus-ui/select';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import type { DiagramConnectionPathType } from '@openng/optimus-ui/types/diagram';
import { commandIcon, DiagramUIPart } from './ui-base';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DiagramSelectionInspectorModel, injectDiagramSelectionInspectorModel, type DiagramDecoratorChoice, type DiagramLabelProperty } from './ui-inspector-model';

let nextId = 0;

/**
 * A number field that commits when it is left or Enter is pressed, and goes back to the value of the model when the edit is refused.
 * @group Components
 */
@Component({
    selector: 'p-diagram-number-ui',
    exportAs: 'pDiagramNumberUI',
    standalone: true,
    imports: [FormsModule, InputNumber],
    template: `
        <label class="p-diagram-field-label" [attr.for]="id">{{ label() }}</label>
        <p-inputnumber
            size="small"
            [inputId]="id"
            [ngModel]="draft()"
            [maxFractionDigits]="2"
            [min]="min()"
            [suffix]="suffix()"
            [useGrouping]="false"
            [disabled]="disabled()"
            (ngModelChange)="draft.set($event)"
            (onBlur)="commit()"
            (onKeyDown)="$event.key === 'Enter' && later()"
        />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-number-ui', 'data-scope': 'diagramui', 'data-part': 'number' }
})
export class DiagramNumberUI extends DiagramUIPart {
    readonly label = input.required<string>();
    /** The value of the model. */
    readonly value = input.required<number>();
    readonly min = input<number | undefined>(undefined);
    readonly suffix = input<string | undefined>(undefined);
    readonly disabled = input(false);
    /** Emits the typed number; the owner decides, and the field shows the value the model has afterwards. */
    readonly committed = output<number>();

    protected readonly id = `p-diagram-number-${++nextId}`;
    protected readonly draft = signal<number | null>(null);

    constructor() {
        super();

        effect(() => this.draft.set(this.value()));
    }

    protected commit(): void {
        const typed = this.draft();

        if (typed !== null && typed !== this.value()) this.committed.emit(typed);

        // The owner has decided by now: show its value, which is the previous one when the edit was refused.
        setTimeout(() => this.draft.set(this.value()));
    }

    /** Enter is handled by the field after its own key handler has stored the number. */
    protected later(): void {
        queueMicrotask(() => this.commit());
    }
}

/**
 * The name (`data.title`) of a shape and the first saved label of a shape or connector.
 * @group Components
 */
@Component({
    selector: 'p-diagram-label-ui',
    exportAs: 'pDiagramLabelUI',
    standalone: true,
    imports: [Fieldset, InputText],
    template: `
        @if (inspector.node() || inspector.connector()) {
            <p-fieldset class="p-diagram-section" [legend]="t().label" [toggleable]="true">
                @if (inspector.node(); as node) {
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-name'">{{ t().name }}</label>
                        <input
                            pInputText
                            class="p-inputtext-sm"
                            [id]="id + '-name'"
                            [placeholder]="t().namePlaceholder"
                            [value]="title(node.data)"
                            [disabled]="!inspector.canContent(node.id, 'content')"
                            (change)="inspector.rename(node.id, $any($event.target))"
                        />
                    </div>
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-label'">{{ t().labelText }}</label>
                        <input pInputText class="p-inputtext-sm" [id]="id + '-label'" [placeholder]="t().labelTextPlaceholder" [value]="inspector.nodeLabel()" [disabled]="!inspector.canNodeLabel()" (change)="setNode(node.id, $any($event.target))" />
                    </div>
                } @else if (inspector.connector(); as connector) {
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-label'">{{ t().labelText }}</label>
                        <input
                            pInputText
                            class="p-inputtext-sm"
                            [id]="id + '-label'"
                            [placeholder]="t().labelTextPlaceholder"
                            [value]="inspector.connectorLabel()"
                            [disabled]="!inspector.canConnectorLabel()"
                            (change)="setConnector(connector.id, $any($event.target))"
                        />
                    </div>
                }
            </p-fieldset>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-label-section-ui', 'data-scope': 'diagramui', 'data-part': 'label' }
})
export class DiagramLabelUI extends DiagramUIPart {
    readonly inspector = injectDiagramSelectionInspectorModel();
    protected readonly id = `p-diagram-label-${++nextId}`;

    protected title(data: { readonly [key: string]: unknown } | undefined): string {
        const title = data?.['title'];

        return typeof title === 'string' ? title : '';
    }

    protected setNode(id: string, input: HTMLInputElement): void {
        const shown = this.inspector.setNodeLabel(id, input.value);

        if (shown !== null) input.value = shown;
    }

    protected setConnector(id: string, input: HTMLInputElement): void {
        const shown = this.inspector.setConnectorLabel(id, input.value);

        if (shown !== null) input.value = shown;
    }
}

/**
 * Position, size and rotation of the selected shape.
 * @group Components
 */
@Component({
    selector: 'p-diagram-transform-ui',
    exportAs: 'pDiagramTransformUI',
    standalone: true,
    imports: [Fieldset, DiagramNumberUI],
    template: `
        @if (inspector.node(); as node) {
            <p-fieldset class="p-diagram-section" [legend]="t().transform" [toggleable]="true">
                <div class="p-diagram-grid">
                    <p-diagram-number-ui
                        [label]="t().x"
                        [value]="inspector.displayNumber(inspector.worldPosition(node, 'x'))"
                        [disabled]="!inspector.can({ kind: 'move', delta: { x: 0, y: 0 } })"
                        (committed)="inspector.setCoordinate(node.id, 'x', $event)"
                    />
                    <p-diagram-number-ui
                        [label]="t().y"
                        [value]="inspector.displayNumber(inspector.worldPosition(node, 'y'))"
                        [disabled]="!inspector.can({ kind: 'move', delta: { x: 0, y: 0 } })"
                        (committed)="inspector.setCoordinate(node.id, 'y', $event)"
                    />
                    <p-diagram-number-ui
                        [label]="t().width"
                        [min]="1"
                        [value]="inspector.displayNumber(node.bounds.width)"
                        [disabled]="!inspector.can({ kind: 'resize', scaleX: 1, scaleY: 1 })"
                        (committed)="inspector.setSize(node.id, 'width', $event)"
                    />
                    <p-diagram-number-ui
                        [label]="t().height"
                        [min]="1"
                        [value]="inspector.displayNumber(node.bounds.height)"
                        [disabled]="!inspector.can({ kind: 'resize', scaleX: 1, scaleY: 1 })"
                        (committed)="inspector.setSize(node.id, 'height', $event)"
                    />
                    <p-diagram-number-ui [label]="t().rotation" suffix="°" [value]="inspector.displayNumber(node.rotation)" [disabled]="!inspector.can({ kind: 'rotate', degrees: 0 })" (committed)="inspector.setRotation(node.id, $event)" />
                </div>
            </p-fieldset>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-transform-ui', 'data-scope': 'diagramui', 'data-part': 'transform' }
})
export class DiagramTransformUI extends DiagramUIPart {
    readonly inspector = injectDiagramSelectionInspectorModel();
}

const ARRANGE_GROUPS: readonly { key: 'alignment' | 'distribution' | 'order' | 'structure'; ids: readonly string[] }[] = [
    { key: 'alignment', ids: ['align-left', 'align-center', 'align-right', 'align-top', 'align-middle', 'align-bottom'] },
    { key: 'distribution', ids: ['distribute-horizontal', 'distribute-vertical'] },
    { key: 'order', ids: ['back', 'backward', 'forward', 'front'] },
    { key: 'structure', ids: ['group', 'ungroup'] }
];

/**
 * Align, distribute, order and group the selection.
 * @group Components
 */
@Component({
    selector: 'p-diagram-arrange-ui',
    exportAs: 'pDiagramArrangeUI',
    standalone: true,
    imports: [Fieldset, ButtonModule, Tooltip],
    template: `
        @if (inspector.selectedCount()) {
            <p-fieldset class="p-diagram-section" [legend]="t().arrange" [toggleable]="true">
                @for (group of groups; track group.key) {
                    <div class="p-diagram-group" role="group" [attr.aria-label]="groupLabel(group.key)">
                        @for (id of group.ids; track id) {
                            <p-button
                                [icon]="icon(id)"
                                severity="secondary"
                                size="small"
                                [text]="true"
                                [ariaLabel]="name(id)"
                                [pTooltip]="name(id)"
                                tooltipPosition="bottom"
                                [attr.data-command]="id"
                                [disabled]="!inspector.canSelection(id)"
                                (onClick)="inspector.applySelection(id)"
                            />
                        }
                    </div>
                }
            </p-fieldset>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-arrange-ui', 'data-scope': 'diagramui', 'data-part': 'arrange' }
})
export class DiagramArrangeUI extends DiagramUIPart {
    readonly inspector = injectDiagramSelectionInspectorModel();
    protected readonly groups = ARRANGE_GROUPS;
    protected readonly icon = commandIcon;

    protected groupLabel(key: string): string {
        return key === 'alignment' ? this.t().arrange : key === 'distribution' ? this.t().distributeHorizontal.replace(/ .*/, '') : key === 'order' ? this.t().order : this.t().group;
    }

    protected name(id: string): string {
        const t = this.t();
        const own: Record<string, string> = {
            'align-left': t.alignLeft,
            'align-center': t.alignCenter,
            'align-right': t.alignRight,
            'align-top': t.alignTop,
            'align-middle': t.alignMiddle,
            'align-bottom': t.alignBottom,
            'distribute-horizontal': t.distributeHorizontal,
            'distribute-vertical': t.distributeVertical,
            group: t.group,
            ungroup: t.ungroup
        };

        return t.commandLabels[id] ?? own[id] ?? id;
    }
}

/**
 * Path type, reset, reconnect and the markers of the selected connector.
 * @group Components
 */
@Component({
    selector: 'p-diagram-connector-properties-ui',
    exportAs: 'pDiagramConnectorPropertiesUI',
    standalone: true,
    imports: [FormsModule, Fieldset, Select, ButtonModule, Tooltip],
    template: `
        @if (inspector.connector(); as connector) {
            <p-fieldset class="p-diagram-section" [legend]="t().connector" [toggleable]="true">
                <div class="p-diagram-field">
                    <label class="p-diagram-field-label" [attr.for]="id + '-path'">{{ t().path }}</label>
                    <p-select
                        size="small"
                        appendTo="body"
                        optionLabel="label"
                        optionValue="value"
                        [inputId]="id + '-path'"
                        [options]="pathChoices()"
                        [ngModel]="path()"
                        [disabled]="!inspector.canConnectorPath(connector.id)"
                        (onChange)="setPath($event.value)"
                    />
                </div>
                <div class="p-diagram-group">
                    <p-button
                        icon="pi pi-replay"
                        severity="secondary"
                        size="small"
                        [text]="true"
                        [ariaLabel]="t().resetPath"
                        [pTooltip]="t().resetPath"
                        tooltipPosition="bottom"
                        [disabled]="!inspector.canConnectorPath(connector.id)"
                        (onClick)="inspector.resetConnectorPath(connector.id)"
                    />
                    <p-button
                        icon="pi pi-arrow-circle-left"
                        severity="secondary"
                        size="small"
                        [text]="true"
                        [ariaLabel]="t().reconnectSource"
                        [pTooltip]="t().reconnectSource"
                        tooltipPosition="bottom"
                        [disabled]="!inspector.canReconnect(connector.id)"
                        (onClick)="inspector.startReconnect(connector.id, 'source')"
                    />
                    <p-button
                        icon="pi pi-arrow-circle-right"
                        severity="secondary"
                        size="small"
                        [text]="true"
                        [ariaLabel]="t().reconnectTarget"
                        [pTooltip]="t().reconnectTarget"
                        tooltipPosition="bottom"
                        [disabled]="!inspector.canReconnect(connector.id)"
                        (onClick)="inspector.startReconnect(connector.id, 'target')"
                    />
                </div>
                <div class="p-diagram-field">
                    <label class="p-diagram-field-label" [attr.for]="id + '-source'">{{ t().sourceDecorator }}</label>
                    <p-select
                        size="small"
                        appendTo="body"
                        optionLabel="label"
                        optionValue="value"
                        [inputId]="id + '-source'"
                        [options]="sourceOptions()"
                        [ngModel]="source()"
                        [disabled]="!inspector.canConnectorDecorator(connector.id)"
                        (onChange)="setDecorator('source', $event.value)"
                    />
                </div>
                <div class="p-diagram-field">
                    <label class="p-diagram-field-label" [attr.for]="id + '-target'">{{ t().targetDecorator }}</label>
                    <p-select
                        size="small"
                        appendTo="body"
                        optionLabel="label"
                        optionValue="value"
                        [inputId]="id + '-target'"
                        [options]="targetOptions()"
                        [ngModel]="target()"
                        [disabled]="!inspector.canConnectorDecorator(connector.id)"
                        (onChange)="setDecorator('target', $event.value)"
                    />
                </div>
            </p-fieldset>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-connector-properties-ui', 'data-scope': 'diagramui', 'data-part': 'connector-properties' }
})
export class DiagramConnectorPropertiesUI extends DiagramUIPart {
    readonly inspector = injectDiagramSelectionInspectorModel();
    protected readonly id = `p-diagram-connector-${++nextId}`;

    readonly pathChoices = computed<{ label: string; value: DiagramConnectionPathType }[]>(() => [
        { label: this.t().pathStraight, value: 'straight' },
        { label: this.t().pathPolyline, value: 'polyline' },
        { label: this.t().pathOrthogonal, value: 'orthogonal' },
        { label: this.t().pathBezier, value: 'bezier' }
    ]);
    /** The path type, source marker and target marker of the selected connector. */
    readonly path = computed<DiagramConnectionPathType>(() => {
        const type = this.inspector.connector()?.type;

        return (this.pathChoices().some((choice) => choice.value === type) ? type : 'straight') as DiagramConnectionPathType;
    });
    readonly source = computed<DiagramDecoratorChoice>(() => this.inspector.connector()?.sourceDecorator?.kind ?? 'none');
    readonly target = computed<DiagramDecoratorChoice>(() => this.inspector.connector()?.targetDecorator?.kind ?? 'none');
    readonly sourceOptions = this.inspector.sourceDecoratorOptions;
    readonly targetOptions = this.inspector.targetDecoratorOptions;

    setPath(type: DiagramConnectionPathType): void {
        const connector = this.inspector.connector();

        if (connector) this.inspector.setConnectorPath(connector.id, type);
    }

    setDecorator(end: 'source' | 'target', value: DiagramDecoratorChoice): void {
        const connector = this.inspector.connector();

        if (connector) this.inspector.setConnectorDecorator(connector.id, end, value);
    }
}

/**
 * Chooses which saved label of the selected shape or connector the label properties edit.
 * @group Components
 */
@Component({
    selector: 'p-diagram-label-list-ui',
    exportAs: 'pDiagramLabelListUI',
    standalone: true,
    imports: [FormsModule, Fieldset, Select],
    template: `
        @if (inspector.labelOwner()) {
            <p-fieldset class="p-diagram-section" [legend]="t().labels" [toggleable]="true">
                @if (inspector.labelOptions().length) {
                    <p-select size="small" appendTo="body" optionLabel="label" optionValue="value" [options]="inspector.labelOptions()" [ngModel]="inspector.chosenLabelId()" [ariaLabel]="t().labels" (onChange)="inspector.selectLabel($event.value)" />
                } @else {
                    <p class="p-diagram-hint">{{ t().noLabels }}</p>
                }
            </p-fieldset>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-label-list-ui', 'data-scope': 'diagramui', 'data-part': 'label-list' }
})
export class DiagramLabelListUI extends DiagramUIPart {
    readonly inspector = injectDiagramSelectionInspectorModel();
}

/**
 * The properties of the chosen saved label: text, position, alignment, rotation, stacking, font and, for a connector, where it sits on the path.
 * @group Components
 */
@Component({
    selector: 'p-diagram-label-properties-ui',
    exportAs: 'pDiagramLabelPropertiesUI',
    standalone: true,
    imports: [FormsModule, Fieldset, InputText, Select, ButtonModule, ColorPicker, DiagramNumberUI],
    template: `
        @if (inspector.labelOwner(); as owner) {
            @if (inspector.selectedLabel(); as label) {
                <p-fieldset class="p-diagram-section" [legend]="t().label" [toggleable]="true">
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-text'">{{ t().labelText }}</label>
                        <input pInputText class="p-inputtext-sm" [id]="id + '-text'" [value]="label.text" [disabled]="!inspector.canSelectedLabel()" (change)="text(owner.id, label.id, $any($event.target))" />
                    </div>
                    <div class="p-diagram-grid">
                        <p-diagram-number-ui [label]="t().x" [value]="num(label, 'x')" [disabled]="!editable(label)" (committed)="set(owner.id, label.id, 'x', $event)" />
                        <p-diagram-number-ui [label]="t().y" [value]="num(label, 'y')" [disabled]="!editable(label)" (committed)="set(owner.id, label.id, 'y', $event)" />
                        <p-diagram-number-ui [label]="t().rotation" suffix="°" [value]="num(label, 'rotation')" [disabled]="!inspector.canSelectedLabel()" (committed)="set(owner.id, label.id, 'rotation', $event)" />
                        <p-diagram-number-ui [label]="t().fontSize" [min]="0" [value]="num(label, 'fontSize')" [disabled]="!inspector.canSelectedLabel()" (committed)="set(owner.id, label.id, 'fontSize', $event)" />
                    </div>
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-align'">{{ t().labelAlignment }}</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            optionLabel="label"
                            optionValue="value"
                            [inputId]="id + '-align'"
                            [options]="inspector.labelAlignmentOptions()"
                            [ngModel]="inspector.labelValue(label, 'align')"
                            [disabled]="!inspector.canSelectedLabel()"
                            (onChange)="set(owner.id, label.id, 'align', $event.value)"
                        />
                    </div>
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-vertical'">{{ t().labelVerticalAlignment }}</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            optionLabel="label"
                            optionValue="value"
                            [inputId]="id + '-vertical'"
                            [options]="inspector.labelVerticalAlignmentOptions()"
                            [ngModel]="inspector.labelValue(label, 'verticalAlign')"
                            [disabled]="!inspector.canSelectedLabel()"
                            (onChange)="set(owner.id, label.id, 'verticalAlign', $event.value)"
                        />
                    </div>
                    @if (inspector.node()) {
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-layout'">{{ t().labelLayout }}</label>
                            <p-select
                                size="small"
                                appendTo="body"
                                optionLabel="label"
                                optionValue="value"
                                [inputId]="id + '-layout'"
                                [options]="inspector.labelLayoutOptions()"
                                [ngModel]="inspector.labelValue(label, 'layout')"
                                [disabled]="!inspector.canSelectedLabel()"
                                (onChange)="set(owner.id, label.id, 'layout', $event.value)"
                            />
                        </div>
                    } @else {
                        <div class="p-diagram-grid">
                            <p-diagram-number-ui [label]="t().pathFraction" [min]="0" [value]="num(label, 'pathFraction')" [disabled]="!inspector.canSelectedLabel()" (committed)="set(owner.id, label.id, 'pathFraction', $event)" />
                            <p-diagram-number-ui [label]="t().pathOffset" [value]="num(label, 'pathOffset')" [disabled]="!inspector.canSelectedLabel()" (committed)="set(owner.id, label.id, 'pathOffset', $event)" />
                            <p-diagram-number-ui [label]="t().pathTangentOffset" [value]="num(label, 'pathTangentOffset')" [disabled]="!inspector.canSelectedLabel()" (committed)="set(owner.id, label.id, 'pathTangentOffset', $event)" />
                        </div>
                        <div class="p-diagram-field">
                            <label class="p-diagram-field-label" [attr.for]="id + '-orientation'">{{ t().labelOrientation }}</label>
                            <p-select
                                size="small"
                                appendTo="body"
                                optionLabel="label"
                                optionValue="value"
                                [inputId]="id + '-orientation'"
                                [options]="inspector.labelOrientationOptions()"
                                [ngModel]="inspector.labelValue(label, 'pathRotate')"
                                [disabled]="!inspector.canSelectedLabel()"
                                (onChange)="set(owner.id, label.id, 'pathRotate', $event.value)"
                            />
                        </div>
                    }
                    <div class="p-diagram-field">
                        <label class="p-diagram-field-label" [attr.for]="id + '-stacking'">{{ t().labelStacking }}</label>
                        <p-select
                            size="small"
                            appendTo="body"
                            optionLabel="label"
                            optionValue="value"
                            [inputId]="id + '-stacking'"
                            [options]="inspector.labelStackingOptions()"
                            [ngModel]="inspector.labelValue(label, 'stacking')"
                            [disabled]="!inspector.canSelectedLabel()"
                            (onChange)="set(owner.id, label.id, 'stacking', $event.value)"
                        />
                    </div>
                    <div class="p-diagram-group">
                        <p-colorpicker format="hex" appendTo="body" [ngModel]="color(label)" [ariaLabel]="t().fontColor" [disabled]="!inspector.canSelectedLabel()" (onChange)="pickColor(owner.id, label.id, $event.value)" />
                        <p-button icon="pi pi-times" severity="secondary" size="small" [text]="true" [label]="t().useThemeColor" [disabled]="!inspector.canSelectedLabel() || !label.font?.color" (onClick)="set(owner.id, label.id, 'fontColor', '')" />
                    </div>
                </p-fieldset>
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-label-properties-ui', 'data-scope': 'diagramui', 'data-part': 'label-properties' }
})
export class DiagramLabelPropertiesUI extends DiagramUIPart {
    readonly inspector = injectDiagramSelectionInspectorModel();
    protected readonly id = `p-diagram-label-props-${++nextId}`;

    protected num(label: Parameters<DiagramSelectionInspectorModel['labelValue']>[0], property: DiagramLabelProperty): number {
        return Number(this.inspector.labelValue(label, property)) || 0;
    }

    /** Free placement is owned by the layout while a shape label is centered inside. */
    protected editable(label: Parameters<DiagramSelectionInspectorModel['labelValue']>[0]): boolean {
        return this.inspector.canSelectedLabel() && !label?.layout;
    }

    protected color(label: Parameters<DiagramSelectionInspectorModel['labelValue']>[0]): string {
        const color = label?.font?.color;

        return color && /^#[0-9a-f]{6}$/i.test(color) ? color : '#000000';
    }

    protected set(ownerId: string, labelId: string, property: DiagramLabelProperty, value: string | number | null): void {
        this.inspector.setSelectedLabelProperty(ownerId, labelId, property, value);
    }

    protected text(ownerId: string, labelId: string, input: HTMLInputElement): void {
        const shown = this.inspector.setSelectedLabelProperty(ownerId, labelId, 'text', input.value);

        if (shown !== null) input.value = String(shown);
    }

    protected pickColor(ownerId: string, labelId: string, value: unknown): void {
        const text = typeof value === 'string' ? value : '';

        if (text) this.set(ownerId, labelId, 'fontColor', text.startsWith('#') ? text : `#${text}`);
    }
}

/**
 * The generic inspector: it follows the selection. One shape shows name and label, transform and arrange; one connector its properties,
 * label and arrange; several records their count and the group arrange actions. Projected content is appended after the generic controls.
 * It provides the selection model to its sections.
 * @group Components
 */
@Component({
    selector: 'p-diagram-inspector-ui',
    exportAs: 'pDiagramInspectorUI',
    standalone: true,
    imports: [Message, DiagramLabelUI, DiagramTransformUI, DiagramArrangeUI, DiagramConnectorPropertiesUI],
    template: `
        <div class="p-diagram-inspector-body">
            @if (!inspector.selectedCount()) {
                <p class="p-diagram-hint">{{ t().noSelection }}</p>
            } @else if (inspector.selectedCount() > 1) {
                <p class="p-diagram-hint">{{ inspector.selectionSummary() }}</p>
            }
            <p-diagram-label-ui [messages]="messages()" />
            <p-diagram-transform-ui [messages]="messages()" />
            <p-diagram-connector-properties-ui [messages]="messages()" />
            <p-diagram-arrange-ui [messages]="messages()" />
        </div>
        <div role="status" aria-live="polite" class="p-diagram-live">
            @if (inspector.status()) {
                <p-message size="small" variant="simple" severity="warn" [text]="inspector.status()" />
            }
        </div>
        <ng-content />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle, DiagramSelectionInspectorModel],
    host: { class: 'p-diagram-inspector-ui', 'data-scope': 'diagramui', 'data-part': 'inspector' }
})
export class DiagramInspectorUI extends DiagramUIPart {
    readonly inspector = inject(DiagramSelectionInspectorModel);
}
