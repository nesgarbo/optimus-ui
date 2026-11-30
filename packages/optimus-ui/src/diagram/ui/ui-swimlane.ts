import { ChangeDetectionStrategy, Component, computed, input, model, output, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { Select } from '@openng/optimus-ui/select';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DiagramUIPart } from './ui-base';

let nextId = 0;

const DEFAULTS = Object.freeze({ lane: 'Lane', size: 'Lane size', apply: 'Apply size' });

/**
 * Lane choice and size entry of a pool. It owns neither the pool nor a command: the host derives `applyDisabled` and `applyReason` from
 * `session.swimlanes.availability(command)` and executes a `lane-update` when `applySize` fires. The number is a local draft until Apply;
 * it follows the saved size of the chosen lane, so divider edits and Undo/Redo update the field.
 * @group Components
 */
@Component({
    selector: 'p-diagram-swimlane-properties-ui',
    exportAs: 'pDiagramSwimlanePropertiesUI',
    standalone: true,
    imports: [FormsModule, ButtonModule, InputNumber, Select],
    template: `
        <div class="p-diagram-field">
            <label class="p-diagram-field-label" [attr.for]="id + '-lane'">{{ text().lane }}</label>
            <p-select size="small" appendTo="body" optionLabel="name" optionValue="id" [inputId]="id + '-lane'" [options]="laneOptions()" [ngModel]="lane()" [ariaLabel]="text().lane" (onChange)="lane.set($event.value)" />
        </div>
        <div class="p-diagram-field">
            <label class="p-diagram-field-label" [attr.for]="id + '-size'">{{ text().size }}</label>
            <p-inputnumber size="small" [inputId]="id + '-size'" [ngModel]="size()" [min]="minSize()" [max]="maxSize()" [maxFractionDigits]="0" [useGrouping]="false" (ngModelChange)="size.set($event)" />
        </div>
        <p-button size="small" severity="secondary" [outlined]="true" [label]="text().apply" [disabled]="applyDisabled()" [attr.title]="applyDisabled() ? applyReason() : null" (onClick)="applySize.emit()" />
        @if (applyDisabled() && applyReason()) {
            <span class="p-diagram-swimlane-reason" role="status">{{ applyReason() }}</span>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-swimlane-properties-ui', 'data-scope': 'diagramui', 'data-part': 'swimlane-properties' }
})
export class DiagramSwimlanePropertiesUI extends DiagramUIPart {
    /** The lanes of the pool to choose from. */
    readonly laneOptions = input<readonly { id: string; name: string }[]>([]);
    /** The chosen lane ID. */
    readonly lane = model<string>('');
    /** The size draft of the chosen lane. */
    readonly size = model<number | null>(null);
    readonly minSize = input<number>(32);
    readonly maxSize = input<number | undefined>(undefined);
    /** The host's assessment of the Apply action. */
    readonly applyDisabled = input(false);
    readonly applyReason = input('');

    readonly applySize = output<void>();

    protected readonly id = `p-diagram-swimlane-${++nextId}`;
    protected readonly text = computed(() => ({ ...DEFAULTS, ...(this.messages() as Record<string, string>) }));
}
