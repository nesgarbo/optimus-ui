import { Code } from '@/domain/code';

export const code: Code = {
    typescript: `import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, ViewEncapsulation, input, model, output, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { GanttDemoScale } from '@/doc/gantt/shared/GanttDemoControls';

const controlStyles = \`
    .gantt-workflow-toolbar > .gantt-workflow-group:empty {
        display: none;
    }
    p-gantt-toolbar:has(> gantt-demo-plan-toolbar[data-workflow]),
    p-gantt-toolbar:has(> .gantt-workflow-toolbar) {
        padding: 0;
    }
    .gantt-workflow-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem 0.75rem;
        padding: 0.5rem 0.75rem;
        min-width: 0;
        width: 100%;
    }
    .gantt-workflow-group {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.375rem;
        min-width: 0;
        max-width: 100%;
    }
    .gantt-workflow-toolbar .gantt-workflow-commands {
        margin-inline-start: auto;
    }
    @media (max-width: 640px) {
        .gantt-workflow-toolbar .gantt-workflow-commands {
            margin-inline-start: 0;
        }
    }
\`;

@Component({
    selector: 'gantt-demo-action',
    imports: [ButtonDirective, NgTemplateOutlet],
    template: \`
        <ng-template #caption>
            <ng-content />
        </ng-template>
        <button
            #button
            pButton
            size="small"
            class="gantt-demo-action-button"
            [severity]="appearance() === 'primary' ? 'primary' : 'secondary'"
            [outlined]="appearance() === 'outlined'"
            [text]="appearance() === 'text'"
            [type]="type()"
            [disabled]="disabled()"
            [attr.aria-label]="label()"
            [attr.aria-haspopup]="popup()"
            [attr.aria-expanded]="expanded()"
            [attr.aria-controls]="controls()"
            [attr.aria-pressed]="selected()"
            [attr.aria-disabled]="ariaDisabled()"
            (click)="press.emit($event)"
        >
            <ng-container [ngTemplateOutlet]="caption" />
        </button>
    \`,
    styles: [
        controlStyles,
        \`
            gantt-demo-action {
                display: inline-flex;
                min-width: 0;
                max-width: 100%;
            }
            gantt-demo-action .gantt-demo-action-button {
                max-width: 100%;
            }
        \`
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class GanttDemoAction {
    readonly appearance = input<'primary' | 'outlined' | 'text'>('outlined');
    readonly type = input<'button' | 'submit'>('button');
    readonly label = input<string>();
    readonly popup = input<'dialog' | 'menu'>();
    readonly expanded = input<boolean>();
    readonly controls = input<string>();
    readonly selected = input<boolean>();
    readonly disabled = input(false);
    readonly ariaDisabled = input<boolean>();
    readonly press = output<MouseEvent>();
    private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button');

    element(): HTMLButtonElement {
        return this.button().nativeElement;
    }
}

@Component({
    selector: 'gantt-demo-choice',
    imports: [FormsModule, Select, SelectButton],
    template: \`
        @if (segmented()) {
            <p-selectbutton
                [ariaLabel]="label()"
                [options]="options()"
                optionLabel="label"
                optionValue="value"
                [disabled]="disabled()"
                [allowEmpty]="false"
                [ngModel]="value()"
                (ngModelChange)="value.set($event)"
                [ngModelOptions]="{ standalone: true }"
            />
        } @else {
            <p-select [ariaLabel]="label()" [options]="options()" optionLabel="label" optionValue="value" [disabled]="disabled()" [ngModel]="value()" (ngModelChange)="value.set($event)" [ngModelOptions]="{ standalone: true }" appendTo="body" />
        }
    \`,
    styles: \`
        :host,
        p-select,
        p-selectbutton {
            display: inline-flex;
            min-width: 0;
            max-width: 100%;
            flex-wrap: wrap;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GanttDemoChoice<T extends string | number> {
    readonly label = input.required<string>();
    readonly options = input.required<{ label: string; value: T; disabled?: boolean }[]>();
    readonly value = model.required<T>();
    readonly segmented = input(false);
    readonly disabled = input(false);
}

let checkboxId = 0;

@Component({
    selector: 'gantt-demo-check',
    imports: [Checkbox, FormsModule],
    template: \`
        <label class="flex items-center gap-2" [for]="id">
            <p-checkbox [inputId]="id" [binary]="true" [disabled]="disabled()" [ngModel]="checked()" (ngModelChange)="checked.set($event)" [ngModelOptions]="{ standalone: true }" />
            {{ label() }}
        </label>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GanttDemoCheck {
    readonly label = input.required<string>();
    readonly checked = model.required<boolean>();
    readonly disabled = input(false);
    protected readonly id = 'gantt-demo-check-' + ++checkboxId;
}

/** Same timescale control as \`gantt-demo-scale\`, kept under this selector for the workflow toolbars. */
@Component({
    selector: 'gantt-demo-workflow-scale',
    imports: [GanttDemoScale],
    template: \`<gantt-demo-scale [(scale)]="scale" />\`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class GanttDemoWorkflowScale {
    readonly scale = model.required<'day' | 'week' | 'month'>();
}`
};
