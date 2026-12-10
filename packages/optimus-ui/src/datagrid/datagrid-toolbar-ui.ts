import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Popover } from '@openng/optimus-ui/popover';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import type { DataGridDensity, DataGridExportScope } from '@openng/optimus-ui/types/datagrid';
import { DATA_GRID_CONTEXT } from './datagrid-context';
import { DataGridColumnToggle, DataGridToolbarDirective } from './datagrid-features';
import { DataGridExport } from './datagrid-export-parts';

/**
 * The preset parts of the toolbar that need the editing and export plugins or a popover: the column chooser, the density control and the export buttons.
 *
 * @module datagrid-toolbar-ui
 */

/** Two buttons that save the rows of the grid as a CSV and as an Excel file. Needs `exportPlugin()`. @group Components */
@Component({
    selector: 'p-data-grid-export-ui',
    standalone: true,
    imports: [DataGridExport, ButtonDirective],
    template: `
        <p-data-grid-export format="csv" [fileName]="fileName()" [scope]="scope()"
            ><span pButton severity="secondary" [outlined]="true"
                ><svg data-p-icon="download" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-download">
                    <path
                        d="M18 12.25C18.4142 12.25 18.75 12.5858 18.75 13V16C18.75 17.4294 17.694 18.75 16.2197 18.75H3.78027C2.30602 18.75 1.25 17.4294 1.25 16V13C1.25 12.5858 1.58579 12.25 2 12.25C2.41421 12.25 2.75 12.5858 2.75 13V16C2.75 16.7706 3.29452 17.25 3.78027 17.25H16.2197C16.7055 17.25 17.25 16.7706 17.25 16V13C17.25 12.5858 17.5858 12.25 18 12.25ZM10 1.25C10.4142 1.25 10.75 1.58579 10.75 2V11.1895L13.4697 8.46973C13.7626 8.17683 14.2374 8.17683 14.5303 8.46973C14.8232 8.76262 14.8232 9.23738 14.5303 9.53027L10.5303 13.5303C10.4817 13.5789 10.4261 13.616 10.3691 13.6484C10.342 13.6639 10.3153 13.6803 10.2861 13.6924C10.2541 13.7056 10.2208 13.7141 10.1875 13.7227C10.1744 13.7261 10.1618 13.7317 10.1484 13.7344C10.1429 13.7355 10.1374 13.7363 10.1318 13.7373C10.089 13.7449 10.045 13.75 10 13.75C9.95462 13.75 9.91035 13.745 9.86719 13.7373C9.86165 13.7363 9.8561 13.7355 9.85059 13.7344C9.8372 13.7317 9.82464 13.7261 9.81152 13.7227C9.77828 13.714 9.74492 13.7057 9.71289 13.6924C9.68375 13.6803 9.65703 13.664 9.62988 13.6484C9.5732 13.616 9.51812 13.5787 9.46973 13.5303L5.46973 9.53027C5.17683 9.23738 5.17683 8.76262 5.46973 8.46973C5.76262 8.17683 6.23738 8.17683 6.53027 8.46973L9.25 11.1895V2C9.25 1.58579 9.58579 1.25 10 1.25Z"
                        fill="currentColor"
                    ></path></svg
                >{{ text().exportCsv }}</span
            ></p-data-grid-export
        >
        <p-data-grid-export format="xlsx" [fileName]="fileName()" [scope]="scope()" [totals]="totals()"
            ><span pButton severity="secondary" [outlined]="true"
                ><svg data-p-icon="file-excel" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-file-excel">
                    <path
                        d="M10.5 1.25C10.6989 1.25 10.8896 1.32907 11.0303 1.46973L16.5303 6.96973C16.6709 7.11038 16.75 7.30109 16.75 7.5V16C16.75 17.5142 15.5142 18.75 14 18.75H6C4.48579 18.75 3.25 17.5142 3.25 16V4C3.25 2.48579 4.48579 1.25 6 1.25H10.5ZM6 2.75C5.31421 2.75 4.75 3.31421 4.75 4V16C4.75 16.6858 5.31421 17.25 6 17.25H14C14.6858 17.25 15.25 16.6858 15.25 16V8.25H10.5C10.0858 8.25 9.75 7.91421 9.75 7.5V2.75H6ZM11.4141 10.0312C11.6728 9.7078 12.1453 9.65531 12.4688 9.91406C12.7922 10.1728 12.8447 10.6453 12.5859 10.9688L10.9609 13L12.5859 15.0312C12.8447 15.3547 12.7922 15.8272 12.4688 16.0859C12.1453 16.3447 11.6728 16.2922 11.4141 15.9688L10 14.2012L8.58594 15.9688C8.32718 16.2922 7.8547 16.3447 7.53125 16.0859C7.2078 15.8272 7.15531 15.3547 7.41406 15.0312L9.03906 13L7.41406 10.9688C7.15531 10.6453 7.2078 10.1728 7.53125 9.91406C7.8547 9.65531 8.32718 9.7078 8.58594 10.0312L10 11.7988L11.4141 10.0312ZM11.25 6.75H14.1895L11.25 3.81055V6.75Z"
                        fill="currentColor"
                    ></path></svg
                >{{ text().exportExcel }}</span
            ></p-data-grid-export
        >
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'export-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-export-ui' }
})
export class DataGridExportUI {
    private readonly grid = inject(DATA_GRID_CONTEXT);
    /** The name of the files, without an extension. @group Props */
    readonly fileName = input('export');
    /** Which rows to export, `view` by default. @group Props */
    readonly scope = input<DataGridExportScope>('view');
    /** A totals row in the workbook. @group Props */
    readonly totals = input(true);
    protected readonly text = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.localeText();
    });
}

/** A button that opens the list of columns with a check for each, as a popover. @group Components */
@Component({
    selector: 'p-data-grid-column-chooser-ui',
    standalone: true,
    imports: [DataGridColumnToggle, ButtonDirective, Popover, Checkbox, FormsModule],
    template: `
        <p-data-grid-column-toggle #toggle>
            <button pButton type="button" severity="secondary" [outlined]="true" aria-haspopup="dialog" [attr.aria-expanded]="open()" (click)="popover.toggle($event); open.set(!open())">
                <svg data-p-icon="table" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-table">
                    <path
                        d="M16 2.25C17.5188 2.25 18.75 3.48122 18.75 5V15C18.75 16.5188 17.5188 17.75 16 17.75H4C2.48122 17.75 1.25 16.5188 1.25 15V5C1.25 3.48122 2.48122 2.25 4 2.25H16ZM10.75 16.25H16C16.6904 16.25 17.25 15.6904 17.25 15V10.75H10.75V16.25ZM2.75 15C2.75 15.6904 3.30964 16.25 4 16.25H9.25V10.75H2.75V15ZM10.75 9.25H17.25V5C17.25 4.30964 16.6904 3.75 16 3.75H10.75V9.25ZM4 3.75C3.30964 3.75 2.75 4.30964 2.75 5V9.25H9.25V3.75H4Z"
                        fill="currentColor"
                    ></path></svg
                >{{ text().columns }}
            </button>
            <p-popover #popover appendTo="body" [ariaLabel]="text().columns" (onHide)="open.set(false)" (onShow)="open.set(true)">
                <div data-scope="datagrid" data-part="column-chooser" role="group" [class]="'p-data-grid-column-chooser'" [attr.aria-label]="text().columns">
                    <div data-scope="datagrid" data-part="column-chooser-list" class="p-data-grid-column-chooser-list">
                        @for (column of toggle.columns(); track column.field) {
                            <label data-scope="datagrid" data-part="column-chooser-item" class="p-data-grid-column-chooser-item">
                                <p-checkbox [binary]="true" [inputId]="'column-' + column.field" [ngModel]="toggle.isVisible(column.field)" (onChange)="toggle.toggle(null, column.field)" />
                                <span>{{ column.header }}</span>
                            </label>
                        }
                    </div>
                    <div data-scope="datagrid" data-part="column-chooser-actions" class="p-data-grid-column-chooser-actions">
                        <button pButton type="button" severity="secondary" size="small" [text]="true" (click)="toggle.showAll()">{{ text().showAllColumns }}</button>
                        <button pButton type="button" severity="secondary" size="small" [text]="true" (click)="toggle.hideAll()">{{ text().hideAllColumns }}</button>
                    </div>
                </div>
            </p-popover>
        </p-data-grid-column-toggle>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'column-chooser-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-column-chooser-ui' }
})
export class DataGridColumnChooserUI {
    private readonly grid = inject(DATA_GRID_CONTEXT);
    protected readonly open = signal(false);
    protected readonly text = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.localeText();
    });
}

let densityCounter = 0;

/** A group of three buttons that sets the density of the rows. @group Components */
@Component({
    selector: 'p-data-grid-density-ui',
    standalone: true,
    imports: [SelectButton, FormsModule],
    template: `
        <p-selectbutton
            data-scope="datagrid"
            data-part="density"
            class="p-data-grid-density"
            [options]="options()"
            optionLabel="label"
            optionValue="value"
            [allowEmpty]="false"
            [ngModel]="grid.density()"
            (ngModelChange)="set($event)"
            [ariaLabelledBy]="labelId"
        />
        <span class="p-hidden-accessible" [id]="labelId">{{ text().density }}</span>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'density-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-density-ui' }
})
export class DataGridDensityUI {
    protected readonly grid = inject(DATA_GRID_CONTEXT);
    protected readonly labelId = `p-data-grid-density-label-${densityCounter++}`;
    protected readonly text = computed(() => {
        this.grid.columnsTick();
        return this.grid.engine.localeText();
    });
    protected readonly options = computed(() => [
        { label: this.text().compact, value: 'compact' },
        { label: this.text().standard, value: 'standard' },
        { label: this.text().comfortable, value: 'comfortable' }
    ]);

    protected set(value: DataGridDensity | null): void {
        if (value) this.grid.setDensity(value);
    }
}

/** The buttons plugins add to the toolbar: nothing is drawn until a plugin contributes one. @group Components */
@Component({
    selector: 'p-data-grid-contributions-ui',
    standalone: true,
    exportAs: 'pDataGridContributionsUI',
    imports: [ButtonDirective],
    template: `
        @for (item of toolbar.contributions(); track item.id) {
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="item.disabled" [attr.aria-pressed]="item.pressed ?? null" (click)="toolbar.runContribution(item.id, $event)">
                @if (item.icon) {
                    <svg data-scope="datagrid" data-part="contribution-icon" viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true" class="p-data-grid-contribution-icon"><path [attr.d]="item.icon"></path></svg>
                }
                {{ item.label }}
            </button>
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'contributions-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-contributions-ui' }
})
export class DataGridContributionsUI {
    protected readonly toolbar = inject(DataGridToolbarDirective);
}
