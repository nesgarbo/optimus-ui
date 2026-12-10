import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesEducationStudentRecordsDemo } from '../../demos/examples-education-student-records-demo';

@Component({
    selector: 'dg-examples-student-records-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesEducationStudentRecordsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-student-records-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="student-records-try-it">Try it</h3>
            <ol>
                <li>Open a student with the arrow beside the name to see the courses of this term.</li>
                <li>Double click a grade and pick a value; the grade point average and the standing follow.</li>
                <li>Press Undo, or Ctrl or Cmd with Z, to take it back.</li>
                <li>Export to Excel.</li>
            </ol>
            <h3 id="student-records-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">Grouping</a> for the cohorts.</li>
                <li><a [routerLink]="'/datagrid/row-detail'" fragment="overview" class="doc-link">Row detail</a> for the courses.</li>
                <li><a [routerLink]="'/datagrid/editing'" fragment="cell" class="doc-link">Editing</a> with a <a [routerLink]="'/datagrid/sorting'" fragment="comparator" class="doc-link">custom comparator</a> for the grades.</li>
                <li><a [routerLink]="'/datagrid/more'" fragment="charts" class="doc-link">Charts</a> for the attendance bars.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesStudentRecordsDoc {
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { columnResizePlugin, type DataGridCellEditEvent, DataGridGroupLabelUI, type DataGridKey, DataGridParts, DataGridRoot, DataGridSortIconsUI, DataGridUIModule, detailPlugin, editingPlugin, exportPlugin, flashPlugin, groupPlugin, historyPlugin, liveDataPlugin } from '@openng/optimus-ui/datagrid';
import { ChartAccessibility, ChartBar, ChartSvg, ChartYAxis } from '@openng/optimus-ui/charts';
import { byIndex, byValue, SeriesLabelPipe, SeriesPipe } from '../data/series';
import { Avatar } from '@openng/optimus-ui/avatar';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { Tag } from '@openng/optimus-ui/tag';
import { personName, pick } from '../data/people';
import { seededRandom } from '../data/random';

type Standing = "Dean's list" | 'Good standing' | 'At risk' | 'Probation';
type Slot = 'writing' | 'quant' | 'science' | 'major';

interface Course {
    slot: Slot;
    code: string;
    title: string;
    credits: number;
    instructor: string;
}

interface Student {
    id: number;
    studentId: string;
    name: string;
    initials: string;
    program: string;
    year: string;
    advisor: string;
    credits: number;
    priorGpa: number;
    gpa: number;
    writing: string;
    quant: string;
    science: string;
    major: string;
    attendance: Float32Array;
    recent: number;
    hold: string;
    standing: Standing;
    courses: readonly Course[];
}

const STUDENTS = 6_000;
const WEEKS = 14;
const SLOTS: readonly Slot[] = ['writing', 'quant', 'science', 'major'];
const SCALE: Record<string, number | null> = { A: 4, 'A-': 3.7, 'B+': 3.3, B: 3, 'B-': 2.7, 'C+': 2.3, C: 2, 'C-': 1.7, 'D+': 1.3, D: 1, F: 0, I: null, W: null };
const GRADES = Object.keys(SCALE);
const PROGRAMS: Record<string, { code: string; major: readonly [string, string][] }> = {
    'Computer Science': {
        code: 'CS',
        major: [
            ['CS 210', 'Data Structures'],
            ['CS 330', 'Operating Systems'],
            ['CS 120', 'Programming I']
        ]
    },
    Nursing: {
        code: 'NUR',
        major: [
            ['NUR 201', 'Health Assessment'],
            ['NUR 310', 'Adult Care'],
            ['NUR 105', 'Foundations of Care']
        ]
    },
    'Mechanical Engineering': {
        code: 'ME',
        major: [
            ['ME 220', 'Thermodynamics'],
            ['ME 310', 'Fluid Mechanics'],
            ['ME 140', 'Statics']
        ]
    },
    Economics: {
        code: 'ECO',
        major: [
            ['ECO 201', 'Microeconomics'],
            ['ECO 320', 'Econometrics'],
            ['ECO 110', 'Principles']
        ]
    },
    Biology: {
        code: 'BIO',
        major: [
            ['BIO 240', 'Genetics'],
            ['BIO 330', 'Ecology'],
            ['BIO 150', 'Organisms']
        ]
    },
    History: {
        code: 'HIS',
        major: [
            ['HIS 210', 'Modern Europe'],
            ['HIS 305', 'Oral History'],
            ['HIS 101', 'World History']
        ]
    },
    Music: {
        code: 'MUS',
        major: [
            ['MUS 220', 'Harmony II'],
            ['MUS 310', 'Orchestration'],
            ['MUS 115', 'Ear Training']
        ]
    },
    Psychology: {
        code: 'PSY',
        major: [
            ['PSY 230', 'Cognition'],
            ['PSY 340', 'Research Methods'],
            ['PSY 101', 'Introduction']
        ]
    }
};
const CORE: Record<Exclude<Slot, 'major'>, readonly [string, string][]> = {
    writing: [
        ['WRT 101', 'Academic Writing'],
        ['WRT 210', 'Research Writing']
    ],
    quant: [
        ['MTH 140', 'Statistics'],
        ['MTH 151', 'Calculus I'],
        ['MTH 220', 'Linear Algebra']
    ],
    science: [
        ['BIO 110', 'Cell Biology'],
        ['CHM 120', 'General Chemistry'],
        ['PHY 130', 'Physics I']
    ]
};
const HOLDS = ['None', 'None', 'None', 'None', 'None', 'None', 'None', 'Financial', 'Advising', 'Immunization', 'Library'];

function gpaOf(row: Pick<Student, 'credits' | 'priorGpa' | Slot>, courses: readonly Course[]): number {
    let points = row.priorGpa * row.credits;
    let credits = row.credits;

    for (const course of courses) {
        const value = SCALE[row[course.slot]];

        if (value == null) continue;

        points += value * course.credits;
        credits += course.credits;
    }

    return credits === 0 ? 0 : Math.round((points / credits) * 100) / 100;
}

function standingOf(gpa: number, recent: number): Standing {
    if (gpa < 2) return 'Probation';

    if (gpa < 2.5 || recent < 75) return 'At risk';

    return gpa >= 3.6 ? "Dean's list" : 'Good standing';
}

function createStudents(count: number): Student[] {
    const random = seededRandom(29);
    const programs = Object.keys(PROGRAMS);
    const advisors = Array.from({ length: 24 }, () => personName(random));
    const instructors = Array.from({ length: 60 }, () => personName(random));
    const rows = new Array<Student>(count);

    for (let i = 0; i < count; i++) {
        const name = personName(random);
        const program = pick(random, programs);
        const year = 1 + Math.floor(random() * 4);
        const ability = random();
        const priorGpa = year === 1 ? 0 : Math.round(Math.min(4, Math.max(1.2, 1.6 + ability * 2.6 + (random() - 0.5) * 0.6)) * 100) / 100;
        const attendance = new Float32Array(WEEKS);
        let level = 70 + ability * 30;
        const slipping = random() < 0.1;

        for (let k = 0; k < WEEKS; k++) {
            level = Math.max(20, Math.min(100, level + (random() - 0.5) * 8 - (slipping && k > 7 ? 5 : 0)));
            attendance[k] = Math.round(level);
        }

        const recent = Math.round((attendance[WEEKS - 1] + attendance[WEEKS - 2] + attendance[WEEKS - 3] + attendance[WEEKS - 4]) / 4);
        const gradeFor = () => (random() < 0.03 ? pick(random, ['I', 'W']) : GRADES[Math.max(0, Math.min(10, Math.round((1 - ability) * 7 + (random() - 0.5) * 4 + (slipping ? 2 : 0))))]);
        const majors = PROGRAMS[program].major;
        const courses: Course[] = SLOTS.map((slot) => {
            const [code, title] = slot === 'major' ? majors[Math.min(majors.length - 1, year - 1)] : pick(random, CORE[slot]);

            return { slot, code, title, credits: slot === 'major' ? 4 : 3, instructor: pick(random, instructors) };
        });
        const grades = { writing: gradeFor(), quant: gradeFor(), science: gradeFor(), major: gradeFor() };
        const credits = (year - 1) * 30 + Math.floor(random() * 6);
        const gpa = gpaOf({ credits, priorGpa, ...grades }, courses);

        rows[i] = {
            id: i + 1,
            studentId: \`S26-\${String(i + 1).padStart(5, '0')}\`,
            name,
            initials: name
                .split(' ')
                .map((part) => part[0])
                .join(''),
            program,
            year: \`Year \${year}\`,
            advisor: pick(random, advisors),
            credits,
            priorGpa,
            gpa,
            ...grades,
            attendance,
            recent,
            hold: pick(random, HOLDS),
            standing: standingOf(gpa, recent),
            courses
        };
    }

    return rows;
}

@Component({
    selector: 'data-grid-student-records-demo',
    imports: [ChartAccessibility, ChartBar, ChartSvg, ChartYAxis, SeriesLabelPipe, SeriesPipe, DataGridGroupLabelUI, DataGridParts, DataGridUIModule, FormsModule, Avatar, ButtonDirective, Select, Tag, DataGridSortIconsUI],
    standalone: true,
    template: \`
        <p-data-grid-root
            #grid="pDataGrid"
            [data]="rows"
            dataKey="id"
            [plugins]="plugins"
            ariaLabel="Student records"
            [groupRowsBy]="grouping()"
            [stickyGroupRows]="true"
            [(expandedRows)]="open"
            [detailHeight]="188"
            editMode="cell"
            [validate]="validate"
            [rowClassName]="rowClass"
            [resizableColumns]="true"
            selectionMode="multiple"
            selectionUnit="range"
            density="compact"
            (cellEdit)="onCellEdit($event)"
        >
            <p-data-grid-toolbar-ui fileName="student-records">
                <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!grid.canUndo()" (click)="grid.undo()"><i class="pi pi-undo" aria-hidden="true"></i> Undo</button>
                <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="!grid.canRedo()" (click)="grid.redo()"><i class="pi pi-refresh" aria-hidden="true"></i> Redo</button>
                <span class="switch">
                    <span id="student-records-group-by">Group by</span>
                    <p-select [options]="groupings" optionLabel="label" optionValue="value" [ngModel]="grouping().join(',')" (ngModelChange)="setGrouping($event)" ariaLabelledBy="student-records-group-by" appendTo="body" />
                </span>
                <span class="rate" role="status">
                    <b>{{ atRisk() }}</b> at risk or on probation, <b>{{ held() }}</b> with a hold, <b>{{ edited() }}</b> grades changed</span
                >
            </p-data-grid-toolbar-ui>
            <div class="desk">
                <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 560px)'">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-column-group-cell [colSpan]="1">Student</p-data-grid-column-group-cell>
                                <p-data-grid-column-group-cell [colSpan]="4">Record</p-data-grid-column-group-cell>
                                <p-data-grid-column-group-cell [colSpan]="2">Attendance</p-data-grid-column-group-cell>
                                <p-data-grid-column-group-cell [colSpan]="4">This term's grades</p-data-grid-column-group-cell>
                                <p-data-grid-column-group-cell [colSpan]="4">Enrolment</p-data-grid-column-group-cell>
                            </p-data-grid-thead-row>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="name" [width]="230" frozen="start">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="gpa" dataType="number" [width]="114" aggregate="avg" [valueFormatter]="points" align="end">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>GPA</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="standing" [width]="140">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Standing</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="hold" [width]="130">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Hold</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="credits" dataType="number" [width]="132" aggregate="avg" [valueFormatter]="whole" align="end">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Credits</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="attendance" [width]="130" [sortable]="false" [exportable]="false"><p-data-grid-thead-title>14 weeks</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="recent" dataType="number" [width]="146" aggregate="avg" [valueFormatter]="percent" align="end">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Last 4 wk</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                @for (slot of slots; track slot.field) {
                                    <p-data-grid-thead-cell [field]="slot.field" [width]="128" [editable]="true" [comparator]="byGrade">
                                        <p-data-grid-sort>
                                            <p-data-grid-thead-title>{{ slot.title }}</p-data-grid-thead-title>
                                            <p-data-grid-sort-icons-ui />
                                            <p-data-grid-sort-priority />
                                        </p-data-grid-sort>
                                        <p-data-grid-column-menu-ui />
                                    </p-data-grid-thead-cell>
                                }
                                <p-data-grid-thead-cell field="studentId" [width]="110">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Student ID</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="program" [width]="190">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Program</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="year" [width]="90">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Year</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="advisor" [width]="160">
                                    <p-data-grid-sort>
                                        <p-data-grid-thead-title>Advisor</p-data-grid-thead-title>
                                        <p-data-grid-sort-icons-ui />
                                        <p-data-grid-sort-priority />
                                    </p-data-grid-sort>
                                    <p-data-grid-column-menu-ui />
                                </p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef="let row of rows">
                                @for (field of grid.renderedColumns(); track $index) {
                                    @switch (field) {
                                        @case ('name') {
                                            <p-data-grid-cell [field]="field">
                                                <span class="student">
                                                    <p-data-grid-row-toggle target="detail"><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle><p-avatar [label]="row.initials" shape="circle" aria-hidden="true" /><span class="text">{{
                                                        row.name
                                                    }}</span>
                                                </span>
                                            </p-data-grid-cell>
                                        }
                                        @case ('standing') {
                                            <p-data-grid-cell [field]="field"><p-tag [value]="row.standing" [severity]="severity[row.standing]" /></p-data-grid-cell>
                                        }
                                        @case ('hold') {
                                            <p-data-grid-cell [field]="field">
                                                @if (row.hold !== 'None') {
                                                    <span class="hold">{{ row.hold }}</span>
                                                } @else {
                                                    <span class="muted">None</span>
                                                }
                                            </p-data-grid-cell>
                                        }
                                        @case ('attendance') {
                                            <p-data-grid-cell [field]="field">
                                                <p-chart-svg class="spark" role="img" [attr.aria-label]="row.attendance | seriesLabel: 'Attendance by week' : percent" [height]="28" [animation]="false">
                                                    <p-chart-accessibility [enabled]="false" />
                                                    <p-chart-y-axis [visible]="false" [min]="0" [max]="100" />
                                                    <p-chart-bar [data]="row.attendance | series" [categoryXField]="byIndex" [valueYField]="byValue" [color]="attendanceColor" [categoryGap]="0.25" />
                                                </p-chart-svg>
                                            </p-data-grid-cell>
                                        }
                                        @case ('writing') {
                                            <p-data-grid-cell [field]="field">
                                                <p-data-grid-cell-editor field="writing">
                                                    <p-data-grid-cell-editor-display #writingView="pDataGridCellEditorDisplay">
                                                        <span class="grade" [attr.data-mark]="markOf(writingView.value())">{{ writingView.value() }}</span>
                                                    </p-data-grid-cell-editor-display>
                                                    <p-data-grid-cell-editor-content #writingEdit="pDataGridCellEditorContent">
                                                        <p-select
                                                            class="editor"
                                                            [options]="grades"
                                                            [ngModel]="writingEdit.value()"
                                                            (ngModelChange)="writingEdit.set($event)"
                                                            (onChange)="writingEdit.commit()"
                                                            appendTo="body"
                                                            size="small"
                                                            fluid
                                                            ariaLabel="Writing grade"
                                                        />
                                                    </p-data-grid-cell-editor-content>
                                                </p-data-grid-cell-editor>
                                            </p-data-grid-cell>
                                        }
                                        @case ('quant') {
                                            <p-data-grid-cell [field]="field">
                                                <p-data-grid-cell-editor field="quant">
                                                    <p-data-grid-cell-editor-display #quantView="pDataGridCellEditorDisplay">
                                                        <span class="grade" [attr.data-mark]="markOf(quantView.value())">{{ quantView.value() }}</span>
                                                    </p-data-grid-cell-editor-display>
                                                    <p-data-grid-cell-editor-content #quantEdit="pDataGridCellEditorContent">
                                                        <p-select
                                                            class="editor"
                                                            [options]="grades"
                                                            [ngModel]="quantEdit.value()"
                                                            (ngModelChange)="quantEdit.set($event)"
                                                            (onChange)="quantEdit.commit()"
                                                            appendTo="body"
                                                            size="small"
                                                            fluid
                                                            ariaLabel="Quantitative grade"
                                                        />
                                                    </p-data-grid-cell-editor-content>
                                                </p-data-grid-cell-editor>
                                            </p-data-grid-cell>
                                        }
                                        @case ('science') {
                                            <p-data-grid-cell [field]="field">
                                                <p-data-grid-cell-editor field="science">
                                                    <p-data-grid-cell-editor-display #scienceView="pDataGridCellEditorDisplay">
                                                        <span class="grade" [attr.data-mark]="markOf(scienceView.value())">{{ scienceView.value() }}</span>
                                                    </p-data-grid-cell-editor-display>
                                                    <p-data-grid-cell-editor-content #scienceEdit="pDataGridCellEditorContent">
                                                        <p-select
                                                            class="editor"
                                                            [options]="grades"
                                                            [ngModel]="scienceEdit.value()"
                                                            (ngModelChange)="scienceEdit.set($event)"
                                                            (onChange)="scienceEdit.commit()"
                                                            appendTo="body"
                                                            size="small"
                                                            fluid
                                                            ariaLabel="Science grade"
                                                        />
                                                    </p-data-grid-cell-editor-content>
                                                </p-data-grid-cell-editor>
                                            </p-data-grid-cell>
                                        }
                                        @case ('major') {
                                            <p-data-grid-cell [field]="field">
                                                <p-data-grid-cell-editor field="major">
                                                    <p-data-grid-cell-editor-display #majorView="pDataGridCellEditorDisplay">
                                                        <span class="grade" [attr.data-mark]="markOf(majorView.value())">{{ majorView.value() }}</span>
                                                    </p-data-grid-cell-editor-display>
                                                    <p-data-grid-cell-editor-content #majorEdit="pDataGridCellEditorContent">
                                                        <p-select
                                                            class="editor"
                                                            [options]="grades"
                                                            [ngModel]="majorEdit.value()"
                                                            (ngModelChange)="majorEdit.set($event)"
                                                            (onChange)="majorEdit.commit()"
                                                            appendTo="body"
                                                            size="small"
                                                            fluid
                                                            ariaLabel="Major course grade"
                                                        />
                                                    </p-data-grid-cell-editor-content>
                                                </p-data-grid-cell-editor>
                                            </p-data-grid-cell>
                                        }
                                        @default {
                                            <p-data-grid-cell [field]="field" />
                                        }
                                    }
                                }
                            </p-data-grid-row>
                            <ng-template pDataGridDetailRowDef let-item>
                                <div class="detail">
                                    <table class="courses" [attr.aria-label]="'Courses of ' + item.name + ' this term'">
                                        <thead>
                                            <tr>
                                                <th scope="col">Course</th>
                                                <th scope="col">Title</th>
                                                <th scope="col" class="num">Credits</th>
                                                <th scope="col">Instructor</th>
                                                <th scope="col">Grade</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            @for (course of item.courses; track course.code) {
                                                <tr>
                                                    <td>
                                                        <code>{{ course.code }}</code>
                                                    </td>
                                                    <td>{{ course.title }}</td>
                                                    <td class="num">{{ course.credits }}</td>
                                                    <td>{{ course.instructor }}</td>
                                                    <td>
                                                        <b>{{ item[course.slot] }}</b>
                                                    </td>
                                                </tr>
                                            }
                                        </tbody>
                                    </table>
                                    <dl class="facts">
                                        <div>
                                            <dt>Advisor</dt>
                                            <dd>{{ item.advisor }}</dd>
                                        </div>
                                        <div>
                                            <dt>GPA before this term</dt>
                                            <dd>{{ item.year === 'Year 1' ? 'First term' : points(item.priorGpa) }}</dd>
                                        </div>
                                        <div>
                                            <dt>Hold</dt>
                                            <dd>{{ item.hold }}</dd>
                                        </div>
                                    </dl>
                                </div>
                            </ng-template>
                            <ng-template pDataGridGroupRowDef>
                                <p-data-grid-group-row><p-data-grid-group-label-ui /></p-data-grid-group-row>
                            </ng-template>
                        </p-data-grid-tbody>
                        <p-data-grid-empty-tbody>
                            <ng-template pDataGridEmptyDef let-filtered="filtered">{{ filtered ? 'No students match the search and filters' : 'No students yet' }}</ng-template>
                        </p-data-grid-empty-tbody>
                        <p-data-grid-footer-row>All students</p-data-grid-footer-row>
                    </p-data-grid-table>
                </p-data-grid-table-container>
                <aside class="side" aria-label="Program, standing and hold filters">
                    <section>
                        <h3>Program</h3>
                        <p-data-grid-set-filter-ui field="program" display="row" [scrollHeight]="160" />
                    </section>
                    <section>
                        <h3>Standing</h3>
                        <p-data-grid-set-filter-ui field="standing" display="row" [scrollHeight]="140" />
                    </section>
                    <section>
                        <h3>Hold</h3>
                        <p-data-grid-set-filter-ui field="hold" display="row" [scrollHeight]="140" />
                    </section>
                </aside>
            </div>
            <p-data-grid-status-bar-ui />
        </p-data-grid-root>
    \`,
    styles: \`
        .spark {
            display: flex;
            align-items: center;
            --week-ok: light-dark(#0f766e, #5eead4);
            --week-low: light-dark(#d97706, #fbbf24);
        }
        :host {
            font-variant-numeric: tabular-nums;
            display: block;
            container-type: inline-size;
        }
        .desk {
            display: grid;
            grid-template-columns: minmax(0, 1fr) 220px;
            gap: 1rem;
            align-items: start;
        }
        @container (max-width: 1100px) {
            .desk {
                grid-template-columns: minmax(0, 1fr);
            }
            .side {
                grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
                gap: 1rem;
            }
        }
        .side {
            display: grid;
            margin: 0.75rem;
            gap: 0.5rem;
            padding: 0.75rem;
            border: 1px solid var(--p-data-grid-border-color);
            border-radius: var(--p-data-grid-border-radius, 6px);
        }
        .side section {
            display: grid;
            gap: 0.5rem;
            align-content: start;
        }
        .side h3 {
            margin: 0;
            font-size: 0.8125rem;
            color: var(--p-data-grid-muted-text-color);
        }
        .switch {
            display: inline-flex;
            align-items: center;
            gap: 0.4rem;
        }
        .rate {
            flex: 1 1 12rem;
            min-inline-size: 0;
            color: var(--p-data-grid-muted-text-color);
            text-align: end;
        }
        .rate b {
            font-weight: 600;
            color: var(--p-data-grid-text-color);
        }
        .editor,
        p-avatar {
            line-height: normal;
        }
        p-tag {
            vertical-align: middle;
        }
        .student {
            display: inline-flex;
            align-items: center;
            gap: 0.375rem;
            max-width: 100%;
            vertical-align: middle;
            font-weight: 500;
        }
        .student p-avatar {
            --p-avatar-width: 1.5rem;
            --p-avatar-height: 1.5rem;
            flex: none;
            font-size: 0.625rem;
        }
        .student .text {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .muted {
            color: var(--p-data-grid-muted-text-color);
        }
        .grade {
            font-weight: 500;
        }
        .grade[data-mark='high'] {
            color: light-dark(#166534, #86efac);
        }
        .grade[data-mark='low'] {
            font-weight: 700;
            color: light-dark(#b91c1c, #fca5a5);
        }
        .grade[data-mark='none'] {
            color: var(--p-data-grid-muted-text-color);
        }
        .hold {
            display: inline-flex;
            align-items: center;
            height: 1.375rem;
            padding: 0 0.5rem;
            vertical-align: middle;
            line-height: 1;
            border-radius: 4px;
            font-size: 0.75rem;
            font-weight: 600;
            background: light-dark(#fef3c7, #713f12);
            color: light-dark(#92400e, #fde68a);
        }
        .detail {
            display: flex;
            flex-wrap: wrap;
            gap: 0.75rem 2rem;
            padding: 0.625rem 1rem;
            line-height: 1.4;
        }
        .courses {
            border-collapse: collapse;
            font-size: 0.8125rem;
        }
        .courses th {
            text-align: start;
            font-weight: 600;
            color: var(--p-data-grid-muted-text-color);
        }
        .courses th,
        .courses td {
            padding: 0.2rem 0.75rem 0.2rem 0;
            white-space: nowrap;
        }
        .courses .num {
            text-align: end;
        }
        .facts {
            display: grid;
            gap: 0.375rem;
            margin: 0;
            font-size: 0.8125rem;
        }
        .facts dt {
            font-size: 0.75rem;
            color: var(--p-data-grid-muted-text-color);
        }
        .facts dd {
            margin: 0;
            font-weight: 500;
        }
        :host ::ng-deep .at-risk [data-part='cell'][data-field='name'] {
            box-shadow: inset 3px 0 0 light-dark(#d97706, #fbbf24);
        }
        :host ::ng-deep .probation [data-part='cell'][data-field='name'] {
            box-shadow: inset 3px 0 0 light-dark(#dc2626, #f87171);
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class StudentRecordsDemo {
    readonly plugins = [columnResizePlugin(), editingPlugin(), groupPlugin({ defaultExpandedDepth: -1 }), detailPlugin(), liveDataPlugin(), flashPlugin(), historyPlugin(), exportPlugin()];
    readonly byIndex = byIndex;
    readonly byValue = byValue;

    private readonly grid = viewChild.required<DataGridRoot>('grid');
    private readonly current = new Map<number, Student>();

    readonly rows: Student[] = createStudents(STUDENTS);
    readonly grades = GRADES;
    readonly slots: ReadonlyArray<{ field: Slot; title: string }> = [
        { field: 'writing', title: 'Writing' },
        { field: 'quant', title: 'Quantitative' },
        { field: 'science', title: 'Science' },
        { field: 'major', title: 'Major' }
    ];
    readonly open = signal<readonly DataGridKey[]>([]);
    readonly grouping = signal<readonly string[]>(['program', 'year']);
    readonly groupings = [
        { label: 'Program, year', value: 'program,year' },
        { label: 'Program', value: 'program' },
        { label: 'Advisor', value: 'advisor' },
        { label: 'Standing', value: 'standing' },
        { label: 'Nothing', value: '' }
    ];
    readonly atRisk = signal(0);
    readonly held = signal(0);
    readonly edited = signal(0);
    readonly severity: Record<Standing, 'success' | 'info' | 'warn' | 'danger'> = { "Dean's list": 'info', 'Good standing': 'success', 'At risk': 'warn', Probation: 'danger' };
    readonly whole = (value: unknown) => (value == null ? '' : Math.round(Number(value)).toString());
    readonly points = (value: unknown) => (value == null ? '' : Number(value).toFixed(2));
    readonly percent = (value: unknown) => (value == null ? '' : \`\${Math.round(Number(value))}%\`);
    readonly attendanceColor = ({ datum }: { datum: number }) => (datum < 75 ? 'var(--week-low)' : 'var(--week-ok)');
    readonly markOf = (value: unknown) => (value === 'F' || value === 'D' || value === 'D+' ? 'low' : value === 'I' || value === 'W' ? 'none' : value === 'A' || value === 'A-' ? 'high' : null);
    readonly byGrade = (a: unknown, b: unknown) => GRADES.indexOf(String(a)) - GRADES.indexOf(String(b));
    readonly rowClass = (data: unknown) => {
        const standing = (data as Student).standing;

        return standing === 'Probation' ? 'probation' : standing === 'At risk' ? 'at-risk' : undefined;
    };
    readonly validate = (value: unknown, _row: unknown, field: string): string | null => ((SLOTS as readonly string[]).includes(field) && !GRADES.includes(String(value)) ? \`A grade is one of \${GRADES.join(', ')}\` : null);

    constructor() {
        for (const row of this.rows) this.current.set(row.id, row);

        this.count();
    }

    setGrouping(value: string): void {
        this.grouping.set(value ? value.split(',') : []);
    }

    onCellEdit(event: DataGridCellEditEvent): void {
        const update: Student[] = [];

        for (const change of event.changes) {
            const row = this.current.get(change.key as number);

            if (!row) continue;

            const changed = { ...row, [change.field]: String(change.value) };
            const gpa = gpaOf(changed, row.courses);
            const next = { ...changed, gpa, standing: standingOf(gpa, row.recent) };

            this.current.set(next.id, next);
            update.push(next);
        }

        this.grid().applyTransaction({ update });
        this.edited.update((count) => count + (event.origin === 'undo' ? -update.length : update.length));
        this.count();
    }

    private count(): void {
        let atRisk = 0;
        let held = 0;

        for (const row of this.current.values()) {
            if (row.standing === 'At risk' || row.standing === 'Probation') atRisk++;

            if (row.hold !== 'None') held++;
        }

        this.atRisk.set(atRisk);
        this.held.set(held);
    }
}`
    };
}
