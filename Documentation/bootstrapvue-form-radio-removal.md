# Phase 27: BootstrapVue FormRadio removal

## Radio Inventory

Before edits, case-insensitive searches for `b-form-radio`, `BFormRadio`, and `FormRadioPlugin` across `app`, `resources`, `routes`, and `config` found one consumer file: `resources/js/components/volunteers/partials/DemographicInfo.vue`. It had two radio groups and four individual radio templates: one repeated option and one Other per group. The registry was the only other match.

After migration, the same active-source search returns zero matches. Both groups now use native inputs; FormRadioPlugin is no longer imported or registered.

## Previous Demographic Contract

### Self-description

- Model: `selfDesc`, initially null, with independent `selfDescOther` detail initially null.
- The existing `/api/self-descriptions` fetch supplies options. The existing filter retains `active == 1` and excludes `id == 100`; API order is preserved.
- Labels are `option.name`; values are `option.id` with their original types. Numeric IDs stay numeric and string IDs stay strings.
- Other uses the literal **string `"100"`**, not numeric 100. Its FormInput appears when `selfDesc == 100`.
- The question is visible only when `volunteer.application.self_desc.rawValue === null`. The volunteer prop controls visibility, not answer initialization.
- Save sends `self_desc: selfDesc` and `self_desc_other: selfDescOther` without serialization/coercion.

### Education

- Model: `education`, initially null, with independent `educationOther` detail initially null.
- Options retain object-key iteration order: `"1"` Some high school education, `"2"` High school diploma, `"3"` Bachelor's degree, `"4"` Master's degree, `"5"` M.D., `"6"` Ph.D.
- These keys are **strings**, despite the numeric-looking object literal keys. Other is the string `"100"`.
- The detail condition remains `education == 100`.
- The question is visible only when `volunteer.application.highest_ed.rawValue === null`; props do not prepopulate education.
- Save sends `highest_ed: education` and `highest_ed_other: educationOther` with their existing types.

Both groups rendered stacked Bootstrap 4 custom radios, with `pl-2 bv-no-focus-ring`, `role="radiogroup"`, and `tabindex="-1"` on their wrappers. Each Other radio and FormInput shared a `form-inline` row. No explicit IDs/names were supplied: BootstrapVue generated IDs, label associations, and independent group names. Cancel and successful save reset both models/details to null through the existing `clearForm` method.

## Native Replacement

Each radio now uses a native `<input type="radio">`, an associated label, and the same `custom-control custom-radio`, `custom-control-input`, and `custom-control-label` classes. Wrapper attributes, stacking, padding, and inline Other layout are preserved.

The existing `setup()` now allocates `selfDescRadioId` and `educationRadioId` with Vue `useId()`, after the existing checkbox ID allocation. Each group has its own generated name and derived input IDs. The generated names/IDs are UI identifiers, not stored/API fields. Tests verify unique labels and independent names both between groups and across component instances in one app. No radio abstraction or dependency was added.

## Scalar Model Semantics

Native v-model binds directly to the existing scalar properties; no adapter, coercion, modifier, watcher, or normalization was added. Null remains null until selection, clicking writes the bound option value, and selecting a new radio affects only its own group.

Initial data and later replacements update checked states without rewriting incoming values. Like the old controls, radio checked-state matching permits equivalent numeric/string values, but does not itself change the model's type. For example, replacing education with numeric `2` checks the `"2"` option while retaining numeric `2`; a user selection writes that option's bound string value.

A temporary old/new probe exercised initial null, numeric and string selection, switching, Other toggles, numeric Other replacement, string replacement, save/reset, and `updated`. All recorded model/checked/detail snapshots, HTTP payloads, and `updated` events matched exactly. The old probe used the preserved Phase 26 disposable workspace with real BootstrapVue radios; the new probe used the clean Phase 27 workspace. Temporary diagnostic specs were removed after comparison.

## Other Branches

Both Other values remain the string `"100"`, and both original loose-equality conditions remain unchanged. Numeric 100 supplied by model replacement also reveals the detail field without coercion. Moving away from Other hides its FormInput but retains its text; returning to Other reveals the retained value. Save still sends retained details even when a different option is selected. No required or validation behavior was added or removed.

## Form/Modal Boundary

Modal props/events, FormInput markup/bindings, save/cancel handlers, HTTP endpoints, preference updates, messages, emitted `responded`/`updated` events, volunteer gates, and Phase 26 checkbox behavior remain unchanged. Existing computed properties, watchers, data initialization, API option filtering, and methods retain their starting bytes. Only the two radio template blocks and two additional generated IDs changed in the component.

Tests isolate modal/FormInput/collapse internals, mock HTTP/store calls, and exercise the existing submit/cancel methods. They are component regression checks, not authenticated browser acceptance.

## FormRadioPlugin Removal

Only the FormRadioPlugin import and `app.use(FormRadioPlugin)` were removed. A fresh inventory, excluding commented markup, confirms **nine** remaining plugins:

| Plugin | Active consumer files |
| --- | ---: |
| CollapsePlugin | 3 |
| DropdownPlugin | 2 |
| FormInputPlugin | 4 |
| IconsPlugin | 7 |
| ModalPlugin | 19 |
| PaginationPlugin | 3 |
| PopoverPlugin | 4 |
| TabsPlugin | 3 |
| TablePlugin | 10 |

## Tests

Before edits: **66 frontend tests passed**, **3 Blade tests / 26 assertions passed**, and development compiled with six existing webpack warnings. Git status, raw index, staged entries, and hashes of 1,108 starting files were captured.

Seven new tests in `tests/Js/demographic-radio.spec.js` cover:

- Native rendering, labels, group names, initial null, option ordering and bound types.
- Exact scalar types, switching, and independence of the two groups.
- Initial data and model replacements, including numeric/string equivalence without model coercion.
- Both Other branches, retained input text, and loose-equality sentinel conditions.
- Exact selected/Other/null save payloads, retained details, reset, and `updated` events.
- Cancel/reset, `responded`, and independent volunteer visibility gates.
- Unique IDs/names across multiple component instances.

Final full suites: **73 passing in America/New_York**, **73 passing in UTC**. The six Phase 26 checkbox tests are unchanged and pass in both runs.

`php vendor/bin/phpunit tests/Unit/SignedAttestationBladeCardTest.php --no-progress --do-not-cache-result` passes before and after: **3 tests / 26 assertions**, PHP 8.4.16. PHP tests use the main checkout's existing vendor directory; frontend tests/builds use the disposable workspace.

## Build Verification

Frontend verification uses `%TEMP%/ccdb-phase27/workspace`, copied from the current working tree. `npm ci --no-audit --no-fund` completed successfully after a sandbox cache-access failure was retried with approval. npm reported three blocked package postinstall scripts under its existing allowScripts policy; no policy, manifest, or lock was changed.

- Clean install: passed (1,308 packages).
- Development build: passed, six existing webpack warnings. Runtime smoke passed with 44 async components, 25 lazy chunks, 27 manifest entries and 27 maps; root/current-user/loading/SIRS fixture all true, five existing runtime warnings.
- Production build: passed, webpack compiled successfully without warnings. Runtime smoke passed with the same 44 async components, 25 lazy chunks, 27 manifest entries and 27 maps; root/current-user/loading/SIRS fixture all true, zero runtime warnings.

Runtime command: `node tests/Js/runtime-assets-smoke.js`. This validates compiled assets and DOM ownership in jsdom, not visual browser acceptance. All generated assets remain in the disposable workspace.

## Warning Impact

The isolated before/after probe recorded **7 radio-traced warning messages before and 0 after**. Categories were RENDER_FUNCTION, INSTANCE_SCOPED_SLOTS, INSTANCE_ATTRS_CLASS_STYLE, and ATTR_FALSE_VALUE. Counts are specific to these fresh-process probes and Vue warning deduplication, not application-wide totals. Unrelated modal/FormInput internals were stubbed; their compatibility warnings were not suppressed or repaired.

## Radio Category Status

Active BootstrapVue radio consumers: **0**. FormRadioPlugin imports/registrations: **0**. Both demographic groups now use native radios.

## Recommended Next Phase

Replace only **Dropdown**, the smallest remaining category by fresh active file count: two files, `TrainingSessionDetail.vue` and `VolunteerDetail.vue`. Characterize action visibility, click handling, keyboard/focus behavior, and menu placement before replacement. This next phase has not begun.

## Git Review

Phase 27-only files:

- `resources/js/components/volunteers/partials/DemographicInfo.vue`: 29 additions / 17 deletions relative to the starting working tree.
- `resources/js/register_bootstrapvue_plugins.js`: two deletions relative to the starting working tree.
- `tests/Js/demographic-radio.spec.js`: new seven-test regression file.
- `Documentation/bootstrapvue-form-radio-removal.md`: this report.

Scoped status:

```text
MM resources/js/components/volunteers/partials/DemographicInfo.vue
MM resources/js/register_bootstrapvue_plugins.js
?? tests/Js/demographic-radio.spec.js
?? Documentation/bootstrapvue-form-radio-removal.md
```

Both staged M entries predate this phase; their cumulative unstaged diffs also include earlier work. The phase-only summary above compares against the starting working tree, not HEAD. Raw index bytes and staged entries match their snapshots. Only the component and registry changed among starting files; every other starting file retains its hash, including Phase 26 tests, public assets, manifests, and locks. `git diff --check` passes with existing line-ending conversion notices.

No commit was created. Phase 27 changes remain unstaged and existing staging is preserved. Bootstrap 4.6.2 and Vue/@vue/compat 3.5.44 remain active, and BootstrapVueNext remains outside the root app. Checkbox, FormInput, modal, survey/admin/backend sources and other plugin categories are unchanged.
