import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-data-export-interchange-microsoft-project-xml-field-profile-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The optional <i>&#64;openng/optimus-ui/gantt</i> entry exports <i>importGanttMspdi</i> and <i>exportGanttMspdi</i>. Both require <i>profile: 'mspdi-project-2007-plus-1'</i>, <i>sourceZone</i>, and <i>datePolicy: 'project-local'</i>.
                Export also requires explicit <i>baselineSlots</i> mapping native baseline IDs to unique slots 0 through 10.
            </p>
            <p>
                For a project from Bryntum Gantt or DHTMLX Gantt, export Microsoft Project XML (MSPDI) using the vendor's export feature. Preview the XML against this profile and review any conversions before applying it.
                <a href="https://bryntum.com/products/gantt/docs/api/Gantt/feature/export/MspExport" target="_blank" rel="noopener" class="doc-link">Bryntum MspExport</a> ·
                <a href="https://docs.dhtmlx.com/gantt/guides/export-msproject/#export-to-ms-project" target="_blank" rel="noopener" class="doc-link">DHTMLX Microsoft Project export</a>
            </p>
            <p>
                The profile uses the <i>http://schemas.microsoft.com/project/2007</i> namespace in the published <i>mspdi_pj12.xsd</i> reference. Import accepts the older <i>http://schemas.microsoft.com/project</i> namespace with a conversion report.
                <i>SaveVersion</i> is required; versions 12, 14, 15, and 16 are recognized. Later versions require review against this field profile. Unknown versions reject. CurrencyCode is required by the published schema.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Data</th>
                            <th>Supported mapping and limits</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Project and task identities</td>
                            <td>
                                Project string UID, integer task/resource/calendar/assignment UIDs, hierarchy, sibling order, WBS, names, notes, summaries, milestones, constraints, deadlines, direction, and anchors. New document and entity identities
                                use SHA-256; target mappings take precedence. Project UID has 16 characters and project Name has 255 in the published schema. Longer native values require explicit conversion acceptance.
                            </td>
                        </tr>
                        <tr>
                            <td>Dates and task modes</td>
                            <td>
                                Project-local timestamps resolve using the supplied IANA zone and host Intl rules. Ambiguous or nonexistent local times reject. Manual, ManualStart, ManualFinish, ManualDuration, and Active are explicit later desktop
                                mappings outside the 2007 XSD. Unknown mode or inactive flags block acceptance. Completion fields use integer percentages; fractional native ratios need an explicit precision conversion.
                            </td>
                        </tr>
                        <tr>
                            <td>Dependencies</td>
                            <td>
                                FS, SS, FF, and SF. LinkLag uses signed integer tenths of a minute and a required LagFormat. Precision, percentage bases, and named/project/predecessor lag calendars have explicit conversion reports. Cross-project
                                endpoints block acceptance; no linked project is fetched.
                            </td>
                        </tr>
                        <tr>
                            <td>Calendars</td>
                            <td>
                                Base links, weekday shifts including overnight intervals, dated exceptions, weekly recurrence, yearly month/day recurrence, and effective workweeks. The published WorkWeek weekday schema contains working flags only.
                                Changed workweek shift times export as bounded weekly exceptions with a conversion report. Unsupported recurrences remain opaque provenance, without semantic support.
                            </td>
                        </tr>
                        <tr>
                            <td>Resources and assignments</td>
                            <td>
                                Work/material identities, scoped target references, capacities and availability periods, units, work modes, planned/actual/remaining work, protected actual periods, duplicate task/resource pairs, and scalar material
                                amounts. Effective Rate blocks and recorded costs stay typed preservation data; V1 does not calculate money. Native rate/cost IDs, names, and original accounting provenance have explicit losses. Material rate
                                denominators convert exactly when representable.
                            </td>
                        </tr>
                        <tr>
                            <td>Baselines</td>
                            <td>
                                Explicit numbered slots, task dates/duration/work, assignment work and contours, baseline time-phased work/cost, and recorded costs. The native name, capture revision, and historical calendar identity have no
                                equivalent in XML. Import captures the current imported calendars/settings and reports this conversion. Task baseline intervals use that task's current imported calendar; original historical calendars and time-bucket
                                conventions still require review. Top-level task/assignment baseline series also map to their numbered slot. Deleted historical owners, unmapped slots, and distinct recorded baseline series outside captures require
                                native JSON.
                            </td>
                        </tr>
                        <tr>
                            <td>Splits and series</td>
                            <td>
                                Representable Stop/Resume pairs and explicit assignment work gaps become authored splits measured in the task calendar. Planned assignment work combines actual and remaining periods. The supported published time-phased
                                types are 1, 2, 4, 5, 6, 9, 10, and the task/assignment baseline work/cost types in numbered slots 1–10. Units contours can convert to work with review. Material periods and planned/remaining cost periods require the
                                data workbook or native JSON. Other types remain opaque.
                            </td>
                        </tr>
                        <tr>
                            <td>Custom fields</td>
                            <td>
                                Explicit <i>fields: [&#123; fieldId, field &#125;]</i> maps scalar text, decimal, boolean, date, and instant fields. String whitespace is preserved. Formulas, lookups, views, macros, and embedded objects have no
                                execution or visual-fidelity support.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Every nonexact loss has a stable ID and an <i>exact</i>, <i>converted</i>, <i>opaque</i>, <i>omitted</i>, or <i>blocked</i> disposition. <i>candidate.toCommands(&#123; acceptedLossIds &#125;)</i> rejects unreviewed losses and cannot
                waive blocked losses. Opaque data is inert provenance, not semantic support. Native JSON preserves complete scenarios, versions, leveling provenance, rich custom data, and extensions. Binary MPP returns <i>format-unsupported</i>.
            </p>
            <p>
                The schema references define field order, types, and restrictions. They do not establish identical scheduling in two engines. See Microsoft's
                <a href="https://learn.microsoft.com/en-us/office-project/xml-data-interchange/xml-schema-for-the-project-element" target="_blank" rel="noopener" class="doc-link">Project schema</a>,
                <a href="https://learn.microsoft.com/en-us/office-project/xml-data-interchange/xml-schema-for-the-tasks-element" target="_blank" rel="noopener" class="doc-link">task schema</a>,
                <a href="https://learn.microsoft.com/en-us/office-project/xml-data-interchange/xml-schema-for-the-calendars-element" target="_blank" rel="noopener" class="doc-link">calendar schema</a>,
                <a href="https://learn.microsoft.com/en-us/office-project/xml-data-interchange/xml-schema-for-the-assignments-element" target="_blank" rel="noopener" class="doc-link">assignment schema</a>, and
                <a href="https://learn.microsoft.com/en-us/office-project/xml-data-interchange/type-element-multiple-parents" target="_blank" rel="noopener" class="doc-link">time-phased type enumeration</a>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesDataExportInterchangeMicrosoftProjectXmlFieldProfileDoc {}
