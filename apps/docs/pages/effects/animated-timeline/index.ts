import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { AnimatedTimelineImportDoc } from '@/doc/effects/animated-timeline/import-doc';
import { AnimatedTimelineBasicDoc } from '@/doc/effects/animated-timeline/basic-doc';
import { AnimatedTimelineRightDoc } from '@/doc/effects/animated-timeline/right-doc';
import { PTComponent } from '@/doc/effects/animated-timeline/pt/PTComponent';

@Component({
    template: `<app-doc
        docTitle="Angular Animated Timeline Effect - Optimus UI"
        header="Animated Timeline"
        description="Timeline whose line fills as you scroll, in pure CSS."
        [docs]="docs"
        [apiDocs]="['AnimatedTimeline', 'AnimatedTimelineEntry']"
        [ptDocs]="ptComponent"
        themeDocs="animatedtimeline"
    ></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class AnimatedTimelineDemo {
    docs = [
        { id: 'import', label: 'Import', component: AnimatedTimelineImportDoc },
        { id: 'basic', label: 'Basic', component: AnimatedTimelineBasicDoc },
        { id: 'right', label: 'Right side', component: AnimatedTimelineRightDoc }
    ];

    ptComponent = PTComponent;
}
