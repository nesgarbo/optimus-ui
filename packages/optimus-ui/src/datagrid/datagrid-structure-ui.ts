import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Badge } from '@openng/optimus-ui/badge';
import { DATA_GRID_GROUP_ROW_CONTEXT } from './datagrid-structure-context';
import { DataGridRowToggle, DataGridRowToggleIndicator } from './datagrid-structure-parts';

/**
 * The UI parts of the group, tree and detail rows: the controls the parts leave out, drawn with the components of this library. They carry
 * `data-preset="primeone"` and the class `p-data-grid-part-ui`.
 *
 * @module datagrid-structure-ui
 */

/** The chevrons of a row toggle: one icon for the collapsed state, one for the expanded state. @group Components */
@Component({
    selector: 'p-data-grid-row-toggle-icons-ui',
    standalone: true,
    imports: [DataGridRowToggleIndicator],
    template: `
        <p-data-grid-row-toggle-indicator match="collapsed"
            ><svg data-p-icon="chevron-right" aria-hidden="true" class="p-data-grid-icon-flip p-icon p-icon-chevron-right" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                    d="M6.96973 4.46972C7.26262 4.17683 7.73738 4.17683 8.03028 4.46972L13.0303 9.46972C13.3232 9.76262 13.3232 10.2374 13.0303 10.5303L8.03028 15.5303C7.73738 15.8232 7.26262 15.8232 6.96973 15.5303C6.67684 15.2374 6.67684 14.7626 6.96973 14.4697L11.4395 10L6.96973 5.53027C6.67684 5.23738 6.67684 4.76262 6.96973 4.46972Z"
                    fill="currentColor"
                ></path></svg
        ></p-data-grid-row-toggle-indicator>
        <p-data-grid-row-toggle-indicator match="expanded"
            ><svg data-p-icon="chevron-down" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="p-icon p-icon-chevron-down">
                <path
                    d="M14.4697 6.96973C14.7626 6.67684 15.2374 6.67684 15.5303 6.96973C15.8232 7.26262 15.8232 7.73738 15.5303 8.03028L10.5303 13.0303C10.2374 13.3232 9.76262 13.3232 9.46972 13.0303L4.46972 8.03028C4.17683 7.73738 4.17683 7.26262 4.46972 6.96973C4.76262 6.67684 5.23738 6.67684 5.53027 6.96973L10 11.4395L14.4697 6.96973Z"
                    fill="currentColor"
                ></path></svg
        ></p-data-grid-row-toggle-indicator>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'row-toggle-icons-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-row-toggle-icons-ui' }
})
export class DataGridRowToggleIconsUI {}

/** The label of a group row: the toggle, the value of the group and the number of rows in a badge. Put it in `p-data-grid-group-row`. @group Components */
@Component({
    selector: 'p-data-grid-group-label-ui',
    standalone: true,
    imports: [DataGridRowToggle, DataGridRowToggleIconsUI, Badge],
    template: `
        <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
        <span data-scope="datagrid" data-part="group-value" class="p-data-grid-group-value">{{ group.valueText() }}</span>
        <p-badge severity="secondary" [value]="group.countText()" />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-scope': 'datagrid', 'data-part': 'group-label-ui', 'data-preset': 'primeone', class: 'p-data-grid-part-ui p-data-grid-group-label-ui' }
})
export class DataGridGroupLabelUI {
    protected readonly group = inject(DATA_GRID_GROUP_ROW_CONTEXT);
}

/** The UI parts of the group, tree and detail rows. */
export const DataGridStructureUIParts = [DataGridRowToggleIconsUI, DataGridGroupLabelUI] as const;
