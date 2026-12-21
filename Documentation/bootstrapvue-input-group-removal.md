# Phase 23: BootstrapVue InputGroup removal

## InputGroup Inventory

Case-insensitive searches for `b-input-group` (including append/prepend tags), `BInputGroup`, and `InputGroupPlugin` across `app`, `resources` (including Blade and surveys), `routes`, and `config` confirmed **one consumer before, zero after**: `resources/js/components/DateTime.vue`. No unexpected consumers were found.

## Previous DateTime Contract

DateTime's outer div contained b-input-group with `:append="currentTimezone"`. It wrapped DatePicker followed by TimePicker, both with `form-control`, existing v-model bindings to dateValue/timeValue, and IDs supplied by dateInputId/timeInputId. Installed BootstrapVue renders `div.input-group[role=group]`, then the two pickers, then `div.input-group-append > div.input-group-text` for a truthy append value.

The required value prop has an immediate watcher calling syncDateAndTime. Moment formats that value into `YYYY-MM-DD` and `HH:mm:ss`; changes to dateValue/timeValue call handleChange. DatePicker and TimePicker emit input on blur. DateTime emits a Moment object through input and emits change without a payload.

DateTime has no declared disabled prop or child disabled binding. An incoming disabled attribute falls through to its outer div, not the picker inputs; this existing behavior is characterized and unchanged. Null and empty values retain the existing `Invalid date` state and blank native inputs rather than gaining new normalization.

## Native Replacement

The wrapper is now `div.input-group` with its existing `role="group"`. The original two picker lines are byte-identical. A native `div.input-group-append` contains `div.input-group-text` with the existing currentTimezone interpolation. Its v-if preserves BootstrapVue's truthy append condition. The actual BootstrapVue text tag is a div, so the replacement uses that rather than changing it to a span.

No generic component, CSS, picker implementation, or child API was introduced. The entire script is byte-identical to the starting snapshot. Only the wrapper/append markup and two InputGroupPlugin registry lines changed in application source.

## Event Contracts

The existing emits declaration remains `['input', 'change']`. handleChange still parses the combined date/time with `YYYY-MM-DD HH:mm:ss A`, emits the resulting Moment object (not an ISO string), then emits change with no arguments. No modelValue/update:modelValue migration occurred.

Tests drive the actual native picker blur handlers, check the resulting local Moment values and payload types, and check payload-free change events. Prop replacement still invokes both value watchers when both parts change, producing two input/change pairs. Null replacement still produces invalid Moment objects; changing null to an empty string does not re-emit when the formatted state remains unchanged.

A temporary before/after probe captured DOM and event/value snapshots for initial mount, date blur, time blur, null replacement, and empty replacement. Both snapshots match exactly. Existing behavior was characterized, not refactored.

## Timezone Behavior

currentTimezone still uses `moment().tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format('z')`. It is based on the current clock and resolved timezone, not the selected date. No UTC conversion, locale change, abbreviation normalization, or recomputation logic was added.

Tests fix Moment's clock and restore it after each case. New York checks expect EST in January and EDT in July; UTC checks expect UTC in both. The summer-clock test deliberately selects a winter date to preserve the existing distinction between current-clock timezone display and selected-value parsing. Other local test zones use their existing Moment output.

## InputGroupPlugin Removal

After the zero-consumer audit, only the InputGroupPlugin import and `app.use(InputGroupPlugin)` were removed. **13 active BootstrapVue plugins remain**, down from 14:

- CollapsePlugin
- DropdownPlugin
- FormCheckboxPlugin
- FormDatepickerPlugin
- FormInputPlugin
- FormRadioPlugin
- FormTimepickerPlugin
- IconsPlugin
- ModalPlugin
- PaginationPlugin
- PopoverPlugin
- TabsPlugin
- TablePlugin

The historical commented-out full BootstrapVue registration is not active. No unrelated plugin or dependency was removed. ProgressPlugin, BadgePlugin, and CardPlugin remain removed.

## Tests

- Starting frontend baseline: **56 passing** in America/New_York.
- Added: **4 focused tests** in `tests/Js/date-time-input-group.spec.js`.
- America/New_York: **60 passing**.
- UTC: **60 passing**.
- Relevant PHP/Blade baseline and final check: **3 tests / 26 assertions passing** on PHP 8.4.16.

The focused tests mount without BInputGroup/InputGroupPlugin and use the unchanged real native picker children. They cover structure, role, picker props/IDs/classes, timezone text, prop synchronization, public event payloads, null/empty transitions, and existing disabled-attribute fallthrough. Existing input tests also remain unchanged.

PHP checks use `php vendor/bin/phpunit tests/Unit/SignedAttestationBladeCardTest.php --no-progress --do-not-cache-result` with the existing developer-workspace vendor tree. These isolated tests do not bootstrap application/database services or generate view-cache assets.

## Build Verification

The starting working tree was copied to `%TEMP%/ccdb-phase23/workspace`; scoped changes were overlaid after the baseline. Clean `npm ci --no-audit --no-fund` passed using the unchanged lock (Node 22.23.2 / npm 12.2.0). Existing deprecation notices and npm's default blocked install scripts remain unchanged.

- Baseline development build: passed with six existing warnings.
- Final development build: passed with the same six existing warnings.
- Development runtime smoke: passed, resolving 44 async components and loading 25 lazy chunks; 27 manifest entries/maps are valid. Root/compiler, current-user, loading-class, and SIRS fixture checks pass. Five existing smoke warnings remain.
- Production build: passed; webpack compiled successfully in 28.19 seconds.
- Production runtime smoke: passed with zero warnings. All 44 async components resolve; 25 lazy chunks, 27 manifest entries/maps, root/compiler, current-user, loading-class, and SIRS fixture checks pass.

All frontend tests/builds run in the disposable workspace; generated output is not copied into the developer workspace. Smoke is a jsdom bundle/DOM integration check, not authenticated browser acceptance. Logs are under `%TEMP%/ccdb-phase23`: `npm-ci-approved.log`, `baseline-tests.log`, `baseline-development.log`, `focused.log`, `tests-ny.log`, `tests-utc.log`, `development.log`, `dev-smoke.log`, `production.log`, and `prod-smoke.log`.

## Warning Impact

A fresh-process before/after diagnostic with BInputGroup available in both renders produces equivalent DOM after removing empty comments/inter-element whitespace. Captured warnings fall **11 to 1**: three GLOBAL_EXTEND, three COMPONENT_FUNCTIONAL, and four INSTANCE_LISTENERS warnings from BInputGroup/Append/Addon/Text disappear. The remaining RENDER_FUNCTION warning comes from the test harness.

These are isolated diagnostic counts, not application-wide totals. Picker behavior, existing console output, and unrelated BootstrapVue warnings were not changed or suppressed. Temporary probes are not part of the permanent test count.

## InputGroup Category Status

Active `b-input-group`/BInputGroup consumers are **zero**. InputGroupPlugin imports and registrations are **zero**. BootstrapVue remains installed for the 13 other plugins listed above.

## Recommended Next Phase

Audit and remove the **FormDatepicker category** if a fresh inventory still confirms no consumers. The current active-source search finds only FormDatepickerPlugin import/registration, with no b-form-datepicker/b-datepicker/BFormDatepicker usage. CCDB's DatePicker is a separate native input component and must remain untouched. This provides a small, low-risk category before tables or modals. Do not remove FormTimepickerPlugin or any other plugin as part of that recommendation. This next phase has not begun.

## Git Review

Phase 23-only files:

- `resources/js/components/DateTime.vue`
- `resources/js/register_bootstrapvue_plugins.js`
- `tests/Js/date-time-input-group.spec.js`
- `Documentation/bootstrapvue-input-group-removal.md`

The scoped DateTime diff is 5 insertions / 2 deletions. Phase 23 removes two registry lines relative to the starting working tree; the cumulative unstaged registry diff also includes Phase 22's earlier two CardPlugin deletions. The test/report are new. Starting status, raw index, staged entries, and hashes of 1,102 starting files were saved before editing.

Final hash verification found only DateTime and the plugin registry changed among the starting files, plus the new test and report. Raw index bytes and staged entries match the snapshots exactly. Public assets, dependency manifests/locks, picker implementations, and every other starting file retain their hashes. `git diff --check` passes with conversion notices for files already containing mixed/LF line endings.

Scoped status:

```text
MM resources/js/components/DateTime.vue
MM resources/js/register_bootstrapvue_plugins.js
?? Documentation/bootstrapvue-input-group-removal.md
?? tests/Js/date-time-input-group.spec.js
```

The first M on each existing file is its preserved pre-existing staged change. The second M includes the unstaged Phase 23 work; the registry also retains the earlier unstaged CardPlugin removal. No existing work was staged, unstaged, or overwritten.

No commit is created. Phase 23 changes remain unstaged. Bootstrap 4.6.2 and Vue/@vue/compat 3.5.44 remain active; BootstrapVueNext remains outside the root app. DatePicker/TimePicker internals, other UI categories, dependency manifests/locks, and survey/admin/backend functionality are unchanged.
