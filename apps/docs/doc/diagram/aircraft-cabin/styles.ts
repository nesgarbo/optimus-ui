export const cabinStyles = `
.aircraft-cabin {border-radius:inherit; color:var(--p-text-color); background:var(--p-content-background); --cabin-line:var(--p-content-border-color); --cabin-muted:var(--p-text-muted-color); --cabin-tint:color-mix(in srgb,var(--p-primary-color) 12%,var(--p-content-background)); --cabin-ink:light-dark(var(--p-primary-700),var(--p-primary-200)); }
.aircraft-cabin p-diagram-root { display:block; }
.cabin-heading,.cabin-party,.cabin-navigation,.cabin-actions,.cabin-summary { padding:14px 18px; }
.cabin-heading { display:flex; justify-content:space-between; align-items:center; gap:14px; }
.cabin-heading h3 { font-size:22px; font-weight:650; margin:0; }
.cabin-heading p { font-size:13px; color:var(--cabin-muted); margin:4px 0 0; }
.cabin-heading .p-button { flex-shrink:0; }
.cabin-party { display:flex; flex-wrap:wrap; align-items:end; gap:8px; border-block:1px solid var(--cabin-line); padding-block:10px; }
.cabin-party .p-button { text-align:left; gap:8px; }
.cabin-passenger { display:flex; align-items:center; gap:6px; }
.cabin-passenger strong { font-size:inherit; font-weight:600; }
.cabin-passenger small { font-size:12px; }
.cabin-avatar { display:grid; place-items:center; width:21px; height:21px; border-radius:50%; background:var(--cabin-tint); color:var(--cabin-ink); font-size:12px; }
.cabin-field { display:grid; gap:6px; min-width:0; }
.cabin-field label { font-size:13px; font-weight:500; }
.cabin-party .cabin-field { margin-right:6px; width:145px; }
.cabin-navigation { display:grid; align-items:end; grid-template-columns:1.4fr .65fr 1fr; gap:14px; border-bottom:1px solid var(--cabin-line); }
.cabin-field .p-select { width:100%; min-width:0; }
.cabin-field .p-select-label { overflow:hidden; text-overflow:ellipsis; }
.cabin-stage { position:relative; height:490px; background:light-dark(var(--p-surface-50),var(--p-surface-950)); overflow:hidden; }
.cabin-stage p-diagram-viewport { display:block; height:calc(100% - 68px); --p-diagram-node-background:var(--p-content-background); --p-diagram-node-border-color:var(--p-text-muted-color); }
.aircraft-cabin p-diagram-node[data-node-type="cabin-aircraft"] { --p-diagram-node-background:transparent; --p-diagram-node-border-color:transparent; }
.cabin-aircraft { width:100%; height:100%; overflow:visible; color:var(--cabin-muted); }
.cabin-aircraft .cabin-body { fill:var(--p-content-background); stroke:var(--cabin-muted); stroke-width:1.25; vector-effect:non-scaling-stroke; }
.cabin-aisle { fill:light-dark(var(--p-surface-50),var(--p-surface-950)); }
.cabin-aircraft text { fill:var(--cabin-muted); font-family:inherit; font-size:14px; }
.cabin-aircraft .cabin-section-name { fill:var(--p-text-color); font-weight:600; font-size:18px; }
.cabin-aircraft .cabin-service { fill:light-dark(var(--p-surface-100),var(--p-surface-900)); stroke:var(--cabin-line); }
.cabin-windows { fill:var(--cabin-tint); stroke:var(--cabin-muted); stroke-width:1; }
.cabin-exit { fill:var(--cabin-tint); stroke:var(--cabin-ink); stroke-width:1.5; }
.aircraft-cabin .p-diagram-handle { display:none; }
.cabin-seat.p-button { width:50px; height:44px; min-width:0; padding:0; border:0; border-radius:6px; background:transparent; color:var(--p-text-color); box-shadow:none; display:grid; place-items:center; font-size:13px; line-height:1.1; }
.cabin-seat.p-button:hover { background:var(--cabin-tint); }
.cabin-seat .cabin-seat-label { display:grid; place-items:center; width:34px; margin-right:8px; font-variant-numeric:tabular-nums; }
.cabin-seat small { font-size:9px; }
.cabin-seat-assigned .cabin-seat-label { border-radius:4px; background:var(--p-primary-color); color:var(--p-primary-contrast-color); padding:3px 0; }
.cabin-seat-unavailable { color:var(--cabin-muted)!important; }
.cabin-seat-unavailable .cabin-seat-label { text-decoration:line-through; text-decoration-thickness:1.5px; }
.cabin-seat-filtered { opacity:.35; }
.cabin-tools { position:absolute; bottom:14px; left:14px; display:flex; gap:2px; align-items:center; border:1px solid var(--cabin-line); border-radius:12px; background:var(--p-content-background); padding:4px; }
.cabin-tools span { font-size:12px; padding:0 6px; color:var(--cabin-muted); font-variant-numeric:tabular-nums; }
.cabin-view-label { display:block; font-size:13px; color:var(--cabin-muted); padding:8px 18px; background:light-dark(var(--p-surface-50),var(--p-surface-950)); }
.cabin-legend { display:flex; flex-wrap:wrap; gap:14px; font-size:12px; color:var(--cabin-muted); padding:10px 18px; border-top:1px solid var(--cabin-line); }
.cabin-legend span { display:flex; align-items:center; gap:6px; }
.cabin-legend i { width:13px; height:13px; border:1px solid var(--cabin-muted); border-radius:3px; }
.cabin-legend .cabin-assigned-key { background:var(--p-primary-color); border-color:var(--p-primary-color); }
.cabin-legend .cabin-unavailable-key { background:var(--cabin-line); }
.cabin-actions { display:flex; flex-wrap:wrap; align-items:end; gap:10px; border-top:1px solid var(--cabin-line); }
.cabin-actions .cabin-field { flex:1 1 180px; }
.cabin-group { padding:0 18px 12px; display:flex; flex-wrap:wrap; align-items:center; gap:10px; font-size:13px; }
.cabin-summary { border-top:1px solid var(--cabin-line); display:flex; flex-wrap:wrap; justify-content:space-between; gap:12px; font-size:13px; }
.cabin-summary p { margin:0; }
.cabin-total { text-align:right; white-space:nowrap; }
.cabin-total strong { font-size:16px; font-weight:650; font-variant-numeric:tabular-nums; }
.cabin-total small { display:block; color:var(--cabin-muted); margin-top:3px; }
.cabin-feedback { flex:1 1 260px; line-height:1.5; }
.cabin-feedback-error { color:light-dark(var(--p-red-700),var(--p-red-400)); }
.aircraft-cabin button:focus-visible { outline:2px solid var(--p-primary-color); outline-offset:3px; }
@media(max-width:600px) {
 .cabin-heading,.cabin-party,.cabin-navigation,.cabin-actions,.cabin-summary { padding-inline:12px; }
 .cabin-heading { align-items:start; }
 .cabin-heading h3 { font-size:14px; }
 .cabin-heading p { max-width:25ch; }
 .cabin-navigation { grid-template-columns:1fr 1fr; gap:12px; }
 .cabin-navigation .cabin-field:first-child { grid-column:1/-1; }
 .cabin-party { gap:6px; }
 .cabin-party .cabin-field { width:100%; }
 .cabin-party .p-button { flex:1 1 200px; }
 .cabin-stage { height:490px; }
 .cabin-tools { left:10px; bottom:10px; }
 .cabin-actions .cabin-field { flex-basis:100%; }
 .cabin-group { padding-inline:12px; }
 .cabin-total { text-align:left; }
}

    .cabin-booking-dialog { --cabin-booking-tint: color-mix(in srgb, var(--p-primary-color) 12%, transparent); --cabin-booking-ink: light-dark(var(--p-primary-700), var(--p-primary-200)); }
    .cabin-booking-dialog .cabin-booking-intro { margin: 0 0 1.5rem; color: var(--p-text-muted-color); font-size: 0.875rem; line-height: 1.5; }
    .cabin-booking-seats { display: grid; gap: 1rem; }
    .cabin-booking-seat { display: grid; grid-template-columns: 4rem minmax(0, 1fr) auto; align-items: center; gap: 1rem; }
    .cabin-booking-seat-id { display: grid; justify-items: center; gap: 0.125rem; padding: 0.625rem 0.25rem; border-radius: var(--p-content-border-radius); background: var(--cabin-booking-tint); color: var(--cabin-booking-ink); }
    .cabin-booking-seat-id span { font-size: 0.75rem; }
    .cabin-booking-seat-id strong { font-size: 1.5rem; line-height: 1.2; font-variant-numeric: tabular-nums; }
    .cabin-booking-person { display: grid; gap: 0.25rem; min-width: 0; font-size: 0.9375rem; }
    .cabin-booking-person span, .cabin-booking-person small { font-size: 0.8125rem; color: var(--p-text-muted-color); line-height: 1.4; }
    .cabin-booking-fee { font-size: 0.9375rem; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .cabin-booking-totals { margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid var(--p-content-border-color); display: grid; gap: 0.625rem; }
    .cabin-booking-totals p { display: flex; justify-content: space-between; gap: 1rem; margin: 0; font-size: 0.8125rem; color: var(--p-text-muted-color); font-variant-numeric: tabular-nums; }
    .cabin-booking-totals .cabin-booking-total { color: var(--p-text-color); font-size: 0.9375rem; }
    .cabin-booking-total strong:last-child { white-space: nowrap; }
    .cabin-booking-dialog .cabin-booking-note { margin: 1.25rem 0 0; font-size: 0.75rem; line-height: 1.5; color: var(--p-text-muted-color); }
    .cabin-booking-error { color: light-dark(var(--p-red-700), var(--p-red-300)); font-size: 0.875rem; line-height: 1.5; }
    .cabin-booking-dialog .p-dialog-footer { flex-wrap: wrap; }
    @media (max-width: 480px) {
        .cabin-booking-seat { grid-template-columns: 3.5rem minmax(0, 1fr); gap: 0.75rem; }
        .cabin-booking-seat-id { grid-row: span 2; }
        .cabin-booking-fee { grid-column: 2; }
        .cabin-booking-dialog .p-dialog-footer > button { flex: 1 1 auto; white-space: normal; }
    }

.aircraft-cabin .p-button:not(p-diagram-node *) {
    min-block-size: calc(1.5 * var(--p-button-font-size, 1rem) + 2 * var(--p-button-padding-y, 0.5rem) + 2px);
}
`;
