import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-ai-model-connection-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="model-connection-the-shape">The shape</h3>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The grid prepares what to send and checks what comes back. The server chooses the provider, the model, the logging and who may call it.</p>
            <h3 id="model-connection-any-provider-that-returns-json-for-a-schema">Any provider that returns JSON for a schema</h3>
            <p>
                Both features ask for structured output, so any provider that answers JSON for a given schema works. The examples on <a [routerLink]="'/datagrid/ai'" fragment="ask-the-grid" class="doc-link">Ask the grid</a> and
                <a [routerLink]="'/datagrid/ai'" fragment="ai-columns" class="doc-link">AI columns</a> use the Anthropic SDK; another provider changes only the call.
            </p>
            <h3 id="model-connection-a-checklist-for-the-route">A checklist for the route</h3>
            <ul>
                <li>Keep the key on the server, read from the environment.</li>
                <li>Read the model id from configuration, such as <i>ASSISTANT_MODEL</i>.</li>
                <li>Put the route behind sign-in and a rate limit per user.</li>
                <li>Refuse long requests (the example stops at 300 characters) and batches larger than <i>batchSize</i>.</li>
                <li>Return nothing when the provider refuses or runs out of tokens; the grid stays as it was.</li>
                <li>Check the answer on the server with <i>gridAssistantAnswer</i>, and again in the page with <i>allowedState</i> before <i>applyState</i>.</li>
                <li>Send row text as JSON in the user message, and say in the instruction that it is data.</li>
                <li>Abort calls that do not answer. AI columns abort after <i>timeoutMs</i> (30 seconds by default).</li>
                <li>Keep the user's words and row content out of general logs if the data policy says so.</li>
            </ul>
            <h3 id="model-connection-choosing-a-model">Choosing a model</h3>
            <p>Arranging a view is a short structured task, so a small, fast model does it well. Filling a column is many small batches: pick by cost per batch, and check the labels on a sample of real rows first.</p>
            <h3 id="model-connection-testing-without-a-model">Testing without a model</h3>
            <p>Replace the server call with a function that returns a fixed answer, as the demos do. Test that the page applies a valid answer and ignores an invalid one; <i>gridAssistantAnswer</i> returns null for an answer of another shape.</p>
            <h3 id="model-connection-details">Details</h3>
            <ul>
                <li><i>gridAssistantRequest</i> returns a schema with every object closed, every property required and no numeric bounds.</li>
                <li>The AI column example builds a schema with one required key per row.</li>
                <li>The schema limits what an answer can say, so a message that tries to give orders can at worst produce a wrong label for its own row.</li>
                <li>Nothing in the grid assumes a particular model.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgAiModelConnectionDoc {
    readonly code1: Code = {
        typescript: `page  ──request──▶  app server  ──prompt + JSON Schema──▶  model provider
page  ◀──checked state or values──  app server  ◀──JSON──  model provider`
    };
}
