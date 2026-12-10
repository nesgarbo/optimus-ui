import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-virtualization-testing-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>A grid of 100,000 rows has only the rows in view in the DOM, so a test that asks for the row with id 70,000 finds nothing until the grid scrolls to it.</p>
            <h3 id="testing-usage">Usage</h3>
            <p>The root gives a test driver three calls.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Method</th>
                            <th>What it does</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>scrollToRow(target)</i></td>
                            <td>Scrolls view row <i>target</i>, or the row of <i>&#123; key &#125;</i>, into the viewport and resolves with its element once it is rendered.</td>
                        </tr>
                        <tr>
                            <td><i>getRowElement(index)</i></td>
                            <td>Returns the element of a rendered row, or <i>null</i> for a row outside the window.</td>
                        </tr>
                        <tr>
                            <td><i>getCellElement(index, field)</i></td>
                            <td>Returns the cell of one of its columns, or <i>null</i> for a row outside the window.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p><i>index</i> is the position of the row in the view, after the sort and the filters, counting from 0.</p>
            <p>With Playwright, put the root on <i>window.grid</i> in a test page, for example by assigning the <i>#grid</i> template reference in the component, then read a row from the test.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="testing-reading-by-position-without-the-root">Reading by position without the root</h3>
            <p>Each rendered row carries <i>aria-rowindex</i>, which counts the header as row 1, so the data row at view index <i>n</i> has <i>aria-rowindex</i> <i>n + 2</i>. After a scroll, wait for the row with a plain locator.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="testing-details">Details</h3>
            <ul>
                <li><i>scrollToRow</i> resolves with <i>null</i> only when the root has no table container.</li>
                <li>Count rows with <i>aria-rowcount</i>, not the rows in the DOM. With infinite data it is <i>-1</i> until the end is known; see <a [routerLink]="'/datagrid/more'" fragment="infinite" class="doc-link">Infinite scroll</a>.</li>
            </ul>
            <h3 id="testing-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/virtualization'" fragment="overview" class="doc-link">Scrolling and virtualization</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgVirtualizationTestingDoc {
    readonly code1: Code = {
        typescript: `const name = await page.evaluate(async () => {
    const grid = (window as any).grid;
    const row = await grid.scrollToRow(70_000);

    return row && grid.getCellElement(70_000, 'name')?.textContent;
});`
    };
    readonly code2: Code = {
        typescript: `await page.evaluate(() => (window as any).grid.scrollToRow(70_000));
await expect(page.locator('[data-part="row"][aria-rowindex="70002"]')).toBeVisible();`
    };
}
