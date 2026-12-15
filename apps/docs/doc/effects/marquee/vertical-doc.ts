import { Component } from '@angular/core';
import { Marquee, MarqueeItem } from '@openng/optimus-ui/effects/marquee';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'marquee-vertical-doc',
    standalone: true,
    imports: [Marquee, MarqueeItem, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Use <i>vertical</i> for a column. Give the marquee a height.</p>
        </app-docsectiontext>
        <div class="card">
            <p-marquee [vertical]="true" [duration]="15" [fade]="true" style="height: 14rem">
                <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Angular</span></ng-template>
                <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Signals</span></ng-template>
                <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Zoneless</span></ng-template>
                <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">SSR</span></ng-template>
                <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">OnPush</span></ng-template>
                <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Vitest</span></ng-template>
            </p-marquee>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class MarqueeVerticalDoc {
    code = {
        html: `<p-marquee [vertical]="true" [duration]="15" style="height: 14rem">
    <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Angular</span></ng-template>
    <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Signals</span></ng-template>
    <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Zoneless</span></ng-template>
    <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">SSR</span></ng-template>
    <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">OnPush</span></ng-template>
    <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Vitest</span></ng-template>
</p-marquee>`
    };
}
