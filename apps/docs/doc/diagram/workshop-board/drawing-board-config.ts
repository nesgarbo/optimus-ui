import { InjectionToken } from '@angular/core';
import type { DiagramModel } from '@openng/optimus-ui/types/diagram';
export interface DrawingBoardConfig {
    title: string;
    description: string;
    model: () => DiagramModel;
    firstNodeId: string;
    arrange?: boolean;
    exportFilename?: string;
    sections?: readonly { id: string; label: string }[];
}
export const DRAWING_BOARD_CONFIG = new InjectionToken<DrawingBoardConfig>('Drawing board demo configuration');
