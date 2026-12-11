import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-compatibility-deferred-behavior-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Typed preservation does not enable cost calculations, resource leveling, what-if adoption, multi-project scheduling, live collaboration, MPP, tagged PDF, PDF/UA, or a Lit wrapper. Those capabilities remain deferred.</p>
        </app-docsectiontext>
    `
})
export class GanttReferenceCompatibilityDeferredBehaviorDoc {}
