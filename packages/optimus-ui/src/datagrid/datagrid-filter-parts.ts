import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, computed, inject, input, numberAttribute, booleanAttribute, signal, viewChild, Injector } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Popover } from '@openng/optimus-ui/popover';
import { Select } from '@openng/optimus-ui/select';
import { fillText } from './core';
import { DATA_GRID_CONTEXT, DATA_GRID_THEAD_CELL_CONTEXT } from './datagrid-context';
import { DataGridFilter } from './datagrid-features';

/**
 * The filter menu of the preset: a funnel button that opens the conditions of one column (a match mode and a value for each, joined by AND or OR),
 * with buttons that clear them or apply them.
 *
 * @module datagrid-filter-parts
 */

const NO_VALUE_MODES = new Set(['isEmpty', 'isNotEmpty']);
const FIELD_SELECTOR = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"]):not([disabled]), [role="combobox"]:not([aria-disabled="true"])';

/** The funnel button of a header cell: a popover with the conditions of the column. @group Components */
@Component({
    selector: 'p-data-grid-filter-menu-ui',
    standalone: true,
    exportAs: 'pDataGridFilterMenuUI',
    imports: [DataGridFilter, Popover, ButtonDirective, InputText, InputNumber, DatePicker, Select, FormsModule],
    template: `
        <p-data-grid-filter #f="pDataGridFilter" display="menu" [field]="field()" [maxConstraints]="maxConstraints()" [matchModeOptions]="matchModeOptions()" [dataType]="dataType()">
            <button
                #trigger
                pButton
                type="button"
                severity="secondary"
                size="small"
                [text]="true"
                [rounded]="true"
                data-scope="datagrid"
                data-part="filter-menu-button"
                aria-haspopup="dialog"
                class="p-data-grid-filter-menu-button"
                [attr.tabindex]="cell ? -1 : null"
                [attr.data-active]="f.isActive() ? '' : null"
                [attr.aria-expanded]="open()"
                [attr.aria-label]="f.isActive() ? activeLabel() : buttonLabel()"
                (click)="toggle($event, popover, f)"
            >
                @if (f.isActive()) {
                    <svg data-p-icon="filter-fill" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-filter-fill">
                        <path
                            d="M17.5002 1.5C17.7827 1.50007 18.0414 1.65908 18.1691 1.91113C18.2968 2.16317 18.2717 2.46551 18.1047 2.69336L12.7502 9.99414V17.75C12.7502 18.1642 12.4143 18.4999 12.0002 18.5H8.00018C7.58597 18.5 7.25018 18.1642 7.25018 17.75V9.99414L1.89569 2.69336C1.72858 2.46547 1.70354 2.16322 1.83124 1.91113C1.959 1.65907 2.21758 1.5 2.50018 1.5H17.5002Z"
                            fill="currentColor"
                        ></path>
                    </svg>
                } @else {
                    <svg data-p-icon="filter" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-filter">
                        <path
                            d="M17.5 1.75C17.7826 1.75 18.0412 1.90903 18.1689 2.16113C18.2966 2.41322 18.2716 2.71547 18.1045 2.94336L12.75 10.2441V18C12.75 18.4142 12.4142 18.75 12 18.75H8C7.58579 18.75 7.25 18.4142 7.25 18V10.2441L1.89551 2.94336C1.72839 2.71547 1.70335 2.41322 1.83105 2.16113C1.95881 1.90903 2.21737 1.75 2.5 1.75H17.5ZM8.60449 9.55664C8.69883 9.68528 8.75 9.84048 8.75 10V17.25H11.25V10C11.25 9.84048 11.3012 9.68528 11.3955 9.55664L16.0205 3.25H3.97949L8.60449 9.55664Z"
                            fill="currentColor"
                        ></path>
                    </svg>
                }
            </button>
            <p-popover #popover appendTo="body" [ariaLabel]="buttonLabel()" (onShow)="shown(panel)" (onHide)="hidden(trigger)">
                <div #panel data-scope="datagrid" data-part="filter-menu" role="group" class="p-data-grid-filter-menu" [attr.aria-label]="buttonLabel()" (keydown.enter)="onEnter($event, f, popover)">
                    @if (showOperator() && f.constraints().length > 1) {
                        <div data-scope="datagrid" data-part="filter-menu-operator" class="p-data-grid-filter-menu-operator">
                            <p-select optionLabel="label" optionValue="value" appendTo="body" [fluid]="true" [options]="operators()" [ngModel]="f.operator()" [ariaLabel]="labels().filterMenuOperator" (ngModelChange)="f.setOperator($event)" />
                        </div>
                    }
                    @for (constraint of f.constraints(); track $index; let at = $index) {
                        <div data-scope="datagrid" data-part="filter-menu-rule" class="p-data-grid-filter-menu-rule">
                            <p-select
                                optionLabel="label"
                                optionValue="value"
                                appendTo="body"
                                [fluid]="true"
                                [options]="f.matchModeOptions()"
                                [ngModel]="constraint.matchMode"
                                [ariaLabel]="ruleLabel(labels().filterMenuRuleMatchMode, at)"
                                (ngModelChange)="f.setConstraintMatchMode(at, $event)"
                            />
                            @if (!noValue(constraint.matchMode)) {
                                @for (slot of constraint.matchMode === 'between' ? betweenSlots : singleSlot; track slot) {
                                    @switch (kind(f.valueType())) {
                                        @case ('number') {
                                            <p-inputnumber
                                                [fluid]="true"
                                                [ngModel]="valueOf(constraint.value, slot)"
                                                [ariaLabel]="ruleLabel(labels().filterMenuRuleValue, at)"
                                                [minFractionDigits]="0"
                                                [maxFractionDigits]="4"
                                                (ngModelChange)="f.setConstraint(at, withValue(constraint.value, slot, $event))"
                                            />
                                        }
                                        @case ('date') {
                                            <p-datepicker
                                                appendTo="body"
                                                [fluid]="true"
                                                [ngModel]="valueOf(constraint.value, slot)"
                                                [ariaLabel]="ruleLabel(labels().filterMenuRuleValue, at)"
                                                (ngModelChange)="f.setConstraint(at, withValue(constraint.value, slot, $event))"
                                            />
                                        }
                                        @case ('boolean') {
                                            <p-select
                                                optionLabel="label"
                                                optionValue="value"
                                                appendTo="body"
                                                [fluid]="true"
                                                [options]="booleans()"
                                                [ngModel]="constraint.value"
                                                [ariaLabel]="ruleLabel(labels().filterMenuRuleValue, at)"
                                                (ngModelChange)="f.setConstraint(at, $event)"
                                            />
                                        }
                                        @case ('options') {
                                            <p-select
                                                optionLabel="label"
                                                optionValue="value"
                                                appendTo="body"
                                                [fluid]="true"
                                                [options]="options()"
                                                [showClear]="true"
                                                [ngModel]="constraint.value"
                                                [ariaLabel]="ruleLabel(labels().filterMenuRuleValue, at)"
                                                (ngModelChange)="f.setConstraint(at, $event)"
                                            />
                                        }
                                        @default {
                                            <input
                                                pInputText
                                                type="text"
                                                [placeholder]="placeholder() ?? ''"
                                                [value]="valueOf(constraint.value, slot) ?? ''"
                                                [attr.aria-label]="ruleLabel(labels().filterMenuRuleValue, at)"
                                                (input)="f.setConstraint(at, withValue(constraint.value, slot, $any($event.target).value))"
                                            />
                                        }
                                    }
                                }
                            }
                            @if (f.canRemoveConstraint()) {
                                <button
                                    pButton
                                    type="button"
                                    severity="danger"
                                    data-scope="datagrid"
                                    data-part="filter-menu-remove"
                                    class="p-data-grid-filter-menu-remove"
                                    [text]="true"
                                    [attr.aria-label]="ruleLabel(labels().filterMenuRemoveRule, at)"
                                    (click)="f.removeConstraint(at)"
                                >
                                    <svg data-p-icon="trash" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-trash">
                                        <path
                                            d="M12.7803 1.24023C14.0509 1.24046 15.3104 2.13265 15.3105 3.5V5.01074C15.3105 5.07641 15.2991 5.13949 15.2832 5.2002H18C18.4142 5.2002 18.75 5.53598 18.75 5.9502C18.7499 6.3643 18.4141 6.7002 18 6.7002H16.9707V16.4902C16.9706 17.8447 15.7145 18.7498 14.4404 18.75H5.55078C4.28003 18.75 3.02066 17.8578 3.02051 16.4902V6.7002H2C1.58587 6.7002 1.25013 6.3643 1.25 5.9502C1.25 5.53598 1.58579 5.2002 2 5.2002H4.7168C4.70088 5.13949 4.69049 5.07641 4.69043 5.01074V3.5C4.69058 2.14539 5.94651 1.24023 7.2207 1.24023H12.7803ZM4.52051 16.4902C4.52069 16.8026 4.86179 17.25 5.55078 17.25H14.4404C15.1256 17.2498 15.4705 16.7954 15.4707 16.4902V6.7002H4.52051V16.4902ZM8.21973 8.96973C8.63386 8.96973 8.96959 9.30563 8.96973 9.71973V14.2393C8.96973 14.6535 8.63394 14.9893 8.21973 14.9893C7.80564 14.9891 7.46973 14.6534 7.46973 14.2393V9.71973C7.46986 9.30572 7.80572 8.96987 8.21973 8.96973ZM11.7803 8.96973C12.1943 8.96987 12.5301 9.30572 12.5303 9.71973V14.2393C12.5303 14.6534 12.1944 14.9891 11.7803 14.9893C11.3661 14.9893 11.0303 14.6535 11.0303 14.2393V9.71973C11.0304 9.30563 11.3661 8.96973 11.7803 8.96973ZM7.2207 2.74023C6.53516 2.74023 6.19061 3.19475 6.19043 3.5V5.01074C6.19037 5.07641 6.179 5.13949 6.16309 5.2002H13.8369C13.821 5.13949 13.8106 5.07641 13.8105 5.01074V3.5C13.8104 3.18775 13.4689 2.74045 12.7803 2.74023H7.2207Z"
                                            fill="currentColor"
                                        ></path>
                                    </svg>
                                </button>
                            }
                        </div>
                    }
                    @if (f.canAddConstraint()) {
                        <button pButton type="button" severity="secondary" data-scope="datagrid" data-part="filter-menu-add" class="p-data-grid-filter-menu-add" [text]="true" (click)="f.addConstraint()">
                            <svg data-p-icon="plus" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-plus">
                                <path
                                    d="M10 2.25C10.4142 2.25 10.75 2.58579 10.75 3V9.25H17C17.4142 9.25 17.75 9.58579 17.75 10C17.75 10.4142 17.4142 10.75 17 10.75H10.75V17C10.75 17.4142 10.4142 17.75 10 17.75C9.58579 17.75 9.25 17.4142 9.25 17V10.75H3C2.58579 10.75 2.25 10.4142 2.25 10C2.25 9.58579 2.58579 9.25 3 9.25H9.25V3C9.25 2.58579 9.58579 2.25 10 2.25Z"
                                    fill="currentColor"
                                ></path>
                            </svg>
                            {{ labels().filterMenuAddRule }}
                        </button>
                    }
                    <div data-scope="datagrid" data-part="filter-menu-actions" class="p-data-grid-filter-menu-actions">
                        <button pButton type="button" severity="secondary" data-action="clear" [outlined]="true" (click)="f.clear(); popover.hide()">{{ labels().setFilterClear }}</button>
                        <button pButton type="button" severity="contrast" data-action="apply" (click)="f.apply(); popover.hide()">{{ labels().setFilterApply }}</button>
                    </div>
                </div>
            </p-popover>
        </p-data-grid-filter>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'filter-menu-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-filter-menu-ui' }
})
export class DataGridFilterMenuUI {
    /** The column; the one of the header cell the button sits in when unset. @group Props */
    readonly field = input<string | undefined>(undefined);
    /** Most conditions the column can hold. @group Props */
    readonly maxConstraints = input(2, { transform: numberAttribute });
    /** The match modes the menu offers, as names or as `{ label, value }` options. @group Props */
    readonly matchModeOptions = input<ReadonlyArray<string | { label: string; value: string }> | undefined>(undefined);
    /** The data type the values are read as. @group Props */
    readonly dataType = input<string | undefined>(undefined);
    /** The values to choose from, which turns the value control into a select. @group Props */
    readonly options = input<ReadonlyArray<{ label: string; value: unknown }> | undefined>(undefined);
    /** The text of the empty value control. @group Props */
    readonly placeholder = input<string | undefined>(undefined);
    /** Shows the AND / OR select while the column holds more than one condition. @group Props */
    readonly showOperator = input(true, { transform: booleanAttribute });

    protected readonly grid = inject(DATA_GRID_CONTEXT);
    protected readonly cell = inject(DATA_GRID_THEAD_CELL_CONTEXT, { optional: true });
    private readonly injector = inject(Injector);
    private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
    protected readonly open = signal(false);
    protected readonly betweenSlots = [0, 1];
    protected readonly singleSlot = [-1];

    protected readonly labels = computed(() => this.grid.engine.localeText());
    private readonly title = computed(() => {
        const field = this.field() ?? this.cell?.field() ?? '';
        return field ? this.grid.engine.titleOf(field) : '';
    });
    protected readonly buttonLabel = computed(() => fillText(this.labels().filterMenu, { column: this.title() }));
    protected readonly activeLabel = computed(() => fillText(this.labels().filterMenuActive ?? this.labels().filterMenu, { column: this.title() }));
    protected readonly operators = computed(() => [
        { label: this.labels().filterMatchAll, value: 'and' },
        { label: this.labels().filterMatchAny, value: 'or' }
    ]);
    protected readonly booleans = computed(() => [
        { label: this.labels().booleanTrue ?? 'Yes', value: true },
        { label: this.labels().booleanFalse ?? 'No', value: false }
    ]);

    protected kind(type: string | undefined): 'number' | 'date' | 'boolean' | 'options' | 'text' {
        if (this.options()) return 'options';
        return type === 'number' || type === 'numeric' ? 'number' : type === 'date' ? 'date' : type === 'boolean' ? 'boolean' : 'text';
    }

    protected noValue(mode: string): boolean {
        return NO_VALUE_MODES.has(mode);
    }

    protected ruleLabel(template: string, index: number): string {
        return fillText(template, { index: new Intl.NumberFormat(this.grid.engine.getLocale()).format(index + 1) });
    }

    protected valueOf(value: unknown, slot: number): unknown {
        return slot < 0 ? (Array.isArray(value) ? value[0] : value) : Array.isArray(value) ? value[slot] : slot === 0 ? value : null;
    }

    protected withValue(value: unknown, slot: number, next: unknown): unknown {
        if (slot < 0) return next;
        const list = Array.isArray(value) ? [...value] : [value ?? null, null];
        list[slot] = next;
        return list;
    }

    protected toggle(event: Event, popover: Popover, filter: DataGridFilter): void {
        if (!this.open()) filter.discard();
        popover.toggle(event);
    }

    protected onEnter(event: Event, filter: DataGridFilter, popover: Popover): void {
        if ((event.target as Element).closest('button')) return;
        event.preventDefault();
        filter.apply();
        popover.hide();
    }

    protected shown(panel: HTMLElement): void {
        this.open.set(true);
        afterNextRender(() => panel.querySelector<HTMLElement>(FIELD_SELECTOR)?.focus({ preventScroll: true }), { injector: this.injector });
    }

    protected hidden(trigger: HTMLElement): void {
        this.open.set(false);
        const active = trigger.ownerDocument.activeElement;
        if (!active || active === trigger.ownerDocument.body || active.closest('.p-popover')) trigger.focus({ preventScroll: true });
    }
}

/** The filter menu as a UI part. */
export const DataGridFilterUIParts = [DataGridFilterMenuUI] as const;
