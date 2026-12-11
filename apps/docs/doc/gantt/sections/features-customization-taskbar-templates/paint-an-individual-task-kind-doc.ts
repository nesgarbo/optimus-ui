import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-customization-taskbar-templates-paint-an-individual-task-kind-doc',
    standalone: true,
    imports: [RouterLink, AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Keep the root's default shell and use <i>shell: 'none'</i> on one definition to supply its entire visible shape. This definition paints work bars while the other kinds inherit the root's default. Apply styles to the projected element.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The Timeline reserves a fixed box for the artwork and keeps the native focus target, tooltip, drag, resize, and dependency handles. Keep artwork presentational and place controls in the grid, toolbar, or editor. Use the Name column
                and the native hover and focus tooltip for the full name when the box only fits a mark. Set <i>text.formatTaskLabel</i> to include details such as owner and completion in the bar's accessible name. Its third argument carries the
                completion the bar paints: <i>progress</i>, <i>formattedProgress</i> in the root locale, and a summary's <i>rollupProgress</i>.
            </p>
            <p>
                For split work, paint each entry in <i>bar.layout.segments</i> at its allocated <i>start</i> and <i>width</i>. Use the piece's <i>progress</i> and <i>bar.layout.timeDirection</i> to fill from chronological start. During a gesture,
                <i>bar.layout</i> can follow the preview while <i>bar.schedule</i> describes the accepted schedule. <a [routerLink]="'/gantt/examples/episode-delivery'" class="doc-link">Episode delivery</a>
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesCustomizationTaskbarTemplatesPaintAnIndividualTaskKindDoc {
    readonly code1: Code = {
        html: `<span class="crew-pill" aria-hidden="true" *pGanttTaskbarDef="'task'; shell: 'none'; let bar">
    @if (bar.layout.width >= 96) {
    <span class="task-name">{{ bar.task.name }}</span>
    } @else {
    <span class="crew-dot"></span>
    }
</span>`
    };
    readonly code2: Code = {
        scss: `.crew-pill {
    box-sizing: border-box;
    display: grid;
    place-items: center;
    inline-size: 100%;
    block-size: 100%;
    padding-inline: min(0.5rem, 10%);
    border: 1px solid var(--p-primary-color);
    border-radius: 999px;
    background: var(--p-highlight-background);
    color: var(--p-highlight-color);
    pointer-events: none;
}

.task-name {
    max-inline-size: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.crew-dot {
    inline-size: 0.375rem;
    block-size: 0.375rem;
    border-radius: 50%;
    background: currentColor;
}`
    };
}
