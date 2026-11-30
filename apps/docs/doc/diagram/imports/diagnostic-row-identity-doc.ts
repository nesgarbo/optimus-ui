import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-imports-diagnostic-row-identity-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Import <i>DiagramIdentity</i> from <i>&#64;openng/optimus-ui/diagram</i> for diagnostic lists. Its <i>diagramIdentity</i> pipe returns <i>&#123; key, value &#125;</i> rows. Track by <i>row.key</i> to preserve the DOM state across
                recreated equal values, reordered object properties and reordered rows. Equal duplicates receive distinct keys in order of occurrence, rows that disappear release their keys, and a value that returns receives a new key. Each pipe
                instance owns its own keys.
            </p>
            <p>
                Use immutable arrays of serializable values: strings, finite numbers, booleans, null, arrays and plain records. Cyclic objects and class instances are outside this contract. Prefer IDs owned by the producer when the records already
                have stable identities.
            </p>
        </app-docsectiontext>
    `
})
export class ImportsDiagnosticRowIdentityDoc {}
