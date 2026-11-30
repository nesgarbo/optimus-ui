import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-data-attributes-testing-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>After you reveal the item, locate it by its declared identity and assert the behavior that matters.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                This is an excerpt of a browser test: <i>page</i> and <i>expect</i> come from the test runner of the application. Avoid the private structure of the descendants to find controls, and prefer accessible names when the assertion concerns
                a user action.
            </p>
        </app-docsectiontext>
    `
})
export class DataAttributesTestingDoc {
    code = {
        typescript: `const review = page.locator('p-diagram-node[data-node-id="review"]');
await expect(review).toBeVisible();
await expect(review).toHaveAttribute('data-selected', 'true');`
    };
}
