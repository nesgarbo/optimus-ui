import { AppMainComponent } from '@/components/layout/app.main.component';
import { LandingComponent } from '@/pages/landing/landing.component';
import { Routes } from '@angular/router';

export const routes: Routes = [
    { path: '', component: LandingComponent, pathMatch: 'full' },
    {
        path: '',
        component: AppMainComponent,
        children: [
            { path: 'accessibility', redirectTo: 'guides/accessibility', pathMatch: 'full' },
            { path: 'barcode', loadChildren: () => import('@/pages/barcode/routes') },
            { path: 'blockeditor', loadChildren: () => import('@/pages/blockeditor/routes') },
            { path: 'cropper', loadChildren: () => import('@/pages/cropper/routes') },
            { path: 'dashboardlayout', loadChildren: () => import('@/pages/dashboardlayout/routes') },
            { path: 'datagrid', loadChildren: () => import('@/pages/datagrid/routes') },
            { path: 'diagram', loadChildren: () => import('@/pages/diagram/routes') },
            { path: 'gantt', loadChildren: () => import('@/pages/gantt/routes') },
            { path: 'gauges', loadChildren: () => import('@/pages/gauges/routes') },
            { path: 'map', loadChildren: () => import('@/pages/map/routes') },
            { path: 'mention', loadChildren: () => import('@/pages/mention/routes') },
            { path: 'pdfeditor', loadChildren: () => import('@/pages/pdfeditor/routes') },
            { path: 'signature', loadChildren: () => import('@/pages/signature/routes') },
            { path: 'spreadsheet', loadChildren: () => import('@/pages/spreadsheet/routes') },
            { path: 'autocomplete', loadChildren: () => import('@/pages/autocomplete/routes') },
            {
                path: 'installation',
                loadChildren: () => import('@/pages/installation/routes')
            },
            {
                path: 'configuration',
                loadChildren: () => import('@/pages/configuration/routes')
            },
            { path: 'philosophy', loadChildren: () => import('@/pages/philosophy/routes') },
            { path: 'faq', loadChildren: () => import('@/pages/faq/routes') },
            { path: 'playground', loadChildren: () => import('@/pages/playground/routes') },
            { path: 'roadmap', loadChildren: () => import('@/pages/roadmap/routes') },
            { path: 'templates', loadChildren: () => import('@/pages/templates/routes') },
            {
                path: 'theming',
                loadChildren: () => import('@/pages/theming/routes')
            },
            { path: 'icons', loadChildren: () => import('@/pages/icons/routes') },
            {
                path: 'customicons',
                loadChildren: () => import('@/pages/customicons/routes')
            },
            { path: 'passthrough', loadChildren: () => import('@/pages/passthrough/routes') },
            { path: 'aiassistview', loadChildren: () => import('@/pages/aiassistview/routes') },
            { path: 'accordion', loadChildren: () => import('@/pages/accordion/routes') },
            { path: 'avatar', loadChildren: () => import('@/pages/avatar/routes') },
            { path: 'blockui', loadChildren: () => import('@/pages/blockui/routes') },
            { path: 'badge', loadChildren: () => import('@/pages/badge/routes') },
            { path: 'breadcrumb', loadChildren: () => import('@/pages/breadcrumb/routes') },
            { path: 'button', loadChildren: () => import('@/pages/button/routes') },
            {
                path: 'datepicker',
                loadChildren: () => import('@/pages/datepicker/routes')
            },
            { path: 'card', loadChildren: () => import('@/pages/card/routes') },
            {
                path: 'cascadeselect',
                loadChildren: () => import('@/pages/cascadeselect/routes')
            },
            { path: 'carousel', loadChildren: () => import('@/pages/carousel/routes') },
            { path: 'chart', loadChildren: () => import('@/pages/chart/routes') },
            { path: 'charts', loadChildren: () => import('@/pages/charts/routes') },
            { path: 'checkbox', loadChildren: () => import('@/pages/checkbox/routes') },
            { path: 'chip', loadChildren: () => import('@/pages/chip/routes') },
            {
                path: 'colorpicker',
                loadChildren: () => import('@/pages/colorpicker/routes')
            },
            {
                path: 'confirmdialog',
                loadChildren: () => import('@/pages/confirmdialog/routes')
            },
            {
                path: 'confirmpopup',
                loadChildren: () => import('@/pages/confirmpopup/routes')
            },
            {
                path: 'contextmenu',
                loadChildren: () => import('@/pages/contextmenu/routes')
            },
            { path: 'contribution', loadChildren: () => import('@/pages/contribution/routes') },
            {
                path: 'dataview',
                loadChildren: () => import('@/pages/dataview/routes')
            },
            { path: 'dialog', loadChildren: () => import('@/pages/dialog/routes') },
            { path: 'dock', loadChildren: () => import('@/pages/dock/routes') },
            { path: 'divider', loadChildren: () => import('@/pages/divider/routes') },
            {
                path: 'dynamicdialog',
                loadChildren: () => import('@/pages/dynamicdialog/routes')
            },
            {
                path: 'dragdrop',
                loadChildren: () => import('@/pages/dragdrop/routes')
            },
            { path: 'select', loadChildren: () => import('@/pages/select/routes') },
            {
                path: 'iconfield',
                loadChildren: () => import('@/pages/iconfield/routes')
            },
            {
                path: 'iftalabel',
                loadChildren: () => import('@/pages/iftalabel/routes')
            },
            // effects:start (generated by register-effects)
            { path: 'effects/animated-timeline', loadChildren: () => import('@/pages/effects/animated-timeline/routes') },
            { path: 'effects/aurora', loadChildren: () => import('@/pages/effects/aurora/routes') },
            { path: 'effects/background-beams', loadChildren: () => import('@/pages/effects/background-beams/routes') },
            { path: 'effects/bento-grid', loadChildren: () => import('@/pages/effects/bento-grid/routes') },
            { path: 'effects/border-beam', loadChildren: () => import('@/pages/effects/border-beam/routes') },
            { path: 'effects/circular-text', loadChildren: () => import('@/pages/effects/circular-text/routes') },
            { path: 'effects/connection-beam', loadChildren: () => import('@/pages/effects/connection-beam/routes') },
            { path: 'effects/cryptic-text', loadChildren: () => import('@/pages/effects/cryptic-text/routes') },
            { path: 'effects/dark-veil', loadChildren: () => import('@/pages/effects/dark-veil/routes') },
            { path: 'effects/dotpattern', loadChildren: () => import('@/pages/effects/dotpattern/routes') },
            { path: 'effects/dotted-map', loadChildren: () => import('@/pages/effects/dotted-map/routes') },
            { path: 'effects/electric-border', loadChildren: () => import('@/pages/effects/electric-border/routes') },
            { path: 'effects/fade', loadChildren: () => import('@/pages/effects/fade/routes') },
            { path: 'effects/faulty-terminal', loadChildren: () => import('@/pages/effects/faulty-terminal/routes') },
            { path: 'effects/flickering-grid', loadChildren: () => import('@/pages/effects/flickering-grid/routes') },
            { path: 'effects/floodlight', loadChildren: () => import('@/pages/effects/floodlight/routes') },
            { path: 'effects/fuzzy-text', loadChildren: () => import('@/pages/effects/fuzzy-text/routes') },
            { path: 'effects/galaxy', loadChildren: () => import('@/pages/effects/galaxy/routes') },
            { path: 'effects/glitch-text', loadChildren: () => import('@/pages/effects/glitch-text/routes') },
            { path: 'effects/globe', loadChildren: () => import('@/pages/effects/globe/routes') },
            { path: 'effects/gradient-text', loadChildren: () => import('@/pages/effects/gradient-text/routes') },
            { path: 'effects/gridpattern', loadChildren: () => import('@/pages/effects/gridpattern/routes') },
            { path: 'effects/gridscan', loadChildren: () => import('@/pages/effects/gridscan/routes') },
            { path: 'effects/halo', loadChildren: () => import('@/pages/effects/halo/routes') },
            { path: 'effects/highlighter', loadChildren: () => import('@/pages/effects/highlighter/routes') },
            { path: 'effects/lamp', loadChildren: () => import('@/pages/effects/lamp/routes') },
            { path: 'effects/lava-lamp', loadChildren: () => import('@/pages/effects/lava-lamp/routes') },
            { path: 'effects/light-rays', loadChildren: () => import('@/pages/effects/light-rays/routes') },
            { path: 'effects/lightfall', loadChildren: () => import('@/pages/effects/lightfall/routes') },
            { path: 'effects/lightning', loadChildren: () => import('@/pages/effects/lightning/routes') },
            { path: 'effects/marquee', loadChildren: () => import('@/pages/effects/marquee/routes') },
            { path: 'effects/meteors', loadChildren: () => import('@/pages/effects/meteors/routes') },
            { path: 'effects/neon-underline', loadChildren: () => import('@/pages/effects/neon-underline/routes') },
            { path: 'effects/noise', loadChildren: () => import('@/pages/effects/noise/routes') },
            { path: 'effects/number-ticker', loadChildren: () => import('@/pages/effects/number-ticker/routes') },
            { path: 'effects/orb', loadChildren: () => import('@/pages/effects/orb/routes') },
            { path: 'effects/particles', loadChildren: () => import('@/pages/effects/particles/routes') },
            { path: 'effects/retro-grid', loadChildren: () => import('@/pages/effects/retro-grid/routes') },
            { path: 'effects/ripple', loadChildren: () => import('@/pages/effects/ripple/routes') },
            { path: 'effects/scrollbar', loadChildren: () => import('@/pages/effects/scrollbar/routes') },
            { path: 'effects/shine-border', loadChildren: () => import('@/pages/effects/shine-border/routes') },
            { path: 'effects/shiny-text', loadChildren: () => import('@/pages/effects/shiny-text/routes') },
            { path: 'effects/silk', loadChildren: () => import('@/pages/effects/silk/routes') },
            { path: 'effects/split-text', loadChildren: () => import('@/pages/effects/split-text/routes') },
            { path: 'effects/spotlight', loadChildren: () => import('@/pages/effects/spotlight/routes') },
            { path: 'effects/starry-sky', loadChildren: () => import('@/pages/effects/starry-sky/routes') },
            { path: 'effects/steel-beams', loadChildren: () => import('@/pages/effects/steel-beams/routes') },
            { path: 'effects/swap-grid', loadChildren: () => import('@/pages/effects/swap-grid/routes') },
            { path: 'effects/theme-toggle', loadChildren: () => import('@/pages/effects/theme-toggle/routes') },
            { path: 'effects/three-globe', loadChildren: () => import('@/pages/effects/three-globe/routes') },
            { path: 'effects/tracing-beam', loadChildren: () => import('@/pages/effects/tracing-beam/routes') },
            { path: 'effects/typewriter', loadChildren: () => import('@/pages/effects/typewriter/routes') },
            { path: 'effects/vortex', loadChildren: () => import('@/pages/effects/vortex/routes') },
            { path: 'effects/word-morph', loadChildren: () => import('@/pages/effects/word-morph/routes') },
            { path: 'effects/word-pullup', loadChildren: () => import('@/pages/effects/word-pullup/routes') },
            { path: 'effects/word-rotation', loadChildren: () => import('@/pages/effects/word-rotation/routes') },
            // effects:end
            { path: 'jsoneditor', loadChildren: () => import('@/pages/jsoneditor/routes') },
            {
                path: 'floatlabel',
                loadChildren: () => import('@/pages/floatlabel/routes')
            },
            { path: 'fielderror', loadChildren: () => import('@/pages/fielderror/routes') },
            {
                path: 'fieldset',
                loadChildren: () => import('@/pages/fieldset/routes')
            },
            {
                path: 'fileupload',
                loadChildren: () => import('@/pages/fileupload/routes')
            },
            {
                path: 'filterservice',
                loadChildren: () => import('@/pages/filterservice/routes')
            },
            {
                path: 'focustrap',
                loadChildren: () => import('@/pages/focustrap/routes')
            },
            {
                path: 'galleria',
                loadChildren: () => import('@/pages/galleria/routes')
            },
            { path: 'image', loadChildren: () => import('@/pages/image/routes') },
            { path: 'imagecompare', loadChildren: () => import('@/pages/imagecompare/routes') },
            { path: 'imageviewer', loadChildren: () => import('@/pages/imageviewer/routes') },
            { path: 'inplace', loadChildren: () => import('@/pages/inplace/routes') },
            { path: 'fluid', loadChildren: () => import('@/pages/fluid/routes') },
            {
                path: 'metergroup',
                loadChildren: () => import('@/pages/metergroup/routes')
            },
            {
                path: 'inputmask',
                loadChildren: () => import('@/pages/inputmask/routes')
            },
            {
                path: 'inputnumber',
                loadChildren: () => import('@/pages/inputnumber/routes')
            },
            {
                path: 'inputotp',
                loadChildren: () => import('@/pages/inputotp/routes')
            },
            {
                path: 'toggleswitch',
                loadChildren: () => import('@/pages/toggleswitch/routes')
            },
            {
                path: 'inputtext',
                loadChildren: () => import('@/pages/inputtext/routes')
            },
            {
                path: 'inputgroup',
                loadChildren: () => import('@/pages/inputgroup/routes')
            },
            {
                path: 'textarea',
                loadChildren: () => import('@/pages/textarea/routes')
            },
            { path: 'knob', loadChildren: () => import('@/pages/knob/routes') },
            {
                path: 'keyfilter',
                loadChildren: () => import('@/pages/keyfilter/routes')
            },
            { path: 'listbox', loadChildren: () => import('@/pages/listbox/routes') },
            {
                path: 'megamenu',
                loadChildren: () => import('@/pages/megamenu/routes')
            },
            { path: 'menu', loadChildren: () => import('@/pages/menu/routes') },
            { path: 'menubar', loadChildren: () => import('@/pages/menubar/routes') },
            { path: 'message', loadChildren: () => import('@/pages/message/routes') },
            {
                path: 'multiselect',
                loadChildren: () => import('@/pages/multiselect/routes')
            },
            {
                path: 'orderlist',
                loadChildren: () => import('@/pages/orderlist/routes')
            },
            {
                path: 'organizationchart',
                loadChildren: () => import('@/pages/organizationchart/routes')
            },
            { path: 'popover', loadChildren: () => import('@/pages/popover/routes') },
            {
                path: 'paginator',
                loadChildren: () => import('@/pages/paginator/routes')
            },
            { path: 'panel', loadChildren: () => import('@/pages/panel/routes') },
            {
                path: 'panelmenu',
                loadChildren: () => import('@/pages/panelmenu/routes')
            },
            {
                path: 'password',
                loadChildren: () => import('@/pages/password/routes')
            },
            {
                path: 'picklist',
                loadChildren: () => import('@/pages/picklist/routes')
            },
            {
                path: 'progressbar',
                loadChildren: () => import('@/pages/progressbar/routes')
            },
            {
                path: 'progressspinner',
                loadChildren: () => import('@/pages/progressspinner/routes')
            },
            { path: 'querybuilder', loadChildren: () => import('@/pages/querybuilder/routes') },
            {
                path: 'radiobutton',
                loadChildren: () => import('@/pages/radiobutton/routes')
            },
            { path: 'rating', loadChildren: () => import('@/pages/rating/routes') },
            { path: 'ripple', loadChildren: () => import('@/pages/ripple/routes') },
            {
                path: 'scrollpanel',
                loadChildren: () => import('@/pages/scrollpanel/routes')
            },
            {
                path: 'scrolltop',
                loadChildren: () => import('@/pages/scrolltop/routes')
            },
            {
                path: 'selectbutton',
                loadChildren: () => import('@/pages/selectbutton/routes')
            },
            { path: 'drawer', loadChildren: () => import('@/pages/drawer/routes') },
            {
                path: 'skeleton',
                loadChildren: () => import('@/pages/skeleton/routes')
            },
            { path: 'slider', loadChildren: () => import('@/pages/slider/routes') },
            {
                path: 'speeddial',
                loadChildren: () => import('@/pages/speeddial/routes')
            },
            {
                path: 'splitbutton',
                loadChildren: () => import('@/pages/splitbutton/routes')
            },
            {
                path: 'splitter',
                loadChildren: () => import('@/pages/splitter/routes')
            },
            { path: 'stepper', loadChildren: () => import('@/pages/stepper/routes') },
            { path: 'steps', loadChildren: () => import('@/pages/steps/routes') },
            {
                path: 'styleclass',
                loadChildren: () => import('@/pages/styleclass/routes')
            },
            { path: 'tag', loadChildren: () => import('@/pages/tag/routes') },
            { path: 'table', loadChildren: () => import('@/pages/table/routes') },
            { path: 'tabs', loadChildren: () => import('@/pages/tabs/routes') },
            {
                path: 'tailwind',
                loadChildren: () => import('@/pages/tailwind/routes')
            },
            {
                path: 'terminal',
                loadChildren: () => import('@/pages/terminal/routes')
            },
            {
                path: 'tieredmenu',
                loadChildren: () => import('@/pages/tieredmenu/routes')
            },
            {
                path: 'taskboard',
                loadChildren: () => import('@/pages/taskboard/routes')
            },
            {
                path: 'editor',
                loadChildren: () => import('@/pages/editor/routes')
            },
            {
                path: 'scheduler',
                loadChildren: () => import('@/pages/scheduler/routes')
            },
            {
                path: 'timeline',
                loadChildren: () => import('@/pages/timeline/routes')
            },
            { path: 'toast', loadChildren: () => import('@/pages/toast/routes') },
            {
                path: 'togglebutton',
                loadChildren: () => import('@/pages/togglebutton/routes')
            },
            { path: 'toolbar', loadChildren: () => import('@/pages/toolbar/routes') },
            { path: 'tooltip', loadChildren: () => import('@/pages/tooltip/routes') },
            { path: 'tree', loadChildren: () => import('@/pages/tree/routes') },
            {
                path: 'treeselect',
                loadChildren: () => import('@/pages/treeselect/routes')
            },
            {
                path: 'treetable',
                loadChildren: () => import('@/pages/treetable/routes')
            },
            // Public URL is /virtualscroller but the page folder is pages/scroller (legacy name).
            // Kept as is to avoid breaking inbound links; do not rename the route.
            {
                path: 'virtualscroller',
                loadChildren: () => import('@/pages/scroller/routes')
            },
            { path: 'autofocus', loadChildren: () => import('@/pages/autofocus/routes') },
            { path: 'overlay', loadChildren: () => import('@/pages/overlay/routes') },
            {
                path: 'animateonscroll',
                loadChildren: () => import('@/pages/animateonscroll/routes')
            },
            {
                path: 'classnames',
                loadChildren: () => import('@/pages/classnames/routes')
            },
            {
                path: 'bind',
                loadChildren: () => import('@/pages/bind/routes')
            },
            { path: 'guides', loadChildren: () => import('@/pages/guides/routes') },
            { path: 'llms', loadChildren: () => import('@/pages/llms/routes') },
            {
                path: 'migration',
                loadChildren: () => import('@/pages/migration/routes')
            }
        ]
    },
    { path: 'notfound', loadChildren: () => import('@/pages/notfound/routes') },
    // Unknown URLs render the not-found page in place (no redirect, so no soft-404).
    // NotFoundDemo sets the SSR response status to 404 through RESPONSE_INIT.
    { path: '**', loadChildren: () => import('@/pages/notfound/routes') }
];
