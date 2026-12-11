import type { DestroyRef } from '@angular/core';

export function installDispatchTooltipDismissal(timeline: HTMLElement, destroy: DestroyRef): void {
    const listeners = new AbortController();
    const { signal } = listeners;
    let pressedPointer: number | undefined;

    const clearPress = () => {
        pressedPointer = undefined;
        timeline.classList.remove('dispatch-tooltips-dismissed');
    };

    const release = (event: PointerEvent) => {
        if (event.pointerId === pressedPointer) clearPress();
    };

    timeline.addEventListener(
        'pointerdown',
        (event) => {
            if (event.button !== 0 || !(event.target instanceof Element) || event.target.closest('button')) return;

            if (!event.target.closest('.p-gantt-taskbar')) return;

            event.preventDefault();
            event.stopPropagation();
            pressedPointer ??= event.pointerId;
            timeline.classList.add('dispatch-tooltips-dismissed');

            const focused = timeline.ownerDocument.activeElement;

            if (focused instanceof HTMLElement && timeline.contains(focused) && focused.matches('.p-gantt-taskbar')) focused.blur();
        },
        { capture: true, signal }
    );
    window.addEventListener('pointerup', release, { signal });
    window.addEventListener('pointercancel', release, { signal });
    window.addEventListener('blur', clearPress, { signal });
    destroy.onDestroy(() => listeners.abort());
}
