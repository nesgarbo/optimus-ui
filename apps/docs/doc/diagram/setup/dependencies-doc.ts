import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-setup-dependencies-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>&#64;openng/optimus-ui</i> is the only package your application imports from. Diagram needs the same Angular peer dependencies as the rest of the library and no third-party diagram, layout, notation or XML engine: the model, the
                store, the session, the layouts, the notations, the BPMN XML reader and writer and the SVG and raster output are all part of the library.
            </p>
            <p>
                The editor parts (toolbar, palette, inspector, workspace and output panels) are built from other Optimus UI components: Button, Select, InputText, InputNumber, Textarea, Checkbox, MultiSelect, ColorPicker, ToggleSwitch, SelectButton,
                Tabs, Tag, Message, Fieldset, Tooltip, Dialog, ContextMenu and ProgressSpinner. They are imported by the parts themselves, so you install nothing extra. The parts draw their command icons with the <i>pi pi-*</i> classes of
                <a routerLink="/icons" class="doc-link">OpenNG Icons</a>; install that package when you use the editor parts.
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class SetupDependenciesDoc {
    code = {
        command: `npm install @openng/icons`
    };
}
