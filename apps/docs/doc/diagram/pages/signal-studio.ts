import { SignalStudioPatchASoundDoc } from '@/doc/diagram/signal-studio/patch-a-sound-doc';
import { SignalStudioPlayTheInstrumentDoc } from '@/doc/diagram/signal-studio/play-the-instrument-doc';
import { SignalStudioChangeTheSignalPathDoc } from '@/doc/diagram/signal-studio/change-the-signal-path-doc';
import { SignalStudioWhatDiagramSuppliesDoc } from '@/doc/diagram/signal-studio/what-diagram-supplies-doc';
import { SignalStudioAdaptTheExampleDoc } from '@/doc/diagram/signal-studio/adapt-the-example-doc';

/**
 * Page "Signal Studio" of the Diagram docs (examples). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/signal-studio/`.
 */
export const SIGNAL_STUDIO_PAGE = {
    id: 'signal-studio',
    label: 'Signal Studio',
    group: 'examples',
    description: 'Build an audible instrument with typed patch cables, an eight-step phrase, and live waveform and spectrum displays.',
    children: [
        { id: 'signal-studio-patch-a-sound', label: 'Patch a sound. Make it yours.', component: SignalStudioPatchASoundDoc },
        { id: 'signal-studio-play-the-instrument', label: 'Play the instrument', component: SignalStudioPlayTheInstrumentDoc },
        { id: 'signal-studio-change-the-signal-path', label: 'Change the signal path', component: SignalStudioChangeTheSignalPathDoc },
        { id: 'signal-studio-what-diagram-supplies', label: 'What Diagram supplies', component: SignalStudioWhatDiagramSuppliesDoc },
        { id: 'signal-studio-adapt-the-example', label: 'Adapt the example', component: SignalStudioAdaptTheExampleDoc }
    ] as { id: string; label: string; component: unknown }[]
};
