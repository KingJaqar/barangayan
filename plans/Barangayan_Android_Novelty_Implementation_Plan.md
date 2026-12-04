# BARANGAYAN Android Novelty Implementation Plan

**Status · 2 December 2026.** The main Android source and the regular `barangayan` dev client are the implementation and Android acceptance targets for every phase. Earlier test runs remain useful as historical evidence. Their results do not establish acceptance on the regular dev client.

## Outcome and scope

In Emergency & DRRM Info → Centers → Map, a resident can grant location access, select an evacuation center, and choose Walking, Motorcycle/Tricycle, or Car. The app shows up to three distinct eligible paths to that same center, in flood-weighted cost order. Only the first path is Recommended. The public and signed-in entry points share the same Centers experience. The rainfall advisory uses its own inputs and never changes routing.

**Geographic scope · 4 December 2026.** Use only data collected within Barangay Ampid I, San Mateo, Rizal, for the evacuation-routing pilot. Restrict eligible road geometry, vehicle-access records, depth observations, verified closure mappings, evacuation centers and entrance nodes to the barangay boundary. Exclude any whole road segment that crosses or lies outside the boundary. A verified closure that also affects roads outside the barangay must retain any verified in-boundary restrictions. Withhold guidance if an applicable in-boundary restriction cannot be mapped. Use the [631-segment boundary-only desk review](evidence/android-novelty/ampid-i-vehicle-desk-review-boundary-only-2026-12-04.geojson) for initial review. Confirm the approximate project boundary with the barangay or municipality before approving the data for resident guidance. The existing buffered pack is historical evidence for this scope change. Verify that the replacement pack, attachments and route geometry stay within the approved boundary before activation.

Make implementation changes in `apps/resident-android-mobile` and the shared modules it already consumes. Build and install the current regular Android dev-client APK on LDPlayer Barangayan for phase verification. Use `com.barangayan.resident.dev`, labelled `barangayan`, and Metro from the current Android app workspace. The regular package, its normal service configuration, permissions, and signing identity are the Android test surface. Phase verification does not authorize a production release, remote migration, or a write to resident data.

## Requirements and acceptance

| ID | Requirement | Observable acceptance | Phases |
|---|---|---|---|
| BN-01 | Deliver through the regular Android dev client | Verify the installed package, APK version and signature, and current Metro bundle on LDPlayer. Confirm the full app and both Centers entry points launch through the regular icon. | 0, 1, 6 |
| BN-02 | Use device location and retain the selected center | Confirm the origin when prompted. Switch modes without changing the destination. Denial, missing fix, ambiguous attachment, off-coverage, out-of-barangay origins, and unavailable centers have explicit states. Withdraw obsolete routes promptly. | 2, 4, 6 |
| BN-03 | Rank up to three paths to the selected center | An independent oracle covers four or more, three, two, one, and zero eligible loopless paths, including ties. The map and list agree, only Rank 1 is Recommended, and no-result states retain the selection. | 2, 4, 6 |
| BN-04 | Apply mode-specific road and flood rules | Exercise one-way streets, footpaths and stairs, signed vehicle access, mapped entrances, verified closures, personal blocks, and threshold boundaries. Verify that eligible geometry and its supporting records stay within Ampid I, including routes near the boundary. Keep measured zero distinct from unknown data. Withhold a mode if verified coverage is unavailable. | 2, 3, 6 |
| BN-05 | Keep rainfall independent | Verify R1, F3, Levels 0–3, hysteresis, stale and unavailable cases around 7.5, 15 and 30 mm. Check that the same routing inputs yield the same requests, path identities, costs and order. | 5, 6 |
| BN-06 | Verify the DRRM handoff | Use the existing report review and closure editor under an authorized test workflow. A personal block stays with its resident. An unverified report or denied publish leaves shared conditions unchanged. A new verified closure reroutes the other resident to the same center. | 3, 6 |
| BN-07 | Preserve existing flows and recover from interruptions | Verify both Centers entry points, the existing walking flow, inaccessible or stale data, reload, network recovery, pack rollback, rapid input changes, readable route and status labels, and performance against the baseline. | 0–4, 6 |

## Execution and verification rules

- Work from the current working copy. Read repository instructions, record existing changes and recoverable snapshots, and preserve work outside the authorized phase.
- Follow the scoped Git, ripgrep, Repomix XML, and original-source verification workflow. Record baseline checks, packet identities and read boundaries, evidence, and unresolved questions.
- Use the regular dev-client APK for all Android tests. Use ADB with the confirmed LDPlayer Barangayan serial. Verify package, build, signature, Metro source, and behavior on the installed app. Use normal development signing and an incremental local Gradle build for the APK. Retain the current regular deliverable and remove superseded Android novelty APK copies after verification.
- Use test accounts and approved test records for any write. Use synthetic inputs in automated route and advisory tests. Resident route guidance requires reviewed graph access, verified entrances, and compatible recorded depths. Never infer measured zero from missing depth data or use test depths for a real evacuation recommendation.
- Preserve legacy connected-route and pack contracts. Validate graph/conditions compatibility, reject older or invalid snapshots, keep compatible last-known restrictions with an age warning after 15 minutes, and withhold guidance for an unmapped verified closure. Reuse bounded timeouts and cleanup. Review the owned diff and rerun affected checks.
- For Android run TypeScript, Vitest, lint, targeted browser regressions, and the applicable ADB flows. For shared changes run the shared suite and affected compatibility checks. Capture sanitized evidence without credentials, personal reports, or resident coordinates. Distinguish baseline failures and unrun checks from regressions.

## Phase 0 — Baseline and prerequisites

Record working-copy, build and pack identities. Capture existing walking, conditions, device location, and both entry points on the regular dev client. Establish a responsiveness budget and reproduce timings under a named emulator profile and route fixture.

**Gates:** source and automated baseline, verified regular dev-client setup, measured walking baseline and fixture ownership.

## Phase 1 — Regular Android build and configuration

Use the normal Barangayan configuration and verify current-source Metro and the signed x86_64 dev-client APK. Trace the endpoint classes for auth, conditions, centers, routing, tiles, and advisory traffic. Verify that routing remains coherent across connected startup, offline startup, and incompatible or missing data. Preserve ordinary login, existing app navigation, service access, and permissions.

**Gates:** regular build identity and safe failure behavior, connected and offline startup verification, reproducible build and test procedure.

## Phase 2 — Ranked walking routes

Use the shared route core, existing origin attachment, conditions and center contracts. Return up to three loopless routes to one selected center using Yen’s procedure with Dijkstra for initial and spur searches. Account for directed partial-origin arcs. Freeze graph, conditions, origin, blocks, destination and mode during each search. Compare full-precision cost and then ordered segment IDs. Keep shared connected callers compatible, and cancel obsolete results.

**Gates:** independent oracle and tie cases, cancellation and compatibility tests, current regular Android app showing the ranked walking set.

## Phase 3 — Vehicle eligibility, recorded depths and pack compatibility

Use graph-bound, versioned companion data with verified digest, stable source references, reviewed access direction and mode-specific entrances. Record provenance and validation status. Keep legacy packs readable. Verify staged activation and rollback against compatible conditions and closure/entrance mappings. Compute flood-weighted metres as `length × (1 + 10 × depth / mode limit)`. Apply Walking `< 0.43 m`, Motorcycle/Tricycle `≤ 0.25 m`, and Car `< 0.33 m`. Exclude unknown depth, restricted roads, active closures and personal blocks.

**Gates:** reproducible reviewed data and graph identity, independent mode/depth oracle, verified staged activation and recovery through the regular build.

**Open dependency:** The checked-in mode companion identifies itself as synthetic. Its Civic Center vehicle mappings and recorded fixture depths require DRRM review or approved replacements before they can support resident guidance.

## Phase 4 — Complete the Centers experience for all modes

Make all three mode choices available on the regular Centers screen, starting with Walking. Explain unavailable modes in place while preserving the center, and clear obsolete lines immediately. Once matching verified inputs are available, use one ordered route set for the list and map. Fit routes over the visible area, restore current guidance after renderer recovery, and preserve existing map consumers. Show distance for each path and walking duration using 1.2 m/s on streets and 0.6 m/s on stairs. Separate travel mode and route source labels.

**Gates:** accessible three-mode UI and eligible results, selection and invalidation, both regular Android entry points and recovery. Listing the modes and explaining missing data verifies the UI fallback. It does not complete the all-mode route acceptance gate.

**2 December 2026 progress.** On LDPlayer Barangayan, regular `barangayan` build 8 launched from the main Android Metro workspace. Signed-in Emergency → Centers → Ampid 1 Elementary showed Walking, Motorcycle/Tricycle, and Car. Selecting Car retained the center and displayed the verified-data warning. The Centers regression confirmed that switching to Car clears the existing walking route and that returning to Walking restores it. Android typecheck, targeted lint, the Centers regression suite, offline Gradle build, APK signature, and in-place install passed. Three ranked routes with approved data, the public Centers flow, and renderer recovery still need verification on the regular client. The sole novelty deliverable is `dist/barangayan-full-dev-client-v8-x86_64.apk`. Superseded and alternate novelty APK copies were deleted and the alternate pilot APK was removed from LDPlayer with its app data retained.

## Phase 5 — Independent rainfall advisory

Use Chapter 2 Equations 7–10 and Tables 7–9. Interpret timestamped precipitation as preceding-hour amounts. R1 is the latest completed hour and F3 is the maximum of the next three hourly values. Evaluate the higher threshold at 7.5, 15 and 30 mm. Escalate immediately and drop one level after two consecutive valid lower hourly evaluations. Missing or invalid slots break the streak. Replayed or older samples never advance it. Mark data older than three hours stale. Use Asia/Manila for display, show sample time and attribution, and keep advisory inputs out of route calculation.

**Gates:** parser, levels and hysteresis checks, stale and unavailable UI, invariant route requests and results.

**Status · 4 December 2026.** Complete, **3/3 Phase 5 gates (100%)**. The parser and advisory use the Chapter 2 hourly amounts and thresholds. Both native Centers entry points share the display. The regular app verified the unavailable, forecast-only, retained and stale states. The Centers regression held routing inputs constant through Levels 0–3 and verified that advisory updates did not invoke the routing owner or change ordered path IDs, costs, distances or ranks. Its routing data and adapter are synthetic.

**4 December 2026 progress.** Verified the baseline and applicable instructions, then completed the scoped Repomix and source review. The manuscript equations and tables are in `documentation_revision/before.md`. The older Chapter 1–2 PDF lacks that section. Android typecheck and Expo export passed. Vitest passed 456 tests, including 19 new cases. Centers browser, the offline x86_64 Gradle build, APK signature verification and in-place install passed. Lint retained one baseline warning. Navigation retained the same four baseline failures. Current Metro and regular `barangayan` build 8 were exercised on LDPlayer Barangayan, with zero app JS warnings or errors and zero Android runtime errors in the recorded flow. See [Phase 5 evidence](evidence/android-novelty/phase-5-2026-12-04/README.md).

**Configuration and readiness.** Phase 5 used a loopback test feed. A live advisory requires an approved HTTPS relay configured in `EXPO_PUBLIC_RAINFALL_ADVISORY_URL`. No existing relay was found. The regular-target evidence supports **10/22 overall gates (45%, rounded)**. It includes two gates each from Phases 0 and 2, one each from Phases 1, 3 and 4, and three from Phase 5. The earlier 12/22 pilot roll-up used a different Android acceptance target. Phase 6 remains unstarted and needs approved DRRM test records and reviewed vehicle routing inputs for full handoff qualification.

## Phase 6 — Integrated regression and handoff

Run the DRRM report and closure workflow under approved test authorization. Verify personal road blocks, shared condition revisions, denied publication, recovery, and deterministic replacement guidance to the original center. Check both Android entry points on the regular dev client and record end-to-end timing. Retain sanitized verification evidence and the current regular APK.

**Gates:** authorized and denied DRRM drill, automated and compatibility checks, direct regular Android verification, recovery and handoff.

**Status · 4 December 2026.** Partially complete, **1/4 Phase 6 gates (25%)**. Overall regular-target progress is **11/22 gates (50%)**. Phase 6 is the final listed phase. Integrated handoff is pending.

| Gate | Verification status |
| --- | --- |
| Authorized and denied DRRM drill | Pending the approved workflow. Isolated SQL verified the report review, denied publication, unchanged conditions and the authorized revision advance. The connected regression verified deterministic replacement to the same selected center. The authorized Staff UI drill with two residents and reviewed routing data remains open. |
| Automated and compatibility checks | Met. Android typecheck, 456 app tests, 650 shared tests, 31 edge compatibility tests, 88 isolated SQL assertions, the targeted Centers and ownership browser checks, Expo export and offline Gradle build passed. Lint retained one warning. The four baseline navigation failures remain. The new ownership fixture failure was corrected and passed on the targeted rerun. |
| Direct regular Android verification | Pending the current-bundle public entry and remaining native cases. Verified build 8, its Android Debug signer, in-place install, current-source Metro and signed-in Centers with three ranked walking routes, location confirmation, unavailable Car, route withdrawal and restoration, and personal avoidance with a no-route state and recovery after clearing. |
| Recovery and handoff | Pending. Browser renderer replay and automated pack rollback passed. One Walking computation took 553 ms. The emulator lost ADB during the Wi-Fi interruption, which prevented a native recovery result and completion of the Phase 0 cold/warm timing protocol. Obtain reviewed vehicle inputs and approved DRRM test records to finish the handoff. |

**4 December 2026 progress.** Completed the Git, ripgrep, scoped Repomix XML and original-source checks. No repository instruction conflict was found. Phase 6 discovery confirmed that Android always used an empty personal-block list even though the local solver supported it. Both Centers entries now use account- and graph-scoped, device-local avoidance, and active blocks use local guidance. The current Expo SDK 57 Android app supplied the regular build 8 bundle. The signed-in flow retained Ampid 1 Elementary when vehicle data was unavailable or a personal mark cut off all eligible walking routes. The rebuilt regular APK is retained at `dist/barangayan-full-dev-client-v8-x86_64.apk`. The evidence includes the observed timing, baseline failures, SQL fixture limits, and steps for the remaining checks. [Phase 6 evidence](evidence/android-novelty/phase-6-2026-12-04/README.md).

## Evacuation center evidence · 4 December 2026

The 30 July 2026 interview with the Ampid I barangay captain identifies four sites on pages 3–6 of *Capstone Interview 2*. The captain described the barangay court and the school in Santa Maria as LGU-recognized, and Sunnyville 4 and Zone 6 as locally used without LGU recognition at the time. The four reference pins fall within the approximate project boundary. Verify the current designation, opening status and appropriate entrances through DRRM before publishing a routable center.

| Interview site | Interview status | Google Maps location and evidence |
| --- | --- | --- |
| Ampid I barangay basketball/covered court | LGU-recognized | [Barangay Hall compound reference](https://www.google.com/maps/place/Pamahalaang+Barangay+Ng+Ampid-1/data=!4m7!3m6!1s0x3397ba2e7f6cf9b3:0x4697187520947bed!8m2!3d14.6810704!4d121.1194032!16s%2Fg%2F11bx443zq2!19sChIJs_lsfy66lzMR7XuUIHUYl0Y), J.F. Diaz Avenue. Google Maps identifies the barangay hall. Confirm the exact court and entrance within the compound. |
| Ampid I Elementary School, Santa Maria Subdivision | LGU-recognized | [Ampid 1 Elementary School](https://www.google.com/maps/place/Ampid+1+Elementary+School/@14.6777963,121.1168121,17z/data=!3m1!4b1!4m6!3m5!1s0x3397ba304a37fcc9:0xd7395afa60ea6e5d!8m2!3d14.6777963!4d121.1168121!16s%2Fg%2F1pzskh20v). The interview calls it Santa Maria Elementary School. The local match is Ampid I Elementary School on Jupiter Street, Santa Maria Subdivision. [DepEd school site](https://sites.google.com/deped.gov.ph/ampid-i-elementary-school/home), [mapped school address](https://mapcarta.com/W857478797). |
| Sunnyville 4 Ynares multipurpose/covered court | Locally used | [Sunnyville 4 Covered Court](https://www.google.com/maps/place/Sunnyville+4+Covered+Court/@14.6787895,121.1202047,17z/data=!3m1!4b1!4m6!3m5!1s0x3397ba2c1043d54b:0x55ccc502ca104015!8m2!3d14.6787895!4d121.1202047!16s%2Fg%2F11hczhb9hl). The provincial records also name the multipurpose building in the subdivision. Confirm which building receives evacuees. [Rizal Province project record](https://www.rizalprovince.ph/old%20database/Bid-Documents/ITB-2018/ITB-15.pdf#page=1). |
| Zone 6 court/multipurpose site | Locally used | [Zone 6 Court](https://www.google.com/maps/place/Zone+6+Court/data=!4m7!3m6!1s0x3397bb0069948e63:0x4ec033c4eded6fc4!8m2!3d14.6847098!4d121.1144731!16s%2Fg%2F11md0t__yt!19sChIJY46UaQC7lzMRxG_t7cQzwE4), Kalayaan, Ampid 1. The court is a mapped reference. Confirm the specific multipurpose building and entrance used during evacuation. |

The checked-in Ampid I Elementary placeholder is about 910 metres from the school listing. Reconcile the placeholder and the rest of the seed roster with this interview and current DRRM records before using them in the boundary-only routing pack.

**Roster update · 4 December 2026.** Migration `0156_ampid_i_evacuation_center_roster.sql` and the local seed contain the four interview sites with distinct pin colors. The migration preserves the existing school and hall records and their reviewed entrances, leaves the newly listed sites' operational availability unknown, and archives five excluded records through the existing archive field. The local rehearsal passed. After explicit production authorization, the shared Barangayan database applied `0156` alone. Read-only checks verified four records for the Admin Web catalog, four matching records and colors through both Resident Android read scopes, and four centers with five archive tombstones in routing revision 21. The native screen check remains pending.

## Evidence and reporting

Earlier routing, configuration, oracle, and emulator runs are indexed under [Android novelty evidence](evidence/android-novelty). [Phase 3 data provenance](evidence/android-novelty/phase-3-2026-12-02/README.md) documents the synthetic companion. [Phase 4 historical verification](evidence/android-novelty/phase-4-2026-12-02/README.md) documents earlier UI and route behavior. Use those results to guide regular-client verification and list the current build and data identities for each claimed acceptance result.

Use the 22 listed gates as the progress denominator. Report verified gates, incomplete work, current phase percentage, overall progress and next-phase readiness. Update results after testing on the regular client. Phases 5 and 6 remain awaiting implementation authorization.
