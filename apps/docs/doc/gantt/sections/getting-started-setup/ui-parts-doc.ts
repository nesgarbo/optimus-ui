import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-getting-started-setup-ui-parts-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The optional UI parts add application-owned toolbar controls, editing, conflict recovery, or output. They are exported from the same entry point as the runtime, so there is nothing to copy into the application. See
                <a [routerLink]="'/gantt/features/customization/ui-parts'" class="doc-link">UI Parts</a> for the list of widgets and where they are mounted.
            </p>
            <h3 id="optimus-ui-parts">Optimus UI Parts</h3>
            <p>
                The widgets are <i>GanttToolbarUI</i>, <i>GanttTaskEditorUI</i>, <i>GanttDependencyEditorUI</i>, <i>GanttCalendarEditorUI</i>, <i>GanttResourceEditorUI</i>, <i>GanttConflictUI</i>, and <i>GanttOutputUI</i>.
                <i>GanttUIModule</i> bundles all of them. They are built from Optimus UI components and Angular Forms. Keep the installed version of <i>&#64;angular/forms</i> at the same version as your other Angular packages.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Import the module, or a single widget, from the Gantt entry point.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The widgets follow the theme registered with <i>provideOptimus</i> and its color scheme, so build the app and open the plan in both color modes to check the rendered parts.</p>
            <h3 id="manual-parts">Manual Parts</h3>
            <p>
                Supply your own controls inside a runtime part. For example, put custom task fields in <i>pGanttEditorDef</i> so the Editor supplies the active draft and save actions. See
                <a [routerLink]="'/gantt/reference/slots-contexts'" class="doc-link">Slots and contexts</a> and <a [routerLink]="'/gantt/features/customization/editor'" class="doc-link">Customize the task editor</a>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedSetupUiPartsDoc {
    readonly code1: Code = { command: `npm install @angular/forms@^22` };
    readonly code2: Code = {
        typescript: `import { GanttModule, GanttUIModule } from '@openng/optimus-ui/gantt';

@Component({
    standalone: true,
    imports: [GanttModule, GanttUIModule]
})
export class PlanPage {}`
    };
}
