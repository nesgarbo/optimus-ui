import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-reference-licensing-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>What the grid does with a license key while it runs, as of <i>&#64;primeui/license-manager</i> 1.1.0. <a [routerLink]="'/datagrid'" fragment="setup" class="doc-link">Setup</a> shows how to register a key.</p>
            <h3 id="licensing-when-the-check-runs">When the check runs</h3>
            <p>Each grid root checks the license once as it starts in the browser; a server render skips the check. Register the key before the first grid starts, because a grid that has already checked does not read it again.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Call it once in <i>main.ts</i>, before <i>bootstrapApplication</i>. In a server rendered app, <i>main.server.ts</i> runs only on the server, and the browser check does not see a key registered there. Each call to
                <i>registerLicense</i> replaces the keys of the call before.
            </p>
            <h3 id="licensing-which-key-the-grid-uses">Which key the grid uses</h3>
            <p>The grid asks for the <i>datagrid</i> key. When none is registered under that name, a Commercial PrimeUI key registered as <i>primeui</i> covers the grid. A <i>primeui</i> key of another kind does not.</p>
            <p>
                A <i>datagrid</i> key that is expired, malformed or altered is not replaced by the <i>primeui</i> key, and the grid shows the message for that key. Only a <i>datagrid</i> key that belongs to another product falls through to the
                <i>primeui</i> key.
            </p>
            <h3 id="licensing-what-a-key-can-say">What a key can say</h3>
            <p>The check verifies the key's signature and compares the end of its updates window with the release date of the installed package, not with today. A key covers the versions released up to its end date.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Result</th>
                            <th>Message in the banner</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>The key covers this version</td>
                            <td>None.</td>
                        </tr>
                        <tr>
                            <td>No call to <i>registerLicense</i> yet</td>
                            <td>DataGrid license is not configured.</td>
                        </tr>
                        <tr>
                            <td>Keys registered, none for the grid</td>
                            <td>No license key configured for DataGrid.</td>
                        </tr>
                        <tr>
                            <td>The key is not a license key</td>
                            <td>DataGrid license is malformed.</td>
                        </tr>
                        <tr>
                            <td>The signature does not match</td>
                            <td>DataGrid license signature is invalid.</td>
                        </tr>
                        <tr>
                            <td>The key is for another product</td>
                            <td>License does not cover DataGrid.</td>
                        </tr>
                        <tr>
                            <td>The updates window ended before release</td>
                            <td>DataGrid license does not cover this version. Renew at primeui.store, or downgrade to a version released within the updates window.</td>
                        </tr>
                        <tr>
                            <td>The check threw an error</td>
                            <td>License verification could not finish.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="licensing-what-is-shown">What is shown</h3>
            <p>A grid without a covering key shows a banner above the table with one of the messages above. It is a <i>div</i> with the class <i>p-data-grid-license-banner</i> and <i>role="alert"</i>, and no theme or token changes it.</p>
            <p>The banner does not stop the grid. Rows, sorting, editing and every plugin keep working.</p>
            <p>The banner appears after the first render, when the check finishes, and never in a server render. A test that asserts the banner is absent has to wait for the check.</p>
            <h3 id="licensing-what-the-check-sends">What the check sends</h3>
            <p>The check makes no network request and does not touch cookies or storage. It verifies an Ed25519 signature with a public key inside <i>&#64;primeui/license-manager</i>.</p>
            <p>The check runs in the browser, so the key is part of the client code of the application.</p>
        </app-docsectiontext>
    `
})
export class DgReferenceLicensingDoc {
    readonly code1: Code = {
        typescript: `import { registerLicense } from '@primeui/license-manager';

registerLicense({ datagrid: 'PRIMEUI-PRO-DATAGRID-LICENSE-KEY' });`
    };
}
