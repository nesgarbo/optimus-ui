import { NgModule } from '@angular/core';
import { DiagramDiagnosticsDef, DiagramNodeComponentDef, DiagramNodeDef, DiagramNodePortsDef } from './diagram-defs';
import { DiagramConnector } from './diagram-connector';
import { DiagramField } from './diagram-field';
import { DiagramLabel } from './diagram-label';
import { DiagramNode } from './diagram-node';
import { DiagramPort } from './diagram-port';
import { DiagramRoot } from './diagram-root';
import { DiagramViewport } from './diagram-viewport';
import { DiagramCommandButton } from './parts-command';
import { DiagramInspector, DiagramInspectorDef } from './parts-inspector';
import { DiagramContextMenu, DiagramContextMenuDef, DiagramTooltip, DiagramTooltipDef, DiagramTooltipTrigger, DiagramUserHandle, DiagramUserHandleDef } from './parts-overlays';

const PARTS = [
    DiagramRoot,
    DiagramViewport,
    DiagramNode,
    DiagramConnector,
    DiagramLabel,
    DiagramNodeDef,
    DiagramNodeComponentDef,
    DiagramNodePortsDef,
    DiagramDiagnosticsDef,
    DiagramField,
    DiagramPort,
    DiagramCommandButton,
    DiagramInspector,
    DiagramInspectorDef,
    DiagramUserHandle,
    DiagramUserHandleDef,
    DiagramContextMenu,
    DiagramContextMenuDef,
    DiagramTooltip,
    DiagramTooltipDef,
    DiagramTooltipTrigger
];

/**
 * The base set of the diagram: the root, the viewport, the template definitions, the field and port directives, the command button and the
 * overlay parts. The node, connector and label parts are mounted by the viewport and exported for completeness.
 *
 * @group Modules
 */
@NgModule({
    imports: PARTS,
    exports: PARTS
})
export class DiagramModule {}
