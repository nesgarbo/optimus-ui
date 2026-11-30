import { ChangeDetectionStrategy, Component, computed, input, output, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import type { DiagramLayoutDirection, DiagramLayoutOptions } from '@openng/optimus-ui/types/diagram';
import type { DiagramLayout } from '../diagram-layout';
import { DiagramUIStyle } from './style/diagramuistyle';
import { DiagramUIPart } from './ui-base';

const DIRECTIONS: readonly { label: string; value: DiagramLayoutDirection }[] = [
    { label: 'Down', value: 'down' },
    { label: 'Right', value: 'right' },
    { label: 'Up', value: 'up' },
    { label: 'Left', value: 'left' }
];

type GapKey = 'rankGap' | 'nodeGap' | 'componentGap';

/**
 * A small settings surface for an installed layout controller: direction, spacing, order, one pin and an optional container scope. The
 * caller owns its options and executor; every change is emitted through `optionsChange`, and nothing runs until `run()`.
 * @group Components
 */
@Component({
    selector: 'p-diagram-layout-settings-ui',
    exportAs: 'pDiagramLayoutSettingsUI',
    standalone: true,
    imports: [FormsModule, ButtonModule, InputNumber, Select, ToggleSwitch],
    template: `
        <div class="p-diagram-layout-settings-ui" role="group" aria-label="Layout settings">
            <div class="p-diagram-grid">
                <label class="p-diagram-field">
                    <span class="p-diagram-field-label">Direction</span>
                    <p-select [options]="directionChoices()" optionLabel="label" optionValue="value" ariaLabel="Layout direction" appendTo="body" [ngModel]="options().direction ?? 'down'" (ngModelChange)="change({ direction: $event })" />
                </label>
                @if (scopeChoices().length > 1) {
                    <label class="p-diagram-field">
                        <span class="p-diagram-field-label">Scope</span>
                        <p-select
                            [options]="scopeChoices()"
                            optionLabel="label"
                            optionValue="value"
                            ariaLabel="Layout scope"
                            appendTo="body"
                            [disabled]="scopeDisabled()"
                            [ngModel]="options().parentId ?? ''"
                            (ngModelChange)="change({ parentId: $event || undefined })"
                        />
                    </label>
                }
                @for (gap of gaps; track gap.key) {
                    <label class="p-diagram-field p-diagram-number-ui">
                        <span class="p-diagram-field-label">{{ gap.label }}</span>
                        <p-inputnumber [min]="0" [max]="100000" [showButtons]="false" [ngModel]="options()[gap.key] ?? gap.fallback" [attr.aria-label]="gap.label" (ngModelChange)="setGap(gap.key, $event)" />
                    </label>
                }
            </div>
            <div class="p-diagram-layout-switches">
                <label class="p-diagram-layout-switch">
                    <p-toggleswitch [ngModel]="!!options().incremental" ariaLabel="Preserve order" (ngModelChange)="change({ incremental: $event || undefined })" />
                    <span>Preserve order</span>
                </label>
                @if (pinId()) {
                    <label class="p-diagram-layout-switch">
                        <p-toggleswitch [ngModel]="pinned()" [ariaLabel]="'Pin ' + pinLabel()" (ngModelChange)="setPin($event)" />
                        <span>Pin {{ pinLabel() }}</span>
                    </label>
                }
            </div>
            <div class="p-diagram-layout-actions">
                <p-button label="Run layout" icon="pi pi-play" [disabled]="runDisabled() || running()" (onClick)="run()" />
                <p-button label="Cancel" icon="pi pi-times" severity="secondary" [outlined]="true" [disabled]="!running()" (onClick)="layout().cancel()" />
            </div>
            <p class="p-diagram-layout-status" role="status" aria-live="polite">{{ status() }}</p>
        </div>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [DiagramUIStyle],
    host: { class: 'p-diagram-layout-settings-ui-host', 'data-scope': 'diagramui', 'data-part': 'layout-settings' }
})
export class DiagramLayoutSettingsUI extends DiagramUIPart {
    /**
     * The layout directive this surface runs and reads.
     * @group Props
     */
    readonly layout = input.required<DiagramLayout>();
    /**
     * The options the caller owns; feed the same value to `[diagramLayout]`.
     * @group Props
     */
    readonly options = input.required<DiagramLayoutOptions>();
    /**
     * Emits the replacement options after each change.
     * @group Emits
     */
    readonly optionsChange = output<DiagramLayoutOptions>();
    /**
     * Emits when Run is selected and `delegateRun` is set.
     * @group Emits
     */
    readonly runRequested = output<void>();
    /**
     * Emit `runRequested` instead of calling the directive's `run()`, so the caller can follow a result (for example Fit).
     * @group Props
     */
    readonly delegateRun = input(false);
    /**
     * Disables Run.
     * @group Props
     */
    readonly runDisabled = input(false);
    /**
     * Disables the scope selector.
     * @group Props
     */
    readonly scopeDisabled = input(false);
    /**
     * The unit the pin switch pins; the switch is hidden without it.
     * @group Props
     */
    readonly pinId = input<string | undefined>(undefined);
    /**
     * The label of the pinned unit.
     * @group Props
     */
    readonly pinLabel = input('selection');
    /**
     * The direction choices.
     * @group Props
     */
    readonly directions = input<readonly { label: string; value: DiagramLayoutDirection }[]>(DIRECTIONS);
    /**
     * The scope choices: a `value` of a container ID, or an empty string for the page. The selector is hidden when there is at most one.
     * @group Props
     */
    readonly scopes = input<readonly { label: string; value: string }[]>([]);

    readonly directionChoices = computed(() =>
        this.directions()
            .filter((d) => DIRECTIONS.some((known) => known.value === d.value))
            .map((d) => ({ ...d }))
    );
    readonly scopeChoices = computed(() => this.scopes().map((s) => ({ ...s })));

    protected readonly gaps: { key: GapKey; label: string; fallback: number }[] = [
        { key: 'rankGap', label: 'Rank gap', fallback: 64 },
        { key: 'nodeGap', label: 'Node gap', fallback: 32 },
        { key: 'componentGap', label: 'Component gap', fallback: 96 }
    ];

    protected readonly running = computed(() => this.layout().state().status === 'running');
    protected readonly pinned = computed(() => !!this.pinId() && !!this.options().pinnedIds?.includes(this.pinId()!));
    protected readonly status = computed(() => {
        const state = this.layout().state();

        return state.diagnostics[0]?.message ?? (state.status === 'idle' ? 'Ready.' : state.status);
    });

    /** Merges `patch` into the options; `undefined` values remove their key. */
    change(patch: Partial<DiagramLayoutOptions>): void {
        const next: Record<string, unknown> = { ...this.options(), ...patch };

        for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];

        this.optionsChange.emit(next as DiagramLayoutOptions);
    }

    /** Sets one spacing option; an empty or negative value removes it so the default applies. */
    setGap(key: GapKey, value: number | null): void {
        this.change({ [key]: typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined });
    }

    /** Drops option values the current directions and scopes no longer offer. */
    reconcile(): void {
        const options = this.options();
        const patch: Partial<DiagramLayoutOptions> = {};

        if (options.direction && !this.directionChoices().some((d) => d.value === options.direction)) patch.direction = undefined;

        if (options.parentId && this.scopeChoices().length && !this.scopeChoices().some((s) => s.value === options.parentId)) patch.parentId = undefined;

        if (Object.keys(patch).length) this.change(patch);
    }

    /** Pins or unpins the configured unit. */
    setPin(on: boolean): void {
        const id = this.pinId();

        if (!id) return;

        const rest = (this.options().pinnedIds ?? []).filter((p) => p !== id);

        this.change({ pinnedIds: on ? [...rest, id] : rest.length ? rest : undefined });
    }

    /** Runs the layout: through the directive, or by emitting `runRequested` when the caller delegates. */
    run(): void {
        if (this.delegateRun()) this.runRequested.emit();
        else void this.layout().run();
    }
}
