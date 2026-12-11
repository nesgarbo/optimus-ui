import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-slots-contexts-context-injection-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Reusable child components can inject the token for the nearest owning definition. The main Angular entry and <i>/context</i> share the primary tokens. Import <i>GANTT_RESOURCE_CONTEXT</i> from <i>&#64;openng/optimus-ui/gantt</i>.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceSlotsContextsContextInjectionDoc {}
