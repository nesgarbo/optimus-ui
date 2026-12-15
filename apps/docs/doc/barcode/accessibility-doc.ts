import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { Component } from '@angular/core';

@Component({
    selector: 'accessibility-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <h3>Screen Reader</h3>
            <p>
                Barcode, QRCode, DataMatrix and Pdf417 draw an <i>svg</i> or a <i>canvas</i>, and both have <i>role="img"</i>. The accessible name is the <i>aria-label</i> prop, if not present a description of the symbol and its value is used, such
                as <i>code128 barcode: Optimus UI 2026</i>, <i>QR code: https://example.com</i>, <i>Data Matrix: ...</i> or <i>PDF417: ...</i>. When the value cannot be written in the chosen symbology, the host gets <i>aria-invalid="true"</i> and
                nothing is drawn. A scanner reads the symbol, a person cannot, so for a value that matters, such as an order number, print it as text beside the symbol or use the <i>displayText</i> prop on a barcode.
            </p>
        </app-docsectiontext>

        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true" [hideCodeSandbox]="true"></app-code>

        <h3>Keyboard Support</h3>
        <p>Components do not include any interactive elements.</p>
    `
})
export class AccessibilityDoc {
    code: Code = {
        html: `<p-barcode value="4006381333931" type="ean13" aria-label="EAN-13 of the Optimus UI sticker" />

<p-qrcode value="https://example.com" aria-label="Link to the product page" />`
    };
}
