import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-architecture-reload-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Keep the <i>[value]</i> reference stable while the user edits. A new reference creates a fresh store and session, even for equal content or the same model ID: history, selection, drafts and viewport initialization start again, and the
                new store has a clean save baseline. Assign a new model reference for Reset or for loading another file.
            </p>
            <p>
                <i>value</i> is one-way. Ordinary edits emit <i>commit</i>; reloads do not. Record commits for persistence without assigning their models back to <i>[value]</i> after every edit. An unchanged input reference preserves edits and
                history.
            </p>
            <p>
                The root validates a replacement model and the requested page before it cancels active work. An invalid update goes through Angular's <i>ErrorHandler</i> and leaves the previous store, session, history and gesture usable. A later
                valid input recovers. A page-only change keeps the store and its history. See <a routerLink="/diagram" fragment="ssr-and-lifecycle-usage" class="doc-link">SSR and lifecycle</a> for the source transitions and teardown.
            </p>
        </app-docsectiontext>
    `
})
export class ArchitectureReloadDoc {}
