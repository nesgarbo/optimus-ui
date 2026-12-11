import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-accessibility-keyboard-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                See <a [routerLink]="'/gantt/reference/keyboard'" class="doc-link">Keyboard reference</a> for keys by part and <a [routerLink]="'/gantt/features/interaction/keyboard'" class="doc-link">Work with a plan using the keyboard</a> for the
                large-plan workflow. The <a [routerLink]="'/gantt/features/scheduling/task-authoring'" class="doc-link">authoring example</a> also provides a single-pointer alternative to dragging.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceAccessibilityKeyboardDoc {}
