import { computed, Directive, inject, input } from '@angular/core';
import { BaseComponent } from '@openng/optimus-ui/basecomponent';
import { DIAGRAM_CONTEXT, type DiagramContext } from '../context';
import { DiagramUIStyle } from './style/diagramuistyle';
import { fillDiagramText, resolveDiagramMessages, type DiagramUIMessages } from './ui-text';

/**
 * The base of the editor parts: it loads the structural style, and resolves the texts from the defaults, the root's `text` record
 * and the part's own `messages` input.
 */
@Directive({ standalone: true })
export abstract class DiagramUIPart extends BaseComponent {
    componentName = 'DiagramUI';

    /** @internal */
    _componentStyle = inject(DiagramUIStyle);

    private readonly rootContext = inject(DIAGRAM_CONTEXT, { optional: true });

    /**
     * Replaces the texts the part shows and announces. Entries left out keep the text of the root, then the English default.
     * @group Props
     */
    readonly messages = input<Partial<DiagramUIMessages>>({});

    /** The texts, resolved. @internal */
    readonly t = computed<DiagramUIMessages>(() => resolveDiagramMessages(this.rootContext?.text(), this.messages() as Record<string, unknown>));

    /** Replaces the placeholders of a text. @internal */
    protected fill(template: string, values?: Readonly<Record<string, string | number>>): string {
        return fillDiagramText(template, values);
    }
}

/** Parts that act on the diagram: the context is required. */
@Directive({ standalone: true })
export abstract class DiagramContextPart extends DiagramUIPart {
    /** @internal */
    protected readonly diagram: DiagramContext = inject(DIAGRAM_CONTEXT);
}

/** The PrimeIcons of the built-in commands. */
export const DIAGRAM_COMMAND_ICONS: Readonly<Record<string, string>> = Object.freeze({
    undo: 'pi pi-undo',
    redo: 'pi pi-undo p-diagram-icon-flip',
    duplicate: 'pi pi-clone',
    delete: 'pi pi-trash',
    copy: 'pi pi-copy',
    cut: 'pi pi-eraser',
    paste: 'pi pi-clipboard',
    front: 'pi pi-angle-double-up',
    back: 'pi pi-angle-double-down',
    forward: 'pi pi-angle-up',
    backward: 'pi pi-angle-down',
    'bring-to-front': 'pi pi-angle-double-up',
    'send-to-back': 'pi pi-angle-double-down',
    fit: 'pi pi-expand',
    'fit-selection': 'pi pi-search',
    'zoom-in': 'pi pi-search-plus',
    'zoom-out': 'pi pi-search-minus',
    select: 'pi pi-arrow-up-left',
    pan: 'pi pi-arrows-alt',
    connect: 'pi pi-link',
    'tool-select': 'pi pi-arrow-up-left',
    'tool-pan': 'pi pi-arrows-alt',
    'tool-connect': 'pi pi-link',
    'select-all': 'pi pi-check-square',
    group: 'pi pi-objects-column',
    ungroup: 'pi pi-sitemap',
    rotate: 'pi pi-sync',
    'align-left': 'pi pi-align-left',
    'align-center': 'pi pi-align-center',
    'align-x': 'pi pi-align-center',
    'align-right': 'pi pi-align-right',
    'align-top': 'pi pi-sort-amount-up-alt',
    'align-middle': 'pi pi-bars',
    'align-y': 'pi pi-bars',
    'align-bottom': 'pi pi-sort-amount-down-alt',
    'distribute-x': 'pi pi-arrows-h',
    'distribute-horizontal': 'pi pi-arrows-h',
    'distribute-y': 'pi pi-arrows-v',
    'distribute-vertical': 'pi pi-arrows-v'
});

export const commandIcon = (id: string): string => DIAGRAM_COMMAND_ICONS[id] ?? 'pi pi-circle';
