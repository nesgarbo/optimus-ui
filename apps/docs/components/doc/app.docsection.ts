import { Doc } from '@/domain/doc';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, Input, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { AppDocApiTable } from './app.docapitable';
import { AppDocSectionText } from './app.docsectiontext';

@Component({
    selector: 'app-docsection',
    standalone: true,
    imports: [CommonModule, AppDocSectionText, AppDocApiTable],
    template: `
        <ng-container *ngIf="docs && docs.length">
            <section class="py-6" *ngFor="let doc of docs; trackBy: trackById">
                <ng-container *ngIf="!doc.component && doc.children">
                    <app-docsectiontext [title]="doc.label" [id]="doc.id" [level]="2" [description]="doc?.description" />

                    <ng-template ngFor [ngForOf]="doc.children" let-child>
                        <app-docsectiontext [title]="child.label" [id]="child.id" [level]="3" [description]="child?.description" />
                        <ng-container *ngTemplateOutlet="body; context: { $implicit: child.component }"></ng-container>
                    </ng-template>
                </ng-container>

                <ng-container *ngIf="doc.component && !doc.children">
                    <app-docsectiontext [title]="doc.label" [id]="doc.id" [level]="2" [description]="doc?.description" />
                    <ng-container *ngIf="doc.data">
                        <app-docapitable [id]="doc.id" [data]="doc.data"></app-docapitable>
                    </ng-container>
                    <ng-container *ngIf="!doc.data">
                        <ng-container *ngTemplateOutlet="body; context: { $implicit: doc.component }"></ng-container>
                    </ng-container>
                </ng-container>
            </section>
        </ng-container>

        <ng-template #body let-component>
            @if (lazy) {
                @defer (on viewport) {
                    <ng-container *ngComponentOutlet="component"></ng-container>
                } @placeholder {
                    <div class="doc-lazy-section" style="min-height: 16rem"></div>
                }
            } @else {
                <ng-container *ngComponentOutlet="component"></ng-container>
            }
        </ng-template>

        <ng-container *ngIf="apiDocs && apiDocs.length">
            <section class="py-6" *ngFor="let doc of apiDocs; trackBy: trackById">
                <ng-container *ngIf="doc.children">
                    <app-docsectiontext [title]="doc.label" [id]="doc.id" [description]="doc.description" [level]="2" />

                    <ng-template ngFor [ngForOf]="doc.children" let-child>
                        <app-docapitable [id]="child.id" [label]="child.label" [data]="child.data" [description]="child.description" [relatedProp]="child.relatedProp" [level]="3" [isInterface]="child.isInterface" />
                    </ng-template>
                </ng-container>
            </section>
        </ng-container>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppDocSection implements OnInit {
    @Input() docs!: Doc[];

    @Input() apiDocs!: any[];

    /** Builds each section when it scrolls into view, for pages with hundreds of live demos. */
    @Input() lazy = false;

    trackById(doc) {
        return doc.id || undefined;
    }

    private readonly route = inject(ActivatedRoute);

    private readonly destroyRef = inject(DestroyRef);

    private release?: () => void;

    ngOnInit() {
        this.destroyRef.onDestroy(() => this.release?.());

        this.route.fragment.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((fragment) => {
            if (this.lazy && fragment) this.keepInView(fragment);
        });
    }

    /**
     * Sections build when they scroll into view, which changes the height of everything above the target. Until the reader scrolls
     * or the layout settles, keep the linked section at the top.
     */
    private keepInView(id: string) {
        this.release?.();

        const interaction = ['wheel', 'touchstart', 'keydown', 'mousedown'];
        let stopped = false;
        let settle: ReturnType<typeof setTimeout>;

        const observer = new ResizeObserver(() => {
            const heading = document.getElementById(id)?.parentElement;

            if (heading) window.scrollTo({ top: heading.getBoundingClientRect().top + window.scrollY - 80, behavior: 'instant' });
            clearTimeout(settle);
            settle = setTimeout(stop, 6000);
        });

        const stop = () => {
            if (stopped) return;

            stopped = true;
            clearTimeout(settle);
            observer.disconnect();
            interaction.forEach((name) => window.removeEventListener(name, stop));
        };

        interaction.forEach((name) => window.addEventListener(name, stop, { passive: true }));
        // The host is an inline element, which a ResizeObserver never reports; the document grows with the sections.
        observer.observe(document.body);
        settle = setTimeout(stop, 8000);
        this.release = stop;
    }
}
