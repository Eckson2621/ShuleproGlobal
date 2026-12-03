# SHULEPRO GLOBAL V31.0

Global school-management platform by EAM VENTURES.

## Application and hosting

- Production target: Cloudflare Workers Static Assets.
- Worker name: `shuleproglobal1`.
- Public hostname: `https://shuleproglobal1.eckson.workers.dev`.
- `wrangler.jsonc` publishes the complete application from `dist/`.
- `index.html` loads `modules.js`; publish both together with the PWA files and icons.
- `_headers` supplies security headers and Content Security Policy for Cloudflare.

GitHub Pages is not the approved production host. Its repository Pages setting is managed outside this source tree and must be disabled separately in GitHub **Settings → Pages**. A successful Pages workflow is not proof of a Cloudflare deployment.

## Current application structure

- `index.html`: school registration, Supabase Auth, school membership resolution, subscription selection, and core student/marks/attendance/timetable/payment/report/backup flows.
- `modules.js`: school workspace, 48 structured department workspaces, School Journey dashboard, school setup form, Super Admin control center, teacher/class registers and yearly-plan-gated student fee ledger.
- `feedback-center.js`: activity reporting to EAM Center.
- `sw.js`, `pwa-install.js`, `manifest.webmanifest`: install and user-approved update flow.
- Supabase project label: `Shulepro-v22`.

## Existing core flows

- School registration and email-confirmed login through Supabase Auth.
- School membership and school-scoped RLS.
- Student registration, editing, searching and listing.
- Marks, attendance and timetable.
- 14-day trial selection and subscription pricing.
- Manual payment-reference submission and Super Admin payment review.
- School reports and print-to-PDF.
- JSON student backup and restore.
- Language selector.

## V31.0 scope

- School Journey dashboard for registration, subscription, setup, student/staff/class, operations, reports, AI and Super Admin checkpoints.
- Guided School Setup form for address, phone, official email, website, academic year, term, currency and timezone. Values are stored in the existing `settings.settings_data` JSON record for that school.
- Existing school data and core modules were preserved by the documented code changes.

## What is not complete

The 48 department workspaces currently provide school-scoped structured record registers on `public.school_module_records`; they are not all complete enterprise workflows. Payroll calculations, parent/student self-service authentication, full library circulation, transport routing, country-specific curriculum engines, advanced report-card generation and detailed financial accounting still require dedicated implementation and end-to-end tests.

Full browser-based end-to-end testing of registration, email confirmation, every role, every module and every payment path has not been completed. Do not describe the platform as production-ready until those tests pass.

## Security and data

- Browser queries include the active `school_id`, but this is not a security boundary. Supabase RLS must independently enforce school membership and role permissions on every table and RPC.
- Supabase RLS is enabled on every public table observed in the current project. Policies scope students, results, attendance, timetable, fees and module records by school membership and role; teacher access is additionally tied to assigned classes/subjects, and parent/student reads are tied to linked child/self records.
- The browser now fails closed for unknown roles and blocks multi-school accounts because a safe school switcher is not implemented. Teacher, Parent and Student dashboards remain enabled, with their data access constrained by database RLS.
- Teacher attendance entry is narrowed to classes explicitly present in `class_teacher_assignments`; subject-only assignments do not grant class attendance write access. Teacher marks remain read-only and are limited to published assigned-subject results by RLS.
- School Owner-only actions (student create/edit/delete, subscription payment submission, full backup export/restore) and academic write actions (marks, attendance and timetable) have explicit client-side role guards. These guards improve UI behavior but do not replace database RLS.
- Department workspaces are filtered by role in the application: Owner has full access; Headmaster and Academic Master receive school/academic workspaces; Teacher receives lesson-planning and attendance-related workspaces; Accountant receives finance workspaces except the blocked student-fee lookup; Discipline Master currently receives no generic department workspace because the current generic register allows editing/deletion and a dedicated safe read-only discipline workflow is not ready; Parent and Student receive no staff workspaces. These are UI access controls only and do not replace Supabase RLS.
- Accountant student-fee lookup remains deliberately blocked in the department workspace until a least-privilege student identity view or policy is designed and tested; accountant access to `students` must not be widened casually. Headmaster and Academic Master cannot change the student master register or subscription.
- Accountant workflow still has a database permission gap: the `fees` policies allow owner/accountant access, but the `students` SELECT policy does not include accountant. The accountant fee screen therefore cannot rely on student names/selector until a least-privilege student identity view or policy is designed and tested.
- A live read-only RLS impersonation check passed for both existing School Owners and the Academic Master: each context saw exactly one school, and could not see the other school's row or memberships. The current data has no teacher class/subject assignments and no parent-child links, so those role paths still need real assignment/link tests.
- Plan feature gates on `fees`, `school_module_records`, `student_fee_payments` and `timetable` are now **RESTRICTIVE** policies. This matters because PostgreSQL combines permissive policies with OR; a permissive feature check could otherwise grant access instead of limiting it. The restrictive feature check now has to pass alongside a separate school/role policy. `private.school_has_feature()` explicitly allows platform Super Admin bypass.
- The two `support_messages` INSERT policies were consolidated into one policy that preserves the separate Super Admin and school-thread sender checks. The database policy migrations are committed under `supabase/migrations/`.
- The latest Security Advisor check reports leaked-password protection disabled. Earlier historical SECURITY DEFINER warnings were not returned by this check; review those functions again before launch and enable leaked-password protection in Supabase Auth.

## Paid integrations not activated

DPO/card settlement, SMS/WhatsApp delivery, AI API usage, custom domain and paid storage remain disconnected until the necessary accounts, credentials, contracts or subscriptions are supplied. Manual payment-reference review remains the current payment workflow. A TxID alone is not proof that funds have arrived.

## Deployment safety

Production deployment is manual and gated. Pushing to `main` runs validation but does not authorize a Cloudflare production release. Use the **Deploy ShulePro to Cloudflare Workers** workflow from `main`, enter the exact confirmation `DEPLOY`, and verify the live Worker afterward. The workflow does not run database migrations or write school records.
