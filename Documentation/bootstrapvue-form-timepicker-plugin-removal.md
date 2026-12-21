# Phase 25: Unused FormTimepickerPlugin removal

## Timepicker Inventory

The active-source audit across `resources`, `app`, `routes`, and `config` found **zero BootstrapVue timepicker consumers before and after**. Before editing, only the FormTimepickerPlugin import/registration existed. After editing, both are absent.

Searches covered b-form-timepicker, b-timepicker, BFormTimepicker, FormTimepickerPlugin, broader timepicker/time-picker spellings, and bootstrap-vue imports/subpath imports. Global registration, DateTime's local declarations, Blade templates, survey views/overrides/XML, and common dynamic component patterns (`<component`, `:is`, `v-bind:is`, resolveComponent/resolveDynamicComponent) revealed no hidden consumer.

Historical documentation, generated bundles, dependencies, isolated spikes, and diagnostic-only tests are excluded from active-consumer counts. Audit evidence is saved in `%TEMP%/ccdb-phase25/inventory.txt` and `plugin-consumers.txt`.

## Native TimePicker Distinction

`resources/js/components/forms/inputs/TimePicker.vue` is CCDB's native `<input type="time">`, with a value prop, stringValue computation, and input emission on blur. It imports from lodash, not BootstrapVue. DateTime imports that local component; its bindings, parsing, timezone display, and emitted events remain unchanged.

The separate jQuery `timepicker` package is loaded by `resources/js/app.js` for survey use. It is unrelated to BootstrapVue FormTimepicker. The SIRS runtime fixture initializes that plugin, verifies its native input setup and retained time value, and checks form serialization. Neither implementation is modified; TimePicker remains byte-identical.

## Plugin Removal

Removed only the FormTimepickerPlugin named import and `app.use(FormTimepickerPlugin)` from `resources/js/register_bootstrapvue_plugins.js`. No neighboring registration, dependency, component, or test changed.

## Remaining BootstrapVue Plugins

**11 active plugins remain**, down from 12:

- CollapsePlugin
- DropdownPlugin
- FormCheckboxPlugin
- FormInputPlugin
- FormRadioPlugin
- IconsPlugin
- ModalPlugin
- PaginationPlugin
- PopoverPlugin
- TabsPlugin
- TablePlugin

The historical commented-out full BootstrapVue registration is not active. Previously removed ProgressPlugin, BadgePlugin, CardPlugin, InputGroupPlugin, and FormDatepickerPlugin remain removed.

## Tests

- Previous frontend total: **60**, confirmed passing before editing.
- New tests: **0**; no duplicate tests were needed for this unused-registration cleanup.
- Final frontend total: **60**.
- America/New_York: **60 passing**.
- UTC: **60 passing**.
- Relevant PHP/Blade baseline and final check: **3 tests / 26 assertions passing**, PHP 8.4.16.

Existing `date-time-input-group.spec.js` mounts the unchanged real TimePicker and DatePicker through DateTime, checking native rendering, IDs/bindings, blur events, Moment payloads, timezone output, and existing null/disabled behavior. Existing input tests also pass. The runtime asset smoke covers the separate jQuery/SIRS date/time fixture.

PHP checks use `php vendor/bin/phpunit tests/Unit/SignedAttestationBladeCardTest.php --no-progress --do-not-cache-result` with the existing developer-workspace vendor tree. These isolated Blade tests do not bootstrap database/application services or generate view-cache assets.

## Build Verification

The starting working tree was copied to `%TEMP%/ccdb-phase25/workspace`; the updated registry was overlaid after baseline verification. Clean `npm ci --no-audit --no-fund` passed with the unchanged lock (Node 22.23.2 / npm 12.2.0). Existing package deprecation notices and npm's default blocked install scripts remain unchanged.

- Baseline development build: passed with six existing warnings.
- Baseline development runtime smoke: passed; 44 async components, 25 lazy chunks, 27 manifest entries/maps, and root/compiler/current-user/loading/SIRS checks pass. Five smoke warnings.
- Final development build: passed with the same six existing warnings.
- Final development runtime smoke: passed with 44 async components, 25 lazy chunks, 27 manifest entries/maps, and all root/compiler/current-user/loading/SIRS checks passing. Five warnings, unchanged from baseline.
- Production build: passed; webpack compiled successfully in 27.73 seconds.
- Production runtime smoke: passed with zero warnings. All 44 async components resolve; 25 lazy chunks, 27 manifest entries/maps, root/compiler, current-user, loading-class, and SIRS date/time fixture checks pass.

Frontend tests/builds run in the clean disposable workspace; generated output is not copied back. Smoke is a jsdom bundle/DOM integration check, not authenticated browser acceptance. Logs are under `%TEMP%/ccdb-phase25`, including `npm-ci-approved.log`, `baseline-tests.log`, `baseline-development.log`, `baseline-smoke.log`, `tests-ny.log`, `tests-utc.log`, `development.log`, `dev-smoke.log`, `production.log`, and `prod-smoke.log`.

## Warning Impact

There is **no observable warning reduction**. Baseline and final development runtime smoke have the same five warning messages/categories: GLOBAL_EXTEND, GLOBAL_MOUNT, WATCH_ARRAY, GLOBAL_PROTOTYPE, and CONFIG_WHITESPACE. Development builds retain six existing warnings. No component-mounted timepicker warning disappeared because no application component used the plugin. Unrelated warnings were not addressed or suppressed.

## Timepicker Category Status

Active BootstrapVue timepicker consumers are **zero**. FormTimepickerPlugin imports/registrations are **zero**. CCDB's native TimePicker, DateTime, and the separate jQuery/SIRS timepicker are unchanged.

## Recommended Next Phase

The fresh inventory found **no further zero-consumer registered plugin**. After excluding commented-out markup, remaining categories have these source-file counts (not runtime instance counts):

| Plugin | Consumer files |
| --- | ---: |
| CollapsePlugin | 4 |
| DropdownPlugin | 2 |
| FormCheckboxPlugin | 1 |
| FormInputPlugin | 4 |
| FormRadioPlugin | 1 |
| IconsPlugin | 7 |
| ModalPlugin | 19 |
| PaginationPlugin | 3 |
| PopoverPlugin | 4 |
| TabsPlugin | 3 |
| TablePlugin | 10 |

Recommend only the **FormCheckbox category** next, confined to `resources/js/components/volunteers/partials/DemographicInfo.vue`. It ties FormRadio for the smallest file footprint and contains one checkbox group with two checkbox templates, versus two radio groups. Preserve the race-array v-model, option value types, Other branch, styling, and modal/form behavior; remove FormCheckboxPlugin only after a fresh zero-consumer audit. This is a bounded control migration, not another unused-plugin cleanup. It has not begun.

## Git Review

Phase 25-only files:

- `resources/js/register_bootstrapvue_plugins.js`
- `Documentation/bootstrapvue-form-timepicker-plugin-removal.md`

Relative to the starting working tree, the source change is **two deletions**. The cumulative Git diff also contains earlier unstaged plugin removals; they are not Phase 25 work. This report is new. Starting status, raw index, staged entries, and hashes of 1,105 starting files were saved before editing.

Final hash verification found only the plugin registry changed among the starting files, plus this report. Raw index bytes and staged entries match their snapshots exactly. The registry matches its starting bytes after deleting precisely the two authorized lines. TimePicker, DatePicker, DateTime, app.js/jQuery setup, survey sources, tests, public assets, dependency manifests/locks, and every other starting file retain their hashes. `git diff --check` passes with pre-existing line-ending conversion notices.

Scoped status:

```text
MM resources/js/register_bootstrapvue_plugins.js
?? Documentation/bootstrapvue-form-timepicker-plugin-removal.md
```

The first M is the preserved pre-existing staged registry change. The second M includes this phase's two-line deletion and earlier unstaged plugin removals. Existing staging and unrelated work are preserved.

No commit is created. Phase 25 changes remain unstaged. Bootstrap 4.6.2 and Vue/@vue/compat 3.5.44 remain active; BootstrapVueNext remains outside the root app. Native picker components, DateTime, other plugins, dependency manifests/locks, and survey/admin/backend functionality are unchanged.
