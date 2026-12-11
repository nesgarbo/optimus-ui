import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-keyboard-toolbar-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                When a toolbar button has focus, Left and Right move among the enabled controls and wrap at either end. The direction mirrors in RTL. Home and End focus the first and last control. The toolbar's buttons share one Tab stop. Text
                inputs, selects, and comboboxes in the toolbar keep their own Tab stops.
            </p>
            <h3 id="more-actions-menu">More actions menu</h3>
            <p>The toolbar widget opens <strong>More actions</strong> as a menu. Disabled commands are skipped. The two presets use different menu controls, so a few keys differ.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Focus</th>
                            <th>Key</th>
                            <th>PrimeOne</th>
                            <th>Tailwind</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>More button</td>
                            <td>Enter or Space</td>
                            <td>Open or close the menu.</td>
                            <td>Open or close the menu and focus the first command.</td>
                        </tr>
                        <tr>
                            <td>More button</td>
                            <td>Down</td>
                            <td>Open the menu. Press Down again to focus the first command.</td>
                            <td>Open the menu and focus the first command.</td>
                        </tr>
                        <tr>
                            <td>More button</td>
                            <td>Up</td>
                            <td>No action.</td>
                            <td>Open the menu and focus the last command.</td>
                        </tr>
                        <tr>
                            <td>Menu command</td>
                            <td>Down or Up</td>
                            <td>Focus the next or previous command, stopping at the first and last.</td>
                            <td>Focus the next or previous command. The list wraps.</td>
                        </tr>
                        <tr>
                            <td>Menu command</td>
                            <td>Home or End</td>
                            <td>Focus the first or last command.</td>
                            <td>Focus the first or last command.</td>
                        </tr>
                        <tr>
                            <td>Menu command</td>
                            <td>Enter or Space</td>
                            <td>Close the menu, return focus to <strong>More</strong>, and run the command.</td>
                            <td>Same as PrimeOne.</td>
                        </tr>
                        <tr>
                            <td>Menu</td>
                            <td>Escape</td>
                            <td>Close the menu and return focus to <strong>More</strong>.</td>
                            <td>Same as PrimeOne.</td>
                        </tr>
                        <tr>
                            <td>Menu</td>
                            <td>Alt+Up</td>
                            <td>Close the menu and return focus to <strong>More</strong>.</td>
                            <td>No action.</td>
                        </tr>
                        <tr>
                            <td>Menu</td>
                            <td>Tab</td>
                            <td>Close the menu and move focus to the next control after the toolbar.</td>
                            <td>Same as PrimeOne.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class GanttReferenceKeyboardToolbarDoc {}
