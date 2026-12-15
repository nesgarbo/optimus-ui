import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { SchedulerModule } from '@openng/optimus-ui/scheduler';
import type { SchedulerEvent } from '@openng/optimus-ui/types/scheduler';
import { DEMO_CATEGORIES, DEMO_DATE, DEMO_EVENTS } from '../demo-data';

@Component({
    selector: 'scheduler-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, SchedulerModule],
    template: `
        <app-docptviewer [docs]="docs">
            <p-scheduler-root locale="en-US" [events]="events" [categories]="categories" categoryField="categoryId" [date]="date" [dayStartHour]="7" [dayEndHour]="19" [slotMinutes]="30">
                <p-scheduler-header>
                    <p-scheduler-navigation />
                    <p-scheduler-title />
                    <p-scheduler-view-selector />
                </p-scheduler-header>
                <p-scheduler-content>
                    <p-scheduler-month />
                    <p-scheduler-week />
                    <p-scheduler-day />
                    <p-scheduler-agenda />
                </p-scheduler-content>
                <p-scheduler-more-popover />
            </p-scheduler-root>
        </app-docptviewer>
    `
})
export class PTViewer {
    events: SchedulerEvent[] = DEMO_EVENTS;

    categories = DEMO_CATEGORIES;

    date = DEMO_DATE;

    docs = [
        {
            data: getPTOptions('Scheduler'),
            key: 'Scheduler'
        }
    ];
}
