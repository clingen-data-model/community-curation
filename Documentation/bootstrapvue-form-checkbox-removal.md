# Phase 26: BootstrapVue FormCheckbox removal

## Checkbox Inventory

Before editing, active-source searches for `b-form-checkbox`, `BFormCheckbox`, and `FormCheckboxPlugin` found one consumer: `resources/js/components/volunteers/partials/DemographicInfo.vue`. It contained one group, one repeated checkbox template (six options), and Other. The only registration was in `resources/js/register_bootstrapvue_plugins.js`.

After replacement, the same case-insensitive search across `app`, `resources`, `routes`, and `config` returns zero matches. No checkbox components are registered by the new tests.

## Previous Demographic Contract

`race` starts as `null`. BootstrapVue's group internally supplied an empty selection array, and child checkbox changes wrote arrays into `race`. Untouched answers therefore remained null; selecting and then removing every option produced `[]`.

The displayed options, in order, remain these exact strings:

1. American Indian or Alaska Native
2. Asian
3. Black or African American
4. Hispanic or Latino
5. Native Hawaiian or Other Pacific Islander
6. White
7. Other, with the numeric model value `100`

There were no explicit checkbox IDs or names in the template. BootstrapVue generated unique IDs, associated labels, and a shared group name. The rendered controls used Bootstrap 4 `custom-control custom-checkbox`, `custom-control-input`, and `custom-control-label` classes. The group had `pl-2 bv-no-focus-ring`, `role="group"`, and `tabindex="-1"`. Checkboxes were stacked; Other and its details input shared `form-inline`.

The volunteer prop controls whether the question appears through `application.race_ethnicity.rawValue === null`; it does not prepopulate the answer. Save serializes non-null `race` with `JSON.stringify`, sends null untouched, and sends `raceOther` independently. Existing cancel/save handlers clear both values; successful save emits `updated`, and cancel emits `responded`.

## Native Replacement

Seven native checkbox inputs and associated labels preserve the observed Bootstrap 4 custom-control structure, stacking, padding, group attributes, and Other inline layout. Vue `useId()` supplies a stable per-instance group ID/name and derived option IDs instead of BootstrapVue's generated IDs. No persistent or API field used the old generated identifiers.

No general checkbox component or new dependency was introduced.

## Array Model Semantics

Binding a native checkbox directly to the original null model would produce a boolean on first selection. A checkbox-only writable computed adapter, `raceSelection`, returns `[]` when `race` is null and otherwise returns the existing array; its setter writes the array to `race`. This preserves untouched null without changing data initialization, existing computed properties, watchers, or business handlers.

Native array v-model adds exact string values and numeric `100`, preserves selection order and multiple selections, and removes only the unchecked value. Initial data arrays, replacement arrays, and a replacement null are reflected by the controls. Values are not normalized or renamed.

A temporary before/after characterization using the real old checkbox components confirmed identical model/checked-state snapshots through initial null, selection, deselection, Other toggles, model replacement, and save/reset. The HTTP payload and `updated` event also matched. The temporary probe was removed from the disposable test workspace.

## Other Branch

The existing condition remains exactly `race !== null && race.indexOf(100) > -1`. Numeric `100` reveals the unchanged `b-form-input`; string `"100"` is not converted into the numeric sentinel. Deselecting Other hides the input but retains `raceOther`; reselecting reveals the retained text. Save continues to include retained detail even when Other is deselected. There was no checkbox-specific required/validation rule to replace, and none was added.

## Form/Modal Boundary

The modal API, self-description and education radio controls, FormInput bindings, HTTP endpoint, preference update, messages, visibility gates, save/cancel handlers, and emitted events are unchanged. Tests isolate modal/radio/collapse internals and mock HTTP/store operations. They exercise the existing demographic submit/cancel methods without contacting a server. This is not authenticated browser acceptance or a redesign of the workflow.

## FormCheckboxPlugin Removal

Only the FormCheckboxPlugin import and `app.use(FormCheckboxPlugin)` were removed from the registry. Ten plugins remain:

| Plugin | Active consumer files |
| --- | ---: |
| CollapsePlugin | 3 |
| DropdownPlugin | 2 |
| FormInputPlugin | 4 |
| FormRadioPlugin | 1 |
| IconsPlugin | 7 |
| ModalPlugin | 19 |
| PaginationPlugin | 3 |
| PopoverPlugin | 4 |
| TabsPlugin | 3 |
| TablePlugin | 10 |

Counts come from a fresh source inventory excluding commented markup. The earlier Collapse count of four includes `FaqList.vue`, where both the collapse and toggle markup are commented out; its active count is three. No Collapse code was changed.

## Tests

Before edits: **60 frontend tests passed**, relevant Blade tests passed (**3 tests / 26 assertions**), and development compiled with six existing warnings. Git status, raw index, staged entries, and SHA-256 hashes of 1,106 starting files were captured.

Six new tests in `tests/Js/demographic-checkbox.spec.js` cover native rendering/label associations, exact array additions/removals/order/types, initial and replaced models, Other text retention and numeric condition, selected/deselected/untouched save payloads and events, and cancel/reset plus the volunteer visibility gate.

- America/New_York: **66 passing**.
- UTC: **66 passing**.
- `php vendor/bin/phpunit tests/Unit/SignedAttestationBladeCardTest.php --no-progress --do-not-cache-result`: **3 tests / 26 assertions passing**, before and after, using the existing PHP 8.4.16 installation/vendor directory in the main checkout.

## Build Verification

Frontend verification used a disposable copy of the starting working tree at `%TEMP%/ccdb-phase26/workspace`, updated with only this phase's source/tests. Its dependencies were installed with `npm ci --no-audit --no-fund`; no dependency manifest or lock changed. The main checkout's older node_modules was not used.

- Clean npm install: passed.
- Development build: passed, six existing webpack warnings.
- Development runtime smoke: passed; 44 async components, 25 lazy chunks, 27 manifest entries, 27 maps, root/current-user/loading/SIRS fixture all true; five existing runtime warnings.
- Production build: passed, webpack compiled successfully without warnings.
- Production runtime smoke: passed; 44 async components, 25 lazy chunks, 27 manifest entries, 27 maps, root/current-user/loading/SIRS fixture all true; zero runtime warnings.

Smoke command: `node tests/Js/runtime-assets-smoke.js`, run against each build. This checks compiled bundles and DOM ownership in jsdom, not a visual browser comparison. Generated assets remain solely in the disposable workspace.

## Warning Impact

The isolated before/after render probe recorded **9 checkbox-traced warning messages before and 0 after**. Their categories were RENDER_FUNCTION, WATCH_ARRAY, INSTANCE_SCOPED_SLOTS, INSTANCE_ATTRS_CLASS_STYLE, and ATTR_FALSE_VALUE. Counts are specific to this fresh-process diagnostic and Vue's warning deduplication, not an application-wide warning total. Modal/radio internals were stubbed; no claim is made about their warnings, and none were suppressed or repaired.

## Checkbox Category Status

Active BootstrapVue checkbox consumers: **0**. FormCheckboxPlugin imports/registrations: **0**. This category is removed from active application source.

## Recommended Next Phase

Replace only **FormRadio** in `DemographicInfo.vue`. It is the smallest remaining category by active consumer file count (one file, two radio groups). Preserve scalar value types, Other branches, and modal/save contracts. This next phase has not begun.

## Git Review

Phase 26-only files:

- `resources/js/components/volunteers/partials/DemographicInfo.vue`: 21 additions / 6 deletions relative to the starting working tree.
- `resources/js/register_bootstrapvue_plugins.js`: two deletions relative to the starting working tree.
- `tests/Js/demographic-checkbox.spec.js`: new six-test regression file.
- `Documentation/bootstrapvue-form-checkbox-removal.md`: this new report.

Scoped status:

```text
MM resources/js/components/volunteers/partials/DemographicInfo.vue
MM resources/js/register_bootstrapvue_plugins.js
?? tests/Js/demographic-checkbox.spec.js
?? Documentation/bootstrapvue-form-checkbox-removal.md
```

The staged M entries predate Phase 26. The registry's cumulative unstaged diff includes earlier plugin removals, so its full Git diff is larger than this phase's two-line removal. Raw index bytes and staged entries match the starting snapshots. Among starting files, only the component and registry changed; every other starting file, including public assets and dependency manifests/locks, retains its hash. `git diff --check` passes with existing line-ending conversion notices.

No commit was created. Phase 26 changes remain unstaged and existing work is preserved. Bootstrap 4.6.2 and Vue/@vue/compat 3.5.44 remain active; BootstrapVueNext remains outside the root app. Survey/admin/backend sources and unrelated frontend categories are unchanged.
