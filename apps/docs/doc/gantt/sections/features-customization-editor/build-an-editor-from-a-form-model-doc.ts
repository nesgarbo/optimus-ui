import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-customization-editor-build-an-editor-from-a-form-model-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The copied task editor extends <i>GanttTaskEditorModel</i> from <i>&#64;openng/optimus-ui/gantt</i>. Extend the same model to build your own editor with Optimus UI controls. The model keeps the draft, validates it, and saves through
                the root actions. Your component supplies the labels and layout.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Place the component inside <i>p-gantt-editor</i>. It edits the task that <i>actions.edit(taskRef)</i> opens.</p>
            <p>
                <i>save()</i> resolves the transaction result, or <i>null</i> when the draft is stale or invalid. The model reads its field labels and messages from the root <i>text</i> binding, so translated text also reaches your editor. With a
                controlled Store, <i>pending()</i> stays true until the host accepts or rejects the change. Keep the inputs read-only while it does.
            </p>
            <p>
                Date fields hold wall time in <i>zone()</i>, the root display zone when the task opened. Label them with <i>text().formatFieldHint(label, zone())</i>. If a typed time falls in a daylight-saving gap or occurs twice,
                <i>civilChoices('start')</i> returns the earlier and later instants. Show them as buttons and call <i>chooseCivil('start', option.choice)</i> for the one the user selects.
            </p>
            <p>Each copied widget has a model of the same kind.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Model</th>
                            <th>Copied widget</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>GanttTaskEditorModel</i></td>
                            <td><i>GanttTaskEditorUI</i></td>
                        </tr>
                        <tr>
                            <td><i>GanttDependencyEditorModel</i></td>
                            <td><i>GanttDependencyEditorUI</i></td>
                        </tr>
                        <tr>
                            <td><i>GanttResourceEditorModel</i></td>
                            <td><i>GanttResourceEditorUI</i></td>
                        </tr>
                        <tr>
                            <td><i>GanttCalendarEditorModel</i></td>
                            <td><i>GanttCalendarEditorUI</i></td>
                        </tr>
                        <tr>
                            <td><i>GanttToolbarModel</i></td>
                            <td><i>GanttToolbarUI</i></td>
                        </tr>
                        <tr>
                            <td><i>GanttTaskCreateModel</i></td>
                            <td>The toolbar's add-task dialog</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p><i>GanttTaskCreateModel</i> is an injectable. Add it to your dialog component's <i>providers</i> and inject it, instead of extending it.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationEditorBuildAnEditorFromAFormModelDoc {
    readonly code1: Code = {
        typescript: `import { Component } from '@angular/core';
import { GanttTaskEditorModel } from '@openng/optimus-ui/gantt';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputTextModule } from '@openng/optimus-ui/inputtext';

@Component({
    selector: 'app-task-name-editor',
    standalone: true,
    imports: [ButtonModule, InputTextModule],
    template: \`
        <form (submit)="$event.preventDefault(); save()">
            <label [for]="errorId + '-name'">{{ text().name }}</label>
            <input #name pInputText [id]="errorId + '-name'" [value]="draft().name" [readonly]="pending()" [attr.aria-invalid]="invalid('name')" [attr.aria-describedby]="messages().length ? errorId : null" (input)="set('name', name.value)" />
            @if (messages().length) {
                <p [id]="errorId" role="alert">{{ messages()[0] }}</p>
            }
            <p-button type="submit" label="Save" [disabled]="!enabled()" />
            <p-button type="button" label="Cancel" severity="secondary" (onClick)="cancel()" />
        </form>
    \`
})
export class TaskNameEditor extends GanttTaskEditorModel {}`
    };
}
