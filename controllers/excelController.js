const ExcelJS = require('exceljs');
const { query, get } = require('../database');
const path = require('path');
const fs = require('fs');

const SCHOOL_NAME = 'QUEEN OF APOSTLES BOARDING SCHOOL';
const SCHOOL_ADDRESS = 'P.O. Box 5, Elmina';
const LOGO_PATH = path.join(__dirname, '../public/logo.png');

const NAVY  = '0A1628';
const GOLD  = 'C9982A';
const LIGHT = 'EBF0FA';
const WHITE = 'FFFFFF';
const GREEN = '166534';
const RED   = 'DC2626';
const BLUE  = '1E3A5F';

function headerStyle(bg = NAVY, fg = WHITE, sz = 11) {
  return {
    font: { bold: true, color: { argb: 'FF' + fg }, size: sz, name: 'Calibri' },
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + bg } },
    alignment: { vertical: 'middle', horizontal: 'center', wrapText: true },
    border: {
      top:    { style: 'thin', color: { argb: 'FF' + NAVY } },
      bottom: { style: 'thin', color: { argb: 'FF' + NAVY } },
      left:   { style: 'thin', color: { argb: 'FF' + NAVY } },
      right:  { style: 'thin', color: { argb: 'FF' + NAVY } },
    },
  };
}

function cellStyle(bg = WHITE, bold = false, align = 'center') {
  return {
    font: { bold, color: { argb: 'FF374151' }, size: 10, name: 'Calibri' },
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + bg } },
    alignment: { vertical: 'middle', horizontal: align, wrapText: true },
    border: {
      top:    { style: 'hair', color: { argb: 'FFD1D5DB' } },
      bottom: { style: 'hair', color: { argb: 'FFD1D5DB' } },
      left:   { style: 'hair', color: { argb: 'FFD1D5DB' } },
      right:  { style: 'hair', color: { argb: 'FFD1D5DB' } },
    },
  };
}

function gradeStyle(grade) {
  const color = grade === 'A' ? '16A34A' : grade === 'B' ? '2563EB' : grade === 'C' ? '0891B2' : grade === 'D' ? 'D97706' : 'DC2626';
  return { font: { bold: true, color: { argb: 'FF' + color }, size: 10, name: 'Calibri' }, alignment: { horizontal: 'center', vertical: 'middle' } };
}

async function addSchoolHeader(ws, colCount, title) {
  // Logo
  const hasLogo = fs.existsSync(LOGO_PATH);
  if (hasLogo) {
    // logo image added via workbook, done per-workbook below
  }

  // Row 1: School name
  ws.mergeCells(1, 1, 1, colCount);
  const r1 = ws.getRow(1);
  r1.height = 28;
  const c1 = ws.getCell(1, 1);
  c1.value = SCHOOL_NAME;
  c1.style = { font: { bold: true, size: 16, color: { argb: 'FF' + NAVY }, name: 'Calibri' }, alignment: { horizontal: 'center', vertical: 'middle' } };

  // Row 2: Address
  ws.mergeCells(2, 1, 2, colCount);
  const c2 = ws.getCell(2, 1);
  c2.value = SCHOOL_ADDRESS;
  c2.style = { font: { bold: true, size: 11, color: { argb: 'FF374151' }, name: 'Calibri' }, alignment: { horizontal: 'center', vertical: 'middle' } };
  ws.getRow(2).height = 16;

  // Row 3: Title banner
  ws.mergeCells(3, 1, 3, colCount);
  const c3 = ws.getCell(3, 1);
  c3.value = title;
  c3.style = { font: { bold: true, size: 13, color: { argb: 'FF' + WHITE }, name: 'Calibri' }, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + NAVY } }, alignment: { horizontal: 'center', vertical: 'middle' } };
  ws.getRow(3).height = 22;

  // Row 4: blank spacer
  ws.mergeCells(4, 1, 4, colCount);
  ws.getRow(4).height = 6;
  return 5; // next data row
}

// ══════════════════════════════════════════════════
// EXPORT: All Students
// ══════════════════════════════════════════════════
exports.exportStudents = async (req, res) => {
  try {
    const { class: cls, status = 'active' } = req.query;
    let sql = "SELECT * FROM students WHERE 1=1";
    const params = [];
    if (cls) { sql += " AND class=?"; params.push(cls); }
    if (status !== 'all') { sql += " AND status=?"; params.push(status); }
    sql += " ORDER BY class, full_name";
    const students = await query(sql, params);

    const wb = new ExcelJS.Workbook();
    wb.creator = SCHOOL_NAME;
    wb.created = new Date();
    const ws = wb.addWorksheet('Students', { views: [{ state: 'frozen', ySplit: 5 }] });

    const cols = ['#', 'Student ID', 'Full Name', 'Class', 'Gender', 'Type', 'Status', 'Date of Birth', 'Date Admitted'];
    ws.columns = [
      { width: 5 }, { width: 14 }, { width: 28 }, { width: 10 }, { width: 10 },
      { width: 12 }, { width: 10 }, { width: 14 }, { width: 14 },
    ];

    const dataRow = await addSchoolHeader(ws, cols.length, `STUDENT REGISTER${cls ? ' – ' + cls : ''}`);

    // Column headers
    const hRow = ws.getRow(dataRow);
    hRow.height = 22;
    cols.forEach((h, i) => {
      const cell = hRow.getCell(i + 1);
      cell.value = h;
      cell.style = headerStyle();
    });

    // Data rows
    students.forEach((s, idx) => {
      const row = ws.getRow(dataRow + 1 + idx);
      row.height = 18;
      const bg = idx % 2 === 0 ? WHITE : LIGHT;
      const vals = [idx + 1, s.student_id, s.full_name, s.class, s.gender || '—', s.student_type || 'Day', s.status, s.date_of_birth || '—', s.date_admitted || '—'];
      vals.forEach((v, i) => {
        const cell = row.getCell(i + 1);
        cell.value = v;
        cell.style = cellStyle(bg, i === 2, i === 2 ? 'left' : 'center');
      });
    });

    // Totals footer
    const footRow = ws.getRow(dataRow + 1 + students.length + 1);
    ws.mergeCells(dataRow + 1 + students.length + 1, 1, dataRow + 1 + students.length + 1, cols.length);
    footRow.getCell(1).value = `Total Students: ${students.length}   |   Generated: ${new Date().toLocaleDateString('en-GH', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    footRow.getCell(1).style = { font: { bold: true, italic: true, color: { argb: 'FF' + BLUE }, size: 10 }, alignment: { horizontal: 'center' } };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="students${cls ? '_' + cls.replace(' ', '') : ''}.xlsx"`);
    await wb.xlsx.write(res);
    res.end();
  } catch (e) {
    if (!res.headersSent) res.status(500).json({ error: e.message });
  }
};

// ══════════════════════════════════════════════════
// EXPORT: End-of-Term Grades
// ══════════════════════════════════════════════════
exports.exportGrades = async (req, res) => {
  try {
    const { class: cls, term = 'Term 1', subject } = req.query;
    let sql = `SELECT g.*, s.full_name, s.student_id as sid, s.class as cls
               FROM grades g JOIN students s ON g.student_id = s.id WHERE 1=1`;
    const params = [];
    if (cls)     { sql += " AND s.class=?";   params.push(cls); }
    if (term)    { sql += " AND g.term=?";    params.push(term); }
    if (subject) { sql += " AND g.subject=?"; params.push(subject); }
    sql += " ORDER BY s.class, s.full_name, g.subject";
    const grades = await query(sql, params);

    const wb = new ExcelJS.Workbook();
    wb.creator = SCHOOL_NAME;
    const ws = wb.addWorksheet('Grades', { views: [{ state: 'frozen', ySplit: 5 }] });

    const cols = ['#', 'Student ID', 'Full Name', 'Class', 'Subject', 'Class Score (50)', 'Exam Score (50)', 'Total (100)', 'Grade', 'Remark'];
    ws.columns = [
      { width: 5 }, { width: 14 }, { width: 28 }, { width: 10 }, { width: 24 },
      { width: 16 }, { width: 16 }, { width: 14 }, { width: 8 }, { width: 16 },
    ];

    const title = `END-OF-TERM GRADES – ${cls || 'ALL CLASSES'} | ${term}${subject ? ' | ' + subject : ''}`;
    const dataRow = await addSchoolHeader(ws, cols.length, title);

    const hRow = ws.getRow(dataRow);
    hRow.height = 22;
    cols.forEach((h, i) => { const c = hRow.getCell(i + 1); c.value = h; c.style = headerStyle(); });

    grades.forEach((g, idx) => {
      const row = ws.getRow(dataRow + 1 + idx);
      row.height = 18;
      const bg = idx % 2 === 0 ? WHITE : LIGHT;
      const total = parseFloat(g.class_score || 0) + parseFloat(g.exam_score || 0);
      const vals = [idx + 1, g.sid, g.full_name, g.cls, g.subject,
        parseFloat(g.class_score || 0).toFixed(1), parseFloat(g.exam_score || 0).toFixed(1),
        total.toFixed(1), g.grade || '—', g.remarks || '—'];
      vals.forEach((v, i) => {
        const cell = row.getCell(i + 1);
        cell.value = i >= 5 && i <= 7 ? parseFloat(v) || 0 : v;
        cell.style = i === 8 ? gradeStyle(g.grade) : cellStyle(bg, i === 2, i === 2 || i === 4 ? 'left' : 'center');
      });
    });

    const footRow = ws.getRow(dataRow + 1 + grades.length + 1);
    ws.mergeCells(dataRow + 1 + grades.length + 1, 1, dataRow + 1 + grades.length + 1, cols.length);
    footRow.getCell(1).value = `Total Records: ${grades.length}   |   Generated: ${new Date().toLocaleDateString('en-GH', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    footRow.getCell(1).style = { font: { bold: true, italic: true, color: { argb: 'FF' + BLUE }, size: 10 }, alignment: { horizontal: 'center' } };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="grades_${(cls || 'all').replace(' ', '')}_${term.replace(' ', '')}.xlsx"`);
    await wb.xlsx.write(res);
    res.end();
  } catch (e) {
    if (!res.headersSent) res.status(500).json({ error: e.message });
  }
};

// ══════════════════════════════════════════════════
// EXPORT: Mid-Term Grades
// ══════════════════════════════════════════════════
exports.exportMidterm = async (req, res) => {
  try {
    const { class: cls, term = 'Term 1', subject } = req.query;
    let sql = `SELECT g.*, s.full_name, s.student_id as sid, s.class as cls
               FROM midterm_grades g JOIN students s ON g.student_id = s.id WHERE 1=1`;
    const params = [];
    if (cls)     { sql += " AND s.class=?";   params.push(cls); }
    if (term)    { sql += " AND g.term=?";    params.push(term); }
    if (subject) { sql += " AND g.subject=?"; params.push(subject); }
    sql += " ORDER BY s.class, s.full_name, g.subject";
    const grades = await query(sql, params);

    const wb = new ExcelJS.Workbook();
    wb.creator = SCHOOL_NAME;
    const ws = wb.addWorksheet('Mid-Term Grades', { views: [{ state: 'frozen', ySplit: 5 }] });

    const cols = ['#', 'Student ID', 'Full Name', 'Class', 'Subject', 'Exam Score (100)', 'Grade', 'Remark'];
    ws.columns = [
      { width: 5 }, { width: 14 }, { width: 28 }, { width: 10 }, { width: 24 },
      { width: 18 }, { width: 8 }, { width: 16 },
    ];

    const title = `MID-TERM GRADES – ${cls || 'ALL CLASSES'} | ${term}${subject ? ' | ' + subject : ''}`;
    const dataRow = await addSchoolHeader(ws, cols.length, title);

    const hRow = ws.getRow(dataRow);
    hRow.height = 22;
    cols.forEach((h, i) => { const c = hRow.getCell(i + 1); c.value = h; c.style = headerStyle(); });

    grades.forEach((g, idx) => {
      const row = ws.getRow(dataRow + 1 + idx);
      row.height = 18;
      const bg = idx % 2 === 0 ? WHITE : LIGHT;
      const vals = [idx + 1, g.sid, g.full_name, g.cls, g.subject,
        parseFloat(g.exam_score || 0).toFixed(1), g.grade || '—', g.remarks || '—'];
      vals.forEach((v, i) => {
        const cell = row.getCell(i + 1);
        cell.value = i === 5 ? parseFloat(v) || 0 : v;
        cell.style = i === 6 ? gradeStyle(g.grade) : cellStyle(bg, i === 2, i === 2 || i === 4 ? 'left' : 'center');
      });
    });

    const footRow = ws.getRow(dataRow + 1 + grades.length + 1);
    ws.mergeCells(dataRow + 1 + grades.length + 1, 1, dataRow + 1 + grades.length + 1, cols.length);
    footRow.getCell(1).value = `Total Records: ${grades.length}   |   Generated: ${new Date().toLocaleDateString('en-GH', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    footRow.getCell(1).style = { font: { bold: true, italic: true, color: { argb: 'FF' + BLUE }, size: 10 }, alignment: { horizontal: 'center' } };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="midterm_${(cls || 'all').replace(' ', '')}_${term.replace(' ', '')}.xlsx"`);
    await wb.xlsx.write(res);
    res.end();
  } catch (e) {
    if (!res.headersSent) res.status(500).json({ error: e.message });
  }
};

// ══════════════════════════════════════════════════
// EXPORT: Mock Exam (Basic 9)
// ══════════════════════════════════════════════════
exports.exportMock = async (req, res) => {
  try {
    const mock_number = parseInt(req.query.mock_number) || 1;
    const CORE = ['English Language', 'Mathematics', 'Integrated Science', 'Social Studies'];
    const SUBJECTS = ['Career Technology', 'Computing', 'Creative Arts and Design', 'English Language', 'French', 'Ghanaian Language', 'Integrated Science', 'Mathematics', 'Religious and Moral Education', 'Social Studies'];

    function beceGrade(score) {
      if (score >= 80) return '1'; if (score >= 75) return '2'; if (score >= 70) return '3';
      if (score >= 65) return '4'; if (score >= 60) return '5'; if (score >= 55) return '6';
      if (score >= 50) return '7'; if (score >= 45) return '8'; return '9';
    }
    function gradePoints(g) { const n = parseInt(g); return n >= 1 && n <= 9 ? n : 9; }

    const students = await query("SELECT * FROM students WHERE class='Basic 9' AND status='active' ORDER BY full_name");
    const results = await Promise.all(students.map(async st => {
      const scores = await query("SELECT * FROM mock_exam WHERE student_id=? AND (mock_number=? OR mock_number IS NULL)", [st.id, mock_number]);
      const withGrades = scores.map(s => ({ ...s, grade: beceGrade(parseFloat(s.score) || 0) }));
      const core = withGrades.filter(s => CORE.includes(s.subject)).sort((a, b) => gradePoints(a.grade) - gradePoints(b.grade)).slice(0, 4);
      const elec = withGrades.filter(s => !CORE.includes(s.subject)).sort((a, b) => gradePoints(a.grade) - gradePoints(b.grade)).slice(0, 2);
      const agg = [...core, ...elec].reduce((s, x) => s + gradePoints(x.grade), 0);
      return { ...st, scores: withGrades, aggregate: agg, best4Core: core, best2Elective: elec };
    }));
    results.sort((a, b) => (a.aggregate ?? 99) - (b.aggregate ?? 99));

    const wb = new ExcelJS.Workbook();
    wb.creator = SCHOOL_NAME;
    const ws = wb.addWorksheet(`Mock ${mock_number}`, { views: [{ state: 'frozen', ySplit: 5 }] });

    const cols = ['Pos', 'Student ID', 'Full Name', ...SUBJECTS, 'Aggregate', 'Best 4 Core', 'Best 2 Elective'];
    ws.columns = [
      { width: 5 }, { width: 13 }, { width: 28 },
      ...SUBJECTS.map(() => ({ width: 9 })),
      { width: 11 }, { width: 32 }, { width: 32 },
    ];

    const title = `MOCK ${mock_number} EXAMINATION RESULTS – BASIC 9 (B.E.C.E STYLE)`;
    const dataRow = await addSchoolHeader(ws, cols.length, title);

    // Grading key row
    ws.mergeCells(dataRow, 1, dataRow, cols.length);
    const keyCell = ws.getCell(dataRow, 1);
    keyCell.value = 'Grading: 1(80-100) · 2(75-79) · 3(70-74) · 4(65-69) · 5(60-64) · 6(55-59) · 7(50-54) · 8(45-49) · 9(0-44)  |  Aggregate = Best 4 Core + Best 2 Elective (lower = better)';
    keyCell.style = { font: { italic: true, size: 9, color: { argb: 'FF374151' } }, alignment: { horizontal: 'center' }, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF9C4' } } };
    ws.getRow(dataRow).height = 14;

    const hRow = ws.getRow(dataRow + 1);
    hRow.height = 22;
    cols.forEach((h, i) => { const c = hRow.getCell(i + 1); c.value = h; c.style = headerStyle(); });

    results.forEach((r, idx) => {
      const row = ws.getRow(dataRow + 2 + idx);
      row.height = 18;
      const bg = idx % 2 === 0 ? WHITE : LIGHT;
      const position = idx + 1;

      // Position
      row.getCell(1).value = position;
      row.getCell(1).style = cellStyle(bg, true);
      row.getCell(2).value = r.student_id;
      row.getCell(2).style = cellStyle(bg, false);
      row.getCell(3).value = r.full_name;
      row.getCell(3).style = cellStyle(bg, true, 'left');

      // Subject scores
      SUBJECTS.forEach((subj, si) => {
        const sc = r.scores.find(s => s.subject === subj);
        const cell = row.getCell(4 + si);
        cell.value = sc ? parseFloat(sc.score) : '—';
        const isUsed = r.best4Core.some(c => c.subject === subj) || r.best2Elective.some(c => c.subject === subj);
        cell.style = {
          font: { bold: isUsed, size: 9, color: { argb: isUsed ? 'FF1E3A5F' : 'FF374151' } },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + (isUsed ? 'DBEAFE' : bg) } },
          alignment: { horizontal: 'center', vertical: 'middle' },
        };
      });

      // Aggregate
      const aggCell = row.getCell(4 + SUBJECTS.length);
      aggCell.value = r.aggregate ?? '—';
      const aggColor = r.aggregate <= 10 ? '15803D' : r.aggregate <= 20 ? '2563EB' : r.aggregate <= 29 ? 'D97706' : 'DC2626';
      aggCell.style = { font: { bold: true, size: 11, color: { argb: 'FF' + aggColor } }, alignment: { horizontal: 'center', vertical: 'middle' } };

      // Best subjects text
      row.getCell(4 + SUBJECTS.length + 1).value = r.best4Core.map(s => `${s.subject.split(' ')[0]}(${s.score})`).join(', ') || '—';
      row.getCell(4 + SUBJECTS.length + 1).style = cellStyle(bg, false, 'left');
      row.getCell(4 + SUBJECTS.length + 2).value = r.best2Elective.map(s => `${s.subject.split(' ')[0]}(${s.score})`).join(', ') || '—';
      row.getCell(4 + SUBJECTS.length + 2).style = cellStyle(bg, false, 'left');
    });

    const fIdx = dataRow + 2 + results.length + 1;
    ws.mergeCells(fIdx, 1, fIdx, cols.length);
    ws.getRow(fIdx).getCell(1).value = `Total Students: ${results.length}   |   Generated: ${new Date().toLocaleDateString('en-GH', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    ws.getRow(fIdx).getCell(1).style = { font: { bold: true, italic: true, color: { argb: 'FF' + BLUE }, size: 10 }, alignment: { horizontal: 'center' } };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="mock${mock_number}_basic9_results.xlsx"`);
    await wb.xlsx.write(res);
    res.end();
  } catch (e) {
    if (!res.headersSent) res.status(500).json({ error: e.message });
  }
};

// ══════════════════════════════════════════════════
// EXPORT: Attendance
// ══════════════════════════════════════════════════
exports.exportAttendance = async (req, res) => {
  try {
    const { class: cls, term = 'Term 1' } = req.query;
    let sql = `SELECT s.student_id as sid, s.full_name, s.class,
               COUNT(*) as total_days,
               SUM(CASE WHEN a.status='present' THEN 1 ELSE 0 END) as present,
               SUM(CASE WHEN a.status='absent'  THEN 1 ELSE 0 END) as absent,
               SUM(CASE WHEN a.status='late'    THEN 1 ELSE 0 END) as late
               FROM attendance a JOIN students s ON a.student_id = s.id WHERE a.term=?`;
    const params = [term];
    if (cls) { sql += " AND s.class=?"; params.push(cls); }
    sql += " GROUP BY a.student_id, s.student_id, s.full_name, s.class ORDER BY s.class, s.full_name";
    const rows = await query(sql, params);

    const wb = new ExcelJS.Workbook();
    wb.creator = SCHOOL_NAME;
    const ws = wb.addWorksheet('Attendance', { views: [{ state: 'frozen', ySplit: 5 }] });

    const cols = ['#', 'Student ID', 'Full Name', 'Class', 'Total Days', 'Present', 'Absent', 'Late', 'Attendance %', 'Status'];
    ws.columns = [
      { width: 5 }, { width: 14 }, { width: 28 }, { width: 10 },
      { width: 11 }, { width: 10 }, { width: 10 }, { width: 8 }, { width: 14 }, { width: 14 },
    ];

    const title = `ATTENDANCE SUMMARY – ${cls || 'ALL CLASSES'} | ${term}`;
    const dataRow = await addSchoolHeader(ws, cols.length, title);

    const hRow = ws.getRow(dataRow);
    hRow.height = 22;
    cols.forEach((h, i) => { const c = hRow.getCell(i + 1); c.value = h; c.style = headerStyle(); });

    rows.forEach((r, idx) => {
      const row = ws.getRow(dataRow + 1 + idx);
      row.height = 18;
      const bg = idx % 2 === 0 ? WHITE : LIGHT;
      const pct = r.total_days ? ((r.present / r.total_days) * 100).toFixed(1) : '0.0';
      const status = parseFloat(pct) >= 90 ? 'Excellent' : parseFloat(pct) >= 75 ? 'Good' : parseFloat(pct) >= 60 ? 'Fair' : 'Poor';
      const statusColor = parseFloat(pct) >= 90 ? GREEN : parseFloat(pct) >= 75 ? '2563EB' : parseFloat(pct) >= 60 ? 'D97706' : RED;

      const vals = [idx + 1, r.sid, r.full_name, r.class, r.total_days, r.present, r.absent, r.late, parseFloat(pct)];
      vals.forEach((v, i) => {
        const cell = row.getCell(i + 1);
        cell.value = v;
        cell.style = cellStyle(bg, i === 2, i === 2 ? 'left' : 'center');
      });

      const stCell = row.getCell(10);
      stCell.value = status;
      stCell.style = { font: { bold: true, color: { argb: 'FF' + statusColor }, size: 10 }, alignment: { horizontal: 'center', vertical: 'middle' } };
    });

    const fIdx = dataRow + 1 + rows.length + 1;
    ws.mergeCells(fIdx, 1, fIdx, cols.length);
    ws.getRow(fIdx).getCell(1).value = `Total Records: ${rows.length}   |   Generated: ${new Date().toLocaleDateString('en-GH', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    ws.getRow(fIdx).getCell(1).style = { font: { bold: true, italic: true, color: { argb: 'FF' + BLUE }, size: 10 }, alignment: { horizontal: 'center' } };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="attendance_${(cls || 'all').replace(' ', '')}_${term.replace(' ', '')}.xlsx"`);
    await wb.xlsx.write(res);
    res.end();
  } catch (e) {
    if (!res.headersSent) res.status(500).json({ error: e.message });
  }
};

// ══════════════════════════════════════════════════
// EXPORT: Class Performance Summary (all subjects pivot)
// ══════════════════════════════════════════════════
exports.exportClassSummary = async (req, res) => {
  try {
    const { class: cls, term = 'Term 1' } = req.query;
    const SUBJECTS = ['Career Technology','Computing','Creative Arts and Design','English Language','French','Ghanaian Language','Integrated Science','Mathematics','Religious and Moral Education','Social Studies'];

    let sql = `SELECT s.student_id as sid, s.full_name, s.class,
               g.subject, g.class_score, g.exam_score, g.grade
               FROM grades g JOIN students s ON g.student_id = s.id WHERE g.term=?`;
    const params = [term];
    if (cls) { sql += " AND s.class=?"; params.push(cls); }
    sql += " ORDER BY s.class, s.full_name, g.subject";
    const rows = await query(sql, params);

    // Pivot: student → subject scores
    const studentMap = {};
    rows.forEach(r => {
      const key = r.sid;
      if (!studentMap[key]) studentMap[key] = { sid: r.sid, name: r.full_name, class: r.class, subjects: {} };
      const total = parseFloat(r.class_score || 0) + parseFloat(r.exam_score || 0);
      studentMap[key].subjects[r.subject] = { total, grade: r.grade };
    });
    const students = Object.values(studentMap);
    // Compute averages & sort by average desc
    students.forEach(s => {
      const scores = Object.values(s.subjects).map(x => x.total);
      s.avg = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : '0.0';
    });
    students.sort((a, b) => parseFloat(b.avg) - parseFloat(a.avg));

    const wb = new ExcelJS.Workbook();
    wb.creator = SCHOOL_NAME;
    const ws = wb.addWorksheet('Class Summary', { views: [{ state: 'frozen', ySplit: 5 }] });

    const cols = ['Pos', 'Student ID', 'Full Name', 'Class', ...SUBJECTS, 'Average', 'Overall Grade'];
    ws.columns = [
      { width: 5 }, { width: 13 }, { width: 28 }, { width: 10 },
      ...SUBJECTS.map(() => ({ width: 10 })),
      { width: 10 }, { width: 14 },
    ];

    const title = `CLASS PERFORMANCE SUMMARY – ${cls || 'ALL CLASSES'} | ${term}`;
    const dataRow = await addSchoolHeader(ws, cols.length, title);

    const hRow = ws.getRow(dataRow);
    hRow.height = 22;
    cols.forEach((h, i) => { const c = hRow.getCell(i + 1); c.value = h; c.style = headerStyle(); });

    students.forEach((s, idx) => {
      const row = ws.getRow(dataRow + 1 + idx);
      row.height = 18;
      const bg = idx % 2 === 0 ? WHITE : LIGHT;
      row.getCell(1).value = idx + 1; row.getCell(1).style = cellStyle(bg, true);
      row.getCell(2).value = s.sid; row.getCell(2).style = cellStyle(bg);
      row.getCell(3).value = s.name; row.getCell(3).style = cellStyle(bg, true, 'left');
      row.getCell(4).value = s.class; row.getCell(4).style = cellStyle(bg);

      SUBJECTS.forEach((subj, si) => {
        const cell = row.getCell(5 + si);
        const data = s.subjects[subj];
        cell.value = data ? data.total : '—';
        cell.style = data ? { ...cellStyle(bg), font: { bold: false, color: { argb: 'FF374151' }, size: 10 } } : cellStyle('F3F4F6');
      });

      const avg = parseFloat(s.avg);
      const overallGrade = avg >= 80 ? 'A' : avg >= 70 ? 'B' : avg >= 60 ? 'C' : avg >= 50 ? 'D' : 'F';
      row.getCell(5 + SUBJECTS.length).value = avg; row.getCell(5 + SUBJECTS.length).style = cellStyle(bg, true);
      row.getCell(6 + SUBJECTS.length).value = overallGrade; row.getCell(6 + SUBJECTS.length).style = gradeStyle(overallGrade);
    });

    const fIdx = dataRow + 1 + students.length + 1;
    ws.mergeCells(fIdx, 1, fIdx, cols.length);
    ws.getRow(fIdx).getCell(1).value = `Total Students: ${students.length}   |   Generated: ${new Date().toLocaleDateString('en-GH', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    ws.getRow(fIdx).getCell(1).style = { font: { bold: true, italic: true, color: { argb: 'FF' + BLUE }, size: 10 }, alignment: { horizontal: 'center' } };

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="class_summary_${(cls || 'all').replace(' ', '')}_${term.replace(' ', '')}.xlsx"`);
    await wb.xlsx.write(res);
    res.end();
  } catch (e) {
    if (!res.headersSent) res.status(500).json({ error: e.message });
  }
};
