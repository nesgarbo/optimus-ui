import { ConnectorDecoratorsUsageDoc } from '@/doc/diagram/connector-decorators/usage-doc';
import { ConnectorDecoratorsSetAStartOrEndMarkerDoc } from '@/doc/diagram/connector-decorators/set-a-start-or-end-marker-doc';
import { ConnectorDecoratorsStoreADashAndAddAMidpointGraphicDoc } from '@/doc/diagram/connector-decorators/store-a-dash-and-add-a-midpoint-graphic-doc';
import { ConnectorDecoratorsThemePaintAndAuthoredAppearanceDoc } from '@/doc/diagram/connector-decorators/theme-paint-and-authored-appearance-doc';

/**
 * Page "Connector decorators" of the Diagram docs (connectors). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/connector-decorators/`.
 */
export const CONNECTOR_DECORATORS_PAGE = {
    id: 'connector-decorators',
    label: 'Connector decorators',
    group: 'connectors',
    description: 'Set endpoint markers, portable dash patterns and a bounded midpoint graphic without changing relationship semantics.',
    children: [
        { id: 'connector-decorators-usage', label: 'Usage', component: ConnectorDecoratorsUsageDoc },
        { id: 'connector-decorators-set-a-start-or-end-marker', label: 'Set a start or end marker', component: ConnectorDecoratorsSetAStartOrEndMarkerDoc },
        { id: 'connector-decorators-store-a-dash-and-add-a-midpoint-graphic', label: 'Store a dash and add a midpoint graphic', component: ConnectorDecoratorsStoreADashAndAddAMidpointGraphicDoc },
        { id: 'connector-decorators-theme-paint-and-authored-appearance', label: 'Theme paint and authored appearance', component: ConnectorDecoratorsThemePaintAndAuthoredAppearanceDoc }
    ] as { id: string; label: string; component: unknown }[]
};
