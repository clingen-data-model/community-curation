# Phase 18: CurationGroupList card shell removal

## Card Inventory

Searching active `resources/` source for `<b-card`, `BCard`, and `CardPlugin` confirmed five consumers before this phase and four afterward. Only `resources/js/components/curation_groups/CurationGroupList.vue` was migrated.

Remaining consumers:

- `resources/js/components/curation_groups/CurationGroupDetail.vue`
- `resources/js/components/attestations/AttestationForm.vue`
- `resources/js/components/notes/NotesList.vue`
- `resources/views/attestations/attestation.blade.php`

There are no additional explicit BCard imports or card subcomponent tags in active application source.

## Previous Contract

The outer plain div contained `<b-card title="Curation Groups">`. Installed BootstrapVue 2.23.0 renders this as `div.card > div.card-body`, with `h4.card-title` before its default slot. There were no header/footer slots, variants, conditional card content, or extra card classes.

Content order was the labelled search input and top pagination in a flex row, provider-driven b-table, then a second flex row with bottom pagination. Both pagination controls use small sizing, hidden end buttons, and `pl-3 mb-0`; the flex rows retain `d-flex justify-content-between mb-2 p-0 filter-row`. Search retains its label, input ID, placeholder, and form-control classes. Navigation is handled by the table's row-clicked listener.

## Native Replacement

The existing outer div now contains a native `div.card > div.card-body > h4.card-title` with the title **Curation Groups**. The original slot content follows the title, with indentation adjusted for the extra native body div. No generic component, styling rule, dependency, or child API was introduced.

An isolated old/new rendering with table and pagination stubs produced equivalent HTML after removing empty comment nodes and inter-element whitespace.

## Table Boundary

The entire script is unchanged. A source comparison also confirmed that every line of the nested controls is unchanged apart from indentation and removal of five existing trailing spaces on reindented lines. This includes fields, provider function binding, `.sync`, sort/page/filter bindings, sorting and row-click listeners, and both pagination controls.

Provider API queries, response mapping, callback invocation, loadingGroups state, total-row handling, page resets, and navigation remain unchanged. Existing provider/table tests continue to run; the two new tests never invoke the provider or mount table/pagination internals.

## Accessibility

The existing h4 heading level and visible title are preserved. Structural divs receive no ARIA roles. The Search label still references `filter-input`. Table and pagination components and their accessibility behavior are untouched; their internals are outside this shell migration.

## CardPlugin

CardPlugin remains imported and registered in `resources/js/register_bootstrapvue_plugins.js` for the four consumers listed above. The plugin registry is unchanged. ProgressPlugin and BadgePlugin remain removed.

## Tests

- Previous total: **41**, confirmed on the unchanged baseline in America/New_York.
- Added: **2** shell/boundary tests in `tests/Js/curation-group-list-card.spec.js`.
- America/New_York: **43 passing**.
- UTC: **43 passing**.

The focused tests mount the actual component without CardPlugin/BCard, assert native structure/title and control order, preserve the search label/classes, and verify table/provider identity plus both pagination bindings before and after filter/sort/page state changes. Table and pagination are explicit stubs. Temporary warning probes are not part of the permanent test count.

The initial test attempt using the developer workspace's stale node_modules failed because webpack 4 rejected the webpack 5 output configuration. The clean locked install passed the baseline and final tests. The developer's installed packages were not replaced.

## Build Verification

Verification uses `%TEMP%/ccdb-phase18/workspace`, copied from the starting working tree, with the Phase 18 component and tests then overlaid. Node 22.23.2 / npm 12.2.0.

- `npm ci --no-audit --no-fund`: passed, 1,308 packages. The initial sandbox attempt encountered npm cache EACCES; the approved retry succeeded. Existing deprecation notices and npm's default blocking of three install scripts remain unchanged.
- Baseline development build: passed, six existing warnings.
- Development build: passed, the same six existing warnings.
- Production build: passed, webpack compiled successfully (27.46 seconds).
- Development and production runtime asset smoke: passed. Both resolve **44 async components**, load **25 lazy chunks**, validate **27 manifest entries / 27 source maps**, and pass compiler/root startup, current-user, loading-class, and SIRS fixture checks.
- Smoke warning counts: five existing development warnings; zero production warnings.

Logs are under `%TEMP%/ccdb-phase18`: `npm-ci-approved.log`, `baseline-clean-tests.log`, `baseline-development.log`, `tests-ny.log`, `tests-utc.log`, `development.log`, `production.log`, `dev-smoke.log`, and `prod-smoke.log`. The only subsequent component cleanup removed trailing spaces from five reindented template lines; the script and template semantics are unchanged.

All build outputs remain in the disposable workspace. The smoke is a jsdom bundle/DOM integration check, not authenticated browser acceptance.

## Warning Impact

Fresh-process probes mounted the same SFC before and after with identical table/pagination stubs and BCard available in both. Captured render warnings decreased from 12 to 3: three GLOBAL_EXTEND, three COMPONENT_FUNCTIONAL, and three INSTANCE_LISTENERS warnings associated with the BCard/BCardBody/BCardTitle render chain disappeared.

The remaining probe warnings are RENDER_FUNCTION from Test Utils, CONFIG_WHITESPACE from the stub template compiler, and ATTR_FALSE_VALUE from the diagnostic stub's sort-desc attribute. These counts describe this isolated probe, not the entire application. Import-time BootstrapVue messages, table/pagination compatibility behavior, `.sync`, and existing build warnings were not changed or suppressed. The permanent tests do not import BCard.

## Recommended Next Phase

Migrate only the signed-attestation message card in `resources/views/attestations/attestation.blade.php`. It is a simple untitled `.card.lead` shell; preserve the signed-state condition, message, and both user-dependent navigation branches. This next phase has not begun.

## Git Review

Phase 18-only files:

- `resources/js/components/curation_groups/CurationGroupList.vue`
- `tests/Js/curation-group-list-card.spec.js`
- `Documentation/bootstrapvue-curation-group-list-card-removal.md`

The component diff is 47 insertions / 44 deletions, mostly indentation; ignoring whitespace, only the card shell/title changes. The test and this report are new files. Starting status, raw Git index, staged entries, and hashes of 1,091 starting files were saved under `%TEMP%/ccdb-phase18` before editing.

Final file-hash comparison found only the scoped component changed among the starting files, plus the new test and report. Both the raw Git index bytes and all staged entries match their saved snapshots. Public assets, dependency manifests/locks, plugin registration, and all other starting files retain their hashes. `git diff --check` passes; Git still reports pre-existing line-ending notices for four unrelated files.

Scoped status:

```text
 M resources/js/components/curation_groups/CurationGroupList.vue
?? Documentation/bootstrapvue-curation-group-list-card-removal.md
?? tests/Js/curation-group-list-card.spec.js
```

All Phase 18 changes are unstaged. Existing staging and unrelated working changes are preserved.

No commit is created. Bootstrap 4.6.2 and Vue/@vue/compat 3.5.44 remain active. CardPlugin remains registered while needed. BootstrapVueNext is not added to the root app. Survey/admin/backend behavior and the other card consumers are unchanged. Earlier modernization changes are outside this phase.
