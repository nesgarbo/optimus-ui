import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-imports-ui-imports-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The editor parts are exported from the same entry point. The base <i>DiagramUIModule</i> includes the shell, the palette, the inspector, the workspace, the explorer, the persistence and output panels, and the model and command
                controls. The notation roots and inspectors, <i>DiagramLayoutSettingsUI</i> and the BPMN XML parts are separate classes that you import individually.
            </p>
            <p>
                The parts are built from other Optimus UI entry points (<i>button</i>, <i>select</i>, <i>inputtext</i>, <i>inputnumber</i>, <i>textarea</i>, <i>checkbox</i>, <i>multiselect</i>, <i>colorpicker</i>, <i>toggleswitch</i>,
                <i>selectbutton</i>, <i>tabs</i>, <i>tag</i>, <i>message</i>, <i>fieldset</i>, <i>tooltip</i>, <i>dialog</i>, <i>contextmenu</i>, <i>progressspinner</i>), which they import themselves. Do not install a second provider of the shared
                models to make up for a missing ancestor: <a routerLink="/diagram" fragment="copied-ui-parts-usage" class="doc-link">UI Parts</a> lists the ancestor each part requires.
            </p>
        </app-docsectiontext>
    `
})
export class ImportsUiImportsDoc {}
