import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { DashboardLayout } from '@openng/optimus-ui/dashboardlayout';
import type { PanelModel } from '@openng/optimus-ui/types/dashboardlayout';

@Component({
    selector: 'dashboardlayout-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, DashboardLayout],
    template: `
        <app-docptviewer [docs]="docs">
            <p-dashboardlayout [(panels)]="panels" [columns]="4" [cellSpacing]="10" [cellAspectRatio]="1.5">
                <ng-template #header let-panel>{{ panel.header }}</ng-template>
                <ng-template #panel let-panel>{{ panel.data.value }}</ng-template>
            </p-dashboardlayout>
        </app-docptviewer>
    `
})
export class PTViewer {
    panels = signal<PanelModel[]>([
        { id: 'sales', header: 'Sales', row: 0, col: 0, sizeX: 2, sizeY: 1, data: { value: '$48.2k' } },
        { id: 'orders', header: 'Orders', row: 0, col: 2, sizeX: 2, sizeY: 1, data: { value: '1,284' } }
    ]);

    docs = [
        {
            data: getPTOptions('DashboardLayout'),
            key: 'DashboardLayout'
        }
    ];
}
