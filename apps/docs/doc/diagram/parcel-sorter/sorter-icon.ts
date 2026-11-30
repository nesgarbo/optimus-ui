import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
    selector: 'sorter-icon',
    template: `@switch (name()) {
        @case ('pan') {
            <i class="pi pi-arrows-alt" aria-hidden="true"></i>
        }
        @case ('minus') {
            <i class="pi pi-search-minus" aria-hidden="true"></i>
        }
        @case ('plus') {
            <i class="pi pi-search-plus" aria-hidden="true"></i>
        }
        @case ('refresh') {
            <i class="pi pi-refresh" aria-hidden="true"></i>
        }
        @default {
            <i class="pi pi-expand" aria-hidden="true"></i>
        }
    }`,
    styles: ':host{display:inline-flex;width:1rem;height:1rem;flex-shrink:0}svg{width:100%;height:100%}',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SorterIcon {
    readonly name = input('fit');
}
