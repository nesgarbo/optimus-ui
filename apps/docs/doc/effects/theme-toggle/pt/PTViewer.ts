import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { ThemeToggle } from '@openng/optimus-ui/effects/theme-toggle';

@Component({
    selector: 'theme-toggle-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, ThemeToggle],
    template: `
        <app-docptviewer [docs]="docs">
            <p-theme-toggle [selector]="null" />
        </app-docptviewer>
    `
})
export class PTViewer {
    docs = [
        {
            data: getPTOptions('ThemeToggle'),
            key: 'ThemeToggle'
        }
    ];
}
