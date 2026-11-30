import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-events-and-commands-commands-and-history-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The <i>commands</i> registry of the session unifies the node, clipboard, history, structure, swimlane, connection, drawing and view actions through <i>DiagramAuthoringAction</i>. <i>state(id)</i> returns a
                <i>DiagramCommandState</i> with <i>available</i>, the diagnostics and a reason, and <i>execute(id)</i> and <i>executeAction(action)</i> recheck the policy.
            </p>
            <p>
                Register an application <i>DiagramCommandDefinition</i> with <i>id</i>, <i>label</i> and <i>resolve(context)</i>, either through the <i>[commands]</i> input of the root or with <i>session.commands.register(definition, replace?)</i>.
                The optional description, shortcut and availability callback provide the presentation and the restrictions of the application. The function that <i>register</i> returns removes the registration. Registrations with <i>replace</i> set
                to <i>true</i> form an owned stack, and removing one restores the definition before it. The default <i>replace: false</i> rejects a duplicate ID.
            </p>
            <p>
                Use <i>DiagramCommandButton</i> as <i>button[pDiagramCommand]</i> inside a root to bind the disabled state and the execution together. Its required input is the command ID and its computed <i>context()</i> is readable state.
                <i>context()</i> is not an Angular output binding.
            </p>
            <p>
                The history groups atomic transactions, ignores no-ops and invalidates redo after a new accepted edit. Read <i>store.canUndo</i>, <i>store.canRedo</i> and <i>store.historySize</i>. Session Undo and Redo restore the interaction state
                where supported and check the current policy, and navigation itself is not model history. Save uses an owned checkpoint: acknowledging that checkpoint does not mark later edits as saved. See
                <a routerLink="/diagram" fragment="history-usage" class="doc-link">History</a> and <a routerLink="/diagram" fragment="save-and-load-usage" class="doc-link">Save and load</a>.
            </p>
        </app-docsectiontext>
    `
})
export class EventsAndCommandsCommandsAndHistoryDoc {}
