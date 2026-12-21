# Phase 24: Unused FormDatepickerPlugin removal

## Datepicker Inventory

The active-source audit across `resources`, `app`, `routes`, and `config` found **zero BootstrapVue datepicker consumers before and after**. Before editing, only the FormDatepickerPlugin import and registration existed. After editing, both are absent.

Searches covered b-form-datepicker, b-datepicker, BFormDatepicker, FormDatepickerPlugin, broader datepicker/date-picker spellings, and bootstrap-vue imports/subpath imports. Inspection included global component registration, DateTime's local component declarations, Blade templates, survey XML/overrides, and common dynamic component patterns (`<component`, `:is`, `v-bind:is`, resolveComponent/resolveDynamicComponent). No dynamic datepicker reference or locally imported BootstrapVue datepicker was found.

Historical documentation, generated bundles, dependencies, isolated spikes, and diagnostic tests are excluded from active-consumer counts. The broad inventory output is saved under `%TEMP%/ccdb-phase24/inventory.txt`.

## CCDB DatePicker Distinction

`resources/js/components/forms/inputs/DatePicker.vue` is CCDB's own native `<input type="date">`, with a value prop, computed stringValue, and input emission on blur. It imports Moment, not BootstrapVue. DateTime locally imports that component. Both files and their contracts remain unchanged.

The separate `bootstrap-datepicker` jQuery dependency loaded by `resources/js/app.js` is also unrelated to FormDatepickerPlugin. It remains unchanged and is exercised by the existing SIRS smoke fixture. The globally registered `date-input` points to CCDB's separate DateInput component, not a BootstrapVue datepicker.

## Plugin Removal

Removed exactly two lines from `resources/js/register_bootstrapvue_plugins.js`: the FormDatepickerPlugin named import and `app.use(FormDatepickerPlugin)`. A byte comparison against the starting snapshot verifies no neighboring import/registration changed. FormTimepickerPlugin remains registered. No dependency, component, or test was changed.

## Remaining BootstrapVue Plugins

**12 active plugins remain**, down from 13:

- CollapsePlugin
- DropdownPlugin
- FormCheckboxPlugin
- FormInputPlugin
- FormRadioPlugin
- FormTimepickerPlugin
- IconsPlugin
- ModalPlugin
- PaginationPlugin
- PopoverPlugin
- TabsPlugin
- TablePlugin

The historical commented-out full BootstrapVue registration is not active. ProgressPlugin, BadgePlugin, CardPlugin, and InputGroupPlugin remain removed.

## Tests

- Previous frontend total: **60**, confirmed passing before editing.
- New tests: **0**; this is an unused-registration cleanup.
- Final frontend total: **60**.
- America/New_York: **60 passing**.
- UTC: **60 passing**.
- Relevant PHP/Blade baseline and final check: **3 tests / 26 assertions passing**, PHP 8.4.16.

Existing `inputs.spec.js` continues to cover DateInput/radio contracts. Existing `date-time-input-group.spec.js` directly mounts the unchanged native DatePicker and TimePicker through DateTime, covering rendering, IDs/bindings, blur events, Moment payloads, timezone display, and existing empty/disabled behavior. No duplicate picker test or implementation-mirroring registry test was necessary.

PHP checks use `php vendor/bin/phpunit tests/Unit/SignedAttestationBladeCardTest.php --no-progress --do-not-cache-result` with the existing developer-workspace vendor tree. Those isolated tests do not bootstrap database/application services or generate view-cache assets.

## Build Verification

The starting working tree was copied to `%TEMP%/ccdb-phase24/workspace`; the updated registry was overlaid only after baseline verification. Clean `npm ci --no-audit --no-fund` passed using the unchanged lock (Node 22.23.2 / npm 12.2.0). Existing deprecation notices and npm's default blocked install scripts remain unchanged.

- Baseline development build: passed with six existing warnings.
- Baseline development runtime smoke: passed; 44 async components, 25 lazy chunks, 27 manifest entries/maps, and root/compiler/current-user/loading/SIRS checks pass. Five smoke warnings.
- Final development build: passed with the same six existing warnings.
- Final development runtime smoke: passed with 44 async components, 25 lazy chunks, 27 manifest entries/maps, and all root/compiler/current-user/loading/SIRS checks passing. Five warnings, unchanged from baseline.
- Production build: passed; webpack compiled successfully in 21.37 seconds.
- Production runtime smoke: passed with zero warnings. All 44 async components resolve; 25 lazy chunks, 27 manifest entries/maps, root/compiler, current-user, loading-class, and SIRS fixture checks pass.

Frontend tests/builds run in the clean disposable workspace. Generated output is not copied back. Smoke is a jsdom bundle/DOM integration check, not authenticated browser acceptance. Logs are under `%TEMP%/ccdb-phase24`, including `npm-ci-approved.log`, `baseline-tests.log`, `baseline-development.log`, `baseline-smoke.log`, `tests-ny.log`, `tests-utc.log`, `development.log`, `dev-smoke.log`, `production.log`, and `prod-smoke.log`.

## Warning Impact

There is **no observable warning reduction** in the before/after development runtime smoke. Both report the same five warning categories: GLOBAL_EXTEND, GLOBAL_MOUNT, WATCH_ARRAY, GLOBAL_PROTOTYPE, and CONFIG_WHITESPACE. Their warning messages match. The development builds also retain the same six existing warnings.

No component-mounted datepicker warnings are expected to disappear because no application component used this plugin. Unrelated warnings are not addressed or suppressed.

## Datepicker Category Status

Active BootstrapVue datepicker consumers are **zero**. FormDatepickerPlugin imports/registrations are **zero**. CCDB's native DatePicker and the separate jQuery datepicker are unchanged.

## Recommended Next Phase

Audit the **FormTimepicker category** and remove only FormTimepickerPlugin if a fresh whole-application audit still confirms zero consumers. The current search finds its import/registration but no b-form-timepicker/b-timepicker/BFormTimepicker usage. CCDB's native TimePicker and the separate jQuery timepicker must remain untouched. This next phase has not begun; FormTimepickerPlugin is retained in Phase 24.

## Git Review

Phase 24-only files:

- `resources/js/register_bootstrapvue_plugins.js`
- `Documentation/bootstrapvue-form-datepicker-plugin-removal.md`

Relative to the starting working tree, the source change is **two deletions**. The cumulative Git diff also contains earlier unstaged CardPlugin/InputGroupPlugin removals, which are not Phase 24 work. The report is new. Starting status, raw index, staged entries, and hashes of 1,104 starting files were captured before editing.

Final hash verification found only the plugin registry changed among the starting files, plus this new report. Raw index bytes and staged entries match their snapshots exactly. The registry matches its starting bytes after deleting precisely the two authorized lines. DatePicker, DateTime, TimePicker, tests, public assets, dependency manifests/locks, and every other starting file retain their hashes. `git diff --check` passes with pre-existing line-ending conversion notices.

Scoped status:

```text
MM resources/js/register_bootstrapvue_plugins.js
?? Documentation/bootstrapvue-form-datepicker-plugin-removal.md
```

The first M is the preserved pre-existing staged registry change. The second M includes this phase's two-line deletion alongside earlier unstaged plugin removals. Existing staging and unrelated work are preserved.

No commit is created. Phase 24 changes remain unstaged. Bootstrap 4.6.2 and Vue/@vue/compat 3.5.44 remain active; BootstrapVueNext remains outside the root app. DatePicker, TimePicker, DateTime, all other plugins, dependency manifests/locks, and survey/admin/backend functionality are unchanged.
