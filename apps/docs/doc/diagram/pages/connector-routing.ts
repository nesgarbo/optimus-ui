import { ConnectorRoutingCrossingRoutesDoc } from '@/doc/diagram/connector-routing/crossing-routes-doc';
import { ConnectorRoutingManualAnchorsDoc } from '@/doc/diagram/connector-routing/manual-anchors-doc';
import { ConnectorRoutingObstacleAvoidanceDoc } from '@/doc/diagram/connector-routing/obstacle-avoidance-doc';
import { ConnectorRoutingPendingFallbackDoc } from '@/doc/diagram/connector-routing/pending-fallback-doc';
import { ConnectorRoutingSearchOptionsDoc } from '@/doc/diagram/connector-routing/search-options-doc';
import { ConnectorRoutingSharedBusesDoc } from '@/doc/diagram/connector-routing/shared-buses-doc';
import { ConnectorRoutingUsageDoc } from '@/doc/diagram/connector-routing/usage-doc';

/**
 * Page "Connector routing" of the Diagram docs (connectors). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/connector-routing/`.
 */
export const CONNECTOR_ROUTING_PAGE = {
    id: 'connector-routing',
    label: 'Connector routing',
    group: 'connectors',
    description: 'Share org chart buses, avoid obstacles and inspect derived routes and fallback diagnostics.',
    children: [
        { id: 'connector-routing-usage', label: 'Usage', component: ConnectorRoutingUsageDoc },
        { id: 'connector-routing-shared-buses', label: 'Shared org chart buses', component: ConnectorRoutingSharedBusesDoc },
        { id: 'connector-routing-obstacle-avoidance', label: 'Enable avoidance on a small flow', component: ConnectorRoutingObstacleAvoidanceDoc },
        { id: 'connector-routing-manual-anchors', label: 'Retain manual anchors and inspect ownership', component: ConnectorRoutingManualAnchorsDoc },
        { id: 'connector-routing-crossing-routes', label: 'Separate parallel routes and show crossings', component: ConnectorRoutingCrossingRoutesDoc },
        { id: 'connector-routing-search-options', label: 'Tune bounded search options', component: ConnectorRoutingSearchOptionsDoc },
        { id: 'connector-routing-pending-fallback', label: 'Read pending and fallback state', component: ConnectorRoutingPendingFallbackDoc }
    ] as { id: string; label: string; component: unknown }[]
};
