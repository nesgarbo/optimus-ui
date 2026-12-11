import { Component } from '@angular/core';
import { AppDoc } from '@/components/doc/app.doc';
import { GanttExamplesEpisodeDeliveryEpisodeDeliveryDoc } from '@/doc/gantt/sections/examples-episode-delivery/episode-delivery-doc';
import { GanttExamplesEpisodeDeliveryEditTheDeliveryScheduleDoc } from '@/doc/gantt/sections/examples-episode-delivery/edit-the-delivery-schedule-doc';

@Component({
    template: `<app-doc docTitle="Angular Gantt Episode delivery - Optimus UI" header="Episode delivery" description="Review progress across production tracks and release the master after approval." [docs]="docs"></app-doc>`,
    standalone: true,
    imports: [AppDoc]
})
export class GanttExamplesEpisodeDeliveryDemo {
    docs = [
        { id: 'overview', label: 'Episode delivery', component: GanttExamplesEpisodeDeliveryEpisodeDeliveryDoc },
        { id: 'edit-the-delivery-schedule', label: 'Edit the delivery schedule', component: GanttExamplesEpisodeDeliveryEditTheDeliveryScheduleDoc }
    ];
}
