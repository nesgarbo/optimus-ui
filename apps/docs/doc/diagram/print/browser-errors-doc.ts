import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-print-browser-errors-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Check the preview, the cancellation and the final output with your target browser and print destination, because browser settings can override the requested layout. Keep the print action explicit, and show preparation or request
                errors when the print context is unavailable, blocked, stale or timed out. Closing the prepared document confirms resource cleanup; it does not confirm a physical print or a saved PDF.
            </p>
        </app-docsectiontext>
    `
})
export class PrintBrowserErrorsDoc {}
