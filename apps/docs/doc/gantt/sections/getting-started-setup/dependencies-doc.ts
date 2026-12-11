import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-getting-started-setup-dependencies-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The runtime requires Angular 22 and declares <i>&#64;angular/core</i> and <i>&#64;angular/common</i> as peers. It includes Gantt Core, shared types, and the Optimus UI base classes. For Angular CLI 22.3, use Node.js 22.22.3 or later
                in the 22 line, 24.15.0 or later in the 24 line, or 26 or later.
            </p>
            <p>Start with a standalone Angular app. The runtime works without Angular Forms or Tailwind. The UI parts use Optimus UI controls and Angular Forms and are listed below.</p>
        </app-docsectiontext>
    `
})
export class GanttGettingStartedSetupDependenciesDoc {}
