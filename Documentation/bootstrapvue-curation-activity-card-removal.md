# Phase 16: Replace the CurationActivityDetail card shell

## Card Inventory

The complete active-source search corrected the earlier inventory: there were **seven** `b-card` source occurrences, not five. Phase 15's five Vue consumers were correct, but its inventory omitted two Blade templates. Both templates are referenced by application controllers.

| Consumer | Before | After |
| --- | --- | --- |
| `resources/js/components/curation_activities/CurationActivityDetail.vue` | 1 `b-card` | Native card |
| `resources/js/components/curation_groups/CurationGroupDetail.vue` | 1 | 1, unchanged |
| `resources/js/components/curation_groups/CurationGroupList.vue` | 1 | 1, unchanged |
| `resources/js/components/attestations/AttestationForm.vue` | 1 | 1, unchanged |
| `resources/js/components/notes/NotesList.vue` | 1 | 1, unchanged |
| `resources/views/curation_activities/index.blade.php` | 1 | 1, unchanged |
| `resources/views/attestations/attestation.blade.php` | 1 | 1, unchanged |

After this phase, **six active consumers remain: four Vue components and two Blade templates**. These are source occurrences, not the number of rendered cards; conditions and loops can affect the latter. No explicit application `b-card-header`, `b-card-body`, or `BCard` imports were found. CardPlugin has one import and one registration. Searches cover resources (including Blade), application PHP, routes and configuration; historical documentation, tests, spike source and installed/generated dependency implementations do not determine plugin removal.

## Previous Behavior

The original `b-card` had no props or conditional visibility. BootstrapVue's defaults supplied a `div.card`, a `div.card-header` for the header slot, and a `div.card-body` around the default slot. There were no images, footer, variants, overlays, custom card classes or card events.

The header contains `.d-flex.justify-content-between` and `h3.mb-0`. Its anchor is labeled **Curation Activities** and links to `/curation-activities`, followed by ` - {{group.name}}`. The body contains a section, a semantic header with `h4` displaying `{{group.assignments.length}} Volunteers`, and GroupVolunteerInfo receiving the same `group.assignments` array. The child is unconditional, including when that array is empty.

`initialGroup` defaults to `{name: 'loading...', assignments: []}`. An immediate watcher assigns it to the local `group` and updates the group when the prop changes. Reactive assignment changes update the count and child prop. This component does not fetch data or define a separate error display; those behaviors were not added. The existing initialization, watcher, formatting helpers and other script content are preserved byte-for-byte.

## Native Replacement

Only the template shell changed:

```html
<div class="card">
    <div class="card-header">
        <!-- Existing heading/link content -->
    </div>
    <div class="card-body">
        <!-- Existing section/count/GroupVolunteerInfo -->
    </div>
</div>
```

Bootstrap 4 continues to supply the same borders, padding, header background and layout. Existing inner classes, link binding, heading text, count wording and child prop binding remain unchanged. A before/after render comparison confirms identical element/text/attribute output after ignoring empty comment placeholders and between-element whitespace, and identical child assignments. BootstrapVue's unused image/title/footer comment placeholders are unnecessary in the native structure. No generic card component, stylesheet, dependency or Bootstrap version change was introduced.

## Nested Component Boundary

GroupVolunteerInfo and its table/pagination implementation were not edited. The new tests stub only that nested component with an explicitly declared `assignments` prop and verify that the exact parent array reaches it. They do not mount its tables, pagination or nested controls. The actual card component's script, including its watcher, runs in the tests without a CardPlugin registration or BCard stub.

## Accessibility

Structural elements remain divs, without new ARIA roles. The existing h3 heading and h4 volunteer-count heading remain in the same order. The anchor retains its real `href`, visible label and default keyboard focusability; no tabindex override was added. The count still includes the word “Volunteers,” including the existing `1 Volunteers` wording. No meaningful semantic content is removed. DOM checks cover these properties; no new visual or screen-reader acceptance session was performed.

## CardPlugin

CardPlugin's import and registration are unchanged because six active consumers remain. All **15 BootstrapVue plugin registrations** remain intact. ProgressPlugin and BadgePlugin stay removed from earlier phases. BootstrapVue itself remains installed, and BootstrapVueNext remains confined to the Phase 13 spike rather than the root app.

## Tests

Before edits, the **36-test baseline** and development build passed. The earlier disposable workspace's build/test inputs were compared to the Phase 16 starting snapshot; its sole difference was the previously noted TrainingSessionList EOF whitespace, which was synchronized before baseline verification. No developer source was changed for that synchronization.

Three focused tests are added in `tests/Js/curation-activity-card.spec.js`:

1. Native card/header/body structure, preserved heading/link/classes, count and exact assignments prop, without BootstrapVue card registration.
2. Default `loading...` name, zero volunteers and an unconditional child receiving an empty array.
3. Immediate group initialization, subsequent prop replacement, reactive assignment-count updates and unchanged link destination.

| Check | Result |
| --- | --- |
| Previous baseline | 36 passing |
| New focused group independently | 3 passing |
| Full suite, America/New_York | **39 passing** |
| Full suite, UTC | **39 passing** |

## Build Verification

Verification uses a fresh `%TEMP%/ccdb-phase16/workspace` copied from the actual working tree, including earlier uncommitted work. Root packages, lockfile, Vue/`@vue/compat`, Bootstrap 4 and Mix configuration are unchanged. Node 22.23.2 / npm 12.2.0 are used.

| Check | Result |
| --- | --- |
| Clean `npm ci --no-audit --no-fund` | Pass: 1,308 packages from the unchanged lockfile |
| Development build | Pass: six existing warnings |
| Development runtime asset smoke | Pass: all 44 async components, 25 lazy chunk requests, 27 manifest entries and 27 source maps |
| Production build | Pass: Mix compiled successfully |
| Production runtime asset smoke | Pass: all 44 async components, 25 lazy chunk requests, 27 manifest entries and 27 source maps; root/current-user/loading/SIRS checks pass, zero smoke warnings |

The asset smoke also checks root-template compilation/startup, current-user initialization, loading-class updates and the existing SIRS DOM/widget fixture. Development smoke retains five existing warning categories. npm 12 reported its default blocked install scripts for bootstrap-vue, ejs and purifycss-webpack, as in earlier phases; no install-script policy or dependency changes were introduced. Existing dependency deprecation notices remain. No generated assets or dependencies are copied back to the developer workspace.

## Warning Impact

A before/after diagnostic renders the actual SFC template and script with identical group data, stubbing GroupVolunteerInfo. CardPlugin is deliberately registered in both diagnostic runs so the comparison isolates the card template from plugin initialization. No nested table/pagination warnings enter this probe.

The original path emits `COMPONENT_FUNCTIONAL` and `INSTANCE_LISTENERS` warnings for BCard/BCardHeader/BCardBody, plus related `GLOBAL_EXTEND` warnings. These card-path warnings disappear in the native render. The captured diagnostic warning count drops from 11 to 4; remaining messages concern plugin initialization, the Test Utils root and runtime template compilation. The independently run focused tests likewise retain only unrelated harness/stub warnings. No warning suppression or compat configuration change was added. This comparison does not claim that the entire application or its remaining cards/tables are warning-free.

## Recommended Next Phase

**Exactly one next migration: the card shell in `resources/views/curation_activities/index.blade.php`.** Replace its static `b-card title="Curation Activities"` with equivalent native Bootstrap 4 card/body/title markup, preserving the existing CurationActivityList and its `initial-activities` binding. Test the Blade/root-template boundary with the nested list isolated. Do not modify the list, controller or other remaining cards. CardPlugin must remain for the other consumers. This batch has not begun.

## Git Review

Before changes, `%TEMP%/ccdb-phase16` captured the full short status, a byte copy of `.git/index`, raw staged entries and hashes of all starting tracked/untracked files (`status`, `index-file`, `index`, `hashes.json`). Earlier modernization work is not attributed to this phase.

Phase 16-only paths:

- `resources/js/components/curation_activities/CurationActivityDetail.vue`: native template shell only; script and EOF preserved.
- `tests/Js/curation-activity-card.spec.js`: three focused tests.
- `Documentation/bootstrapvue-curation-activity-card-removal.md`: this report.

Implementation diff summary: **one existing file, 12 insertions and 10 deletions**, plus the new test and report. Most template changes are the body wrapper and its indentation.

Scoped status:

```text
 M resources/js/components/curation_activities/CurationActivityDetail.vue
?? tests/Js/curation-activity-card.spec.js
?? Documentation/bootstrapvue-curation-activity-card-removal.md
```

Final preservation checks confirm that the raw staged entries are identical, CurationActivityDetail is the only changed starting file, and the new test/report are the only additions. All other starting file hashes, including public assets, packages/lockfiles, plugin registration and GroupVolunteerInfo, are unchanged. `git diff --check` passes with existing line-ending conversion notices; the new test/report have no trailing whitespace.

No commit was created, and all Phase 16 edits remain unstaged. Bootstrap 4 and `@vue/compat` remain active. CardPlugin remains registered. BootstrapVueNext is not added to the root application. Survey/admin/backend implementations, other cards and earlier progress/badge changes remain untouched.
