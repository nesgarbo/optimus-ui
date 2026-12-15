import { Component } from '@angular/core';
import { BentoGrid, BentoItem } from '@openng/optimus-ui/effects/bento-grid';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'bento-grid-custom-doc',
    standalone: true,
    imports: [BentoGrid, BentoItem, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Pass <i>colPattern</i> and <i>rowPattern</i> to the grid, or set <i>colSpan</i> and <i>rowSpan</i> on a single tile.</p>
        </app-docsectiontext>
        <div class="card">
            <p-bento-grid [columns]="4" [colPattern]="[2, 1, 1, 1, 2]" [rowPattern]="[2, 1]" rowHeight="8rem">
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
export class BentoGridCustomDoc {
    tiles = [
        { title: 'Fast', info: 'Zoneless and OnPush.', bg: 'linear-gradient(135deg, #3b82f6, var(--p-blue-900))' },
        { title: 'Accessible', info: 'Keyboard first.', bg: 'linear-gradient(135deg, var(--p-green-500), var(--p-green-900))' },
        { title: 'Themeable', info: 'Design tokens.', bg: 'linear-gradient(135deg, var(--p-purple-500), var(--p-purple-900))' },
        { title: 'Small', info: 'No runtime dependencies.', bg: 'linear-gradient(135deg, var(--p-orange-500), var(--p-orange-900))' },
        { title: 'Modern', info: 'Signals all the way.', bg: 'linear-gradient(135deg, var(--p-teal-500), var(--p-teal-900))' }
    ];

    code = {
        html: `<p-bento-grid [columns]="4" [colPattern]="[2, 1, 1, 1, 2]" [rowPattern]="[2, 1]">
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
