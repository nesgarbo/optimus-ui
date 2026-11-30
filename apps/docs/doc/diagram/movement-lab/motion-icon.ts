import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const ICONS: Record<string, string> = {
    pan: 'arrows-alt',
    minus: 'search-minus',
    plus: 'search-plus',
    refresh: 'refresh',
    __default: 'expand'
};

/** Icon of the demo controls: renders the matching PrimeIcons glyph. */
@Component({
    selector: 'motion-icon',
    standalone: true,
    template: `<i class="pi" [class]="glyph()" aria-hidden="true"></i>`,
    styles: ':host{display:inline-flex;width:1rem;height:1rem;flex-shrink:0;align-items:center;justify-content:center}i{font-size:1rem;line-height:1}',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MotionIcon {
    readonly name = input('fit');
    readonly glyph = computed(() => 'pi-' + (ICONS[this.name()] ?? ICONS['__default'] ?? this.name()));
}
