import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-rack-builder-copy-and-customize-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The source consists of the demo, <i>fixture.ts</i>, <i>placement.ts</i>, a small icon component and the styles. Change the catalog height and draw, the symbol faces and the bounds calculation in the fixture. If you change the rack
                height or the spacing, keep the cabinet geometry and the placement validator in step. The placement file owns interval validation, the mapping from world to slot, the occupied slots, the totals and the command planning.
            </p>
            <p>
                The component uses the store, the session, the symbols and the parts of <i>&#64;openng/optimus-ui/diagram</i>, plus the button and select components and Angular forms. Local styles inherit the semantic surface, text, primary and
                warning tokens.
            </p>
        </app-docsectiontext>
    `
})
export class RackBuilderCopyAndCustomizeDoc {}
