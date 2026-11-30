import { LocaleAndRtlUsageDoc } from '@/doc/diagram/locale-and-rtl/usage-doc';
import { LocaleAndRtlUiCompositionDoc } from '@/doc/diagram/locale-and-rtl/ui-composition-doc';
import { LocaleAndRtlChangeInstanceWordingIndependentlyDoc } from '@/doc/diagram/locale-and-rtl/change-instance-wording-independently-doc';
import { LocaleAndRtlTranslateApplicationAndUiCopyDoc } from '@/doc/diagram/locale-and-rtl/translate-application-and-ui-copy-doc';
import { LocaleAndRtlArrangeRtlWithoutMirroringTheDiagramDoc } from '@/doc/diagram/locale-and-rtl/arrange-rtl-without-mirroring-the-diagram-doc';

/**
 * Page "Locale and RTL" of the Diagram docs (customization). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/locale-and-rtl/`.
 */
export const LOCALE_AND_RTL_PAGE = {
    id: 'locale-and-rtl',
    label: 'Locale and RTL',
    group: 'customization',
    description: 'Override generated Diagram phrases per root and arrange interface direction independently of world geometry.',
    children: [
        { id: 'locale-and-rtl-usage', label: 'Usage', component: LocaleAndRtlUsageDoc },
        { id: 'locale-and-rtl-ui-composition', label: 'UI Composition', component: LocaleAndRtlUiCompositionDoc },
        { id: 'locale-and-rtl-change-instance-wording-independently', label: 'Change instance wording independently', component: LocaleAndRtlChangeInstanceWordingIndependentlyDoc },
        { id: 'locale-and-rtl-translate-application-and-ui-copy', label: 'Translate application and UI copy', component: LocaleAndRtlTranslateApplicationAndUiCopyDoc },
        { id: 'locale-and-rtl-arrange-rtl-without-mirroring-the-diagram', label: 'Arrange RTL without mirroring the diagram', component: LocaleAndRtlArrangeRtlWithoutMirroringTheDiagramDoc }
    ] as { id: string; label: string; component: unknown }[]
};
