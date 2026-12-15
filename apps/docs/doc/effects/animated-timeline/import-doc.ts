import { Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'animated-timeline-import-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    template: `
        <app-docsectiontext>
            <p>The components are standalone.</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true"></app-code>
    `
})
export class AnimatedTimelineImportDoc {
    code = { typescript: `import { AnimatedTimeline, AnimatedTimelineEntry } from '@openng/optimus-ui/effects/animated-timeline';` };
}
