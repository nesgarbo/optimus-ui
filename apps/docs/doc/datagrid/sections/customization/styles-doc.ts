import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesPassThroughCustomStylesDemo } from '../../demos/features-pass-through-custom-styles-demo';

@Component({
    selector: 'dg-customization-styles-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesPassThroughCustomStylesDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Every element has a stable <i>data-part</i> and every state is an attribute, so a normal CSS rule reaches it. This is the first level to try. The <i>--p-data-grid-*</i> tokens change colors and spacing for a whole grid, see
                <a [routerLink]="'/datagrid/reference'" fragment="theming" class="doc-link">Theming</a>.
            </p>
            <p>Toggle <strong>Apply the ledger styles</strong> to compare, and select a row.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-custom-styles-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="styles-select-a-part">Select a part</h3>
            <p>A rule such as <i>[data-part="thead-cell"]</i> reaches a part without class names. Put the rule under a class on a wrapper to keep it to one grid.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>To reach one column, add its <i>data-field</i>, which header cells and body cells both carry:</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><a [routerLink]="'/datagrid/reference'" fragment="data-attributes" class="doc-link">Data attributes</a> lists every <i>data-part</i> value and state attribute.</p>
            <h3 id="styles-select-a-state">Select a state</h3>
            <p>States are attributes, not classes. Common ones:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Attribute</th>
                            <th>On</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>data-selected</i>, <i>aria-selected</i></td>
                            <td>row</td>
                            <td>the row is selected (with cell selection, the cells carry <i>aria-selected</i>)</td>
                        </tr>
                        <tr>
                            <td><i>data-hover</i></td>
                            <td>row</td>
                            <td>the row is under the pointer, while <i>rowHover</i> is on</td>
                        </tr>
                        <tr>
                            <td><i>data-density</i></td>
                            <td>root</td>
                            <td>the density</td>
                        </tr>
                        <tr>
                            <td><i>data-computing</i></td>
                            <td>root</td>
                            <td>a sort or filter is computing</td>
                        </tr>
                        <tr>
                            <td><i>aria-busy</i></td>
                            <td>table, row</td>
                            <td>the data is loading or computing; a row that has not arrived</td>
                        </tr>
                        <tr>
                            <td><i>data-align</i></td>
                            <td>header cell, cell</td>
                            <td><i>start</i>, <i>center</i> or <i>end</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Use theme colors such as <i>--p-highlight-background</i>, so the rule follows dark mode.</p>
            <h3 id="styles-cascade-layer">Cascade layer</h3>
            <p>
                A custom rule wins when its selector is at least as specific as the grid's and comes later. To win whatever the specificity, import the grid's stylesheets into a layer as
                <a [routerLink]="'/datagrid'" fragment="setup" class="doc-link">Setup</a> shows. CSS outside any layer then beats them, and <i>!important</i> is never needed.
            </p>
            <h3 id="styles-when-css-is-not-enough">When CSS is not enough</h3>
            <p>
                CSS cannot add an attribute, a class on one element or a test id, and it cannot change markup. For attributes and classes from the template, see
                <a [routerLink]="'/datagrid/customization'" fragment="pass-through" class="doc-link">Pass through</a>. For different markup, see <a [routerLink]="'/datagrid/customization'" fragment="ui-parts" class="doc-link">UI parts</a> and
                <a [routerLink]="'/datagrid/customization'" fragment="custom-parts" class="doc-link">Custom parts</a>.
            </p>
            <h3 id="styles-details">Details</h3>
            <ul>
                <li>Check that custom colors keep a contrast ratio of 4.5:1 for text.</li>
                <li>Do not put <i>box-shadow</i>, <i>filter</i> or <i>will-change</i> on cells or rows; use a background color or an outline for state.</li>
                <li>Do not rewrite <i>role</i>, <i>tabindex</i>, <i>data-part</i> or <i>data-scope</i> from CSS or script.</li>
                <li>No part writes a <i>style</i> attribute, so a content security policy without <i>unsafe-inline</i> for styles accepts the grid.</li>
                <li>
                    Cascade layers and content security policy are under <a [routerLink]="'/datagrid/reference'" fragment="theming" class="doc-link">Theming</a> and
                    <a [routerLink]="'/datagrid/reference'" fragment="security" class="doc-link">Security</a>.
                </li>
            </ul>
            <h3 id="styles-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/customization'" fragment="overview" class="doc-link">Customization</a></li>
                <li><a [routerLink]="'/datagrid/customization'" fragment="pass-through" class="doc-link">Pass through</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="theming" class="doc-link">Theming</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgCustomizationStylesDoc {
    readonly code1: Code = {
        scss: `.ledger [data-part='thead-cell'] {
    font-size: 0.75rem;
    letter-spacing: 0.06em;
    text-transform: uppercase;
}`
    };
    readonly code2: Code = {
        scss: `.ledger [data-part='cell'][data-field='code'] {
    font-family: ui-monospace, monospace;
}`
    };
    readonly code3: Code = {
        scss: `.ledger [data-part='row'][data-selected] {
    background: var(--p-highlight-background);
    color: var(--p-highlight-color);
    font-weight: 600;
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal, ViewEncapsulation } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, type DataGridSelection, DataGridSelectionCheckboxUI, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-custom-styles-demo',
    imports: [DataGridParts, DataGridSelectionCheckboxUI, FormsModule, Checkbox],
    standalone: true,
    template: \`
        <div class="mb-3">
            <label class="flex items-center gap-2"><p-checkbox [binary]="true" [ngModel]="styled()" (ngModelChange)="styled.set($event)" /> Apply the ledger styles</label>
        </div>
        <div [class.ledger]="styled()">
            <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products styled with CSS" selectionMode="multiple" [(selection)]="selection">
                <p-data-grid-table-container [style.height.px]="320">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="select" [width]="48"><p-data-grid-selection-checkbox-ui /></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="code" [width]="130"><p-data-grid-thead-title>Code</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="120"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef>
                                <p-data-grid-cell field="select"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                                <p-data-grid-cell field="code" />
                                <p-data-grid-cell field="name" />
                                <p-data-grid-cell field="category" />
                                <p-data-grid-cell field="price" />
                            </p-data-grid-row>
                        </p-data-grid-tbody>
                    </p-data-grid-table>
                </p-data-grid-table-container>
            </p-data-grid-root>
        </div>
    \`,
    styles: \`
        .ledger [data-part='thead-cell'] {
            font-size: 0.75rem;
            letter-spacing: 0.06em;
            text-transform: uppercase;
        }

        .ledger [data-part='cell'][data-field='code'] {
            font-family: ui-monospace, monospace;
            font-size: 0.8125rem;
        }

        .ledger [data-part='cell'][data-align='end'] {
            font-variant-numeric: tabular-nums;
        }

        .ledger [data-part='row'][data-selected] {
            background: var(--p-highlight-background);
            color: var(--p-highlight-color);
            font-weight: 600;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None
})
export class CustomStylesDemo {
    readonly rows: Product[] = createProducts(200);
    readonly styled = signal(true);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
}`
    };
}
