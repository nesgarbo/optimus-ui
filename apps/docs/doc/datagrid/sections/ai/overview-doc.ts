import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-ai-overview-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="overview-features">Features</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/ai'" fragment="ask-the-grid" class="doc-link">Ask the grid</a>: a user types "the most expensive first, only shoes" and the grid sorts and filters.</li>
                <li><a [routerLink]="'/datagrid/ai'" fragment="ai-columns" class="doc-link">AI columns</a>: a column holds what a model says about each row, such as the sentiment of a ticket.</li>
                <li><a [routerLink]="'/datagrid/ai'" fragment="why-hidden" class="doc-link">Why a row is hidden</a>: the grid names the filter, search or closed group that hides a record.</li>
                <li><a [routerLink]="'/datagrid'" fragment="llms" class="doc-link">LLMs</a>: docs and a skill file for a coding assistant.</li>
            </ul>
            <p>The demos use a stand-in model that runs in the page, so they need no network or key. To use a real model, replace that one function with a call to a server.</p>
            <h3 id="overview-what-leaves-the-page">What leaves the page</h3>
            <p>The grid never calls a model and never holds a key. The page sends a request to the server, the server calls the model, and the answer comes back to the page.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Feature</th>
                            <th>What goes in the request</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Ask the grid</td>
                            <td>The fields listed in <a [routerLink]="'/datagrid/ai'" fragment="ask-the-grid" class="doc-link">What the request holds</a></td>
                        </tr>
                        <tr>
                            <td>AI columns</td>
                            <td>Whatever the <i>fill</i> function sends for the rows on screen</td>
                        </tr>
                        <tr>
                            <td>Why a row is hidden</td>
                            <td>Nothing; it runs in the page</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="overview-what-the-model-can-change">What the model can change</h3>
            <p>
                An answer is data and never runs. Ask the grid applies only the sections the allowlist names, and drops unknown columns and values of the wrong type. An AI column writes only its own field, and a value the user typed while a call was
                running is kept.
            </p>
            <h3 id="overview-details">Details</h3>
            <ul>
                <li>A model that misreads a request can at worst produce a view the user can change back.</li>
                <li>A set filter sends every value it holds, so one with many values makes a long request.</li>
                <li>Put both server routes behind sign-in and a rate limit, as they spend the key.</li>
            </ul>
            <h3 id="overview-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/ai'" fragment="ask-the-grid" class="doc-link">Ask the grid</a></li>
                <li><a [routerLink]="'/datagrid/ai'" fragment="ai-columns" class="doc-link">AI columns</a></li>
                <li><a [routerLink]="'/datagrid/ai'" fragment="why-hidden" class="doc-link">Why a row is hidden</a></li>
                <li><a [routerLink]="'/datagrid/ai'" fragment="model-connection" class="doc-link">Model connection</a></li>
                <li><a [routerLink]="'/datagrid'" fragment="llms" class="doc-link">LLMs</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgAiOverviewDoc {}
