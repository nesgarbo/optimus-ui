import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-internationalization-timezones-choose-a-time-that-occurs-twice-or-not-at-all-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A daylight-saving change can skip an hour or repeat one. Gantt does not guess, because a one-hour shift moves the task and everything that depends on it. Without a choice, <i>fromGanttCivilTime</i> fails with a
                <i>choose-civil-time</i> recovery. Pass <i>&#123; occurrence: 'earlier' &#125;</i>, <i>&#123; occurrence: 'later' &#125;</i>, or an explicit <i>&#123; offset: '+02:00' &#125;</i>.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Berlin wall time</th>
                            <th>Choice</th>
                            <th>Result</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>2026-10-25T02:30</i> (occurs twice)</td>
                            <td>none</td>
                            <td><i>ambiguous-civil-time</i></td>
                        </tr>
                        <tr>
                            <td></td>
                            <td><i>earlier</i></td>
                            <td><i>2026-10-25T00:30:00.000Z</i> (02:30 GMT+2)</td>
                        </tr>
                        <tr>
                            <td></td>
                            <td><i>later</i></td>
                            <td><i>2026-10-25T01:30:00.000Z</i> (02:30 GMT+1)</td>
                        </tr>
                        <tr>
                            <td><i>2026-03-29T02:30</i> (skipped)</td>
                            <td>none</td>
                            <td><i>nonexistent-civil-time</i></td>
                        </tr>
                        <tr>
                            <td></td>
                            <td><i>earlier</i></td>
                            <td><i>2026-03-29T00:30:00.000Z</i> (shown as 01:30 GMT+1)</td>
                        </tr>
                        <tr>
                            <td></td>
                            <td><i>later</i></td>
                            <td><i>2026-03-29T01:30:00.000Z</i> (shown as 03:30 GMT+2)</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The copied editors and the form models use the same rules. When a typed time needs a choice, the field shows both times, such as <strong>02:30 GMT+2</strong> and <strong>02:30 GMT+1</strong>, and saves the one you select. A stored
                time that you leave unchanged is never asked again. These are the same rules that calendars use for local shifts. Malformed text and impossible dates such as <i>2026-02-30</i> fail with <i>source-invalid</i>, and an unknown zone fails
                with <i>invalid-zone</i>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInternationalizationTimezonesChooseATimeThatOccursTwiceOrNotAtAllDoc {}
