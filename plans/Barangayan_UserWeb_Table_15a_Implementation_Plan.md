# Barangayan User Web Table 15a Implementation Plan

**Planning baseline** — 2 December 2026, branch `main`, revision `eb6c88bac`. The 12 check IDs and the Phase 0–6 delivery structure follow the Android reference plan. The execution target is the resident-facing Next.js app at `apps/resident-web`. Staff actions stay in `apps/admin-web`. Shared rules, data, and provider contracts stay in Supabase and `packages/shared`. The working copy already includes separate staff and Android edits. Baseline findings below are source observations. Candidate implementation and acceptance are pending. [Table 15a. Acceptance Checks](https://docs.google.com/document/d/1zFEYD2CJqaPm2BJ3Lpd3K7n0RjTc8OaA9oCirhbWYaw/edit?tab=t.0) · [Android reference plan](Barangayan_Android_Table_15a_Implementation_Plan.md)

Deliver the 12 checks end to end for the controlled User Web pilot. Convert Android gestures, device settings, runtime, and verification to their browser equivalents. Coordinate shared work with the Android plan so both products use the same attendance, publishing, permissions, residency, invitation, rainfall, and payment contracts.

## Delivery sequence

| Phase | Checks | Completion gate |
| --- | --- | --- |
| Phase 0 — Baseline and test setup | 01–12 | Qualify the isolated target, browser and test fixtures. Identify the baseline and evidence required for every check. |
| Phase 1 — Staff permissions and live requests | 06, 12 foundation | Qualify shared authorization on existing request and payment paths and show automatic synchronization between resident and staff sessions. |
| Phase 2 — Households and scheduling | 01, 02, 04 | Verify Family QR attendance, household rules, and concurrent schedule conflict protection. |
| Phase 3 — Announcements, alerts, and archives | 03, 05, 08 | Verify publication and expiry across Web, audible alert and recovery on an eligible browser, and authorized archive operations. |
| Phase 4 — Evidence, printing, and invitations | 07, 09, 10 | Verify residency evidence and print preview, recoverable photo uploads, and the intended account activation journey. |
| Phase 5 — Rainfall and payment verification | 11, 12 completion | Prove provider failure recovery and route invariance. Reconcile sandbox QR Ph and pickup with verified records and staff assignments. |
| Phase 6 — Integrated pilot | 01–12 | Verify all checks against the designated candidate and record evidence and retest dates. |

Phase 1 supplies the action contract for staff mutations and protected reads. Each later phase verifies its own boundaries. Checks 03, 05, and 08 share publication state. Check 12 consumes the request update path from 06. Independent work can proceed once its own prerequisites are met. A blocked input holds only its dependent case.

## Shared execution rules

- Recheck Git status, relevant diffs, and untracked files before implementation. Save a recoverable, scoped snapshot where existing work overlaps. Read the applicable installed Next.js documentation before editing either web app. Prefer current project conventions, test harnesses, and runtime discovery. [Resident Web instructions](../apps/resident-web/AGENTS.md) · [Staff Web instructions](../apps/admin-web/AGENTS.md)
- Compare the effective schema, client types, and supported callers before changing an RPC, RLS policy, record shape, or provider contract. Name the exact gap before introducing a dependency or abstraction. Use one additive rollout for shared changes and verify the affected Android and web consumers. Remove superseded feature assets only after checking callers and deployed compatibility.
- Qualify the actual isolated backend, app URLs, credentials, and egress before starting services or tests. Use test accounts, synthetic or approved sample data, captured test mail, signed payment fixtures or approved sandbox access, saved or injected Open-Meteo responses, and controlled map data. Keep production backends, live weather, public map tiles, real resident data, and credentials out of pilot traffic and retained evidence.
- Test the resident and staff sites in a qualified browser with the correct cookie separation and independent account sessions. Cover desktop and a representative narrow viewport, keyboard focus, screen reader status, and normal browser audio permissions. Verify the applicable browser and fixture launcher before using it. Native Android testing, when needed to verify shared compatibility, follows the separate Android plan and its assigned emulator rules.
- Coalesce refreshes, cancel obsolete work, use bounded timeouts and retries, and reconcile uncertain writes by operation identity before retrying. After two failures with the same cause, diagnose and change approach or record the specific blocker. Clean up listeners, subscriptions, temporary data, generated evidence, and task-owned processes after use. Store sanitized artifacts separately from application source.
- Compare the same baseline and candidate fixture and browser conditions. Record pre-existing failures separately. Verify behavior in the affected browser or database path and keep fixture-only evidence scoped to what it proves. Keep assertions intact and rerun affected checks after a change or diagnosed failure.

## Phase 0 — Baseline and test setup

**Scope, inputs, and prerequisite** — All checks. Use the manuscript, Android reference, applicable instructions, verified browser fixtures, and an execution instruction. Affected components are Resident Web, Staff Web, shared contracts, and isolated providers.

**Baseline and work**

1. Record the working copy and artifact identities. Capture focused resident/staff typecheck, lint, and test baselines and identify browser harness prerequisites. Existing evidence can be credited only where the source, configuration, fixtures, and test environment match.
2. Qualify disposable Supabase, test mail, sandbox payment access, a fixed test clock, and controlled map/weather fixtures. Confirm separate resident and staff sessions even where both front ends use the same project. Record test origins, cookie identities, and the effective redirect allowlist without secrets. [Resident cookie options](../apps/resident-web/src/lib/supabase/cookie-options.ts) · [Supabase configuration](../supabase/config.toml)
3. Qualify secure browser media for the real staff QR decoder and an audio-capable normal browser session for 05. Verify how the selected browser reports blocked playback, site mute, and return from site settings. Prepare controllable network interruption and two independent database sessions for races.
4. Create named, synthetic fixtures per check and resolve the decisions listed below as their paths become ready. Review existing household data, legacy and overlapping drives, old announcement windows, residency evidence/templates, and role assignments before tightening writes. Record which shared components the Android plan or another existing initiative is already implementing.

**Acceptance gate and progress items** — Four equal items corresponding to the four steps. Record missing inputs and continued independent work against the affected checks.

## Phase 1 — Staff permissions and live requests

**Scope, inputs, and baseline** — Checks 06 and 12's permission foundation. Use Table 13 and qualified staff/resident roles. Capture current assigned, unassigned, and cross-barangay behavior at existing request/payment boundaries and compare tracking after a missed Realtime event.

### 12 — Staff permissions foundation

Reuse the shared active account, staff roster, barangay, and operational assignment contract from the Android plan. Confirm the same canonical server decisions for existing request processing and payment collection before enabling UI controls. Later phases apply the same contract to their staff reads or writes, including direct table clients, RPCs, storage signing, and service-role endpoints. Test an assigned actor, an unassigned actor in the same barangay, a cross-barangay actor, and a resident. A denied write leaves the request and payment unchanged. Include a Treasurer attempting an action outside the assigned permissions. [Staff layout](../apps/admin-web/src/app/(admin)/layout.tsx) · [Staff roster](../supabase/migrations/0057_barangay_officials.sql) · [Request transition guards](../supabase/migrations/0117_admin_request_row_workflows.sql)

### 06 — Request updates

The resident tracking page subscribes to request and payment changes, and the list's drawer mounts the same tracking component. The staff list also subscribes. Extend the existing client paths and the staff detail sheet to converge after reconnecting. [Resident tracking](../apps/resident-web/src/app/(resident)/services/requests/%5BrequestId%5D/request-tracking.tsx) · [Resident drawer](../apps/resident-web/src/app/(resident)/services/requests/request-drawer.tsx) · [Staff request table](../apps/admin-web/src/app/(admin)/requests/requests-table.tsx) · [Staff record workspace](../apps/admin-web/src/components/admin/record-workspace.tsx)

1. Re-read authorized request and payment state after channel recovery, browser reconnect, or tab return. Coalesce triggers and discard stale responses after route, account, or selected request changes. Preserve the last confirmed status with visible unavailable or retry feedback. Scope private values to the current session and avoid shared static caches.
2. Keep the resident request list, tracking drawer, and direct tracking page in agreement. Open separate resident, observing staff, and editing staff browser sessions. Save a staff change and verify it appears without manual reload. Repeat while the resident is offline, reconnect, and verify the latest state with the Staff Web detail sheet still open.

**Acceptance gate and progress items** — Three equal items: shared action contract and assignments for existing paths, server allow/deny evidence for those paths, and check 06 across separate browser sessions.

## Phase 2 — Households and scheduling

**Scope, inputs, and baseline** — Checks 01, 02, and 04. Use the shared permission contract, household/attendance records, staff QR and Health workspaces, and resident Family, Profile, and Health pages. Capture an existing check-in and retry, the household edit and stale-save behavior, and all drive writes that can change a time slot.

### 01 — QR check-in

Resident Web displays a data-only Family QR and reads authoritative attendance. Staff scan it, select the center and people present, and confirm via the existing attendance RPC. Reuse the receipt and same request identity on an uncertain response. Explain invalid or unavailable codes, wrong barangay or center, same-center repeats, and a stay at another center. Require staff to resolve the conflicting stay before a new arrival. Reuse the Web Family hook's focus/visibility refresh and ensure the page shows confirmed attendance when returning or reconnecting. [Web Family QR](../apps/resident-web/src/components/emergency/household-qr-dialog.tsx) · [Family hook](../apps/resident-web/src/hooks/use-family-members.ts) · [Staff camera](../apps/admin-web/src/app/(admin)/households-residents/family-qr-camera.tsx) · [Attendance RPC](../supabase/migrations/0140_restore_household_attendance.sql)

Verify the actual staff decoder with approved camera input or controlled video frames of the QR rendered by User Web in a secure browser context. Compare the selected center, subset of people and persisted receipt. Test an invalid QR, conflicting center, duplicate scan and timeout after commit. A decoded-string fixture can exercise database behavior while camera acceptance remains open.

### 02 — Profiles and family

Resident Web Profile already persists separate first and last names, and its Family editor uses fixed relationships and a member full name. Keep that existing name contract. Reuse `save_resident_household_if_unchanged` and the shared relationship and head rules from the Android plan. Apply contextual choices for the selected member, reject duplicate spouse links, and make head reassignment atomic across resident and staff writes. A stale editor keeps the pending input and prompts a reload. Use the agreed migration policy for ambiguous legacy heads. [Web profile](../apps/resident-web/src/app/(resident)/settings/profile/profile-form.tsx) · [Family dialog](../apps/resident-web/src/components/emergency/family-member-dialog.tsx) · [Conditional save](../supabase/migrations/0123_resident_household_conditional_save.sql)

### 04 — Event schedules

Apply the shared scheduling guard on staff create, edit, lifecycle and restore paths. Scope overlap to barangay, category and Asia/Manila calendar date. Require start before end, allow adjacent slots, and enforce concurrent conflict rejection transactionally. Follow the agreed policy for which record states reserve slots and how to address legacy overlaps. Staff keep their form input with a readable conflict message. Verify that Resident Web Health shows the committed schedule and that its date or detail route refreshes as appropriate. [Staff drive editor](../apps/admin-web/src/app/(admin)/health/drive-table.tsx) · [Drive schema](../supabase/migrations/0035_medical_drives.sql) · [Web Health page](../apps/resident-web/src/app/(resident)/health/page.tsx) · [Web drive calendar](../apps/resident-web/src/components/health/drive-calendar.tsx)

**Acceptance gate and progress items** — Three equal items, one per check. Require browser and matching database evidence, including independent-session races for household and schedule changes.

## Phase 3 — Announcements, alerts, and archives

**Scope, inputs, and baseline** — Checks 03, 05, and 08. Use the shared publisher, announcement policies, notification state, staff archive, and User Web Home, Announcements, DRRM alerts and settings. Capture scheduled, active, expired, and legacy rows in both sites. Confirm browser audio behavior separately from Android notification delivery.

### 03 — Announcements

The User Web feed orders undeleted rows by `published_at`, and its detail page has a separate read. Apply the shared publication window through protected guest/resident reads and client refresh logic. Cover Home's latest card, announcement hub and detail, DRRM alerts and unread counts. Show a supplied banner wherever the current view presents the announcement. Use start-inclusive and end-exclusive boundaries, a controlled clock and Asia/Manila staff input. At expiry hide the item from active or direct resident views, invalidate any open cached selection and retain the staff archive reason. Check legacy visibility with the shared compatibility decision. [Web announcement hook](../apps/resident-web/src/hooks/use-announcements.ts) · [Web detail route](../apps/resident-web/src/app/(resident)/announcements/%5BannouncementId%5D/page.tsx) · [Home card](../apps/resident-web/src/components/home/latest-announcement-card.tsx) · [DRRM alerts](../apps/resident-web/src/components/emergency/alerts-content.tsx)

### 05 — Alert sound

The Web settings screen has email/SMS switches. The existing Resident Web notification plan defines an in-app delivery boundary. For this plan, the Web equivalent is an audible in-page emergency alert in an eligible open, signed-in browser session and recovery when playback is blocked. A closed-tab Web Push requirement would need an explicit scope decision. [Web notification settings](../apps/resident-web/src/app/(resident)/settings/notifications/page.tsx) · [Web notifications plan](Resident_Web_Notifications_and_Announcements_Implementation_Plan_2026_10_29.md#12-in-app-notifications-versus-browser-delivery)

1. Reuse the authoritative authorized publication event and existing announcement or compatible inbox query. Reuse the shared due-announcement work for scheduled publication. Consume each eligible publication version once, deduplicate across reconnect and tab return, and coordinate active tabs where supported. Verify a visible alert even when playback fails. Scope listeners and pending audio to the signed-in resident and barangay.
2. Provide a user-initiated Enable alert sound control and track actual playback success or rejection. When playback is blocked, show the browser site's sound or autoplay settings guidance and a user-initiated retry. Recheck playback readiness when the tab returns. Verify the contract with normal browser policy and supported settings. [Chrome autoplay behavior](https://developer.chrome.com/blog/autoplay/)
3. Publish a test emergency announcement and capture audible playback from that event in the target browser. Test scheduled publication, a blocked or muted case, return from settings, reconnect, and tab lifecycle. Respect browser limits on background-tab playback and catch up on return. Mocked audio and event tests cover logic. Record actual browser audio evidence before passing 05.

### 08 — Archives

Use the staff archive and shared expiry reason from 03. Enforce server permission, barangay and revision checks for archive, restore and, separately, authorized permanent deletion. Save valid replacement announcement dates atomically with restoration, and retain the independent confirmation and retention checks for deletion. Verify a restored current window returns to active Web and a future window remains scheduled. Test invalid dates, cross-barangay and unassigned denials, and an expiry/restore race on disposable data. [Staff record workspace](../apps/admin-web/src/components/admin/record-workspace.tsx) · [Staff archive query](../apps/admin-web/src/lib/admin-tables/queries/content-archive.ts) · [Record lifecycle tests](../supabase/tests/admin_record_lifecycle.test.sql)

**Acceptance gate and progress items** — Three equal items, one per check. Record timed publication and archive states, observed audio and recovery, and authorized and denied archive transitions.

## Phase 4 — Evidence, printing, and invitations

**Scope, inputs, and baseline** — Checks 07, 09, and 10. Use scoped staff assignments, approved evidence/template examples, synthetic image files, and isolated mail. Inspect the current staff evidence loader, Web report drawer and full route, and recipient activation paths before changing them.

### 07 — Residency and printing

Keep one staff approval and preview implementation across resident platforms. Extend the request loader and review surface to verify staff assignment, request, resident, barangay and evidence version before issuing protected evidence access. Use the approved residency rule and render the approved template from the authorized request snapshot and approval state. Bind print and on-screen preview to the same request, document type, resident and approval version. Verify two synthetic resident requests in succession, a stale or unapproved record and unauthorized attempts against evidence and preview. Save a redacted printable example. [Staff review loader](../apps/admin-web/src/actions/request-review-actions.ts) · [Staff review UI](../apps/admin-web/src/components/admin/request-review.tsx)

### 09 — Incident images

The full route and drawer reuse the Web report form. It checks image type and size, then uploads files sequentially before inserting the report. The failure path can discard the list of earlier completed uploads. Extend this form so browser file input accepts JPEG, PNG and WebP up to 10,485,760 bytes per file, handles unreliable file metadata consistently with storage, and names each rejected attachment. Preserve report text, location and valid selections during the interrupted submission. Reuse or safely clean up completed objects, reconcile uncertain insert by stable submission identity, and prevent duplicate reports. Verify the staff gallery opens the intended files. [Web report form](../apps/resident-web/src/app/(resident)/reports/new/new-report-form.tsx) · [Report drawer](../apps/resident-web/src/components/reports/new-report-drawer.tsx) · [Storage rules](../supabase/migrations/0025_incident_management.sql) · [Staff gallery](../apps/admin-web/src/components/admin/incident-record-details.tsx)

### 10 — Invitations

Reuse the staff and resident invitation endpoints. The Resident Web callback currently exchanges a code and calls Google-specific profile setup. Confirm the invite link type and isolated callback allowlist before adding a Web invite activation branch. Verify invite purpose and identity before committing browser session cookies, role or barangay. Use safe local return routing and keep staff and resident sessions separate. Reconcile Auth/profile/roster state before resending an ambiguous invitation. Give the sender and recipient clear recovery for their respective failures. Verify actual mailbox delivery and intended account activation, invalid and expired links, and an account already signed in to the browser. [Staff invite](../apps/admin-web/src/app/api/admin/staff/invite/route.ts) · [Resident invite](../apps/admin-web/src/app/api/admin/residents/route.ts) · [Web auth callback](../apps/resident-web/src/app/auth/callback/route.ts)

**Acceptance gate and progress items** — Three equal items, one per check. Retain the approved print comparison and denial evidence, interrupted upload and gallery evidence, and inbox plus activation results.

## Phase 5 — Rainfall and payment verification

**Scope, inputs, and baseline** — Checks 11 and 12. Use manuscript Table 9 fixtures, the shared rainfall contract, and Phase 1's request update and authorization boundaries. Capture the existing Centers walking route and browser map recovery, and the pending and confirmed QR Ph and pickup states.

### 11 — Provider failures

User Web Centers uses a connected route hook and Leaflet map. Reuse the shared advisory parser/evaluator and saved or injected fixtures from the linked novelty work, with a Web-safe adapter and display. Calculate R1 and F3 as in the manuscript. Use the 7.5, 15 and 30 mm thresholds, immediate escalation, and a one-level downgrade after two consecutive valid lower readings. Show the estimate and time, **Stale** when older than three hours, **Unavailable** without a usable estimate, and **0 mm** only for verified zero. Preserve the last valid timestamp through a failed refresh. [Web Centers](../apps/resident-web/src/components/emergency/centers-content.tsx) · [Connected route hook](../apps/resident-web/src/hooks/use-connected-route.ts) · [Web route status](../apps/resident-web/src/components/emergency/route-status-card.tsx) · [Shared rainfall work](Barangayan_Android_Novelty_Implementation_Plan.md#phase-5--independent-rainfall-advisory)

Keep the advisory outside route cache keys, fetch triggers and route inputs. Add browser-visible retry for map/provider errors and lost connectivity. On reconnect, refresh the selected center and route through the existing connected surface. Label any retained result as last known with its available timestamp. A disconnected browser without valid route data shows an unavailable state. Freeze the route fixture and compare identity, path geometry, cost, eligibility, request count and ranking when available. Verify with controlled map assets and known-valid, zero, malformed, timed-out and stale rainfall fixtures.

### 12 — Payments and access

Web already has QR Ph and pickup through the document request journey and dedicated payment routes. Extend the existing Web hooks and response handling against the same guarded settlement contract as Android. Reconcile signed webhook, poll, expiry and cancellation to the verified attempt. Duplicate or late events preserve the authoritative settlement. On pickup, the resident choice stays due until an assigned staff member records collection through the fixed or tax-code collection path. Keep existing waived, expiry, refund, and legacy provider behavior. [Web payment journey](../apps/resident-web/src/components/services/request-payment-journey.tsx) · [Web QR Ph hook](../apps/resident-web/src/hooks/use-paymongo-source.ts) · [Pickup step](../apps/resident-web/src/components/services/document-request-modal/pickup-step.tsx) · [Webhook](../supabase/functions/paymongo-webhook/index.ts) · [Pickup rules](../supabase/migrations/0125_automatic_document_request_payments.sql)

Verify a sandbox pending-to-paid QR Ph and reconnect with a matching Web status and one settled payment. Exercise duplicate, late and concurrent events in controlled signed fixtures, including cancellation or replacement against settlement. Verify fixed and variable pickup due before collection, paid after collection, and unchanged records after an unassigned attempt. Test both existing Web entry points and their shared backend result.

**Acceptance gate and progress items** — Two equal items. Check 11 requires timed fixtures, map recovery and an unchanged route result in the browser. Check 12 requires actual sandbox agreement, pickup evidence and negative authorization tests.

## Phase 6 — Integrated pilot and handoff

**Scope, inputs, and baseline** — All checks. Use one designated source and artifact set for Resident Web, Staff Web and shared backend, the Phase 0 baseline, known fixtures and the effective migration catalog. Confirm that all candidate evidence refers to that build and target.

1. Stage additive schema and grants before enabling narrowed writers or scheduled jobs. Check supported legacy records, cookies and older consumers before activation. Apply any shared schema change through the coordinated migration path.
2. Verify affected types, lint, builds, unit and SQL tests, concurrency and direct browser behavior. Run the verification matrix with a new resident, a representative existing test resident and the applicable staff accounts. Where a shared contract changes, validate its affected consumers on their designated platforms.
3. Rehearse recovery on the disposable stack. Roll back compatible app or worker builds or repair forward using the verified schema. Preserve confirmed visits, approvals, archive records and payments. Reconcile in-flight operations before resuming.
4. Save sanitized evidence under `plans/evidence/`, keyed to candidate and fixture. Record actor, browser/platform, precondition, expected and observed state, status, evidence and retest date. Stop owned services and clean up disposable accounts and test data after retaining evidence.

**Acceptance gate and progress items** — Four equal items corresponding to the four steps. Complete the gate when all 12 checks have passing evidence on the designated candidate and recovery and cleanup are verified.

## Verification matrix

Report each check as `passed`, `failed`, `blocked`, or `not run`. Preserve fixture evidence separately from actual browser, email, database and sandbox outcomes.

| ID | Observable result | Verification path |
| --- | --- | --- |
| 01 | The actual staff decoder reads the Web Family QR. Only selected people are recorded at the selected center. Invalid, conflicting and repeated operations have the correct outcome. | Resident Family and staff scanner in separate sessions, then receipt and database comparison. [Attendance boundary tests](../supabase/tests/household_attendance_boundaries.test.sql) |
| 02 | Profile names persist separately. Relationship choices match the member. Duplicate spouse and stale saves fail clearly, and one head remains after reassignment. | Resident Profile and Family plus concurrent staff/resident saves. [Web household unit tests](../apps/resident-web/tests/household.test.ts) |
| 03 | A scheduled item and its banner appear at start, leave active and direct Web reads at end, and appear in the staff archive as Expired. | Controlled clock, guest and signed-in browser views, and staff archive readback. [Staff publisher fixture](../apps/admin-web/tests/content-workspace/announcement-lifetime.mjs) |
| 04 | Same-category slots 09:00–10:00 and 09:30–10:30 conflict. 10:00–11:00 is valid. Two conflicting concurrent saves yield one record. | Staff create/edit, two database sessions, and User Web Health readback. |
| 05 | An eligible emergency publication plays audibly under normal browser settings. Playback blocked by the browser shows recovery guidance and the announcement remains visible. | Real browser event-to-audio observation plus controlled blocked-playback, deduplication, and resume tests. |
| 06 | An editing staff session's saved change reaches both open observing sessions. A resident offline during a save sees the latest state on reconnect. | Three isolated browser sessions, no manual reload, and request readback. [Web request fixture](../apps/resident-web/tests/document-request-sheet-browser.mjs) |
| 07 | Approved document preview and residency evidence match the selected resident and request, and a denied user cannot read either. | Staff review loader and auth boundary tests plus redacted browser print preview. [Staff browser fixture](../apps/admin-web/tests/request-review/browser.mjs) |
| 08 | Authorized archive/restore works, invalid publication dates fail atomically, and permanent deletion has a separate confirmation. | Staff archive and database checks plus active resident feed readback. [Content archive tests](../apps/admin-web/tests/table-browse/content-archive.test.ts) |
| 09 | Supported images at the limit upload, invalid files are identified, and an interrupted attempt retries into one report with the intended photos. | Resident file dialog, report route and drawer, storage readback and staff gallery. |
| 10 | A test invitation reaches and activates the intended account. Send failures and invalid or expired links explain recovery. | Actual test mail capture, browser activation and Auth/profile identity readback. [Browser session fixtures](../apps/resident-web/tests/auth-session-browser.mjs) |
| 11 | Missing and stale values have clear states, real zero is 0 mm, and recovery restores the selected route without advisory influence. | Controlled forecast and Leaflet/network failures, route comparison and browser readback. [Web map fixture](../apps/resident-web/tests/map-browser.mjs) |
| 12 | Sandbox QR Ph and recorded pickup match Web, duplicate or late events preserve one verified settlement, and unassigned staff actions are denied. | Sandbox browser journey, signed concurrency fixtures, SQL checks and pickup collection. [Web QR Ph fixture](../apps/resident-web/tests/qrph-setup-browser.mjs) · [Automatic payments SQL](../supabase/tests/automatic_document_payments.test.sql) |

## Execution commands and discovery

| Working directory | Confirmed command or prerequisite |
| --- | --- |
| Repository root | `npm.cmd run typecheck --workspace=@barangayan/resident-web`, `npm.cmd run lint --workspace=@barangayan/resident-web`, and `npm.cmd run build --workspace=@barangayan/resident-web` for the isolated candidate. |
| `apps/resident-web` | `..\..\node_modules\.bin\vitest.cmd run --config vitest.config.ts` with the affected tests. Run applicable existing `node tests/<fixture>.mjs` after qualifying its browser, inputs and output directory. Confirm Playwright and the browser binary before running. [Resident Web manifest](../apps/resident-web/package.json) · [Vitest discovery](../apps/resident-web/vitest.config.ts) |
| Repository root | `npm.cmd run test --workspace=@barangayan/shared` for affected shared work. For staff paths use `npm.cmd run typecheck --workspace=@barangayan/web`, `npm.cmd run lint --workspace=@barangayan/web`, `npm.cmd run test:tables --workspace=@barangayan/web` and the applicable isolated build. [Staff Web manifest](../apps/admin-web/package.json) |
| Disposable database and provider target | Confirm effective migrations, local test runner, database identity and exact harness prerequisites before SQL or Edge tests. Confirm test mail, approved sandbox credentials/transport, and signed fixtures before collecting the corresponding runtime evidence. |

## Decisions and blocking prerequisites

| Item | Checks | Next action |
| --- | --- | --- |
| Isolated stack and browser capability | 01–12 | Identify the actual test endpoints and independent resident/staff sessions. Qualify secure QR media for 01 and browser audio/output for 05. Continue source and fixture work while dependent runtime gates wait. |
| Staff assignments and legacy records | 01–04, 07–10, 12 | Use Table 13 and the shared Android-plan decision ledger. Confirm ambiguous grants, relationship rules and legacy head, drive and announcement treatment before enabling strict writes. |
| Browser audio scope | 05 | Use eligible open-tab audio with browser permission recovery. Confirm target browser support during Phase 0. Treat a closed-tab push requirement as a separate decision under the established Web notifications boundary. |
| Residency and printing | 07 | Obtain the approved qualifying proof, authoritative printable decision and sanitized template for each in-scope service type. Continue evidence and permission work while template inputs are pending. |
| Invite and payment outcomes | 10, 12 | Qualify the account-specific invite redirect and test mailbox, and obtain isolated PayMongo sandbox access. Fixture-only authorization and transition tests can proceed independently. |
| Rainfall and routing | 11 | Freeze the Web route and Open-Meteo fixture set. Reuse a single evaluator across clients and confirm any approved numeric cutoff for implausible data when needed. |

## Progress during authorized execution

Use the fixed equal-weight items defined in each phase. Count an item only after its required verification and evidence pass. Divide completed weight by total required weight, multiply by 100, and round to a whole percentage. Report phase progress separately from overall accepted checks. Keep failed, blocked, and unrun items open. Record any authorized scope or weight change and its effect on the denominator. Report 100% only after the complete phase gate passes.

> Current execution phase: [name] — [X]% complete. Completed: [verified work]. Remaining: [required work]. Blockers: [none or specific blocker].

State whether the next phase is ready and name any dependency that holds it. The planning deliverable is ready for Phase 0 when execution is requested. The open gates above are inputs or verification prerequisites for later work.
