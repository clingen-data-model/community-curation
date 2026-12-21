# Vue 3 compatibility runtime bridge — Phase 12

Verified on 2026-10-15. Automated Phase 12 verification is complete. This is a migration-build bridge, not native Vue 3 completion. Authenticated browser acceptance remains a separate manual gate below.

## Resumed Work Record

At the latest resume, all 16 modified and four new Phase 12 files listed in Git Review were already present. Recovery inspected Git status, the working diff, cached diff, package requirements/lock, root and registration code, Vuex/compat configuration, tests and this existing report. The index and file hashes were snapshotted again before further edits.

Already completed before that resume: dependency resolution, final clean install (1308 packages), root/async/Vuex/BootstrapVue changes, the CKEditor adapter change, initial regression additions and successful development compilation. Verification was incomplete: the expanded suite had 28 passing tests and one modal-transition timeout; the bundle smoke had reached source-map checking but treated an embedded upstream Bootstrap map comment as an emitted map. Production and final UTC verification were still outstanding. The report correctly still contained in-progress markers.

Completed during this resumed run: corrected only the test harness and asset checker, ran 29 tests successfully in both timezones, passed development and production asset checks, completed production compilation, inventoried final warnings, verified preservation and finished this report. The modal test now runs actual transition hooks with a jsdom animation clock instead of Vue Test Utils' default transition stub. The map checker uses the final emitted bundle directive, rather than upstream dependency comments embedded inside the bundle. No dependency, application, store, layout or configuration migration was repeated or changed during this latest resume.

Additional file edits during this resumed run: `tests/Js/setup.js`, `tests/Js/runtime-bridge.spec.js`, `tests/Js/runtime-assets-smoke.js`, and this report. All other pre-resume files remain byte-identical to that resume snapshot.

## Runtime Result

| Package | Bridge version |
| --- | --- |
| Vue / @vue/compat / @vue/compiler-sfc | 3.5.44, aligned exactly |
| Vuex | 4.1.0 |
| BootstrapVue | 2.23.0 |
| Bootstrap | 4.6.2, unchanged |
| Laravel Mix / webpack | 6.0.49 / 5.99.9, unchanged |
| CKEditor Vue adapter / Classic build | 3.0.0 / 19.0.2 |
| vue-loader / Vue Test Utils | 17.4.2 / 2.5.1 |

Node 22.23.2 and npm 12.2.0 were used. Laravel, PHP, Passport, backend routes and schemas were not changed.

## Dependency Changes

| Direct requirement | Before | After | Reason |
| --- | --- | --- | --- |
| `vue` | 2.7.13 | 3.5.44 | Vue 3 bridge runtime |
| `@vue/compat` | absent | 3.5.44 | Migration runtime, exact match to Vue |
| `@vue/compiler-sfc` | transitive only | 3.5.44 direct | Matching Vue 3 SFC compiler |
| `vue-template-compiler` | 2.7.13 | removed | Vue 2 compiler replaced |
| `vuex` | 3.6.2 | 4.1.0 | Vue 3 store installation/reactivity |
| `bootstrap-vue` | 2.22.0 | 2.23.0 | Minimum documented migration-build release |
| `vue-loader` | 15.10.0 | 17.4.2 | Vue 3 SFC compilation on webpack 5 |
| `@vue/test-utils` | ^1.0.0-beta.30 (locked 1.3.0) | 2.5.1 | Mount/assert Vue 3 components |
| `@ckeditor/ckeditor5-vue` | ^1.0.1 (locked 1.0.3) | 3.0.0 | Compatible instance storage and Vue 3 adapter APIs |

All bridge requirements are exact versions. No Bootstrap 5, BootstrapVueNext, Vite, Vue Router, Pinia or editor-feature packages were introduced. The Classic editor requirement and locked 19.0.2 build remain unchanged; no license-key integration was added.

Lock resolution was targeted to these requirements. Updated transitive packages include Vue's runtime/compiler family, Vuex devtools integration, BootstrapVue's js-cookie dependency, and Test Utils' formatting dependencies (js-beautify/editorconfig/glob/nopt/prettier and their helpers). These are consequences of the requested package changes, not a broad security update. Two nested Vue 2.7.16 copies remain in the dependency graph beneath legacy packages (BootstrapVue and vue-date-pick); their presence is not evidence that the app runs Vue 2. The webpack alias redirects `vue` imports to compat. The Node test setup applies the same resolution rule to nested dependencies, avoiding mixed Vue 2/Vue 3 VNodes.

## Root App Migration

`resources/js/vue-compat.js` configures global MODE 2 with warnings enabled. `webpack.mix.js` aliases `vue$` to the full compiler-enabled `@vue/compat/dist/vue.esm-bundler.js`, selects Vue 3 SFC compilation and MODE 2 compiler options. The Vue production hydration-detail feature flag is explicitly false; this does not suppress migration warnings.

`resources/js/app.js` retains the conditional `#app` check, creates an app, registers plugins/components, installs the store and mounts into the existing container. Root data is now a function. Current-user dispatch, session-storage behavior, Axios interceptors, request counter, survey imports and DOMContentLoaded code are unchanged. No SPA/root splitting was introduced.

Vue 3 retains the mount container and compiles its inner HTML; it does not compile directives on the container itself. Consequently `resources/views/layouts/app.blade.php` replaces its root `:class="{loading: loading}"` with `data-loading-root`. An immediate root watcher toggles only the `loading` class on that marked container and preserves other classes. The survey layout has no such marker and is unchanged. The bundle smoke verifies this class behavior and store/current-user startup against mocked HTTP responses, not a real login/session.

See the [official migration-build workflow](https://v3-migration.vuejs.org/migration-build) for the compiler alias and compatibility configuration.

## Async Components

`resources/js/register_components.js` exports a registration function accepting the app. All 44 names retain their order, import paths and webpack chunk names; each factory is wrapped in `defineAsyncComponent`. There is no eager loading or custom retry/fallback policy. Loading failures remain surfaced through the runtime's async error handling; network-failure UI was not redesigned.

`resources/js/register_bootstrapvue_plugins.js` likewise accepts the app and installs the same 17 plugins in the same order. Directory structure and Options API components remain intact.

## Vuex 4

`resources/js/store/index.js` removes the Vue 2 `Vue.use(Vuex)` registration. The existing `new Vuex.Store` definition is retained, and app creation installs it with `app.use(store)`.

State shape, User class, getters, actions, mutations, module namespacing and development strict mode are unchanged. The loading file still has no exports and therefore contributes the same empty module; the messages module still exports mutations but not its locally declared actions. Neither dormant defect blocks Vuex 4 initialization, so neither was fixed. The original request-counter and actual-interceptor success/error tests pass on the new runtime.

## BootstrapVue Bridge

BootstrapVue 2.23.0 is the minimum release documented for the migration build, which requires MODE 2 for both runtime and compiler. Bootstrap 4 and all existing plugins remain active. [Official BootstrapVue guidance](https://bootstrap-vue.org/vue3/)

The existing VolunteerIndex provider tests retain their query, callback, refresh, error and pagination assertions. A new test mounts a real BTable and verifies provider callbacks, rendered rows, `.sync` sort/busy state, page changes and refresh. Card header/footer/default slots and signature gating remain covered by the original preparation tests. A real portalled BModal test also verifies open/shown, cancel/hidden, reopen and confirm/hidden with transition hooks enabled. This is DOM lifecycle coverage, not real-browser focus-trap acceptance.

No application provider-table `.sync`, pagination, popover or tab API was rewritten. Native Vue 3 completion still requires replacing library internals rather than suppressing their warnings.

One compiler-required source correction was necessary in `Alerts.vue`: Vue 3 rejects a single-child Transition containing both message loops. A `transition-group` now renders the same outer `div.alerts-container`, with distinct info/error keys. No animation timings were changed. This also makes both message collections render reliably instead of relying on the invalid legacy multi-child transition. A regression checks both collections and clearing the correct message. Other dormant messages/loading behavior remains unchanged.

## CKEditor

The existing 1.0.3 adapter failed the bridge test: private `$_instance` data was not readable during editor event setup, causing an undefined-instance error and preventing ready/prefill. Inspection of 2.0.1 showed the same storage pattern. Adapter 3.0.0 uses ordinary instance storage and `markRaw`, and passes the adapter contract tests.

Only the adapter was upgraded. `RichTextEditor.vue` binds its internal editor data to the adapter's `modelValue` prop; its public `value` prop and HTML-only `input` event remain unchanged. The imported adapter component alone uses MODE 3 for its native render/model APIs. Global MODE 2 remains enabled for BootstrapVue and application components.

Tests exercise the real adapter with a deterministic editor double: initial content, external content changes, editing events, ready payload identity, focus/blur forwarding and destruction. A separate test mounts the actual RichTextEditor wrapper and verifies ready-prefill and its single HTML payload. Neither layer adds a public `change` event. These tests do not claim real CKEditor toolbar, selection or modal focus validation; those are explicit browser checklist items. The real Classic build is imported/loaded in tests and bundles, but editing behavior in these automated tests uses the double.

## Compatibility Warning Inventory

Warnings remain enabled. This inventory describes exercised paths and compiler output, not every possible authenticated interaction.

| Warning family | Observed owner | Classification / disposition |
| --- | --- | --- |
| `COMPILER_V_BIND_SYNC` | VolunteerIndex, CurationGroupList, TrainingSessionList and test table | Application; supported by MODE 2; convert only during native cleanup |
| `COMPILER_FILTERS` / filter runtime warnings when rendered | AssignmentsReportButton's local `filterToLabel` | Application; supported by compat, deferred before native Vue 3 |
| `COMPONENT_V_MODEL` | Application input wrappers and BootstrapVue controls | Covered by MODE 2; retain value/input payloads during bridge |
| `COMPONENT_FUNCTIONAL`, `RENDER_FUNCTION` | BootstrapVue functional components; test harness render wrappers | Library/test code; bridge-covered, requires library replacement or native render APIs later |
| `GLOBAL_EXTEND`, `GLOBAL_MOUNT`, `GLOBAL_PROTOTYPE`, `WATCH_ARRAY` | BootstrapVue/portal-vue and legacy imported dependencies | Library internals; bridge-covered, not a reversion to the application's old root creation |
| `INSTANCE_EVENT_EMITTER`, `INSTANCE_LISTENERS`, `INSTANCE_SCOPED_SLOTS`, `INSTANCE_ATTRS_CLASS_STYLE` | BootstrapVue/portal-vue controls | Library internals; covered by MODE 2, future native blocker |
| `OPTIONS_BEFORE_DESTROY`, `OPTIONS_DATA_MERGE` | BootstrapVue/portal-vue lifecycle/mixins | Library internals; covered by compat |
| `ATTR_FALSE_VALUE` | Library attributes and stubbed table attributes | Compatibility preserves old false-removal semantics; audit during native conversion |
| `CONFIG_WHITESPACE` | Compiler-enabled Blade/test fixture templates | Root/survey boundary; keep compatibility behavior and validate rendered layouts before changing whitespace policy |

The compiler also reports five existing HTML-nesting warnings for `tr` directly under `table`: two in GeneGroupSelector, one each in AttendeesManager, AttestationsList and TrainingsList. They are not new table API changes; no hydration is used here. Browser-layout review and native completion must account for them.

Phase 11 removed the three **global** filters; it did not remove AssignmentsReportButton's component-local filter. This is a correction to the earlier audit's completeness, not a newly introduced filter. It is left working through compat rather than expanding this phase into cleanup.

The old CKEditor adapter's exception was a blocker, not an accepted warning, and was resolved as described above. Warning IDs emitted by the final modal and asset checks are included in the final verification record.

## Survey Boundary

No survey Blade overrides, layout, XML, field IDs/names, branching attributes, serialization, autosave settings or backend routes were changed. The standard app layout's loading marker is the only Blade edit.

Both the old mount and this bridge recreate the initial inner DOM. Existing SIRS/jQuery handlers are installed later: app.js loads plugin modules and mounts; the page's script stack registers ready handlers for branching/date/time plugins. The later app.js DOMContentLoaded handler still fills activity/group select options. No broad `v-pre` was added.

The bundle fixture checks recreated inputs retain initial values, installs the real skipTrigger/date/time plugins after mounting, exercises branch visibility and serialization, then changes root loading state and verifies the same input node and its jQuery handler survive. It is a limited ownership smoke, not a full SIRS page or browser acceptance test. It does not exercise autosave, real survey routes, finalize/read-only or server validation redisplay.

No boundary adjustment was justified by the tested fixture. Authenticated survey validation remains required; plugins that attach before mounting would still be at risk and must not be moved earlier.

## Regression Tests

The starting Vue 2 baseline passed all 23 tests in America/New_York and UTC, with successful development and production builds, before application changes. Baseline source/tests matched the Phase 11 disposable workspace.

Vue Test Utils moved to its Vue 3 API: props, global plugins/components/stubs/mocks, unmount, arrays of wrappers and listener props. Assertions were preserved. The test compiler explicitly sets `isServerBuild: false` despite targeting Node, so components receive DOM render functions. Node resolution redirects every `vue` request, including nested library dependencies, to the same compat runtime.

New tests cover parent radio v-model, both alert collections, the real provider table, modal cancel/confirm, the CKEditor adapter contract and the RichTextEditor wrapper. `tests/Js/runtime-assets-smoke.js` is a separate post-build check rather than a Mocha spec.

Final results from the final clean install: **29 passing in America/New_York; 29 passing in UTC**, with no failures. This preserves the original 23 assertions/cases and adds six bridge tests. The final modal test passes without changing application modal APIs. There are no non-deprecation Vue warnings in the final test logs.

## Build Verification

Work runs in `%TEMP%/ccdb-phase12/workspace`; the developer's node_modules and public output are not used or replaced. The final lock is verified through `npm ci --no-audit --no-fund`, then development/production builds and tests, without OpenSSL legacy-provider flags.

To repeat after building in a disposable checkout:

```powershell
$env:TZ='America/New_York'
npm.cmd test
$env:TZ='UTC'
npm.cmd test
npm.cmd run development
node tests/Js/runtime-assets-smoke.js
npm.cmd run production
node tests/Js/runtime-assets-smoke.js
```

The asset smoke checks the compiler-enabled root, current-user/store startup with fake HTTP, loading class updates, all 44 async components, manifest key/value paths, valid source-map JSON, and the survey fixture. Generated assets remain in the disposable workspace.

Final results:

| Check | Result |
| --- | --- |
| Final `npm ci --no-audit --no-fund` | Pass; 1308 packages installed from final lock |
| Development build | Pass; six webpack warnings (one local filter, five HTML-nesting warnings), plus `.sync` compatibility diagnostics |
| Development bundle smoke | Pass; Vue 3.5.44, 44 async components, 25 lazy chunks, 27 manifest entries and 27 valid emitted maps |
| Production build | Pass; webpack compiled successfully |
| Production bundle smoke | Pass; same runtime/component/chunk/manifest/map counts |
| Compiler-enabled Blade-style root | Pass in both bundles |
| Vuex/current user/loading class | Pass in both bundles with mocked HTTP |
| Survey plugin ordering/branch/date/time/serialization fixture | Pass in both bundles |

Development bundle smoke emits five warning IDs: GLOBAL_EXTEND, GLOBAL_MOUNT, WATCH_ARRAY, GLOBAL_PROTOTYPE and CONFIG_WHITESPACE. The combined development compiler/test/smoke inventory contains the 17 IDs represented in the warning table. Production smoke emits no warnings, as expected for a production runtime; this is not evidence of native Vue 3 readiness. All generated output stayed in the disposable workspace.

Logs are retained locally in `%TEMP%/ccdb-phase12`: `final-npm-ci.log`, `resumed-ny.log`, `final-utc.log`, `final-dev.log`, `resumed-dev-smoke.log`, `final-production.log`, and `final-production-smoke.log`. Reproduction commands and the retained smoke script provide evidence independent of those temporary logs.

Known install notices include legacy stable/rimraf/uuid deprecations, nested Vue 2 EOL notices and npm 12's blocked install scripts for BootstrapVue/ejs/purifycss-webpack. No install scripts were newly authorized. Compiler compatibility warnings are intentional inventory items; build errors are not accepted.

## Browser Validation

No browser automation tool or authenticated development/staging browser session was connected in this environment, so the actual application browser flows were not executed. The automated checks use jsdom, mocked HTTP and a deterministic editor double. They establish selected runtime contracts but cannot accept real layout, keyboard/focus, server sessions or full survey workflows.

Before accepting this bridge for deployment, record the environment, fixture users and results for every item below using development/staging data only:

- [ ] Login/logout/current user: successful and failed login, session expiry, permissions, loading state and return navigation.
- [ ] Navbar: dropdown/collapse, keyboard operation, links and responsive layout.
- [ ] Volunteer list: filters, sort direction, page changes, busy state, totals and persisted filter state.
- [ ] Assignment save: VolunteerIndex refresh and current-volunteer reload without duplicate requests/events.
- [ ] Volunteer detail edits: basic info, status, demographics, priorities and attestation eligibility.
- [ ] Modals: open/cancel/confirm, Escape/backdrop, focus trap/return, nested controls and repeated opening.
- [ ] Training list/attendees: sort/filter/page, invite/remove/training-completed flows using disposable fixtures.
- [ ] Rich text: existing content, typing/paste, links/toolbars, HTML payload, selection retention and focus inside the email modal.
- [ ] Reports: selected filter labels (including local filter), report parameters and download.
- [ ] Survey: populated/edit validation, branching, mutually-exclusive answers, date/time pickers, activity/group options, back/next, finalize/read-only, serialized values and unchanged autosave configuration.

Do not perform destructive production checks. Any failure here is a bridge acceptance blocker, not permission to redesign a subsystem.

## Deferred Work

- BootstrapVue replacement: replace library internals behind application-owned interfaces.
- Bootstrap 5: separate CSS/markup migration; 4.6.2 remains active.
- Native Vue 3 completion: remove compat only after remaining warning families and third-party internals are handled.
- Remaining v-model conversion: preserve current public contracts until individually tested migrations.
- `.sync` cleanup: deferred; real table compatibility is covered in this phase.
- CKEditor modernization beyond compatibility: editor features/build/licensing changes are outside scope.
- Vite: Mix 6 and webpack 5 remain active.
- Survey replacement: legacy DOM ownership remains; full browser validation is still required.
- Admin rebuild: not started.

## Recommended Next Phase

After the browser acceptance checklist passes: **BootstrapVue/UI-library replacement and Bootstrap 5 migration behind CCDB-owned interfaces**. This is the one recommended next bounded modernization phase; it has not been started. Browser acceptance remains required before declaring this runtime bridge deployment-ready.

## Git Review

Phase 12 changes remain unstaged and no commit was created. The saved `git ls-files --stage -z` index snapshot is compared with the final index; existing staged VolunteerIndex/AssignmentStatusForm/language work is preserved. Earlier phases' unstaged files remain distinct from this phase.

Existing files changed in Phase 12:

```text
package.json
package-lock.json
webpack.mix.js
resources/js/app.js
resources/js/components/Alerts.vue
resources/js/components/RichTextEditor.vue
resources/js/register_bootstrapvue_plugins.js
resources/js/register_components.js
resources/js/store/index.js
resources/views/layouts/app.blade.php
tests/Js/compat-preparation.spec.js
tests/Js/inputs.spec.js
tests/Js/permission.spec.js
tests/Js/setup.js
tests/Js/volunteer-provider.spec.js
tests/Js/webpack.config.js
```

New files:

```text
resources/js/vue-compat.js
tests/Js/runtime-bridge.spec.js
tests/Js/runtime-assets-smoke.js
Documentation/vue3-compat-runtime.md
```

Bootstrap 4 and Mix 6 remain active. Survey/admin/backend source behavior is unchanged; the required root loading-container, Alerts transition and editor-adapter compatibility fixes are documented above. Final preservation checks: both the Phase 12 starting index snapshot and the latest-resume index snapshot compare byte-for-byte equal to `git ls-files --stage -z`. Exactly the 16 listed preexisting files changed relative to the Phase 12 starting hash inventory; all other starting files, including prior documentation, backend/configuration work and tracked public assets, remain unchanged. The final package files match the verified disposable install exactly. All Phase 12 changes are unstaged; the three preexisting staged entries remain intact. No generated assets or commit were created in the developer workspace.

The following full status and diff stat include earlier phases and must not be interpreted as a Phase 12-only diff. All status-listed files were already present at the latest resume; only the four files named in Resumed Work Record received additional edits. `git diff --stat` does not include untracked files; the Phase 12 new-file inventory above supplies those.


### Final Git status

```text
 M README.MD
 M composer.lock
 M package-lock.json
 M package.json
 M phpunit.xml
 M resources/js/app.js
 M resources/js/components/Alerts.vue
 M resources/js/components/DateTime.vue
 M resources/js/components/DeleteButton.vue
 M resources/js/components/GroupVolunteerInfo.vue
 M resources/js/components/HelpButton.vue
 M resources/js/components/ImpersonateControl.vue
 M resources/js/components/Notice.vue
 M resources/js/components/RichTextEditor.vue
 M resources/js/components/aptitudes/SecondaryAptitudeControl.vue
 M resources/js/components/assignments/AssignActivityButton.vue
 M resources/js/components/assignments/AssignBaselineButton.vue
 M resources/js/components/assignments/CurationGroupCell.vue
 M resources/js/components/assignments/GeneGroupSelector.vue
 M resources/js/components/assignments/StatusBadge.vue
 M resources/js/components/assignments/TrainingAndAttestationControl.vue
 M resources/js/components/attestations/AttestationForm.vue
 M resources/js/components/attestations/forms/ActionabilityBasic.vue
 M resources/js/components/attestations/forms/AttestationQuestion.vue
 M resources/js/components/attestations/forms/BaselineBasic.vue
 M resources/js/components/attestations/forms/BaselineGenetic.vue
 M resources/js/components/attestations/forms/DosageBasic.vue
 M resources/js/components/attestations/forms/GeneBasic.vue
 M resources/js/components/attestations/forms/SomaticBasic.vue
 M resources/js/components/attestations/forms/VariantBasic.vue
 M resources/js/components/forms/inputs/BooleanRadioGroup.vue
 M resources/js/components/forms/inputs/DatePicker.vue
 M resources/js/components/forms/inputs/RadioGroup.vue
 M resources/js/components/forms/inputs/RadioInput.vue
 M resources/js/components/forms/inputs/TimePicker.vue
 M resources/js/components/notes/NoteForm.vue
 M resources/js/components/notes/NotesList.vue
 M resources/js/components/training_sessions/AttendeeEmailForm.vue
 M resources/js/components/training_sessions/AttendeesManager.vue
 M resources/js/components/training_sessions/InvitedAttendees.vue
 M resources/js/components/training_sessions/TrainingSessionDetail.vue
 M resources/js/components/training_sessions/TrainingSessionForm.vue
 M resources/js/components/training_sessions/TrainingSessionList.vue
 M resources/js/components/volunteers/VolunteerFilters.vue
MM resources/js/components/volunteers/VolunteerIndex.vue
 M resources/js/components/volunteers/assignments/AssignmentSummaryColumn.vue
 M resources/js/components/volunteers/partials/AssignmentCard.vue
MM resources/js/components/volunteers/partials/AssignmentStatusForm.vue
 M resources/js/components/volunteers/partials/AssignmentStatusInput.vue
 M resources/js/components/volunteers/partials/AttestationsList.vue
 M resources/js/components/volunteers/partials/BasicInfoCard.vue
 M resources/js/components/volunteers/partials/BasicInfoForm.vue
 M resources/js/components/volunteers/partials/DemographicInfo.vue
 M resources/js/components/volunteers/partials/DocumentUploader.vue
 M resources/js/components/volunteers/partials/DocumentsList.vue
 M resources/js/components/volunteers/partials/HypothesisReminder.vue
 M resources/js/components/volunteers/partials/PrioritiesList.vue
 M resources/js/components/volunteers/partials/StatusForm.vue
 M resources/js/components/volunteers/partials/TrainingsList.vue
 M resources/js/components/volunteers/partials/VolunteerStatusAlert.vue
 M resources/js/components/volunteers/partials/tabs/VolunteerSummary.vue
 M resources/js/register_bootstrapvue_plugins.js
 M resources/js/register_components.js
 D resources/js/register_filters.js
 M resources/js/store/index.js
A  resources/lang/en.json
 M resources/sass/app.scss
 M resources/views/layouts/app.blade.php
 M tests/Js/setup.js
 M tests/Unit/Laravel11CompatibilityTest.php
 M webpack.mix.js
?? .openshift/php84-values.yaml
?? "CCDB Modernization Phase 1 Remove Backpack.md"
?? "CCDB Modernization \342\200\224 Phase 0 Repositor.md"
?? Documentation/admin-restoration.md
?? Documentation/dependency-security-remediation.md
?? Documentation/laravel-11-upgrade.md
?? Documentation/laravel-12-upgrade.md
?? Documentation/laravel-13-backend-stabilization.md
?? Documentation/laravel-13-upgrade.md
?? Documentation/mix6-webpack5-package-changes.md
?? Documentation/mix6-webpack5-upgrade.md
?? Documentation/php-84-runtime.md
?? Documentation/vue2-regression-baseline.md
?? Documentation/vue3-compat-preparation.md
?? Documentation/vue3-compat-runtime.md
?? Documentation/vue3-modernization-audit.md
?? resources/js/formatters.js
?? resources/js/vue-compat.js
?? tests/Js/compat-preparation.spec.js
?? tests/Js/formatters.spec.js
?? tests/Js/inputs.spec.js
?? tests/Js/permission.spec.js
?? tests/Js/run.js
?? tests/Js/runtime-assets-smoke.js
?? tests/Js/runtime-bridge.spec.js
?? tests/Js/store-loading.spec.js
?? tests/Js/style-stub-loader.js
?? tests/Js/volunteer-provider.spec.js
?? tests/Js/webpack.config.js
?? tests/Unit/DependencySecurityCompatibilityTest.php
?? tests/Unit/Laravel12CompatibilityTest.php
?? tests/Unit/Laravel13CompatibilityTest.php
?? tests/Unit/PassportStabilizationTest.php
```

### Final working diff stat

```text
 README.MD                                          |    15 +-
 composer.lock                                      |   155 +-
 package-lock.json                                  | 16468 +++++++++----------
 package.json                                       |    40 +-
 phpunit.xml                                        |    18 +-
 resources/js/app.js                                |    32 +-
 resources/js/components/Alerts.vue                 |    38 +-
 resources/js/components/DateTime.vue               |     1 +
 resources/js/components/DeleteButton.vue           |     1 +
 resources/js/components/GroupVolunteerInfo.vue     |     5 +-
 resources/js/components/HelpButton.vue             |     4 +-
 resources/js/components/ImpersonateControl.vue     |     1 +
 resources/js/components/Notice.vue                 |     1 +
 resources/js/components/RichTextEditor.vue         |     8 +-
 .../aptitudes/SecondaryAptitudeControl.vue         |     1 +
 .../assignments/AssignActivityButton.vue           |     1 +
 .../assignments/AssignBaselineButton.vue           |     1 +
 .../components/assignments/CurationGroupCell.vue   |     1 +
 .../components/assignments/GeneGroupSelector.vue   |     1 +
 .../js/components/assignments/StatusBadge.vue      |     1 +
 .../assignments/TrainingAndAttestationControl.vue  |     1 +
 .../js/components/attestations/AttestationForm.vue |    14 +-
 .../attestations/forms/ActionabilityBasic.vue      |    88 +-
 .../attestations/forms/AttestationQuestion.vue     |    16 +-
 .../attestations/forms/BaselineBasic.vue           |    12 +-
 .../attestations/forms/BaselineGenetic.vue         |    12 +-
 .../components/attestations/forms/DosageBasic.vue  |    36 +-
 .../js/components/attestations/forms/GeneBasic.vue |    10 +-
 .../components/attestations/forms/SomaticBasic.vue |   162 +-
 .../components/attestations/forms/VariantBasic.vue |   134 +-
 .../components/forms/inputs/BooleanRadioGroup.vue  |     1 +
 .../js/components/forms/inputs/DatePicker.vue      |     1 +
 .../js/components/forms/inputs/RadioGroup.vue      |     1 +
 .../js/components/forms/inputs/RadioInput.vue      |     1 +
 .../js/components/forms/inputs/TimePicker.vue      |     1 +
 resources/js/components/notes/NoteForm.vue         |     1 +
 resources/js/components/notes/NotesList.vue        |     4 +-
 .../training_sessions/AttendeeEmailForm.vue        |     1 +
 .../training_sessions/AttendeesManager.vue         |     6 +-
 .../training_sessions/InvitedAttendees.vue         |     3 +-
 .../training_sessions/TrainingSessionDetail.vue    |     4 +-
 .../training_sessions/TrainingSessionForm.vue      |     5 +-
 .../training_sessions/TrainingSessionList.vue      |     3 +-
 .../js/components/volunteers/VolunteerFilters.vue  |     1 +
 .../js/components/volunteers/VolunteerIndex.vue    |     4 +-
 .../assignments/AssignmentSummaryColumn.vue        |     1 +
 .../volunteers/partials/AssignmentCard.vue         |     5 +-
 .../volunteers/partials/AssignmentStatusForm.vue   |     1 +
 .../volunteers/partials/AssignmentStatusInput.vue  |     1 +
 .../volunteers/partials/AttestationsList.vue       |     4 +-
 .../volunteers/partials/BasicInfoCard.vue          |     1 +
 .../volunteers/partials/BasicInfoForm.vue          |     1 +
 .../volunteers/partials/DemographicInfo.vue        |   137 +-
 .../volunteers/partials/DocumentUploader.vue       |     1 +
 .../volunteers/partials/DocumentsList.vue          |     6 +-
 .../volunteers/partials/HypothesisReminder.vue     |     1 +
 .../volunteers/partials/PrioritiesList.vue         |     7 +-
 .../components/volunteers/partials/StatusForm.vue  |     1 +
 .../volunteers/partials/TrainingsList.vue          |     4 +-
 .../volunteers/partials/VolunteerStatusAlert.vue   |     1 +
 .../volunteers/partials/tabs/VolunteerSummary.vue  |     1 +
 resources/js/register_bootstrapvue_plugins.js      |    40 +-
 resources/js/register_components.js                |   282 +-
 resources/js/register_filters.js                   |    16 -
 resources/js/store/index.js                        |     3 +-
 resources/sass/app.scss                            |     1 +
 resources/views/layouts/app.blade.php              |     2 +-
 tests/Js/setup.js                                  |    19 +-
 tests/Unit/Laravel11CompatibilityTest.php          |     2 -
 webpack.mix.js                                     |    71 +-
 70 files changed, 8316 insertions(+), 9608 deletions(-)
```

### Preserved staged diff stat

```text
 resources/js/components/volunteers/VolunteerIndex.vue                | 1 -
 resources/js/components/volunteers/partials/AssignmentStatusForm.vue | 1 -
 resources/lang/en.json                                               | 3 +++
 3 files changed, 3 insertions(+), 2 deletions(-)
```
