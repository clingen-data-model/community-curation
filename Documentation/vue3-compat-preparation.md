# Vue 3 compatibility preparation on Vue 2 — Phase 11

Verified 2026-10-15. This phase retains Vue 2.7.13, Vuex 3.6.2, Bootstrap 4.6.2, BootstrapVue 2.22.0, Mix 6.0.49 and webpack 5.99.9. Node 22.23.2 / npm 12.2.0 were used. No dependency, backend, survey, admin or build configuration changes were made in this phase.

## Compatibility Changes

- Converted 61 legacy named slots in 10 SFCs, retaining their original DOM elements, bindings and event handlers inside `template v-slot:...` wrappers. Existing named templates only changed syntax. There were no legacy scoped-slot payload declarations to translate.
- Replaced three global filters with named exports in `resources/js/formatters.js`, removed `resources/js/register_filters.js` and its import from `resources/js/app.js`. Updated all 18 call sites in 14 SFCs.
- Added declaration-only `emits` arrays to 35 components. Three existing declarations were retained.
- Replaced three `$set` calls for existing reactive properties; retained six calls that add properties or set array indexes.
- Added one transition selector in `resources/sass/app.scss`.
- Added `tests/Js/compat-preparation.spec.js` and `tests/Js/formatters.spec.js` (10 tests total). Existing 13 characterization tests are unchanged.

The tables below identify every component changed. The Git Review inventory also lists every Phase 11 file, including additions and deletion.

## Slot Migration

| File (under `resources/js/components/`) | Converted |
| --- | ---: |
| `attestations/AttestationForm.vue` | 2 |
| `volunteers/partials/DemographicInfo.vue` | 6 |
| `attestations/forms/ActionabilityBasic.vue` | 9 |
| `attestations/forms/AttestationQuestion.vue` | 2 |
| `attestations/forms/BaselineBasic.vue` | 3 |
| `attestations/forms/BaselineGenetic.vue` | 3 |
| `attestations/forms/DosageBasic.vue` | 5 |
| `attestations/forms/GeneBasic.vue` | 1 |
| `attestations/forms/SomaticBasic.vue` | 17 |
| `attestations/forms/VariantBasic.vue` | 13 |

Total: **61 converted; zero remaining `slot=` / `slot-scope=` occurrences in application JavaScript components or Blade views**. Blade's server-side `@slot` directives are unrelated and unchanged. Existing BootstrapVue `#...` slots, scoped table payloads, `.sync`, modal, popover and pagination APIs are unchanged. Original header `h2`, footer `div`, question/answer `div`, input and radio elements remain in place; the new templates add no DOM nodes.

## Filter Migration

The ordinary named exports `ucfirst`, `formatDate` and `boolToHuman` live in `resources/js/formatters.js`. Templates expose only the helpers they need through local `methods`; JavaScript formatter callbacks call imports directly. No global mixin or replacement registration layer was introduced.

`ucfirst` still returns an empty string for nonstrings. `boolToHuman` still uses JavaScript truthiness (including truthy strings such as `"false"`). `formatDate` imports the same `moment-timezone` package used by `window.moment` and retains the default `YYYY-MM-DD HH:mm`, null handling, invalid-date behavior, undefined/current-time behavior, local timezone, locale and custom format strings. No UTC normalization was added. The TrainingSessionList literal ` EST` suffix and TrainingSessionDetail's escaped `at` format are intentionally unchanged.

All former call sites (paths under `resources/js/components/`):

| File | Updated call sites |
| --- | --- |
| `GroupVolunteerInfo.vue` | Two table callbacks: `created_at` and `user_aptitude.trained_at`, both `formatDate(..., 'YYYY-MM-DD')` |
| `HelpButton.vue` | `ucfirst($store.state.configs.mailFrom.address)` |
| `notes/NotesList.vue` | `formatDate(note.created_at, 'YYYY-MM-DD hh:mm a')` |
| `training_sessions/AttendeesManager.vue` | Template `vol.assignments[0].date_assigned` and table callback `item.assignments[0].date_assigned`, both date-only |
| `training_sessions/InvitedAttendees.vue` | Table callback `item.assignments[0].date_assigned`, date-only |
| `training_sessions/TrainingSessionDetail.vue` | Template `trainingSession.starts_at`, existing escaped `at` format |
| `training_sessions/TrainingSessionForm.vue` | Template `this.newSessionData.ends_at`, `YYYY-MM-DD hh:mm A` |
| `training_sessions/TrainingSessionList.vue` | Table callback `value`, `YYYY-MM-DD HH:mm`, existing ` EST` suffix |
| `volunteers/VolunteerIndex.vue` | Template `item.created_at`, date-only |
| `volunteers/partials/AssignmentCard.vue` | `ucfirst(volunteer.volunteer_type.name || 'loading...')` |
| `volunteers/partials/AttestationsList.vue` | Template `attestation.signed_at`, date-only |
| `volunteers/partials/DocumentsList.vue` | Template `currentDocument.created_at` and table callback `value`, both date-only |
| `volunteers/partials/PrioritiesList.vue` | `boolToHuman(priority.effort_experience)` and `boolToHuman(priority.activity_experience)` |
| `volunteers/partials/TrainingsList.vue` | Template `userAptitude.trained_at`, date-only |

Count: 12 former template pipes and 6 former programmatic `$options.filters` calls; none remain. `window.moment` remains available to existing code. High-risk table provider and editor contracts were not changed.

## Event Contracts

Vue 2.7 accepts `emits` as metadata with no runtime effect; see the [official Vue 2.7 migration guide](https://v2.vuejs.org/v2/guide/migration-vue-2-7.html). These declarations clarify existing emissions, without validators, coercion, renamed events or Vue 3 `update:modelValue` adoption. They do not by themselves prove future Vue 3 fallthrough behavior.

New declarations (paths under `resources/js/components/`; `event()` means no payload):

| Component | Existing names and payloads |
| --- | --- |
| `DateTime.vue` | `input(Moment)`; `change()` |
| `DeleteButton.vue` | `click()`; no native MouseEvent argument |
| `ImpersonateControl.vue` | `impersonated()` |
| `Notice.vue` | `cleared()` |
| `RichTextEditor.vue` | `input(val)` from the existing editor value watcher; adapter unchanged |
| `aptitudes/SecondaryAptitudeControl.vue` | `trainingcompleted($event)` forwarded unchanged; `assignAptitude(apt)` aptitude object |
| `assignments/AssignActivityButton.vue` | `activity_selected(newCurationActivity)` selected activity |
| `assignments/AssignBaselineButton.vue` | `assigned(baselineActivities[0])`; `giveGeneticEvidence()` |
| `assignments/CurationGroupCell.vue` | `assignmentsupdated()`; `save(newCurationGroup)`; `cancel()`; `unassign(subAss)` assignment |
| `assignments/GeneGroupSelector.vue` | `assignmentsupdated()`; `save(newGene)`; `cancel()`; `unassign(panelAssignment)` |
| `assignments/StatusBadge.vue` | `assignmentsupdated()`; the child popover close event is not this component's public event |
| `assignments/TrainingAndAttestationControl.vue` | `trainingcompleted(aptitude)` or `{id: training.id, trained_at: newTrainingCompletedDate}` |
| `notes/NoteForm.vue` | `canceled()`; `saved(response.data.data)` saved note |
| `training_sessions/AttendeeEmailForm.vue` | `sending()`, `sent()`, `canceled()` |
| `training_sessions/TrainingSessionForm.vue` | `canceled()`; `saved(newSessionData)` session object |
| `volunteers/VolunteerFilters.vue` | `filters-changed(filters)` and `input(filters)`; same object, no cloning |
| `volunteers/assignments/AssignmentSummaryColumn.vue` | `manageAssignments()` |
| `volunteers/partials/AssignmentCard.vue` | `updatevolunteer()` |
| `volunteers/partials/AssignmentStatusForm.vue` | `assignmentsupdated()` |
| `volunteers/partials/AssignmentStatusInput.vue` | `assignmentstatuschange(value)` selected status ID or null |
| `volunteers/partials/BasicInfoCard.vue` | `updatevolunteer(eventData)` forwarded unchanged |
| `volunteers/partials/BasicInfoForm.vue` | `saved()` |
| `volunteers/partials/DemographicInfo.vue` | `responded()`, `updated()` |
| `volunteers/partials/DocumentUploader.vue` | `uploaded()`; upload/modal behavior unchanged |
| `volunteers/partials/HypothesisReminder.vue` | `share_hypothesis()` |
| `volunteers/partials/PrioritiesList.vue` | `saved()` |
| `volunteers/partials/StatusForm.vue` | `no-change()`, `updatevolunteer()` |
| `volunteers/partials/VolunteerStatusAlert.vue` | `updatestatus()` |
| `volunteers/partials/tabs/VolunteerSummary.vue` | `updatevolunteer()` or `updatevolunteer($event)` depending on the existing child handler |
| `forms/inputs/BooleanRadioGroup.vue` | `input(newValue)` unchanged; default options produce numeric 1/0 |
| `forms/inputs/DatePicker.vue` | `input(evt.target.value)` string |
| `forms/inputs/RadioGroup.vue` | `change()`; `input(valueCopy)` exact option value, no coercion |
| `forms/inputs/RadioInput.vue` | `input(radioValue)` exact prop value |
| `forms/inputs/TimePicker.vue` | `input(evt.target.value)` string |
| `attestations/forms/AttestationQuestion.vue` | `input(newValue)` unchanged through the radio wrapper |

Existing declarations reviewed and left unchanged:

- `forms/inputs/DateInput.vue`: `input(ISO string)`, `change()`; initial emission and known clear-date RangeError remain characterized.
- `assignments/AssignmentForm.vue`: `saved()`, `assignmentsupdated()`.
- `volunteers/ComprehensiveConvertConfirmation.vue`: `input(to)`/`input(false)` visibility value and `saved()`.

`layout/Row.vue`, `layout/Col.vue`, `UserCan.vue` and the permission/role wrappers do not emit custom events. No synthetic declarations or listener forwarding were added to them. Their slot, attribute and future native-listener fallthrough behavior belongs in runtime bridge verification. DeleteButton's custom click intentionally carries no MouseEvent; its new regression verifies exactly one emission and listener call on Vue 2.

## `$set` Review

Original inventory: 9 calls in 7 files.

| File (under `resources/js/components/`) | Calls | Decision / Vue 2 reason |
| --- | ---: | --- |
| `attestations/forms/BaselineBasic.vue` | 1 | Changed to `question.value = $event`; every question declares `value` in `data()` before observation |
| `attestations/forms/BaselineGenetic.vue` | 1 | Same; includes the prefilled hypothesis question |
| `attestations/forms/GeneBasic.vue` | 1 | Same; all question values are declared initially |
| `charts/PieChart.vue` | 2 | Retained: `colors` begins as an empty array; index writes need Vue 2 reactive handling |
| `notes/NoteForm.vue` | 2 | Retained: copied or reset note objects may lack `notable_type` / `notable_id` |
| `training_sessions/InvitedAttendees.vue` | 1 | Retained: API item may lack `training_complete` |
| `training_sessions/TrainingSessionForm.vue` | 1 | Retained: copied session may lack `topic` |

Three new regression cases emit through the actual attestation child listeners and verify that deep watchers update eligibility from false to true and back to false after direct assignment. Six `$set` calls remain in four files. No state shape was redesigned. Existing literal `value="question.value"` bindings and unrelated attestation logic were deliberately preserved.

## Transition Preparation

`resources/sass/app.scss` now includes `.slide-fade-enter-from` beside Vue 2's `.slide-fade-enter`, sharing the existing `.slide-fade-leave-to` transform/opacity block. Enter/leave active timings and easing are unchanged. AttendeesManager and InvitedAttendees continue using `slide-fade`. Alerts uses `fade`; there is no application-owned legacy `.fade-enter` rule to rename. Bootstrap's fade styling is unchanged.

## Async / Global Registration Review

All 44 async factories in `resources/js/register_components.js`, the 17 BootstrapVue plugin registrations in `resources/js/register_bootstrapvue_plugins.js`, and conditional `new window.Vue({ el: '#app', store, ... })` creation remain unchanged. Removing filter registration is the only app bootstrap edit. The current flat registration files already isolate the future runtime change; another abstraction would add indirection without reducing it. No `defineAsyncComponent`, `createApp`, Vuex migration or mount change was introduced.

## Survey Boundary

Inspected `resources/views/layouts/survey.blade.php`, the four local SIRS overrides, app.js survey initialization and installed SIRS plugin/autosave templates. No survey source changes were made.

| Owner | Current responsibility / overlap |
| --- | --- |
| Blade/SIRS | Server-rendered form markup, field names/IDs, POST serialization, branching attributes, validation errors and survey XML semantics |
| Vue | Layout root `#app` includes navigation and `@yield('content')`, so its compiler also traverses server-rendered survey content |
| jQuery/SIRS plugins | `skipTrigger`, mutually-exclusive options, `.sm_datepicker` and `.timepicker` DOM and handlers |
| app.js imperative code | After DOMContentLoaded, fetches curation activities/groups and changes activity/panel select options and visibility; no Vue state ownership of those selects |
| Page override | Sets timezone select from `Intl.DateTimeFormat` on DOMContentLoaded |

Local overrides reviewed: `containers/address_container.blade.php`, `containers/page/page.blade.php`, `questions/question_no_layout.blade.php`, `questions/multiple_choice/checkbox_group_array.blade.php`, all under `resources/views/vendor/surveys/`.

Load order: app.js loads jQuery/bootstrap and plugin modules, registers Vue components and mounts the root. The survey layout then renders `@stack('scripts')`; the page override includes `surveys::js.plugins` (jQuery ready callbacks), `surveys::js.autosave`, and its timezone DOMContentLoaded callback. app.js also registers its own DOMContentLoaded handler. The existing survey configuration disables autosave; no setting or implementation was changed.

This is overlapping ownership, not an isolated Vue island. A future bridge should establish a tested mount boundary outside SIRS form DOM, or a deliberately isolated legacy subtree, only after browser checks for initial values, branching, date/time inputs, panel choices, serialization and validation redisplay. No blanket `v-pre` was added. Fields, IDs, XML, routes, serialization and plugin load order remain unchanged. The jsdom bundle smoke is not a substitute for authenticated survey browser validation.

## Regression Tests

Starting baseline: **13 passing** in America/New_York and UTC before application edits. The New York run used the previous disposable workspace, whose JavaScript source and test hashes were verified identical to the Phase 11 starting tree; UTC used this phase's fresh install.

Final: **23 passing in America/New_York; 23 passing in UTC**. Existing tests remain unchanged. Added tests:

- `tests/Js/formatters.spec.js` (4): capitalization/nonstrings; truthiness; null/invalid/undefined dates with a fixed clock; local date boundaries, DST, offsets and literal formats.
- `tests/Js/compat-preparation.spec.js` (6): real BootstrapVue card header/footer/default/signature structure and gating; named question/answer slots with numeric radio payload forwarding; DeleteButton event count/payload; three attestation reactive watcher cases.

Logical batches were verified before proceeding: slots 16 tests + development build; formatters 20 tests + development build; metadata/reactivity/transitions 23 tests in both zones + development/production builds. Test logs retain existing application console output, including attestation question diagnostics; no new Vue warnings were observed.

## Build Verification

All package installation, bundling and tests ran in `%TEMP%/ccdb-phase11/workspace`, not against the developer's existing node_modules. Source was copied from the preserved working tree, then synchronized after each batch. No generated output was copied back.

- `npm ci --no-audit --no-fund`: successful clean install, 1290 packages, unchanged reviewed lock. This is a lock install, not an update.
- `npm run development`: successful, including a final source verification build.
- `npm run production`: successful.
- `npm test`: successful in each timezone (`$env:TZ='America/New_York'` / `$env:TZ='UTC'`).
- Actual development and production bundles evaluated using the Phase 10 jsdom asset smoke: Vue 2.7.13 compiler present, Blade-style root mounted, all **44 async factories resolved**, 25 lazy chunks loaded plus main bundle.
- Both build manifests: **27 entries**, all keys and cache-busted value paths exist. Output/public paths remain compatible with existing Blade `mix()` references.
- No OpenSSL legacy-provider flags; no dependency/configuration changes. Compiler output reports successful compilation without new warnings/errors.

Clean install retained the known deprecated stable/rimraf/uuid notices and npm 12's existing blocked install scripts for bootstrap-vue, ejs and purifycss-webpack. No scripts were newly enabled. PowerShell labels redirected npm `notice run` stderr as NativeCommandError in logs; process exit codes are zero and these lines are not compiler failures. No broad security remediation was attempted.

This validates compilation, exercised component contracts and bundle/chunk loading. It does not claim a full visual or authenticated end-to-end browser pass.

## Deferred Vue 3 Blockers

- **Runtime switch:** Vue 2 root/compiler and async factories; future `@vue/compat` flags and mount boundaries need separate validation.
- **Vuex 4:** retain current state/action/module behavior during its separate runtime bridge work.
- **Custom v-model:** existing `value`/`input`, numeric payloads and wrapper events must be migrated deliberately.
- **BootstrapVue bridge:** current BootstrapVue 2.22.0 is unchanged; evaluate the minimum bridge release with tables, slots, modals and fallthrough tests.
- **`.sync`:** provider tables and pagination contracts remain unchanged.
- **Bootstrap 5:** separate UI-library/CSS migration, not part of the Bootstrap 4 bridge.
- **CKEditor:** existing adapter untouched except event metadata; runtime support needs separate verification.
- **Vite:** Mix 6/webpack 5 retained; bundler migration is a later independent change.

Also deferred: six genuinely dynamic `$set` calls and the survey ownership overlap. No new behavior should be inferred from declaration-only emits metadata.

## Recommended Next Phase

**Vue 3 compatibility runtime bridge with `@vue/compat`, Vuex 4, and the minimum BootstrapVue bridge version while retaining Bootstrap 4 and Mix 6.**

This is the one recommended bounded next phase; it has not been started. Include runtime-warning and survey-boundary browser validation before accepting the bridge.

## Git Review

All Phase 11 edits are unstaged; no commit was created. The saved `git ls-files --stage -z` snapshot compares byte-for-byte equal after the work. Existing developer changes and the staged VolunteerIndex, AssignmentStatusForm and language file were preserved. Those first two files now also have unstaged Phase 11 changes, so their status is `MM`, not a staging alteration.

The full preexisting tracked/untracked hash inventory was compared: exactly 57 expected existing source files changed, including the removed filter-registration file. All other starting files are byte-identical, including package.json, package-lock.json, webpack.mix.js, backend/configuration files, earlier documentation and tracked public assets. Vue 2, Vuex 3, BootstrapVue and Bootstrap versions remain fixed. No generated assets were retained in the developer workspace.

Phase 11-only inventory (57 existing files plus four new files; paths relative to repository root):

```text
resources/js/app.js
resources/js/components/DateTime.vue
resources/js/components/DeleteButton.vue
resources/js/components/GroupVolunteerInfo.vue
resources/js/components/HelpButton.vue
resources/js/components/ImpersonateControl.vue
resources/js/components/Notice.vue
resources/js/components/RichTextEditor.vue
resources/js/components/aptitudes/SecondaryAptitudeControl.vue
resources/js/components/assignments/AssignActivityButton.vue
resources/js/components/assignments/AssignBaselineButton.vue
resources/js/components/assignments/CurationGroupCell.vue
resources/js/components/assignments/GeneGroupSelector.vue
resources/js/components/assignments/StatusBadge.vue
resources/js/components/assignments/TrainingAndAttestationControl.vue
resources/js/components/attestations/AttestationForm.vue
resources/js/components/attestations/forms/ActionabilityBasic.vue
resources/js/components/attestations/forms/AttestationQuestion.vue
resources/js/components/attestations/forms/BaselineBasic.vue
resources/js/components/attestations/forms/BaselineGenetic.vue
resources/js/components/attestations/forms/DosageBasic.vue
resources/js/components/attestations/forms/GeneBasic.vue
resources/js/components/attestations/forms/SomaticBasic.vue
resources/js/components/attestations/forms/VariantBasic.vue
resources/js/components/forms/inputs/BooleanRadioGroup.vue
resources/js/components/forms/inputs/DatePicker.vue
resources/js/components/forms/inputs/RadioGroup.vue
resources/js/components/forms/inputs/RadioInput.vue
resources/js/components/forms/inputs/TimePicker.vue
resources/js/components/notes/NoteForm.vue
resources/js/components/notes/NotesList.vue
resources/js/components/training_sessions/AttendeeEmailForm.vue
resources/js/components/training_sessions/AttendeesManager.vue
resources/js/components/training_sessions/InvitedAttendees.vue
resources/js/components/training_sessions/TrainingSessionDetail.vue
resources/js/components/training_sessions/TrainingSessionForm.vue
resources/js/components/training_sessions/TrainingSessionList.vue
resources/js/components/volunteers/VolunteerFilters.vue
resources/js/components/volunteers/VolunteerIndex.vue
resources/js/components/volunteers/assignments/AssignmentSummaryColumn.vue
resources/js/components/volunteers/partials/AssignmentCard.vue
resources/js/components/volunteers/partials/AssignmentStatusForm.vue
resources/js/components/volunteers/partials/AssignmentStatusInput.vue
resources/js/components/volunteers/partials/AttestationsList.vue
resources/js/components/volunteers/partials/BasicInfoCard.vue
resources/js/components/volunteers/partials/BasicInfoForm.vue
resources/js/components/volunteers/partials/DemographicInfo.vue
resources/js/components/volunteers/partials/DocumentUploader.vue
resources/js/components/volunteers/partials/DocumentsList.vue
resources/js/components/volunteers/partials/HypothesisReminder.vue
resources/js/components/volunteers/partials/PrioritiesList.vue
resources/js/components/volunteers/partials/StatusForm.vue
resources/js/components/volunteers/partials/TrainingsList.vue
resources/js/components/volunteers/partials/VolunteerStatusAlert.vue
resources/js/components/volunteers/partials/tabs/VolunteerSummary.vue
resources/js/register_filters.js
resources/sass/app.scss
resources/js/formatters.js (new)
tests/Js/compat-preparation.spec.js (new)
tests/Js/formatters.spec.js (new)
Documentation/vue3-compat-preparation.md (new)
```

The filter-registration file above is deleted. All other source entries are modified. No package or build config edit belongs to this phase.

Full `git status --short` after Phase 11 (includes earlier phases, which are not attributed to this work):

```text
 M README.MD
 M composer.lock
 M package-lock.json
 M package.json
 M phpunit.xml
 M resources/js/app.js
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
 D resources/js/register_filters.js
A  resources/lang/en.json
 M resources/sass/app.scss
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
?? Documentation/vue3-modernization-audit.md
?? resources/js/formatters.js
?? tests/Js/compat-preparation.spec.js
?? tests/Js/formatters.spec.js
?? tests/Js/inputs.spec.js
?? tests/Js/permission.spec.js
?? tests/Js/run.js
?? tests/Js/store-loading.spec.js
?? tests/Js/style-stub-loader.js
?? tests/Js/volunteer-provider.spec.js
?? tests/Js/webpack.config.js
?? tests/Unit/DependencySecurityCompatibilityTest.php
?? tests/Unit/Laravel12CompatibilityTest.php
?? tests/Unit/Laravel13CompatibilityTest.php
?? tests/Unit/PassportStabilizationTest.php
```
