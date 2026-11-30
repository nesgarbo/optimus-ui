import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-model-metadata-and-notation-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>data</i> and <i>extensions</i> accept <i>DiagramJsonValue</i>: <i>null</i>, booleans, finite numbers, strings, arrays and string-keyed objects. Functions, <i>undefined</i>, cycles and non-finite numbers are invalid. Keep runtime
                registries, component types, maps and callbacks outside these fields.
            </p>
            <p>
                Symbols use the inert <i>extensions.primeuiSymbol</i> reference or a validated embedded definition. Notations use the inert <i>extensions.primeuiNotation</i> envelope. These key names are part of the saved format and keep their
                original spelling so that saved diagrams stay interchangeable. The <i>notationModules</i> of a store are fixed at its creation, and installing a visual symbol registry does not install semantic validation. Copying opaque notation data
                without its module cannot produce resolved semantic references.
            </p>
        </app-docsectiontext>
    `
})
export class ModelMetadataAndNotationDoc {}
