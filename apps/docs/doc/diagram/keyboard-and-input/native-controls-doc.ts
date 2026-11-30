import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-keyboard-and-input-native-controls-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The viewport recognizes <i>input</i>, <i>textarea</i>, <i>select</i>, buttons, links, editable content, the common interactive roles (<i>button</i>, <i>menuitem</i>, <i>textbox</i>, <i>combobox</i> and <i>slider</i>) and
                <i>[data-diagram-interactive]</i>. Mark a custom control with that attribute when it owns its events. IME composition is allowed to finish before a model-backed field edit is accepted. <i>pDiagramField</i> reconciles the saved values
                after an acceptance, a rejection and a remount, and local unsaved drafts of a component need an application owner.
            </p>
            <p>
                The pointer inputs of the session have an <i>id</i>, a <i>type</i> of <i>'mouse'</i>, <i>'touch'</i> or <i>'pen'</i> and a viewport-local CSS-pixel <i>point</i>, with optional button, additive and pan flags. The viewport owns the
                pointer capture for the graph gestures and cancels them on the loss of the capture, on pointer cancellation, on blur and on teardown. Interactive descendants keep the ownership of pointer, wheel and keyboard events. See the guides of
                move, resize, rotation, connection and palette for the click and numeric alternatives.
            </p>
            <p>
                Physical touch and pen input and real IME input have not been verified. Test them in your application: emulated browser input and keyboard tests do not establish that coverage. See
                <a routerLink="/diagram" fragment="accessibility-usage" class="doc-link">Accessibility</a>.
            </p>
        </app-docsectiontext>
    `
})
export class KeyboardAndInputNativeControlsDoc {}
