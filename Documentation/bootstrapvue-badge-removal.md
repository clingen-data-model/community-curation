# Phase 15: Remove BootstrapVue badge usage

## Badge Inventory

The complete active application search (`resources`, `app`, `routes`, `config`) found exactly four badge tags and one plugin import/registration pair before changes:

| Location | Before | After |
| --- | --- | --- |
| `TrainingSessionList.vue` tab titles | 2 `b-badge`, explicit `variant="light"`, `ml-1` | 2 native `span.badge.badge-light.ml-1` |
| `AssignmentCard.vue` heading and assignment rows | 2 `b-badge`, no variant prop | 2 native `span.badge.badge-secondary` |
| `register_bootstrapvue_plugins.js` | BadgePlugin import and registration | Both removed |

No other active `b-badge`/`BBadge` use or badge configuration override was found. The four source occurrences include the assignment-row badge, which can render once per assignment. Counts describe source tags, not the number of badges on every page.

Tests had no badge usage before this phase; the new tests exercise native markup without BadgePlugin. Historical references remain in the Phase 8 audit and Phase 14 report. Phase 13 spike source has no badge use and remains isolated. Installed BootstrapVue/BootstrapVueNext distributions and historical generated bundles still contain badge implementations; these are dependency/output references, not additional active root-application consumers. Dependencies and public outputs were not edited.

## TrainingSessionList

The two badge tags became ordinary spans with `badge badge-light ml-1`. They remain in their original tab-title slots, immediately after **Upcoming** and **Past**, and still interpolate `sessions.length` and `pastSessions.length`. Counts update with those arrays. Neither badge has a conditional, so zero remains visible as `0`.

Light styling, left margin, labels, whitespace placement, and accessible text are preserved. No tabs, table fields/sorting, fetching, lifecycle hooks, modals, or session business logic changed.

## AssignmentCard

Both badges became `span.badge.badge-secondary`. Inspection of BootstrapVue 2.23.0's installed badge implementation confirmed that its default tag is `span` and its default variant is `secondary`. Neither application usage had a variant prop, dynamic class binding, or configuration override. There is therefore **no dynamic color mapping to port**: changing status text must continue to leave the badge secondary.

The heading still renders `volunteer.volunteer_status.name`; each assignment row still renders `asn.status.name`. The existing assignment loop, `hasAssignments` branch, volunteer type text, activity name, role/permission controls, and modal/form behavior remain unchanged. With no assignments, the volunteer badge remains and no assignment badge is rendered. No general badge wrapper was introduced.

## Accessibility

The previous non-link badges already rendered spans. The replacement retains the same visible/readable text and span semantics, with no new roles, live regions, focus targets, or `aria-hidden` attributes. Status is expressed in words, not color alone. Counts remain next to their tab labels. There was no badge-specific tooltip, link, or accessible label to migrate.

A before/after probe rendered the four actual badge template nodes with representative data. The resulting HTML was identical, including the light/secondary classes and training margins. This verifies DOM equivalence; no new visual or screen-reader session was performed.

## BootstrapVue Dependency Removal

After the replacement, the active application contains no `b-badge`, `BBadge`, or `BadgePlugin` references. Only the BadgePlugin import and `app.use(BadgePlugin)` call were removed in this phase. ProgressPlugin remains removed from Phase 14.

**15 plugins remain:** Card, Collapse, Dropdown, FormCheckbox, FormDatepicker, FormInput, FormTimepicker, FormRadio, Icons, InputGroup, Modal, Pagination, Popover, Tabs, and Table. Their registrations are unchanged. BootstrapVue remains installed for these controls; Bootstrap 4.6.2 remains the active stylesheet.

## Tests

Before edits, the current **32-test baseline passed**, and the development build passed with six existing warnings. That baseline ran in the previous disposable workspace after its resources, JS tests, root packages/lockfile and Mix configuration were hash-compared against the starting tree: no mismatches.

Four narrowly scoped tests were added in `tests/Js/badges.spec.js`:

1. Upcoming/past counts render in the correct tab titles, update with their respective arrays, and preserve light styling and `ml-1`.
2. Both zero counts stay visible, including after a nonempty list becomes empty.
3. Volunteer and assignment status text updates for representative active/trained/retired values while retaining secondary styling and the activity label.
4. An empty assignment list retains only the volunteer-status badge and does not create a row badge.

Tests use the actual component render/data contracts. TrainingSessionList's unrelated mounted HTTP/popstate hook is omitted in the test boundary; tab stubs render only the title slots, and tables/modals are stubbed. AssignmentCard uses its actual computed/watched props and the application's `UserAptitudeCollection`, with unrelated children and role context isolated. No production logic was changed for testing. BadgePlugin is not registered or stubbed. Assertions verify native spans, classes, text, visibility and unchanged presentation-only semantics.

| Verification | Result |
| --- | --- |
| Previous suite | 32 passing |
| New badge group independently | 4 passing |
| Full suite, America/New_York | **36 passing** |
| Full suite, UTC | **36 passing** |

## Build Verification

The fresh disposable workspace is `%TEMP%/ccdb-phase15/workspace`, copied from the starting working tree, including all earlier uncommitted modernization work. Node 22.23.2 and npm 12.2.0 were used. No application packages or lockfiles changed.

| Check | Result |
| --- | --- |
| Clean `npm ci --no-audit --no-fund` | Pass: 1,308 packages installed from the unchanged lockfile |
| Development build | Pass: six existing warnings |
| Development runtime asset smoke | Pass: 44 async components resolve, 25 lazy chunk requests, 27 manifest entries and 27 source maps |
| Production build | Pass: webpack compiled successfully |
| Production runtime asset smoke | Pass: all 44 async components, 25 lazy chunk requests, 27 manifest entries and 27 source maps; root/current-user/loading/SIRS checks pass, zero smoke warnings |

The asset smoke also verifies root-template compilation/startup, current-user initialization, loading-class changes, and the SIRS DOM/widget fixture. npm's existing dependency deprecation notices remain. npm 12 reported its default blocked install scripts for bootstrap-vue, ejs and purifycss-webpack; no script-policy changes were made. Installation used the previously authorized npm cache access.

All dependency installation, bundles, manifest changes and source maps remain in disposable workspaces. No generated assets were copied back into the developer workspace. Bootstrap 4, Vue/`@vue/compat` 3.5.44, Vuex 4.1.0, Mix 6 and webpack 5 remain unchanged; BootstrapVueNext is not a root dependency.

## Warning Impact

The before/after probe extracts the four actual badge nodes from the source templates and renders them with identical data and the same compat/Test Utils setup. It deliberately registers BadgePlugin in both diagnostic runs to isolate the template replacement from plugin initialization.

The original nodes emitted `COMPONENT_FUNCTIONAL` naming `BBadge`, `INSTANCE_LISTENERS` with a `BBadge` trace, and a related `GLOBAL_EXTEND` warning. These disappear for native spans. The captured diagnostic warning list decreased from seven to four; remaining messages concern the diagnostic plugin/harness/runtime-template setup. The real application no longer registers BadgePlugin.

Other BootstrapVue and test-stub compat warnings remain, including model/attribute warnings in the focused training test. No unrelated warning suppression or compat configuration change was added. The development build retains its six pre-existing warnings, and development asset smoke retains five warning categories. This phase does not make the application globally warning-free.

## Recommended Next Phase

**Exactly one small batch: replace the single BootstrapVue card shell in `curation_activities/CurationActivityDetail.vue` with native Bootstrap 4 card/header/body markup.** Preserve its heading link, volunteer count and nested GroupVolunteerInfo contract; isolate the nested table in tests. Leave its data behavior and all other cards, icons and controls unchanged.

A fresh source search found five active `b-card` occurrences: CurationActivityDetail, CurationGroupDetail, CurationGroupList, AttestationForm and NotesList. The proposed first shell has no dynamic card variant or complicated card API, making it a bounded follow-up. CardPlugin must remain for the other consumers. This next batch has not begun.

## Git Review

Before edits, the full short status, a byte copy of `.git/index`, raw staged entries and hashes of tracked/untracked source files were saved under `%TEMP%/ccdb-phase15` (`status`, `index-file`, `index`, `hashes.json`). Existing staged and unstaged work was preserved.

Phase 15-only files:

| File | Change |
| --- | --- |
| `resources/js/components/training_sessions/TrainingSessionList.vue` | Two badge-tag replacements |
| `resources/js/components/volunteers/partials/AssignmentCard.vue` | Two badge-tag replacements |
| `resources/js/register_bootstrapvue_plugins.js` | Remove only BadgePlugin import/registration |
| `tests/Js/badges.spec.js` | Four new focused tests |
| `Documentation/bootstrapvue-badge-removal.md` | This report |

Implementation diff against the Phase 15 starting files: **four lines replaced and two registration lines removed**. Original end-of-file formatting in TrainingSessionList is retained. The new tests and report are additions. A raw `git diff` against the index also includes Phase 14's already-unstaged ProgressPlugin removal, which is not part of this phase.

```text
TrainingSessionList.vue              2 insertions, 2 deletions
AssignmentCard.vue                   2 insertions, 2 deletions
register_bootstrapvue_plugins.js     0 insertions, 2 deletions
Phase 15 implementation total        4 insertions, 6 deletions
```

Scoped final `git status --short`:

```text
MM resources/js/components/training_sessions/TrainingSessionList.vue
MM resources/js/components/volunteers/partials/AssignmentCard.vue
MM resources/js/register_bootstrapvue_plugins.js
?? tests/Js/badges.spec.js
?? Documentation/bootstrapvue-badge-removal.md
```

The first-column `M` entries belong to earlier staged modernization work; the new changes are only in the working tree. Final preservation checks compare staged entries and starting file hashes, rather than treating the whole uncommitted diff as Phase 15.

Final checks confirm identical staged entries, exactly the three intended changed starting files, and only the two new test/report files. Existing public assets, packages/lockfiles and all other starting files retain their original hashes. `git diff --check` passes; Git prints line-ending conversion notices, but no whitespace errors. The new test/report files have no trailing whitespace.

No commit was created. All Phase 15 changes remain unstaged. Bootstrap 4 and `@vue/compat` remain active, BootstrapVueNext remains outside the root app, and survey/admin/backend implementations are unchanged. Phase 14 progress work and the Phase 13 spike are unchanged.
