import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-node-ui-and-native-fields-preserve-native-form-editing-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Apply <i>pDiagramField="title"</i> to a native input or textarea inside a node view. The directive owns a content-edit draft: focus begins it, input updates it, blur finishes it, Enter finishes a single-line input, and Escape cancels.
                IME composition retains native input behavior. Committed values survive remount; an unrelated local component draft needs its own persistence policy.
            </p>
            <p>
                <i>readonly</i> and <i>readOnly</i> are separate boolean inputs and combine with OR. Runtime content availability also makes the field read-only, including another owned content edit. Do not bind two-way Angular state to the same
                native value and compete with this directive's projection. Use an Optimus UI native-input directive such as <i>pInputText</i>; a wrapper component's host is not a native field.
            </p>
            <p>
                Template/component <i>actions</i> exposes <i>setData</i>, <i>content</i>, <i>rotate</i>, <i>edit</i> and <i>availability</i>. Results still obey permissions and managed/controlled store ownership. Inspect the current result rather
                than writing a parallel draft engine. See Content, Geometry and measurement and the UI-parts reference.
            </p>
        </app-docsectiontext>
    `
})
export class NodeUiAndNativeFieldsPreserveNativeFormEditingDoc {}
