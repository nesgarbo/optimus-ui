import { Component, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { GanttExamplesPage } from '@/doc/gantt/sections/examples/gallery';

@Component({
    template: `<gantt-examples-page />`,
    standalone: true,
    imports: [GanttExamplesPage]
})
export class GanttExamplesDemo {
    constructor() {
        inject(Title).setTitle('Angular Gantt Gantt examples - Optimus UI');
        inject(Meta).updateTag({ name: 'description', content: 'Explore scheduling scenarios and complete Gantt workflows. Open any example to try it and copy its Angular source.' });
    }
}
