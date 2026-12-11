import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-internationalization-root-settings-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Input</th>
                            <th>Default</th>
                            <th>Controls</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>locale</i></td>
                            <td><i>en-US</i></td>
                            <td>Date and number formatting, search, and collation.</td>
                        </tr>
                        <tr>
                            <td><i>displayZone</i></td>
                            <td>The active project's zone. The root falls back to UTC if no project zone is available.</td>
                            <td>Date display and Timeline time cells.</td>
                        </tr>
                        <tr>
                            <td><i>text</i></td>
                            <td>English runtime text and callbacks</td>
                            <td>Native labels, announcements, and display formatters.</td>
                        </tr>
                        <tr>
                            <td><i>direction</i></td>
                            <td><i>ltr</i></td>
                            <td>Layout direction.</td>
                        </tr>
                        <tr>
                            <td><i>timeDirection</i></td>
                            <td><i>forward</i></td>
                            <td>Timeline chronology.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Project scheduling direction and working calendar zones are authored data. Read timezone-rule provenance from the calculated schedule's context. See
                <a [routerLink]="'/gantt/features/internationalization/locale'" class="doc-link">Locale and interface text</a>, <a [routerLink]="'/gantt/features/internationalization/timezones'" class="doc-link">Display zones and civil time</a>, and
                <a [routerLink]="'/gantt/features/internationalization/rtl'" class="doc-link">RTL and reverse time</a>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceInternationalizationRootSettingsDoc {}
