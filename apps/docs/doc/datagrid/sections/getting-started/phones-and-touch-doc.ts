import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-getting-started-phones-and-touch-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The grid reads pointer events, so a finger works where a mouse does. A few gestures differ because the same movement also scrolls the page.</p>
            <h3 id="phones-and-touch-what-a-finger-does">What a finger does</h3>
            <ul>
                <li><strong>Swipe over the rows</strong> scrolls the grid. A drag never starts a range selection.</li>
                <li><strong>Tap a row</strong> selects it when the grid has a <i>selectionMode</i>; see <a [routerLink]="'/datagrid/selection'" fragment="multiple" class="doc-link">Multiple</a>.</li>
                <li><strong>Tap a cell</strong> opens an editable cell when <i>editTrigger</i> is <i>click</i>, the default. With <i>dblclick</i> it takes a second tap.</li>
                <li><strong>Long press a header cell</strong> to move the column; see <a [routerLink]="'/datagrid/columns'" fragment="reorder" class="doc-link">Reorder</a>.</li>
            </ul>
            <p>
                Hover effects such as <i>rowHover</i> do not react to a finger. On a touch screen the column resizer is wider so a finger can catch it. The column menu has <strong>Wider</strong>, <strong>Narrower</strong> and
                <strong>Fit to content</strong> commands for widths without a drag; see <a [routerLink]="'/datagrid/toolbar'" fragment="column-menu" class="doc-link">Column menu</a>.
            </p>
            <h3 id="phones-and-touch-a-wide-grid-on-a-narrow-screen">A wide grid on a narrow screen</h3>
            <p>Three settings keep a wide grid usable on a phone.</p>
            <p><strong>Hide the least important columns.</strong> <i>hideBelow</i> removes a column while the grid is narrower than that many pixels. It needs <i>columnVisibilityPlugin()</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><strong>Release frozen columns.</strong> Bind <i>frozen</i> to a breakpoint so the columns scroll on a phone.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <strong>Let the user choose.</strong> The <a [routerLink]="'/datagrid/toolbar'" fragment="tool-panel" class="doc-link">tool panel</a> and the
                <a [routerLink]="'/datagrid/toolbar'" fragment="column-toggle" class="doc-link">column toggle</a> show and hide columns from a list.
            </p>
            <h3 id="phones-and-touch-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/columns'" fragment="sizing" class="doc-link">Sizing</a></li>
                <li><a [routerLink]="'/datagrid/columns'" fragment="frozen" class="doc-link">Frozen columns</a></li>
                <li><a [routerLink]="'/datagrid'" fragment="browser-support" class="doc-link">Browser support</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgGettingStartedPhonesAndTouchDoc {
    readonly code1: Code = { html: `<p-data-grid-thead-cell field="supplier" [width]="180" [hideBelow]="720"><p-data-grid-thead-title>Supplier</p-data-grid-thead-title></p-data-grid-thead-cell>` };
    readonly code2: Code = {
        typescript: `import { Component, signal } from '@angular/core';

@Component({ selector: 'orders-page', template: '' })
export class OrdersPage {
    readonly wide = signal(typeof window === 'undefined' || window.matchMedia('(min-width: 768px)').matches);
}`
    };
    readonly code3: Code = { html: `<p-data-grid-thead-cell field="name" [frozen]="wide() ? 'start' : false" [width]="160"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>` };
}
