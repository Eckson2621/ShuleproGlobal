import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const modules = readFileSync(new URL("./modules.js", import.meta.url), "utf8");

test("school ID validator accepts UUIDs and rejects missing or malformed values", () => {
  const start = html.indexOf("function isValidSchoolId(value){");
  const end = html.indexOf("\nfunction message", start);
  assert.ok(start >= 0 && end > start, "school ID validator must exist before app startup");
  const sandbox = {};
  vm.runInNewContext(html.slice(start, end) + "; globalThis.validate = isValidSchoolId;", sandbox);
  assert.equal(sandbox.validate("123e4567-e89b-42d3-a456-426614174000"), true);
  assert.equal(sandbox.validate("null"), false);
  assert.equal(sandbox.validate(null), false);
  assert.equal(sandbox.validate(""), false);
});

test("school data queries stop when there is no valid school context", () => {
  assert.match(html, /if\(!isValidSchoolId\(membership\.school_id\)\)/);
  assert.match(html, /async function loadStudents\(\)\{\s*if\(!isValidSchoolId\(currentSchoolId\)\)return;/);
  assert.match(html, /async function loadMarks\(\)\{\s*if\(!isValidSchoolId\(currentSchoolId\)\)return;/);
  assert.match(html, /async function buildReport\(\)\{\s*if\(!isValidSchoolId\(currentSchoolId\)\)return;/);
  assert.match(modules, /function count\(table\)\{if\(typeof isValidSchoolId!=='function'\|\|!isValidSchoolId\(currentSchoolId\)\)return Promise\.resolve\('—'\)/);
});


test("teacher, parent and student dashboards are available only through row-scoped database policies", () => {
  assert.match(html, /if\(!ROLE_DASHBOARDS\[currentRole\]\)/);
  assert.match(html, /teacher:\s*\{title:'Teacher Dashboard'/);
  assert.match(html, /parent:\s*\{title:'Parent Dashboard'/);
  assert.match(html, /student:\s*\{title:'Student Dashboard'/);
  assert.match(html, /function getTeacherClassContext\(\)/);
  assert.match(html, /\.eq\('school_id',currentSchoolId\)\.eq\('teacher_id',teacherRes\.data\.id\)/);
  assert.match(html, /studentsQuery\.in\('class_id',teacherClassIds\)/);
});

test("multi-school membership is not silently resolved to an arbitrary school", () => {
  assert.match(html, /if\(members\.length!==1\)/);
  assert.match(html, /swichi salama ya kubadilisha shule/);
});

test("privileged actions enforce role checks in their handlers, not only by hiding buttons", () => {
  assert.match(html, /async function addStudent\(\)\{\s*if\(currentRole!=='owner'\)/);
  assert.match(html, /function editStudent\(id\)\{\s*if\(currentRole!=='owner'\)return/);
  assert.match(html, /async function deleteStudent\(id\)\{\s*if\(currentRole!=='owner'\)/);
  assert.match(html, /async function addMark\(\)\{\s*if\(!\['owner','headmaster','academic_master'\]\.includes\(currentRole\)\)/);
  assert.match(html, /async function saveAttendance\(\)\{\s*if\(!\['owner','headmaster','academic_master','teacher'\]\.includes\(currentRole\)\)/);
  assert.match(html, /async function submitPayment\(\)\{\s*if\(currentRole!=='owner'\)/);
  assert.match(html, /async function exportBackup\(\)\{\s*if\(currentRole!=='owner'\)/);
  assert.match(html, /async function importBackup\(event\)\{\s*if\(currentRole!=='owner'\)/);
  assert.match(html, /function showTab\(id,node\)\{\s*const cfg=ROLE_DASHBOARDS\[currentRole\];if\(!cfg\|\|!cfg\.tabs\.includes\(id\)\)return/);
});

test("the complete application inline JavaScript parses", () => {
  const marker = html.indexOf("function isValidSchoolId(value){");
  assert.ok(marker >= 0, "application script marker must exist");
  const scriptOpen = html.lastIndexOf("<script", marker);
  const scriptTagEnd = html.indexOf(">", scriptOpen);
  const scriptClose = html.indexOf("</script>", scriptTagEnd);
  assert.ok(scriptOpen >= 0 && scriptTagEnd > scriptOpen && scriptClose > scriptTagEnd);
  assert.doesNotThrow(() => new vm.Script(html.slice(scriptTagEnd + 1, scriptClose)));
});


test("teacher attendance writes are limited to assigned class-teacher classes", () => {
  assert.match(html, /async function getTeacherClassContext\(\)/);
  assert.match(html, /db\.from\('class_teacher_assignments'\)\.select\('class_id'\)\.eq\('school_id',currentSchoolId\)\.eq\('teacher_id',teacherRes\.data\.id\)/);
  assert.match(html, /studentsQuery\.in\('class_id',teacherClassIds\)/);
  assert.match(html, /attendanceTeacherId=ctx\.teacherId/);
});

test("department workspaces are filtered by role and accountant student lookup stays blocked", () => {
  const modules = readFileSync(new URL("./modules.js", import.meta.url), "utf8");
  assert.match(modules, /function moduleAllowedForRole\(key\)/);
  assert.match(modules, /if\(role==='owner'\)return true/);
  assert.match(modules, /accountant:\['finance'\]/);
  assert.match(modules, /role==='accountant'&&key==='student_fees'/);
  assert.match(modules, /function renderGroup\(id\)[\s\S]*?moduleAllowedForRole\(m\[0\]\)/);
  assert.match(modules, /function openModule\(key,button\)[\s\S]*?if\(!moduleAllowedForRole\(key\)\)/);
});

test("student fee handler itself is owner-only, including direct invocation", () => {
  assert.match(modules, /async function openStudentFees\(\)\{\s*if\(currentRole!=='owner'\)/);
});

test("accountant help does not promise unavailable student-fee access", () => {
  assert.match(html, /Student Fees imezimwa kwa muda kwa role ya Accountant/);
  assert.match(html, /mwombe School Owner aangalie au kurekodi ada za mwanafunzi/);
});

test("legacy workspace navigation checks role permission before changing visible panels", () => {
  const modules = readFileSync(new URL("./modules.js", import.meta.url), "utf8");
  const start = modules.indexOf("function openLegacy(id,button){");
  const end = modules.indexOf("\nfunction findModule", start);
  assert.ok(start >= 0 && end > start);
  const fn = modules.slice(start, end);
  assert.match(fn, /roleConfig\.tabs\.includes\(id\)/);
  assert.ok(fn.indexOf("roleConfig.tabs.includes(id)") < fn.indexOf("setActive("));
  assert.match(modules, /legacy\.filter\(function\(m\)\{var cfg=typeof ROLE_DASHBOARDS/);
});


test("discipline master has no generic department access until dedicated safe tools exist", () => {
  const modules = readFileSync(new URL("./modules.js", import.meta.url), "utf8");
  assert.match(modules, /discipline_master:\[\]/);
  assert.match(modules, /if\(!allowed\[role\]\.includes\(group\)\)return false/);
});


test("sidebar navigation renders only legacy tabs and department modules allowed for the signed-in role", () => {
  const modules = readFileSync(new URL("./modules.js", import.meta.url), "utf8");
  const start = modules.indexOf("function renderNav(){");
  const end = modules.indexOf("\nfunction setActive", start);
  assert.ok(start >= 0 && end > start);
  const fn = modules.slice(start, end);
  assert.match(fn, /legacy\.filter\(function\(m\)\{return roleConfig\.tabs\.includes\(m\.id\);\}\)/);
  assert.match(fn, /g\.items\.filter\(function\(m\)\{return moduleAllowedForRole\(m\[0\]\);\}\)/);
  assert.match(fn, /if\(!visible\.length\)return/);
});


test("discipline master does not receive generic editable workspaces before dedicated read-only-safe tools exist", () => {
  const modules = readFileSync(new URL("./modules.js", import.meta.url), "utf8");
  assert.match(modules, /discipline_master:\[\]/);
  assert.match(modules, /if\(!allowed\[role\]\.includes\(group\)\)return false/);
});
test("dashboard department cards report only workspaces visible to the current role", () => {
  const modules = readFileSync(new URL("./modules.js", import.meta.url), "utf8");
  assert.match(modules, /var visible=g\.items\.filter\(function\(m\)\{return moduleAllowedForRole\(m\[0\]\);\}\)/);
  assert.match(modules, /visible\.length/);
});


test("generic workspace updates and deletes are constrained to the active module", () => {
  assert.ok(modules.includes(".eq('id',recordId).eq('school_id',currentSchoolId).eq('module_key',key)"));
  assert.ok(modules.includes(".delete().eq('id',b.dataset.delete).eq('school_id',currentSchoolId).eq('module_key',key)"));
});

test("logout uses local session cleanup and surfaces failures instead of leaving the button hanging", () => {
  assert.match(html, /async function logout\(\)\{try\{const \{error\}=await db\.auth\.signOut\(\{scope:'local'\}\)/);
  assert.match(html, /catch\(error\)\{console\.error\('ShulePro local sign-out failed',error\);alert\('Imeshindikana kutoka kwenye akaunti\. Jaribu tena\.'\)\}\}/);
});


test("generic workspace record mutations fail closed for non-owner roles", () => {
  assert.match(modules, /function canManageGenericRecords\(\)\{return currentRole==='owner';\}/);
  assert.match(modules, /if\(!canManageGenericRecords\(\)\)\{\$\('spRecords'\)\.innerHTML=/);
  assert.match(modules, /if\(!canManageGenericRecords\(\)\)\{alert\('Ni School Owner pekee anayeruhusiwa kubadilisha rekodi hizi kwa sasa\.'\);return;\}/);
  assert.match(modules, /if\(!canManageGenericRecords\(\)\)\{alert\('Ni School Owner pekee anayeruhusiwa kufuta rekodi hizi kwa sasa\.'\);return;\}/);
});


test("class management is limited to owner, headmaster and academic master at entry and mutation handlers", () => {
  assert.match(modules, /async function openClasses\(\)\{\s*if\(!\['owner','headmaster','academic_master'\]\.includes\(currentRole\)\)/);
  assert.match(modules, /\$\('spClassForm'\)\.onsubmit=async function\(e\)\{e\.preventDefault\(\);if\(!\['owner','headmaster','academic_master'\]\.includes\(currentRole\)\)/);
  assert.match(modules, /\[data-class-delete\][\s\S]*?b\.onclick=async function\(\)\{if\(!\['owner','headmaster','academic_master'\]\.includes\(currentRole\)\)/);
});

test("school profile and academic setup changes are owner-only even when staff can view the dashboard", () => {
  assert.match(modules, /var setupForm=\$\('spSetupForm'\);[\s\S]*?if\(currentRole!=='owner'\)\{[\s\S]*?setupForm\.querySelectorAll\('input,button'\)\.forEach/);
  assert.match(modules, /\$\('spSetupForm'\)\.onsubmit=async function\(e\)\{\s*e\.preventDefault\(\);\s*if\(currentRole!=='owner'\)/);
});

test("staff invitation and deletion are owner-only even when staff workspace is visible", () => {
  assert.match(modules, /if\(currentRole!=='owner'\)\{var denied=\$\('spInviteMsg'\);denied\.className='sp-notice error';denied\.textContent='School Owner pekee ndiye anayeruhusiwa kutuma mwaliko au kuongeza akaunti ya staff\.';return;\}/);
  assert.match(modules, /\[data-teacher-delete\][\s\S]{0,180}if\(currentRole!=='owner'\)\{alert\('School Owner pekee ndiye anayeruhusiwa kufuta rekodi za staff\.'\);return;\}/);
});

test("teacher attendance reads are restricted to students in assigned classes", () => {
  const start = html.indexOf("async function loadAttendance(){");
  const end = html.indexOf("\nasync function addTimetable()", start);
  assert.ok(start >= 0 && end > start, "attendance loader must exist");
  const fn = html.slice(start, end);
  assert.match(fn, /if\(!isValidSchoolId\(currentSchoolId\)\)/);
  assert.match(fn, /attendanceStudentsQuery\.in\('class_id',teacherClassIds\)/);
  assert.match(fn, /todayQuery\.in\('student_id',studentIds\)/);
  assert.match(fn, /historyQuery\.in\('student_id',studentIds\)/);
  assert.ok(fn.indexOf("const studentsRes=await attendanceStudentsQuery") < fn.indexOf("const [todayRes,historyRes]=await Promise.all"));
});
