/**
 * Fixtures for the tests of the editor parts: a `DIAGRAM_CONTEXT` over a real store and session, with no runtime root.
 * Not part of the public surface.
 *
 * @module diagram/ui/ui-testing
 */
import { signal, type Provider } from '@angular/core';
import type { DiagramModel, DiagramPersistenceController, DiagramReadonly, DiagramScene, DiagramSession, DiagramSessionOptions, DiagramSessionState, DiagramStore } from '@openng/optimus-ui/types/diagram';
import { DIAGRAM_CONTEXT, type DiagramContext } from '../context';
import { ENGLISH_DIAGRAM_TEXT } from '../text';
import { createDiagramPersistenceController } from '../core/persistence';
import { makeSession, sample } from '../core/session-testing';

export interface DiagramUITestContext {
    store: DiagramStore;
    session: DiagramSession;
    context: DiagramContext;
    persistence: DiagramPersistenceController;
    /** Providers to put in `TestBed` or a host component. */
    providers: Provider[];
    dispose(): void;
}

/** Builds the context a root would provide: signals that follow the store and the session. */
export function createDiagramUITestContext(model: DiagramModel = sample(), options: DiagramSessionOptions = {}): DiagramUITestContext {
    const { store, session } = makeSession(model, options);
    const modelSignal = signal<DiagramReadonly<DiagramModel>>(store.getSnapshot());
    const interaction = signal<DiagramReadonly<DiagramSessionState>>(session.getSnapshot());
    const geometryVersion = signal(0);
    const scene = signal<DiagramReadonly<DiagramScene> | null>(session.geometry.snapshot());
    const context: DiagramContext = {
        text: signal({}),
        contentAvailability: signal(null),
        store: signal(store),
        model: modelSignal,
        session: signal(session),
        interaction,
        scene,
        geometryVersion,
        measurements: {
            pausedIds: new Set<string>(),
            convergenceLimit: 8,
            bind: () => undefined,
            invalidate: () => undefined,
            attachViewport: () => () => undefined,
            registerNode: () => () => undefined,
            registerLabel: () => () => undefined,
            dispose: () => undefined
        },
        wording: signal(ENGLISH_DIAGRAM_TEXT),
        symbols: signal(new Map()),
        diagnostics: signal([]),
        readOnly: signal(false),
        setConnectionType: (type) => session.setConnectionType(type)
    };
    const stops = [
        session.subscribe((state) => {
            interaction.set(state);
            scene.set(session.geometry.snapshot());
        }),
        store.subscribeCommits(() => {
            modelSignal.set(store.getSnapshot());
            geometryVersion.update((value) => value + 1);
            interaction.set(session.getSnapshot());
            scene.set(session.geometry.snapshot());
        })
    ];
    const persistence = createDiagramPersistenceController({ store });

    return {
        store,
        session,
        context,
        persistence,
        providers: [{ provide: DIAGRAM_CONTEXT, useValue: context }],
        dispose: () => {
            stops.forEach((stop) => stop());
            persistence.dispose();
            session.dispose();
            store.dispose();
        }
    };
}
