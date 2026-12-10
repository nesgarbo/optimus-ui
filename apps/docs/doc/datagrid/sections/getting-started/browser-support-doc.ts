import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-getting-started-browser-support-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="browser-support-supported-browsers">Supported browsers</h3>
            <p>DataGrid runs in current Chrome, Edge, Firefox and Safari. The oldest versions it is designed for:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Browser</th>
                            <th>Grid and styles</th>
                            <th>With the styled UI parts</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Chrome and Edge</td>
                            <td>123</td>
                            <td>123</td>
                        </tr>
                        <tr>
                            <td>Firefox</td>
                            <td>121</td>
                            <td>125</td>
                        </tr>
                        <tr>
                            <td>Safari</td>
                            <td>17.5</td>
                            <td>17.5</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The floor is the highest version in the next table, taken from MDN compatibility data.</p>
            <h3 id="browser-support-what-sets-the-floor">What sets the floor</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Feature</th>
                            <th>Chrome and Edge</th>
                            <th>Firefox</th>
                            <th>Safari</th>
                            <th>Where the grid uses it</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>light-dark()</i></td>
                            <td>123</td>
                            <td>120</td>
                            <td>17.5</td>
                            <td>The colors of the <i>primeone</i> theme and the table bridge, for light and dark</td>
                        </tr>
                        <tr>
                            <td><i>popover</i> attribute</td>
                            <td>114</td>
                            <td>125</td>
                            <td>17</td>
                            <td>The panels of the styled UI parts (filter menus, column menu)</td>
                        </tr>
                        <tr>
                            <td><i>color-mix()</i></td>
                            <td>111</td>
                            <td>113</td>
                            <td>16.2</td>
                            <td>The selected row color, the focus ring and the range selection border</td>
                        </tr>
                        <tr>
                            <td>Container queries</td>
                            <td>105</td>
                            <td>110</td>
                            <td>16</td>
                            <td>The filter builder, which stacks its fields in a narrow container</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="browser-support-what-happens-below-the-floor">What happens below the floor</h3>
            <ul>
                <li>Without <i>light-dark()</i>, a color token that falls back to it is invalid, and tokens left unset lose their color. This sets the floor.</li>
                <li>Without the <i>popover</i> attribute, the styled UI parts that use it do not open their panels. The grid's own parts do not use it.</li>
            </ul>
            <h3 id="browser-support-javascript-features">JavaScript features</h3>
            <p>The packages target ES2022 and need no polyfill in these browsers. Three features are used only when present:</p>
            <ul>
                <li><i>SharedArrayBuffer</i> on a cross-origin isolated page for the worker plugin, which otherwise copies the array.</li>
                <li><i>requestIdleCallback</i> for background work, with <i>setTimeout</i> as the fallback.</li>
                <li><i>CompressionStream</i> for <i>.xlsx</i> export, which otherwise writes uncompressed parts.</li>
            </ul>
            <p>Mobile browsers use the same engines. The <a [routerLink]="'/datagrid/reference'" fragment="accessibility" class="doc-link">Accessibility</a> page lists what a screen reader announces.</p>
            <h3 id="browser-support-angular-and-typescript-versions">Angular and TypeScript versions</h3>
            <p><i>&#64;primeui/angular-datagrid</i> needs Angular <i>&gt;=20.0.0 &lt;23.0.0</i>. It is run on Angular 20.0.0 with TypeScript 5.8.3 and on Angular 22.3.2 with TypeScript 6.0.3.</p>
            <h3 id="browser-support-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid'" fragment="setup" class="doc-link">Setup</a></li>
                <li><a [routerLink]="'/datagrid'" fragment="server-side-rendering" class="doc-link">Server-side rendering</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgGettingStartedBrowserSupportDoc {}
