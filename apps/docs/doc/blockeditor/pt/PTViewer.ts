import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { BlockEditor, type BlockValue } from '@openng/optimus-ui/blockeditor';

@Component({
    selector: 'blockeditor-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, BlockEditor],
    template: `
        <app-docptviewer [docs]="docs">
            <p-blockeditor [(value)]="value" aria-label="Pass through example" />
        </app-docptviewer>
    `
})
export class PTViewer {
    value = signal<BlockValue>({
        type: 'doc',
        content: [
            { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Pass through' }] },
            { type: 'paragraph', content: [{ type: 'text', text: 'Type / on an empty line to open the slash menu.' }] }
        ]
    });

    docs = [
        {
            data: getPTOptions('BlockEditor'),
            key: 'BlockEditor'
        }
    ];
}
