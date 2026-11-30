import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
const icons: Record<string, string> = {
    play: 'm8 4 12 8-12 8V4Z',
    pause: 'M7 4v16 M17 4v16',
    next: 'm5 4 11 8-11 8V4Z M20 4v16',
    server: 'M3 3h18v7H3z M3 14h18v7H3z M7 6.5h.01 M7 17.5h.01 M11 6.5h6 M11 17.5h6',
    network: 'M8 2h8v6H8z M2 16h8v6H2z M14 16h8v6h-8z M12 8v4 M6 16v-4h12v4',
    shield: 'm12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4Z m-4 10 3 3 5-6',
    bolt: 'm13 2-9 12h7l-1 8 10-12h-7l1-8Z',
    mail: 'M3 5h18v14H3z M3 5l9 7 9-7',
    branch: 'M6 3v12a3 3 0 0 0 3 3h9 M6 8h9a3 3 0 0 0 3-3V3 M15 15l3 3-3 3',
    box: 'm12 3 9 5v9l-9 5-9-5V8l9-5Z M3 8l9 5 9-5 M12 13v9 M7.5 5.5l9 5',
    bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',
    clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l3 2',
    people: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M2 21v-3a7 7 0 0 1 14 0v3 M17 4a4 4 0 0 1 0 8 M22 21v-3a7 7 0 0 0-4-6',
    database: 'M3 6c0-5 18-5 18 0s-18 5-18 0 M3 6v12c0 5 18 5 18 0V6 M3 12c0 5 18 5 18 0',
    table: 'M3 3h18v18H3z M3 9h18 M9 9v12 M3 15h18',
    key: 'M9 15a6 6 0 1 1 4-10 6 6 0 0 1-4 10 M12 12l9 9 M17 17l3-3 M19 19l3-3',
    cursor: 'm5 3 15 9-8 2-3 8L5 3Z',
    hand: 'M8 12V6a2 2 0 0 1 4 0v5-8a2 2 0 0 1 4 0v8-5a2 2 0 0 1 4 0v9c0 4-3 7-7 7-3 0-5-2-7-5l-3-5a2 2 0 0 1 3-2l2 2Z',
    link: 'm9 15 6-6 M8 16l-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0 M16 8l1-1a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0',
    fit: 'M8 3H3v5 M16 3h5v5 M3 16v5h5 M21 16v5h-5',
    undo: 'M3 10h11a6 6 0 0 1 0 12 M3 10l5-5 M3 10l5 5',
    redo: 'M21 10H10a6 6 0 0 0 0 12 M21 10l-5-5 M21 10l-5 5',
    plus: 'M12 4v16 M4 12h16',
    minus: 'M4 12h16',
    close: 'm6 6 12 12 M6 18 18 6',
    search: 'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14 M15 15l6 6',
    arrow: 'M4 12h16 M14 6l6 6-6 6',
    check: 'm5 12 4 4L19 6',
    reset: 'M3 10a9 9 0 1 1 1 8 M3 3v7h7',
    sliders: 'M4 3v6m0 6v6 M12 3v12m0 4v2 M20 3v2m0 6v10 M1 9h6v6H1z M9 15h6v4H9z M17 5h6v6h-6z'
};
@Component({
    selector: 'diagram-showcase-icon',
    template: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="path()" /></svg>',
    styles: ':host {display:inline-flex; flex-shrink:0; width:1.125rem; height:1.125rem} svg {width:100%;height:100%}',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ShowcaseIcon {
    readonly name = input('box');
    readonly path = computed(() => icons[this.name()] ?? icons['box']);
}
