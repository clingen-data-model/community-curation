# Phase 21: CurationGroupDetail card removal

## Card Inventory

Searching active `resources/` source for `<b-card`, `BCard`, and `CardPlugin` confirmed **two consumers before, one after**. Only `resources/js/components/curation_groups/CurationGroupDetail.vue` changed in application source. The remaining consumer is `resources/js/components/attestations/AttestationForm.vue`; no other explicit BCard imports or card subcomponent tags remain.

## Previous Contract

The outer b-card carried `curation-group-detail`. Its header slot contained `div.d-flex.justify-content-between > h3.mb-0`, with the Curation Groups link followed by the group name. BootstrapVue supplied the outer card, header wrapper, and default body wrapper.

The body contained three sections, in order:

1. A lead section with the existing definition list for curation activity, working group, accepting-volunteers status, and URL.
2. A volunteer-count h4 and GroupVolunteerInfo only when `group.assignments.length > 0`.
3. A Notes h4 and unconditional NotesList.

The header URL/type, activity link, metadata labels, fallback text, spacing classes, default loading name, and immediate initialGroup watcher are preserved.

## Native Replacement

The root is now `div.card.curation-group-detail`, containing `div.card-header` and `div.card-body`. The existing header contents remain inside the header wrapper; all default content remains inside the body in its original order. No title, footer, component abstraction, CSS rule, dependency, or child API was added.

The script is byte-identical to the starting snapshot. A source comparison confirms all content and directives outside the shell are unchanged, apart from indentation/trailing whitespace on reindented lines. The existing `initalGroup` spelling in data initialization is untouched; the immediate watcher still supplies group state.

## Child Boundaries

GroupVolunteerInfo still receives the exact `group.assignments` array. NotesList still receives the literal notable-type attribute and `group.id` as notable-id. The literal attribute contains two backslashes in the current template; tests preserve that existing value rather than changing it during a shell migration.

Both child implementations, their tables/note APIs, and their accessibility behavior are untouched. Focused tests use explicit child stubs so they do not mount tables, forms, modals, or initiate network calls.

## Conditional Behavior

The exact `group.assignments.length > 0` condition remains. Tests cover populated assignments, zero assignments, prop replacement, and reactive array insertion/removal, checking count text, child presence/absence, and array identity. NotesList stays present in both volunteer branches.

The default group still displays loading text, activity link `/curation-activities/0`, zero volunteers, and no volunteer child. It still has no id, so the default NotesList notable-id remains undefined. No new default value or loading condition was introduced.

## Accessibility

The existing h3 header and h4 section hierarchy are preserved, as are the header/activity anchors, volunteer count text, definition-list semantics, and child order. Structural card/header/body divs have no new ARIA roles. Tests confirm the header anchor remains keyboard-focusable with its original destination.

## CardPlugin

CardPlugin remains imported and registered in `resources/js/register_bootstrapvue_plugins.js` for the single remaining AttestationForm consumer. The registry is unchanged. ProgressPlugin and BadgePlugin remain removed. CurationGroupDetail's permanent tests require neither BCard nor CardPlugin.

## Tests

- Starting frontend baseline: **49 passing** in America/New_York.
- Added: **3 focused tests** in `tests/Js/curation-group-detail-card.spec.js`.
- America/New_York: **52 passing**.
- UTC: **52 passing**.
- Relevant PHP/Blade baseline and final check: **3 tests / 26 assertions passing** on PHP 8.4.16.

The focused cases cover populated native structure/header/sections and exact child props, loading defaults, and prop/reactive changes through both volunteer branches. Metadata fallbacks and the unconditional notes contract are also checked.

PHP checks use `php vendor/bin/phpunit tests/Unit/SignedAttestationBladeCardTest.php --no-progress --do-not-cache-result` with the existing developer-workspace vendor tree. Those isolated Blade tests do not bootstrap application/database services or generate view-cache assets.

## Build Verification

The starting working tree was copied to `%TEMP%/ccdb-phase21/workspace`; the scoped component/test changes were overlaid after the baseline. Clean `npm ci --no-audit --no-fund` passed using the unchanged lock (Node 22.23.2 / npm 12.2.0). Existing deprecation notices and npm's default blocked install scripts remain unchanged.

- Baseline development build: passed with six existing warnings.
- Final development build: passed with the same six existing warnings.
- Development runtime smoke: passed, resolving 44 async components and loading 25 lazy chunks; 27 manifest entries/maps are valid. Root/compiler, current-user, loading-class, and SIRS fixture checks pass. Five existing smoke warnings remain.
- Production build: passed; webpack compiled successfully in 26.60 seconds.
- Production runtime smoke: passed with zero warnings. All 44 async components resolve; 25 lazy chunks, 27 manifest entries/maps, root/compiler, current-user, loading-class, and SIRS fixture checks pass.

Frontend tests/builds run in this clean disposable workspace, and generated assets are not copied into the developer workspace. Smoke is a jsdom bundle/DOM integration check, not authenticated browser acceptance. Logs are under `%TEMP%/ccdb-phase21`: `npm-ci-approved.log`, `baseline-tests.log`, `baseline-development.log`, `focused.log`, `tests-ny.log`, `tests-utc.log`, `development.log`, `dev-smoke.log`, `production.log`, and `prod-smoke.log`.

## Warning Impact

A fresh-process diagnostic mounted the populated component before and after, with BCard available in both and the two child components stubbed. DOM output is equivalent after removing empty comments and inter-element whitespace. Captured render warnings decrease **8 to 1**: two GLOBAL_EXTEND, two COMPONENT_FUNCTIONAL, and three INSTANCE_LISTENERS warnings from the BCard/header/body render chain disappear. The remaining RENDER_FUNCTION warning comes from the test harness.

These counts apply to the isolated diagnostic, not the entire app. Import-time plugin messages, real nested-child warnings, and other compat behavior were neither suppressed nor addressed. Temporary probes are not counted as permanent regression tests.

## Recommended Next Phase

Replace the final BootstrapVue card in `AttestationForm.vue` and remove CardPlugin if no consumers remain. This next phase has not begun.

## Git Review

Phase 21-only files:

- `resources/js/components/curation_groups/CurationGroupDetail.vue`
- `tests/Js/curation-group-detail-card.spec.js`
- `Documentation/bootstrapvue-curation-group-detail-card-removal.md`

The component diff is 36 insertions / 34 deletions, mostly indentation; ignoring whitespace, only the shell/header/body mapping changes. The test and this report are new. Starting status, raw index, staged entries, and hashes of 1,098 starting files were captured before editing.

Final hash verification found only the scoped component changed among the starting files, plus the new test and report. Raw index bytes and staged entries match their snapshots exactly. Existing public assets, dependency manifests/locks, plugin registration, and every other starting file retain their hashes. `git diff --check` passes with pre-existing line-ending conversion notices for unrelated files.

Scoped status:

```text
 M resources/js/components/curation_groups/CurationGroupDetail.vue
?? Documentation/bootstrapvue-curation-group-detail-card-removal.md
?? tests/Js/curation-group-detail-card.spec.js
```

Existing staging and unrelated working changes are preserved.

No commit is created. Phase 21 changes remain unstaged. Bootstrap 4.6.2 and Vue/@vue/compat 3.5.44 remain active. BootstrapVueNext remains outside the root app; CardPlugin remains while AttestationForm needs it. Child components, AttestationForm, dependency manifests/locks, survey/admin/backend functionality, and unrelated modernization work are unchanged by this phase.
