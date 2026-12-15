import { Component } from '@angular/core';
import { Highlighter } from '@openng/optimus-ui/effects/highlighter';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'highlighter-shapes-doc',
    standalone: true,
    imports: [Highlighter, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p></p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p class="text-2xl m-0 flex flex-wrap gap-6 items-center">
                <p-highlighter action="underline" color="var(--p-blue-500)" [strokeWidth]="3">underline</p-highlighter><p-highlighter action="box" color="var(--p-emerald-500)">box</p-highlighter
                ><p-highlighter action="circle" color="var(--p-red-500)">circle</p-highlighter><p-highlighter action="crossed-off" color="var(--p-gray-500)">crossed</p-highlighter
                ><p-highlighter action="bracket" color="var(--p-purple-500)" [brackets]="['left', 'right']">bracket</p-highlighter><p-highlighter action="strike-through" color="var(--p-red-500)">strike</p-highlighter>
            </p>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class HighlighterShapesDoc {
    code = {
        html: `<p class="text-2xl m-0 flex flex-wrap gap-6 items-center"><p-highlighter action="underline" color="var(--p-blue-500)" [strokeWidth]="3">underline</p-highlighter><p-highlighter action="box" color="var(--p-emerald-500)">box</p-highlighter><p-highlighter action="circle" color="var(--p-red-500)">circle</p-highlighter><p-highlighter action="crossed-off" color="var(--p-gray-500)">crossed</p-highlighter><p-highlighter action="bracket" color="var(--p-purple-500)" [brackets]="['left', 'right']">bracket</p-highlighter><p-highlighter action="strike-through" color="var(--p-red-500)">strike</p-highlighter></p>`
    };
}
