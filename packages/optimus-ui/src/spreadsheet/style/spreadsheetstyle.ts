import { Injectable } from '@angular/core';
import { style } from '@openng/optimus-ui-styles/spreadsheet';
import { BaseStyle } from '@openng/optimus-ui/base';

const classes = {
    root: ({ instance }) => [
        'p-spreadsheet p-component',
        {
            'p-spreadsheet-loading': !instance.ready(),
            'p-spreadsheet-readonly': instance.locked(),
            'p-spreadsheet-invalid': instance.$invalid(),
            'p-disabled': instance.$disabled()
        }
    ],
    container: 'p-spreadsheet-container',
    toolbar: 'p-spreadsheet-toolbar',
    toolbarGroup: 'p-spreadsheet-toolbar-group',
    formulaBar: 'p-spreadsheet-formula-bar',
    address: 'p-spreadsheet-address',
    fx: 'p-spreadsheet-fx',
    formulaInput: 'p-spreadsheet-formula-input',
    grid: 'p-spreadsheet-grid',
    corner: 'p-spreadsheet-corner',
    columnHeaders: 'p-spreadsheet-column-headers',
    columnHeader: ({ active }) => ['p-spreadsheet-column-header', { 'p-spreadsheet-column-header-active': active }],
    rowHeaders: 'p-spreadsheet-row-headers',
    rowHeader: ({ active }) => ['p-spreadsheet-row-header', { 'p-spreadsheet-row-header-active': active }],
    scroller: 'p-spreadsheet-scroller',
    content: 'p-spreadsheet-content',
    cell: ({ merged }) => ['p-spreadsheet-cell', { 'p-spreadsheet-cell-merged': merged }],
    range: 'p-spreadsheet-range',
    active: 'p-spreadsheet-active',
    editor: 'p-spreadsheet-editor',
    footer: 'p-spreadsheet-footer',
    filterButton: 'p-spreadsheet-filter-button',
    filterPanel: 'p-spreadsheet-filter-panel',
    filterActions: 'p-spreadsheet-filter-actions',
    filterValues: 'p-spreadsheet-filter-values',
    filterValue: 'p-spreadsheet-filter-value',
    chart: 'p-spreadsheet-chart',
    chartRemove: 'p-spreadsheet-chart-remove'
};

@Injectable()
export class SpreadsheetStyle extends BaseStyle {
    name = 'spreadsheet';

    style = style;

    classes = classes;
}

/**
 *
 * Spreadsheet is a spreadsheet with formulas, formatting and a toolbar, drawn by the component itself.
 *
 * [Live Demo](https://optimus.openng.org/spreadsheet/)
 *
 * @module spreadsheetstyle
 *
 */
export enum SpreadsheetClasses {
    /** Class name of the root element */
    root = 'p-spreadsheet',
    /** Class name of the element that holds the toolbar, the grid and the tabs */
    container = 'p-spreadsheet-container',
    /** Class name of the toolbar */
    toolbar = 'p-spreadsheet-toolbar',
    /** Class name of the formula bar */
    formulaBar = 'p-spreadsheet-formula-bar',
    /** Class name of the grid */
    grid = 'p-spreadsheet-grid',
    /** Class name of a cell */
    cell = 'p-spreadsheet-cell',
    /** Class name of the bar with the tabs */
    footer = 'p-spreadsheet-footer'
}

export interface SpreadsheetStyle {
    /** Used to pass tokens of the component */
    name: string;
}
