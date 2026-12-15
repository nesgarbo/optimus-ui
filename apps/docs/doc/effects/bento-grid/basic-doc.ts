import { Component } from '@angular/core';
import { BentoGrid, BentoItem } from '@openng/optimus-ui/effects/bento-grid';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'bento-grid-basic-doc',
    standalone: true,
    imports: [BentoGrid, BentoItem, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Tile spans repeat from a pattern chosen for the column count. The grid collapses to one column on narrow screens.</p>
        </app-docsectiontext>
        <div class="card">
            <p-bento-grid rowHeight="10rem">
                @for (t of tiles; track t.title) {
                    <p-bento-item>
                        <div pBentoBg [style.background]="t.bg" class="h-full w-full opacity-60"></div>
                        <div class="font-semibold">{{ t.title }}</div>
                        <div class="text-sm opacity-80">{{ t.info }}</div>
                    </p-bento-item>
                }
            </p-bento-grid>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class BentoGridBasicDoc {
    tiles = [
        { title: 'Fast', info: 'Zoneless and OnPush.', bg: 'linear-gradient(135deg, #3b82f6, var(--p-blue-900))' },
        { title: 'Accessible', info: 'Keyboard first.', bg: 'linear-gradient(135deg, var(--p-green-500), var(--p-green-900))' },
        { title: 'Themeable', info: 'Design tokens.', bg: 'linear-gradient(135deg, var(--p-purple-500), var(--p-purple-900))' },
        { title: 'Small', info: 'No runtime dependencies.', bg: 'linear-gradient(135deg, var(--p-orange-500), var(--p-orange-900))' },
        { title: 'Modern', info: 'Signals all the way.', bg: 'linear-gradient(135deg, var(--p-teal-500), var(--p-teal-900))' }
    ];

    code = {
        html: `<p-bento-grid rowHeight="10rem">
    @for (t of tiles; track t.title) {
        <p-bento-item>
            <div pBentoBg [style.background]="t.bg" class="h-full w-full opacity-60"></div>
            <div class="font-semibold">{{ t.title }}</div>
            <div class="text-sm opacity-80">{{ t.info }}</div>
        </p-bento-item>
    }
</p-bento-grid>`
    };
}
