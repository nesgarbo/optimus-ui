import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const ICONS: Record<string, string> = {
    filter: 'filter',
    table: 'table',
    sync: 'sync',
    play: 'play',
    pause: 'pause',
    'step-forward': 'step-forward',
    refresh: 'refresh',
    'arrow-up-left': 'arrow-up-left',
    'arrows-alt': 'arrows-alt',
    'search-minus': 'search-minus',
    'search-plus': 'search-plus',
    expand: 'expand',
    undo: 'undo',
    reply: 'reply',
    times: 'times',
    'sliders-h': 'sliders-h',
    database: 'database',
    'check-circle': 'check-circle',
    'exclamation-triangle': 'exclamation-triangle',
    circle: 'circle'
};

/** Icon of the demo controls: renders the matching PrimeIcons glyph. */
@Component({
    selector: 'pipeline-icon',
    standalone: true,
    template: `<i class="pi" [class]="glyph()" aria-hidden="true"></i>`,
    styles: ':host{display:inline-flex;width:1rem;height:1rem;flex-shrink:0;align-items:center;justify-content:center}i{font-size:1rem;line-height:1}',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PipelineIcon {
    readonly name = input('circle');
    readonly glyph = computed(() => 'pi-' + (ICONS[this.name()] ?? ICONS['__default'] ?? this.name()));
}
