import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { Mention } from '@openng/optimus-ui/mention';
import { Textarea } from '@openng/optimus-ui/textarea';

@Component({
    selector: 'mention-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, Mention, Textarea],
    template: `
        <app-docptviewer [docs]="docs">
            <p-mention [dataSource]="people" [showMentionChar]="true">
                <textarea pTextarea rows="3" class="w-full" placeholder="Type @ to mention someone"></textarea>
            </p-mention>
        </app-docptviewer>
    `
})
export class PTViewer {
    people = ['Ada Lovelace', 'Alan Turing', 'Grace Hopper', 'Linus Torvalds', 'Margaret Hamilton'];

    docs = [
        {
            data: getPTOptions('Mention'),
            key: 'Mention'
        }
    ];
}
