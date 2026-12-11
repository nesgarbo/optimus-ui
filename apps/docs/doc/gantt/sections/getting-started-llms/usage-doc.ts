import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-getting-started-llms-usage-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <a href="/llms.txt" target="_blank" rel="noopener noreferrer" class="doc-link">llms.txt</a> lists the showcase docs. <a href="/llms-full.txt" target="_blank" rel="noopener noreferrer" class="doc-link">llms-full.txt</a> contains the
                complete documentation with demo source expanded. A path under <i>/raw/docs/</i> returns one page as Markdown with its available demo source.
            </p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedLlmsUsageDoc {}
