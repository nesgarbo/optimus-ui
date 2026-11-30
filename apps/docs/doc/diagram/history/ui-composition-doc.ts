import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-history-ui-composition-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The complete example imports everything from <i>@openng/optimus-ui/diagram</i>, keeps one stable store with <i>historyLimit: 3</i> and places the Undo and Redo buttons with <i>p-diagram-command-group-ui</i>. The external controls are
                library buttons themed by the active preset.
            </p>
        </app-docsectiontext>
    `
})
export class HistoryUiCompositionDoc {}
