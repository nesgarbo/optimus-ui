import { AppDocPtViewer } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { AIAssistViewModule } from '@openng/optimus-ui/aiassistview';
import type { AssistPrompt } from '@openng/optimus-ui/types/aiassistview';
import { getPTOptions } from './ptOptions';

@Component({
    selector: 'aiassistview-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, AIAssistViewModule],
    template: `
        <app-docptviewer [docs]="docs">
            <div style="height: 24rem">
                <p-aiassistview [(prompts)]="prompts" heading="Assistant" promptPlaceholder="Ask anything" />
            </div>
        </app-docptviewer>
    `
})
export class PTViewer {
    prompts = signal<AssistPrompt[]>([]);

    docs = [
        {
            data: getPTOptions(),
            key: 'AIAssistView'
        }
    ];
}
