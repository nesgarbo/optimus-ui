import { DOCUMENT } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { DataGridParts, prefixDataGridCss } from '@openng/optimus-ui/datagrid';
import { createProducts, type Product } from '../data/products';

const PREFIX = 'acme';

@Component({
    selector: 'data-grid-class-prefix-demo',
    imports: [DataGridParts],
    standalone: true,
    template: `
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
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DgFeaturesThemingClassPrefixDemo {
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
            this.classes.set(`The root is .${document.querySelector(`.${PREFIX}-data-grid`)?.className}, and no part of this grid has a p-data-grid class.`);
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

    return rules.join('\n');
}
