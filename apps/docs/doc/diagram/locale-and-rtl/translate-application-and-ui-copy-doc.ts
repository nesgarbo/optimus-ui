import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-locale-and-rtl-translate-application-and-ui-copy-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The shell title, sidebar title, canvas label and hint, and the menu label expose inputs. Every other editor part reads its texts from <i>DiagramUIMessages</i>: bind a partial record to the <i>messages</i> input of a part, or put the
                entries in the root <i>text</i> record to translate all the parts of one root. Entries you leave out keep the English default, and placeholders such as <i>&#123;name&#125;</i> are replaced where an entry lists them. Optimus UI's own
                locale and number formatting belong to your application's Optimus UI setup; root <i>text</i> does not configure them. Preserve command IDs and saved record identities while changing their visible labels.
            </p>
        </app-docsectiontext>
    `
})
export class LocaleAndRtlTranslateApplicationAndUiCopyDoc {}
