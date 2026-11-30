import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-data-attributes-styling-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Keep the theme tokens and the ownership of authored paint in mind when you style a saved item.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class DataAttributesStylingDoc {
    code = {
        scss: `p-diagram-node[data-node-id='review'][data-selected='true'] {
    outline: 2px solid var(--p-diagram-selection-color);
}`
    };
}
