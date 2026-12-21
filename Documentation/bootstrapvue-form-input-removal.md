# Phase 29: BootstrapVue FormInput removal

All six active FormInput controls now use a small app-owned native text input. Their immediate events, delayed model updates, value types, and flush/cancel behavior were tested against installed BootstrapVue 2.23.0 before replacement. FormInputPlugin is removed; five plugins remain.

## FormInput Inventory

Before edits, searches across `app`, `resources`, `routes` and `config` found four consumer files and six controls:

| Consumer (under `resources/js/components/`) | Existing usage preserved |
| --- | --- |
| `volunteers/partials/DemographicInfo.vue` | Three default-text inputs: `selfDescOther` when `selfDesc == 100`, `educationOther` when `education == 100`, and `raceOther` when `race !== null && race.indexOf(100) > -1`. First two have `placeholder="details"`; race has no placeholder. No debounce, explicit ID/name, validation, disabled or readonly props. |
| `volunteers/VolunteerFilters.vue` | Text search, `v-model="filters.searchTerm"`, `id="filter-input"`, `placeholder="filter rows"`, `form-control form-control-sm`, 250 ms debounce. Parent search section remains conditional on `!hideSearch`. |
| `volunteers/VolunteerIndex.vue` | Text search on `filters.searchTerm`, same ID/placeholder, `form-control form-control-sm align-top`, 500 ms debounce. |
| `training_sessions/AttendeesManager.vue` | Text search on `trainableFilter`, `placeholder="search first or last"`, `form-control form-control-sm mr-1`, 250 ms debounce; no explicit ID/name. |

The only other matches were the plugin import/registration. No active consumer uses numeric conversion, trim, formatting, lazy updates, alternate input types, or explicit input/change/blur listeners.

## Real BootstrapVue Characterization

Before changing production code, ten temporary tests mounted the real installed `BFormInput` in the preserved Phase 28 disposable workspace. All ten passed. A deterministic test clock controlled `setTimeout`/`clearTimeout`; it did not change Vue reactivity or production timers. The same assertions were then run against the native helper.

| Scenario | Observed reference behavior, preserved by replacement |
| --- | --- |
| Initial null | Empty DOM text; no input or model event; parent stays null. |
| Native input, no debounce | DOM text is visible immediately; string-valued `update` occurs before string-valued `input`. |
| Native input, 250/500 ms debounce | DOM text and `input` are immediate; model `update` waits for the full delay. Further input restarts that delay. |
| Change during pending debounce | Flushes model `update`, then emits string-valued `change`; no later duplicate update. |
| Blur during pending debounce | Flushes model `update`, then emits the native blur event; no later duplicate update. |
| Prop replacement during debounce | Cancels pending update and reflects replacement text. Also cancels when the replacement equals displayed pending text but differs from the previously committed model. |
| Unmount during debounce | Cancels pending update; no late model emission. |
| Repeated unchanged text | Still emits immediate `input`, without a duplicate `update`. |
| Numeric-looking text / clearing | `"0012"` remains a string with leading zeroes; clearing produces `""`, not null. |
| Numeric prop | Displays its string representation without emitting a coercion back to the parent. |
| Native attributes | ID/name, placeholder, classes, disabled, readonly, required and maxlength are preserved. Real browser disabled/readonly editing restrictions remain native. |
| Composing/prevented input | Ignored by the handler, as in the reference. |

The installed control's model is specifically **`value` / `update`**, separate from its immediate **`input`** event. Preserving that distinction is necessary for debounce. No `modelValue` or `update:modelValue` contract was introduced. Existing outer components such as VolunteerFilters still emit their original `input` event.

Temporary characterization/diagnostic specs were removed from the disposable test directories after recording results. Logs and the original characterization source remain under `%TEMP%/ccdb-phase29`.

## Native Replacement

`resources/js/components/ui/TextInput.vue` renders a native `<input type="text" class="form-control">` and retains BootstrapVue's model mapping. It keeps displayed text separate from the last committed text, emits immediate `input`, schedules only the model update, flushes on change/blur, and cancels on replacement/unmount.

Native attributes/classes and other native listeners fall through to its single input root. Explicit IDs remain unchanged; where there was no supplied ID, Vue `useId()` replaces BootstrapVue's generated UI identifier. There is no application dependency on the old generated IDs.

The helper is limited to CCDB's text/debounce usage. It does not implement BootstrapVue's unused formatter, trim, number, range, plaintext or lazy features, and is not a new form framework. The four consumers import it locally; their v-model expressions, debounce durations and other attributes are unchanged. No dependency or asynchronous global component registration was added.

## Demographic Inputs

All three detail fields retain their existing null initialization, exact Other conditions, placeholders, and string values. Hiding a field preserves its value; showing it again restores that value. Native consumer tests type `"001"`, `"02"` and `"003"`, hide/reveal each field, verify exact save payloads, and exercise successful save and cancel/reset events.

Checkbox/radio markup and their value semantics are untouched. Existing checkbox/radio test assertions are unchanged; their isolated FormInput stub keys were renamed from `BFormInput` to `TextInput`. Additional tests use the real new helper for all three detail fields.

## VolunteerFilters

The 250 ms search delay, ID, placeholder, small sizing, filter object and outer `filters-changed`/`input` emissions remain unchanged. Tests verify no filter emission at 249 ms, the exact string value at 250 ms, and cancellation of pending input when reset replaces the filter object.

## VolunteerIndex

The provider-backed search still updates `filters.searchTerm` after 500 ms. Tests verify the table receives no changed search value at 499 ms, receives the exact string at 500 ms, retains its provider callback, and persists the same filter value to localStorage.

No new page-reset behavior was added: typing itself leaves the existing current page alone, while the existing `sort-changed` handler resets it to one. The existing `handleFiltered` method is unchanged; no new Table listener was added. Clearing filters cancels pending text when the model changes. Provider APIs, parameters, Table/Pagination bindings and all business methods are unchanged; existing provider regression tests also pass.

## AttendeesManager

The trainable-name search retains its 250 ms delay, placeholder and classes. Tests verify case-insensitive first/last-name matching, immediate change-event flushing, clearing, and the existing active-versus-retired volunteer filtering. Attendee APIs, tables, popovers and action handlers are unchanged.

## FormInputPlugin Removal

After all consumers were replaced, the whole-application audit found zero `b-form-input`, `BFormInput` or `FormInputPlugin` matches in active application source. Only the FormInputPlugin import and registration were removed from `register_bootstrapvue_plugins.js`.

## Tests

Before edits, status/index snapshots and hashes of 1,114 starting files were saved. The clean baseline passed **87 frontend tests**, **3 PHP tests / 26 assertions**, and the development build/runtime smoke.

- Real BootstrapVue characterization: **10 passing**, before production replacement.
- Added permanent tests: **14** in `tests/Js/text-input.spec.js` — ten shared contract cases plus four consumer integrations.
- Focused new/existing demographic run: **27 passing**.
- Final America/New_York suite: **101 passing**.
- Final UTC suite: **101 passing**.
- PHP/Blade: `php vendor/bin/phpunit tests/Unit/SignedAttestationBladeCardTest.php --no-progress --do-not-cache-result` — **3 tests / 26 assertions passing** before and after on PHP 8.4.16.

PHP verification uses the main checkout's existing vendor installation. Frontend checks use the disposable workspace. Table/provider, modal and unrelated internals are isolated where appropriate; no live API or database is required by the new tests.

## Build Verification

`%TEMP%/ccdb-phase29/workspace` was copied from the starting working tree and installed with `npm ci --no-audit --no-fund`, then updated with the reviewed Phase 29 source/tests. npm used approved cache access. Existing deprecation/postinstall-policy notices did not prevent installation; no policy, manifest or lock changed.

- Clean npm install: passed.
- Baseline development: passed with six existing webpack warnings.
- Baseline smoke: 44 async components, 25 lazy chunks, 27 manifest entries/maps; root/current-user/loading/SIRS checks true, five existing runtime warnings.
- Final development build/smoke: passed; six existing webpack warnings, 44 async components, 25 lazy chunks, 27 manifest entries/maps, root/current-user/loading/SIRS checks true, five existing runtime warnings.
- Final production build/smoke: passed; webpack compiled without warnings, 44 async components, 25 lazy chunks, 27 manifest entries/maps, root/current-user/loading/SIRS checks true, zero runtime warnings.

Runtime command: `node tests/Js/runtime-assets-smoke.js`. These are bundle/jsdom checks, not authenticated visual browser acceptance. Generated assets, maps, manifests and logs stay in disposable storage.

## Warning Impact

An isolated old/new render probe recorded **five BFormInput-traced warning messages before and zero after**. The reference categories were RENDER_FUNCTION, OPTIONS_DATA_MERGE, INSTANCE_LISTENERS, OPTIONS_BEFORE_DESTROY and ATTR_FALSE_VALUE. The new helper emitted no warning in that probe.

These are probe-specific counts subject to Vue's deduplication, not a claim about total application warnings. No Table, Modal, Popover, Pagination or Icons warnings were repaired or suppressed.

## FormInput Category Status

Active BootstrapVue FormInput controls: **0**. FormInputPlugin imports/registrations: **0**. All six migrated controls are native inputs rendered through the narrow local helper.

## Final BootstrapVue Inventory

Fresh active-source inventory, excluding commented markup:

| Remaining plugin | Active consumer files |
| --- | ---: |
| IconsPlugin | 7 |
| ModalPlugin | 19 |
| PaginationPlugin | 3 |
| PopoverPlugin | 4 |
| TablePlugin | 10 |

Exactly **five plugins** remain registered. None of these categories was migrated in Phase 29.

## Recommended Next Phase

Migrate **Icons** next. Fresh inspection finds seven active files using named icons in existing buttons/links, a dynamic StickyFooter icon, and attendance/member indicators. This is primarily a presentation migration; preserve dynamic icon choices, sizing/color, click handlers and accessible names. Keep Pagination with Table and leave interactive Popover behavior for its own characterization. The next phase has not begun.

## Git Review

Phase 29-only files:

- `resources/js/components/ui/TextInput.vue` — new native helper.
- `resources/js/components/volunteers/partials/DemographicInfo.vue` — three tag replacements plus local import/registration.
- `resources/js/components/volunteers/VolunteerFilters.vue` — search tag replacement plus local import/registration.
- `resources/js/components/volunteers/VolunteerIndex.vue` — search tag replacement plus local import/registration.
- `resources/js/components/training_sessions/AttendeesManager.vue` — search tag replacement plus local import/registration.
- `resources/js/register_bootstrapvue_plugins.js` — two FormInputPlugin lines removed.
- `tests/Js/text-input.spec.js` — fourteen new tests.
- `tests/Js/demographic-checkbox.spec.js` and `tests/Js/demographic-radio.spec.js` — only the isolated input stub name changed; assertions retained.
- `Documentation/bootstrapvue-form-input-removal.md` — this report.

The four consumer files retain their business methods and lifecycle code byte-for-byte. Only the seven listed pre-existing files changed among the starting hashes; the helper, regression file and report are new. All other starting files, including dependency manifests/locks and public assets, are preserved. Raw index bytes and staged entries match their snapshots. Cumulative Git diffs include previous phases; Phase 29 changes remain unstaged on top of that work.

No commit was created. No generated public assets were retained. `git diff --check` passes with existing line-ending conversion notices. Bootstrap 4.6.2 and Vue/@vue/compat 3.5.44 remain active; BootstrapVueNext remains outside the root app. Survey/admin/backend behavior and excluded UI categories are unchanged.
