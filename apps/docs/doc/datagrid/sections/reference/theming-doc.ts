import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesThemingThemingDemo } from '../../demos/features-theming-theming-demo';
import { DgFeaturesThemingClassPrefixDemo } from '../../demos/features-theming-class-prefix-demo';

@Component({
    selector: 'dg-reference-theming-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesThemingThemingDemo, DgFeaturesThemingClassPrefixDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="theming-load-the-tokens">Load the tokens</h3>
            <p>The tokens come from two stylesheets that <a [routerLink]="'/datagrid'" fragment="setup" class="doc-link">Setup</a> loads, a theme file that defines every token and the structural styles that use them.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>themes/primeone.css</i> builds each token from the semantic tokens of a PrimeOne theme (<i>--p-content-background</i>, <i>--p-text-color</i>, <i>--p-primary-color</i> and so on). Without a PrimeOne theme, load
                <i>themes/default.css</i>, which holds plain values.
            </p>
            <p>Both follow light and dark mode with <i>light-dark()</i>, which reads <i>color-scheme</i>. A PrimeOne theme sets it; any other page sets it as <a [routerLink]="'/datagrid'" fragment="setup" class="doc-link">Setup</a> shows.</p>
            <p>
                <i>light-dark()</i> is Baseline since May 2024: Chrome and Edge 123, Firefox 120, Safari 17.5 (macOS and iOS). In an older browser such a token falls back to the inherited or initial value, so a background shows transparent. To
                support one, set the color tokens to plain values in one rule per scheme, as under Override a token.
            </p>
            <p>
                The theme files hold custom properties and one rule, <i>:where(:root) &#123; --lightningcss-light: initial; --lightningcss-dark: ; &#125;</i>. It serves builds that lower <i>light-dark()</i> with Lightning CSS; browsers ignore it. The
                files set no <i>color-scheme</i>, and the rule loses to one the application sets.
            </p>
            <p>The theme files declare no cascade layer. <i>structure.css</i> declares <i>components.datagrid-structure</i> for its layout rules.</p>
            <p>With Tailwind, import the stylesheets into a layer, as <a [routerLink]="'/datagrid'" fragment="setup" class="doc-link">Setup</a> shows.</p>
            <h3 id="theming-override-a-token">Override a token</h3>
            <p>A token is a custom property, so a rule on a wrapper changes one grid and a rule on <i>:root</i> changes all of them.</p>
            <p>Some tokens derive from others, such as the selected background from the accent. Setting <i>--p-data-grid-accent-color</i> recolours the selection too; set the derived token itself to break the link.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>One token is the exception. The root writes <i>--px-data-grid-row-height</i> on its own element from the <i>rowHeight</i> and <i>density</i> inputs, so a rule on an ancestor cannot change it. Set <i>[rowHeight]</i> instead.</p>
            <p>
                <i>themes/primeone.css</i> declares the tokens on <i>:root</i>, <i>:host</i> and <i>[data-p-theme]</i>. In the isolated mode of <i>&#64;primeuix/styled</i>, a grid takes the theme of the element with the <i>data-p-theme</i> key, so an
                override on <i>:root</i> stops there. Put it on that element, such as <i>[data-p-theme="shop"]</i>, or on a wrapper inside.
            </p>
            <p>A grid in a shadow root takes the theme around its host once both stylesheets are in that shadow root.</p>
            <p>The demo sets every other token for two themes, and sets <i>[rowHeight]</i> for each. Switch between them, select a row, hover over another, type a negative price and press Enter, and press the button to see the flash.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-theming-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="theming-set-tokens-from-a-theme-preset">Set tokens from a theme preset</h3>
            <p>The tokens follow PrimeUIX naming: <i>dataGrid.row.hover.background</i> is <i>--p-data-grid-row-hover-background</i>. A preset sets them like any component's, and <i>dt()</i> resolves them.</p>
            <p>
                <i>&#64;primeui/datagrid-style/preset</i> exports <i>dataGridPreset</i>, the whole section, built from <i>themes/primeone.css</i>. Its tokens read the preset's semantic tokens, so the grid follows its palette and highlight colours.
                Light and dark values share one token with <i>light-dark()</i>, so there is no <i>colorScheme</i> section.
            </p>
            <p>Pass the section to <i>definePreset</i> with only what differs in the next argument; <i>definePreset</i> merges them key by key.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Under a content security policy the style element needs the page's nonce: the grid's <i>nonce</i> input, then <i>nonce</i> in <i>provideDataGridDefaults</i>, then the <i>CSP_NONCE</i> token.</p>
            <p>The preset is written as variables on <i>:root</i>. The theme files declare theirs with no specificity, so without layers the preset wins whatever loads last.</p>
            <p>
                With <i>cssLayer</i> on, the preset sits in <i>&#64;layer primeui</i>, and an unlayered theme file beats it. Import the theme file into the same layer, ahead of the preset:
                <i>&#64;import '&#64;primeui/datagrid-style/themes/primeone.css' layer(primeui);</i>. Keep it out of any layer listed after <i>primeui</i>.
            </p>
            <p>A token set on a wrapper still wins for the grid below it. Without the preset section, the theme file stays the source of every value.</p>
            <p>
                A <i>rowClass</i> colours the frozen cells of the row too, so <i>.overdue &#123; background: #fee2e2 &#125;</i> shows on every cell, hover included. Selection is a tint over the row colour, so the class shows through as long as the
                rule sets <i>background-color</i>, not the <i>background</i> shorthand.
            </p>
            <h3 id="theming-class-prefix">Class prefix</h3>
            <p>
                Every class starts with <i>p-data-grid</i>. When two versions of the grid share a page, or a theme uses its own prefix, set <i>classPrefix</i>: <i>classPrefix="acme"</i> gives <i>acme-data-grid</i>, <i>acme-data-grid-row</i> and so
                on.
            </p>
            <p>Set it for every grid with <i>provideDataGridDefaults(&#123; classPrefix: 'acme' &#125;)</i>. It is read once, with the root's first inputs.</p>
            <p>
                The stylesheet needs the same names. <i>prefixDataGridCss(css, prefix)</i> renames the classes in a stylesheet and leaves the tokens and the animations alone, so run it over <i>style.css</i> and the theme file in the build and ship
                the result:
            </p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The tokens keep their names, <i>--p-data-grid-*</i>: they are scoped by where they are declared, as in the isolated mode above. The UI parts copied from a preset are files of the application and carry the class names in their
                templates and styles, so rename <i>p-data-grid</i> in those copies too. The demo makes the prefixed stylesheet in the browser, from the rules the page already has, to show a grid with no <i>p-data-grid</i> class on it.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-class-prefix-demo />
        </div>
        <app-code [code]="demo1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="theming-defaults-for-every-grid">Defaults for every grid</h3>
            <p><i>provideDataGridDefaults</i> sets what every grid in the application, or below a component, starts from:</p>
        </app-docsectiontext>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                It takes <i>pt</i>, <i>ptOptions</i>, <i>unstyled</i>, <i>classes</i>, <i>classPrefix</i>, <i>locale</i>, <i>timeZone</i>, <i>localeText</i>, <i>nonce</i>, <i>fillWidth</i> and <i>parts</i>. A grid's own input wins, and its <i>pt</i>,
                <i>classes</i> and <i>localeText</i> merge over the defaults key by key. A provider in a component's <i>providers</i> merges over the one above it.
            </p>
            <p>
                <i>parts</i> gives part props by their <i>pt</i> name: <i>root</i>, <i>sort</i>, <i>pagination</i>, <i>toolbar</i>, <i>filter</i>, <i>columnToggle</i>, <i>statusBar</i>, <i>toolPanel</i> and <i>contextMenu</i>. A value there fills an
                input the part leaves unbound; an input set on the part always wins.
            </p>
            <p><i>parts: &#123; root: &#123; stripedRows: true &#125;, pagination: &#123; alwaysShow: false &#125; &#125;</i> stripes every grid and hides every one-page paginator. A nested provider merges its entries prop by prop.</p>
            <h3 id="theming-with-primereact-primevue-or-primeng">With PrimeReact, PrimeVue or PrimeNG</h3>
            <p>
                The grid does not read the global configuration of PrimeReact, PrimeVue or PrimeNG. Give it the same <i>unstyled</i>, <i>ptOptions</i> and <i>nonce</i> through <i>DataGridDefaults</i>, from one constant passed to both; Angular also
                falls back to the <i>CSP_NONCE</i> token.
            </p>
            <p>There is no bridge to that configuration, because an optional dependency on those packages would load a second copy of their core.</p>
            <p>
                A PrimeReact, PrimeVue or PrimeNG component placed directly in a cell, such as a Tag, gets <i>line-height: normal</i> like the rest of the cell content. To give it another line height, use two classes:
                <i>.p-data-grid-cell &gt; .my-tag</i>.
            </p>
            <p>The sort button is as wide as its title and indicators. To make the whole header sort on a click, give the sort part <i>flex: 1</i> in a stylesheet: <i>.p-data-grid-thead-cell &gt; .p-data-grid-sort &#123; flex: 1; &#125;</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="theming-tokens">Tokens</h3>
            <h4>Surface and text</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Token</th>
                            <th>Used for</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>--p-data-grid-surface</i></td>
                            <td>The background of the grid, of the cell editor and of the loading overlay</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-border-color</i></td>
                            <td>The outer border, the lines between rows and the header line</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-input-border-color</i></td>
                            <td>The edge of the grid's own fields, such as the cell editor; darker than the lines, so a field is seen (WCAG 1.4.11)</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-border-radius</i></td>
                            <td>The corner radius of the grid</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-text-color</i></td>
                            <td>The text of the grid</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-muted-text-color</i></td>
                            <td>Secondary text: the loading overlay, the empty state, the row reorder handle</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-header-background</i></td>
                            <td>Header cells, column group cells and the <i>p-data-grid-footer</i> region</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-header-text-color</i></td>
                            <td>The text of header cells</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h4>Rows</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Token</th>
                            <th>Used for</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>--p-data-grid-row-background</i></td>
                            <td>The background of a row</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-row-hover-background</i></td>
                            <td>A row, or a group row, under the pointer while <i>rowHover</i> is on; a cell of the hovered column while <i>columnHover</i> is on</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-row-hover-strength</i></td>
                            <td>How strongly the hover colour tints the row's own colour, <i>60%</i> by default, so a class that colours a row still shows hover on top</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-row-striped-background</i></td>
                            <td>Every other row while <i>stripedRows</i> is on</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-gridline-color</i></td>
                            <td>The lines between the columns while <i>showGridlines</i> is on, the border color unless set</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-row-selected-background</i></td>
                            <td>A selected row or a selected cell of a range</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-row-selected-hover-background</i></td>
                            <td>A selected row under the pointer, a stronger tint of the accent</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-row-selected-text-color</i></td>
                            <td>The text of a selected row</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-group-background</i></td>
                            <td>Group rows and the header cells of a column group</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-footer-background</i></td>
                            <td>The footer row, <i>tfoot</i> cells and group footers</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-detail-background</i></td>
                            <td>The panel of a detail row</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-frozen-seam-color</i></td>
                            <td>The line on the inner edge of the frozen columns, in a grid without gridlines</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-row-number-color</i></td>
                            <td>The text of the row number column, the muted text color unless set</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-tree-indent</i></td>
                            <td>How far the toggle of a tree row moves in for each level, <i>20px</i> unless set</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-resize-indicator-width</i></td>
                            <td>The width of the line that follows a column resize drag, <i>2px</i> unless set</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-resize-indicator-color</i></td>
                            <td>Its color, the range border color unless set</td>
                        </tr>
                        <tr>
                            <td><i>--px-data-grid-row-height</i></td>
                            <td>The height of a row; the root writes it from <i>rowHeight</i> and <i>density</i></td>
                        </tr>
                        <tr>
                            <td><i>--px-data-grid-header-row-height</i></td>
                            <td>The height of a header row; the root writes it from <i>headerRowHeight</i>, a body row's height without it</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-cell-padding</i></td>
                            <td>The padding of a cell, as a <i>padding</i> shorthand; see below</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-cell-sm-padding</i></td>
                            <td>The cell padding of <i>density="compact"</i></td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-cell-lg-padding</i></td>
                            <td>The cell padding of <i>density="comfortable"</i></td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-cell-padding-block</i></td>
                            <td>The block padding of a cell, <i>0</i> unless set; it applies to every size and density</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-cell-padding-inline</i></td>
                            <td>The inline padding of a cell, one length; when set it replaces the inline side of all three shorthand tokens</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                A cell is one line as tall as the row, so a shorthand token contributes only its inline side: <i>0.5rem 1rem</i> pads the start and the end by <i>1rem</i>, and the block side is zero. To pad the block side, set
                <i>--p-data-grid-cell-padding-block</i>; to set the inline side for every size at once, set <i>--p-data-grid-cell-padding-inline</i>. Neither is set by a theme, so the shorthand tokens keep working.
            </p>
            <h4>Focus and selection</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Token</th>
                            <th>Used for</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>--p-data-grid-focus-ring-color</i></td>
                            <td>The outline of the active cell, controls and the computing bar</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-focus-ring-width</i></td>
                            <td>The width of that outline</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-focus-ring-offset</i></td>
                            <td>Its offset; negative draws it inside the cell, so it is not clipped</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-range-border-color</i></td>
                            <td>The border of a selected range and the marks that show its edges</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-sort-active-color</i></td>
                            <td>The sort icon of a sorted column</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-row-selected-border-color</i></td>
                            <td>The line inside the edge of a selected row or cell, so selection is not shown by color alone</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-selection-border-color</i></td>
                            <td>The edge of the selection checkbox or radio button, at least 3:1 against the row (WCAG 1.4.11)</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-selection-hover-border-color</i></td>
                            <td>That edge under the pointer</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-accent-color</i></td>
                            <td>The mark of the open tool panel and the background of its count badge. The default theme also takes the selected background and the range border from it, so one override recolours all three</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-accent-contrast-color</i></td>
                            <td>The text of that badge</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                In light mode the PrimeOne preset darkens the primary color for <i>--p-data-grid-range-border-color</i> and <i>--p-data-grid-accent-color</i> with <i>color-mix(in oklab, ... 70%, black)</i>. The range border, fill preview, resize
                indicator and count badge then keep at least 3 to 1 against white, and the badge text 4.5 to 1. Dark mode uses the primary color as it is.
            </p>
            <p>
                In light mode the preset also mixes 20 percent of the main text color into <i>--p-data-grid-muted-text-color</i>, and the table container passes it on as <i>--p-text-muted-color</i>. Muted text in a cell, custom text included, keeps
                4.5 to 1 on hovered, selected and striped rows; menus outside the grid keep the theme value. Without a theme file the token is <i>var(--p-text-muted-color, #616161)</i>.
            </p>
            <p>
                Do not set the grid token on the table container from <i>--p-text-muted-color</i>: the two would refer to each other and both become invalid. To change muted text inside the grid, set the grid token or set
                <i>--p-text-muted-color</i> on an ancestor. Check a custom primary color or preset the same way. Chips with a tinted background in a cell need the same AA contrast, 4.5 to 1, in both themes.
            </p>
            <h4>State</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Token</th>
                            <th>Used for</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>--p-data-grid-invalid-color</i></td>
                            <td>The border and the outline of a field that failed validation</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-invalid-text-color</i></td>
                            <td>The message under that field</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-skeleton-background</i></td>
                            <td>The bars of a row that has not arrived from a server</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-flash-color</i></td>
                            <td>The flash of a changed cell with no direction</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-flash-up-color</i></td>
                            <td>The flash of a number that went up</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-flash-down-color</i></td>
                            <td>The flash of a number that went down</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-flash-edge</i></td>
                            <td>The width of a line on the top edge of a flash that went up and the bottom edge of one that went down; <i>0px</i> by default, which draws none</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-modified-color</i></td>
                            <td>The corner mark of a changed cell (changes plugin)</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-modified-size</i></td>
                            <td>The width and height of that mark</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-flash-duration</i></td>
                            <td>How long a flash lasts</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-search-background</i></td>
                            <td>A text the toolbar search matched; see <a [routerLink]="'/datagrid/filtering'" fragment="overview" class="doc-link">Filtering</a></td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-search-current-background</i></td>
                            <td>The match the search is on</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h4>Overlays</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Token</th>
                            <th>Used for</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>--p-data-grid-overlay-z-index</i></td>
                            <td>The stacking order of what floats over the page: drag ghosts, the drop and resize lines, and the context menu</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-overlay-shadow</i></td>
                            <td>The shadow of the context menu</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-drag-shadow</i></td>
                            <td>The shadow of the ghost a column drag carries</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-floating-shadow</i></td>
                            <td>The shadow of the new rows button over the rows</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-reveal-shadow</i></td>
                            <td>The shadow of the box that shows the full text of a truncated cell</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-context-menu-border-radius</i></td>
                            <td>The corner radius of the context menu</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-error-retry-border-radius</i></td>
                            <td>The corner radius of the retry button of the error overlay</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The <i>z-index</i> values from 0 to 5 order the sticky layers inside the grid's own stacking context, so they are not tokens. <i>--p-data-grid-overlay-z-index</i> is <i>1000</i>; raise it above a modal that holds the grid, or a drag
                ghost goes behind the modal.
            </p>
            <h4>Motion</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Token</th>
                            <th>Used for</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>--p-data-grid-motion-duration</i></td>
                            <td>The duration of a slide of rows or columns</td>
                        </tr>
                        <tr>
                            <td><i>--p-data-grid-motion-fade-duration</i></td>
                            <td>The duration of a fade, for rows that enter and for large changes</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The grid reads the two motion durations when the first animation starts, while style is clean, so set them with the stylesheet and not while a slide runs. Motion stops under <i>prefers-reduced-motion: reduce</i> and with
                <i>motion="off"</i>; see <a [routerLink]="'/datagrid/more'" fragment="motion" class="doc-link">Motion</a>.
            </p>
            <h4>Written by the grid</h4>
            <p>
                The grid writes these on its own elements from its inputs and its layout, as it writes <i>--px-data-grid-row-height</i> and <i>--px-data-grid-header-row-height</i>, so a rule in the stylesheet does not change them: set the input
                instead. They are listed so that a custom stylesheet can read them.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Variable</th>
                            <th>Written from</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>--px-data-grid-foot-height</i></td>
                            <td>The height of the footer rows and the <i>tfoot</i> at the bottom of the table</td>
                        </tr>
                        <tr>
                            <td><i>--px-data-grid-sticky-top</i></td>
                            <td>Where the content of a cell that spans rows sticks: below the header and the frozen rows</td>
                        </tr>
                        <tr>
                            <td><i>--px-data-grid-set-filter-item-height</i></td>
                            <td><i>itemHeight</i> of the set filter, 32 pixels by default</td>
                        </tr>
                        <tr>
                            <td><i>--px-data-grid-set-filter-scroll-height</i></td>
                            <td><i>scrollHeight</i> of the set filter, 240 pixels by default</td>
                        </tr>
                        <tr>
                            <td><i>--px-data-grid-set-filter-list-height</i></td>
                            <td>Written by the set filter: the height of its full list before a search, so the list keeps its height</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="theming-density">Density</h3>
            <p>
                <i>density</i> on the root writes <i>data-density</i> and sets the row height and the cell padding together. <i>compact</i> gives 32 pixel rows and reads <i>--p-data-grid-cell-sm-padding</i>. <i>comfortable</i> gives 48 pixel rows and
                reads <i>--p-data-grid-cell-lg-padding</i>. <i>standard</i> uses the <i>rowHeight</i> input, 40 pixels by default, and <i>--p-data-grid-cell-padding</i>. A wrapper that sets any of the three tokens reaches the grid below it.
            </p>
        </app-docsectiontext>
        <app-code [code]="code7" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="theming-structure-stylesheet">Structure stylesheet</h3>
            <p>
                <i>structure.css</i> holds the layout an inline style cannot: the <i>display</i>, <i>flex</i>, <i>min-width</i>, <i>overflow</i> and <i>white-space</i> of cells, <i>box-sizing</i>, <i>overscroll-behavior</i>, and the rules that hide a
                hidden column, a merged cell or an empty state. <i>style.css</i> includes it.
            </p>
            <p>
                Its rules sit in the layer <i>components.datagrid-structure</i> and select by <i>data-part</i> with no specificity. A Tailwind utility such as <i>whitespace-normal</i> overrides them without <i>!important</i>, and any unlayered rule
                beats them.
            </p>
            <ul>
                <li>
                    It also lays out the parts around the table: the sticky horizontal scrollbar, the selection range, the fill preview and handle, drag ghosts and drop lines, the resize line, revealed truncated text, and the off screen paste field.
                    Without it these render in the flow of the page.
                </li>
                <li>The sticky parts (header, frozen cells, frozen row groups) take <i>var(--p-data-grid-surface, inherit)</i> as background, so scrolling rows stay hidden behind them. Keep that background opaque when changing it.</li>
                <li>It sets no border or type size, and keeps the live regions out of sight.</li>
                <li>
                    Each part also writes the layout the grid computes into its own <i>style</i>: <i>overflow: auto</i> on the scroll container, the sticky header, row tracks, height and <i>contain</i>, the position of the rendered rows, and
                    <i>position</i> and <i>grid-row</i> on cells with frozen offsets.
                </li>
                <li>An inline declaration wins over a class rule. To change one, set the property in the part's <i>style</i> or <i>pt</i> style, which the grid writes after its own.</li>
            </ul>
            <h3 id="theming-beyond-the-tokens">Beyond the tokens</h3>
            <ul>
                <li>The structure of the grid uses <i>data-scope="datagrid"</i> and a <i>data-part</i> on every element, so a rule such as <i>[data-part="thead-cell"]</i> reaches a part without class names.</li>
                <li>Any part takes a <i>pt</i> input for attributes, classes and styles; see <a [routerLink]="'/datagrid/customization'" fragment="pass-through" class="doc-link">Pass Through</a>.</li>
                <li>Rows are painted with <i>contain: layout paint</i>. Do not put <i>box-shadow</i>, <i>filter</i> or <i>will-change</i> on cells or rows; every cell that scrolls would repaint. Use a background color or an outline for state.</li>
                <li>
                    The inline values the grid computes, such as the window offset, are set through <i>element.style</i>, which a content security policy without <i>unsafe-inline</i> for styles allows. The license banner is the exception: it writes a
                    <i>style</i> attribute.
                </li>
                <li>
                    <i>[unstyled]="true"</i> on the root leaves every class name of the grid off, and <i>[classes]</i> adds custom classes by part name, for markup styled by hand through the <i>data-part</i> attributes (the grid still writes the
                    layout it needs on each part); see <a [routerLink]="'/datagrid/customization'" fragment="unstyled" class="doc-link">Unstyled</a>.
                </li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceThemingDoc {
    readonly code1: Code = {
        typescript: `@import '@primeui/datagrid-style/themes/primeone.css';
@import '@primeui/datagrid-style/style.css';`
    };
    readonly code2: Code = {
        scss: `.ledger {
    --p-data-grid-header-background: #e9e0c4;
    --p-data-grid-cell-padding: 0 1rem;
    --p-data-grid-focus-ring-width: 3px;
}`
    };
    readonly code3: Code = {
        typescript: `import { definePreset, Theme, dt } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';
import { dataGridPreset } from '@primeui/datagrid-style/preset';

const preset = definePreset(
    Aura,
    { components: { dataGrid: dataGridPreset } },
    {
        components: {
            dataGrid: {
                row: { striped: { background: 'light-dark({surface.100}, {surface.800})' } },
                header: { background: '{content.background}' }
            }
        }
    }
);

Theme.setTheme({ preset, options: { darkModeSelector: '.dark' } });

const nonce = inject(CSP_NONCE, { optional: true });
const style = document.createElement('style');
if (nonce) style.setAttribute('nonce', nonce);
style.textContent = Theme.getComponent('dataGrid').css;
document.head.append(style);

dt('dataGrid.row.hover.background'); // var(--p-data-grid-row-hover-background)`
    };
    readonly code4: Code = {
        typescript: `import { readFileSync, writeFileSync } from 'node:fs';
import { prefixDataGridCss } from '@primeui/angular-datagrid';

for (const file of ['style.css', 'themes/primeone.css']) {
    const css = readFileSync(\`node_modules/@primeui/datagrid-style/dist/\${file}\`, 'utf8');

    writeFileSync(\`src/styles/datagrid/\${file}\`, prefixDataGridCss(css, 'acme'));
}`
    };
    readonly code5: Code = {
        typescript: `import { provideDataGridDefaults } from '@primeui/angular-datagrid';

bootstrapApplication(App, { providers: [provideDataGridDefaults({ classPrefix: 'acme', locale: 'de-DE', pt: { row: { 'data-app': 'grid' } } })] });`
    };
    readonly code6: Code = {
        typescript: `import { CSP_NONCE } from '@angular/core';
import { provideDataGridDefaults } from '@primeui/angular-datagrid';
import { providePrimeNG } from 'primeng/config';

const nonce = document.querySelector<HTMLMetaElement>('meta[name="csp-nonce"]')?.content;
const shared = { unstyled: true, ptOptions: { mergeSections: true, mergeProps: true } };

bootstrapApplication(App, { providers: [providePrimeNG({ ...shared, csp: { nonce } }), provideDataGridDefaults(shared), { provide: CSP_NONCE, useValue: nonce }] });`
    };
    readonly code7: Code = {
        scss: `.ledger {
    --p-data-grid-cell-sm-padding: 0 0.25rem;
}`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { applyCellChanges, type DataGridCellEditEvent, DataGridGroupLabelUI, DataGridParts, DataGridSelectionCheckboxUI, DataGridSortIconsUI, editingPlugin, flashPlugin, groupPlugin, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { RadioButton } from '@openng/optimus-ui/radiobutton';
import { createProducts, type Product } from '../data/products';

@Component({
    selector: 'data-grid-theming-demo',
    imports: [DataGridGroupLabelUI, DataGridSelectionCheckboxUI, DataGridSortIconsUI, DataGridParts, FormsModule, ButtonDirective, RadioButton],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-x-5 gap-y-3 mb-3" role="radiogroup" aria-label="Theme">
            @for (option of themes; track option.value) {
                <label class="flex items-center gap-2"><p-radiobutton name="theme" [value]="option.value" [ngModel]="theme()" (ngModelChange)="theme.set($event)" /> {{ option.label }}</label>
            }
            <button pButton severity="contrast" type="button" (click)="update()">Change ten prices</button>
        </div>
        <div [class]="theme()">
            <p-data-grid-root
                #grid="pDataGrid"
                [data]="rows()"
                dataKey="id"
                [plugins]="plugins"
                ariaLabel="Products with a theme"
                (cellEdit)="onCellEdit($event)"
                selectionMode="multiple"
                editMode="cell"
                [validate]="validate"
                [groupRowsBy]="['category']"
                [stripedRows]="true"
                [rowHover]="true"
                [prepareKeys]="true"
                [rowHeight]="rowHeight()"
            >
                <p-data-grid-table-container [style.height.px]="380">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="select" [width]="52"><p-data-grid-selection-checkbox-ui /></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="150" [editable]="true">
                                    <p-data-grid-sort><p-data-grid-thead-title>Name</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="120">
                                    <p-data-grid-sort><p-data-grid-thead-title>Category</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="price" dataType="number" [flex]="1" [minWidth]="130" [editable]="true" aggregate="sum">
                                    <p-data-grid-sort><p-data-grid-thead-title>Price</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="quantity" dataType="number" [flex]="1" [minWidth]="130">
                                    <p-data-grid-sort><p-data-grid-thead-title>Quantity</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef>
                                @for (field of grid.renderedColumns(); track $index) {
                                    @switch (field) {
                                        @case ('select') {
                                            <p-data-grid-cell [field]="field"><p-data-grid-selection-checkbox-ui /></p-data-grid-cell>
                                        }
                                        @case ('name') {
                                            <p-data-grid-cell [field]="field"><p-data-grid-cell-editor field="name" /></p-data-grid-cell>
                                        }
                                        @case ('price') {
                                            <p-data-grid-cell [field]="field"><p-data-grid-cell-editor field="price" /></p-data-grid-cell>
                                        }
                                        @default {
                                            <p-data-grid-cell [field]="field" />
                                        }
                                    }
                                }
                            </p-data-grid-row>
                            <ng-template pDataGridGroupRowDef>
                                <p-data-grid-group-row><p-data-grid-group-label-ui /></p-data-grid-group-row>
                            </ng-template>
                        </p-data-grid-tbody>
                        <p-data-grid-footer-row>Total</p-data-grid-footer-row>
                    </p-data-grid-table>
                </p-data-grid-table-container>
            </p-data-grid-root>
        </div>
    \`,
    styles: \`
        .ledger {
            --p-data-grid-surface: #fbf8ef;
            --p-data-grid-border-color: #cdbf9a;
            --p-data-grid-input-border-color: #8c7a4e;
            --p-data-grid-border-radius: 0;
            --p-data-grid-text-color: #2b2618;
            --p-data-grid-muted-text-color: #6b6247;
            --p-data-grid-header-background: #e9e0c4;
            --p-data-grid-header-text-color: #2b2618;
            --p-data-grid-row-background: #fbf8ef;
            --p-data-grid-row-hover-background: #f1e9cf;
            --p-data-grid-row-striped-background: #f5f0de;
            --p-data-grid-row-selected-background: #cfe3c4;
            --p-data-grid-row-selected-text-color: #1c3a12;
            --p-data-grid-group-background: #e3d9b8;
            --p-data-grid-footer-background: #d8cca6;
            --p-data-grid-detail-background: #f1ebd6;
            --p-data-grid-focus-ring-color: #2f6b1f;
            --p-data-grid-focus-ring-width: 3px;
            --p-data-grid-focus-ring-offset: -3px;
            --p-data-grid-range-border-color: #2f6b1f;
            --p-data-grid-invalid-color: #b3261e;
            --p-data-grid-invalid-text-color: #8c1d18;
            --p-data-grid-cell-padding: 0 1rem;
            --p-data-grid-motion-duration: 200ms;
            --p-data-grid-motion-fade-duration: 120ms;
            --p-data-grid-skeleton-background: #e3d9b8;
            --p-data-grid-flash-duration: 1200ms;
            --p-data-grid-flash-color: #d9a400;
            --p-data-grid-flash-up-color: #2f8f2f;
            --p-data-grid-flash-down-color: #b3261e;
        }

        .night {
            --p-data-grid-surface: #101722;
            --p-data-grid-border-color: #2a3647;
            --p-data-grid-input-border-color: #5a6b86;
            --p-data-grid-border-radius: 10px;
            --p-data-grid-text-color: #dbe4f0;
            --p-data-grid-muted-text-color: #8fa0b8;
            --p-data-grid-header-background: #172131;
            --p-data-grid-header-text-color: #f1f5fb;
            --p-data-grid-row-background: #101722;
            --p-data-grid-row-hover-background: #1a2638;
            --p-data-grid-row-striped-background: #131c2a;
            --p-data-grid-row-selected-background: #1f3a63;
            --p-data-grid-row-selected-text-color: #ffffff;
            --p-data-grid-group-background: #1b2a40;
            --p-data-grid-footer-background: #223552;
            --p-data-grid-detail-background: #131c2a;
            --p-data-grid-focus-ring-color: #7db4ff;
            --p-data-grid-focus-ring-width: 2px;
            --p-data-grid-focus-ring-offset: -2px;
            --p-data-grid-range-border-color: #7db4ff;
            --p-data-grid-invalid-color: #ff7a70;
            --p-data-grid-invalid-text-color: #ffb3ad;
            --p-data-grid-cell-padding: 0 0.75rem;
            --p-data-grid-motion-duration: 350ms;
            --p-data-grid-motion-fade-duration: 200ms;
            --p-data-grid-skeleton-background: #223552;
            --p-data-grid-flash-duration: 700ms;
            --p-data-grid-flash-color: #ffd166;
            --p-data-grid-flash-up-color: #5ee08a;
            --p-data-grid-flash-down-color: #ff7a70;
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ThemingDemo {
    readonly plugins = [editingPlugin(), groupPlugin({ aggregations: { price: 'sum' }, defaultExpandedDepth: 1 }), liveDataPlugin(), flashPlugin()];
    readonly rows = signal<Product[]>(createProducts(2000));
    readonly theme = signal<'default' | 'ledger' | 'night'>('default');
    readonly rowHeight = computed(() => ({ default: 40, ledger: 36, night: 44 })[this.theme()]);
    readonly themes = [
        { value: 'default' as const, label: 'PrimeOne default' },
        { value: 'ledger' as const, label: 'Ledger' },
        { value: 'night' as const, label: 'Night' }
    ];
    readonly validate = (value: unknown, _row: unknown, field: string): string | null => (field === 'price' && (value as number) < 0 ? 'The price cannot be negative' : null);
    private readonly visible = this.rows()
        .filter((row) => row.category === 'Accessories')
        .slice(0, 10)
        .map((row) => row.id);
    private step = 0;

    onCellEdit(event: DataGridCellEditEvent): void {
        this.rows.update((rows) => applyCellChanges(rows, event.changes, 'id'));
    }

    update(): void {
        const shown = new Map(this.visible.map((id, i) => [id, (i + this.step) % 2 ? 1.07 : 0.93]));

        this.step++;
        this.rows.update((rows) => rows.map((row) => (shown.has(row.id) ? { ...row, price: Math.round(row.price * shown.get(row.id)! * 100) / 100 } : row)));
    }
}`
    };
    readonly demo1: Code = {
        typescript: `import { DOCUMENT } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { DataGridParts, prefixDataGridCss } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

const PREFIX = 'acme';

@Component({
    selector: 'data-grid-class-prefix-demo',
    imports: [DataGridParts],
    standalone: true,
    template: \`
        <p class="status mb-3 text-muted-color" style="min-block-size: 1lh" role="status">{{ classes() }}</p>
        <p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products with prefixed class names" [classPrefix]="prefix">
            <p-data-grid-table-container [style.height.px]="280">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="code" [width]="140"><p-data-grid-thead-title>Code</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="120"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef>
                            <p-data-grid-cell field="code" />
                            <p-data-grid-cell field="name" />
                            <p-data-grid-cell field="category" />
                            <p-data-grid-cell field="price" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ClassPrefixDemo {
    readonly prefix = PREFIX;
    readonly rows: Product[] = createProducts(200);
    readonly classes = signal('');

    constructor() {
        const document = inject(DOCUMENT);
        const host = inject(DestroyRef);

        afterNextRender(() => {
            const style = document.createElement('style');

            style.textContent = prefixDataGridCss(gridRules(document), PREFIX);
            document.head.append(style);
            host.onDestroy(() => style.remove());
            this.classes.set(\`The root is .\${document.querySelector(\`.\${PREFIX}-data-grid\`)?.className}, and no part of this grid has a p-data-grid class.\`);
        });
    }
}

function gridRules(document: Document): string {
    const rules: string[] = [];

    for (const sheet of Array.from(document.styleSheets)) {
        try {
            for (const rule of Array.from(sheet.cssRules)) if (rule.cssText.includes('.p-data-grid')) rules.push(rule.cssText);
        } catch {
            continue;
        }
    }

    return rules.join('\\n');
}`
    };
}
