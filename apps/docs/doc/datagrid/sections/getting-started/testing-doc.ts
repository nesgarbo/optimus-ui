import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-getting-started-testing-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="testing-a-unit-test">A unit test</h3>
            <p>The grid has <i>role="grid"</i> with rows, column headers and grid cells, so a test finds what a user sees by role and text. Nothing has to be mocked. This example uses <i>TestBed</i> and Testing Library's queries.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <ul>
                <li>Attach the fixture to the document, so focus and the keyboard work.</li>
                <li>Wait with <i>await fixture.whenStable()</i> after mounting and after every action. The grid renders rows in an animation frame.</li>
                <li>The first <i>row</i> is the header row and <i>aria-rowcount</i> counts it. Data rows start at <i>aria-rowindex</i> 2.</li>
            </ul>
            <h3 id="testing-without-layout">Without layout</h3>
            <p>jsdom and happy-dom do no layout, so every element is 0 pixels. The grid detects them and renders as if the viewport were 4,000 pixels tall: a hundred rows and every column.</p>
            <p>To reach a later row, scroll to it. <i>scrollToRow</i> resolves with the row once it is rendered:</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>focusCell(key, field)</i> does the same for one cell, and <i>getRowElement(index)</i> returns a rendered row or null. If a test defines <i>clientHeight</i> and <i>clientWidth</i>, the grid renders a window of that size.</p>
            <h3 id="testing-stable-selectors">Stable selectors</h3>
            <p>
                Every element has <i>data-scope="datagrid"</i> and a <i>data-part</i>, and state shows as attributes such as <i>data-selected</i> and <i>data-loading</i>; see
                <a [routerLink]="'/datagrid/reference'" fragment="data-attributes" class="doc-link">data attributes</a>. Class names change with the preset, so leave them out of tests.
            </p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="testing-keys-and-the-pointer">Keys and the pointer</h3>
            <p>Click a cell or call <i>focusCell</i>, then dispatch the key on <i>document.activeElement</i>:</p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Dragging a range, resizing and moving a column need pointer positions, so test those in a browser.</p>
            <h3 id="testing-knowing-when-the-grid-is-drawn">Knowing when the grid is drawn</h3>
            <p>The root emits <i>ready</i> once, after it first draws its rows:</p>
        </app-docsectiontext>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>It does not fire during server rendering or again when the data changes.</p>
            <h3 id="testing-rows-from-a-server">Rows from a server</h3>
            <p>With a <i>dataSource</i>, resolve the promise, then <i>await fixture.whenStable()</i>. A row that has not loaded has <i>data-loading</i>.</p>
            <h3 id="testing-what-needs-a-browser">What needs a browser</h3>
            <p>
                A test without layout cannot prove sizes: how many rows fit, scroll position, frozen columns, widths, overflow, focus rings or touch. Use a real browser, with Playwright or the test runner's browser mode. See
                <a [routerLink]="'/datagrid'" fragment="browser-support" class="doc-link">Browser support</a>.
            </p>
            <h3 id="testing-accessibility-checks-on-a-very-large-grid">Accessibility checks on a very large grid</h3>
            <p>axe, and Lighthouse that runs it, can crash the tab on a grid with millions of rows. axe clips a box only to an ancestor with <i>overflow: hidden</i>, and the grid scroller uses <i>overflow: auto</i>.</p>
            <p>For the audit, clip the grid, then run axe:</p>
        </app-docsectiontext>
        <app-code [code]="code6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Keep the rule in the test only. In the app, it would cut off a popup that is not appended to the body.</p>
            <h3 id="testing-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid'" fragment="browser-support" class="doc-link">Browser support</a></li>
                <li><a [routerLink]="'/datagrid'" fragment="server-side-rendering" class="doc-link">Server-side rendering</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgGettingStartedTestingDoc {
    readonly code1: Code = {
        typescript: `import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { screen, within } from '@testing-library/dom';

it('sorts by name and selects a product', async () => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });

    const fixture = TestBed.createComponent(ProductsPage);

    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();

    const grid = screen.getByRole('grid', { name: 'Products' });
    const names = () =>
        within(grid)
            .getAllByRole('row')
            .slice(1)
            .map((row) => within(row).getAllByRole('gridcell')[0].textContent?.trim());

    expect(grid.getAttribute('aria-rowcount')).toBe('4');
    expect(names()).toEqual(['Blue Band', 'Bamboo Watch', 'Black Watch']);

    within(grid).getByRole('columnheader', { name: /Name/ }).querySelector('button')!.click();
    await fixture.whenStable();
    expect(names()).toEqual(['Bamboo Watch', 'Black Watch', 'Blue Band']);

    within(grid).getByRole('gridcell', { name: 'Black Watch' }).click();
    await fixture.whenStable();

    expect(within(grid).getByRole('row', { selected: true }).textContent).toContain('Black Watch');
});`
    };
    readonly code2: Code = {
        typescript: `const row = await fixture.componentInstance.grid().scrollToRow(2999);

expect(within(row!).getByRole('gridcell', { name: 'Product 3000' })).toBeTruthy();`
    };
    readonly code3: Code = { typescript: `const cell = grid.querySelector('[data-part="row"][data-index="4"] [data-part="cell"][data-field="price"]');` };
    readonly code4: Code = {
        typescript: `document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
await fixture.whenStable();`
    };
    readonly code5: Code = {
        html: `<p-data-grid-root [data]="rows" dataKey="id" ariaLabel="Products" (ready)="drawn.set(true)">
    <p-data-grid-table-container>...</p-data-grid-table-container>
</p-data-grid-root>`
    };
    readonly code6: Code = {
        typescript: `await page.addStyleTag({ content: 'p-data-grid-root { overflow: hidden; }' });
await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
const results = await page.evaluate(() => axe.run());`
    };
}
