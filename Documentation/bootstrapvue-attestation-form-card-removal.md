# Phase 22: AttestationForm card and CardPlugin removal

## Card Inventory

Before editing, case-insensitive searches for `b-card`, `BCard`, and `CardPlugin` across `app`, `resources` (including Blade and survey sources), `routes`, and `config` found exactly **one active card consumer**, `resources/js/components/attestations/AttestationForm.vue`, plus the plugin import/registration. After migration and removal, those searches return **zero matches** in active application source.

Historical documentation, test names, dependencies, and isolated migration spikes are not active application consumers.

## Previous AttestationForm Contract

The component's existing `row justify-content-md-center` and `col-md-8` wrap an unstyled b-card with header and footer slots. The header contains `h2` with the required title prop. The default body exposes the question slot, then a signature region with `d-flex mt-2 pt-3 border-top`, `font-size: 1rem`, and `v-show="signable"`.

The signature checkbox retains value 1, ID `sig-checkbox`, name `signature`, classes `mr-3 pt-1`, scale styling, `:disabled="!signable"`, and `v-model="signature"`. Its label contains the signature-text slot. The footer's inner div contains Cancel and Complete Attestation buttons.

There is no additional card-level validation/error rendering or loading condition. Question implementations supply their own behavior through the existing default slot. The component's submitting state exists but is not used in its button gate.

## Native Replacement

The b-card becomes `div.card` containing `div.card-header`, `div.card-body`, and `div.card-footer` in that order. Header/default/footer contents map directly to these wrappers. Original outer layout, slot content, classes, conditions, control attributes, and event handlers remain unchanged. No reusable card component or CSS was added.

The script is byte-identical to the starting snapshot. An inverse shell-mapping comparison confirms that the rest of the template content is unchanged, including its existing whitespace. The registry differs only by deletion of the CardPlugin import and `app.use(CardPlugin)` lines.

## Header

The required title prop still renders in an h2 with no new heading classes or semantics. A test changes the title prop and checks the heading updates. The original header has no links, statuses, or conditional children.

## Body

The default question slot remains before the signature region; the signature-text slot remains inside the label associated with `sig-checkbox`. Tests use isolated slot fixtures and verify their content/input values survive rendering and checkbox changes. No question components, radios, checkbox implementation, validation, eligibility calculation, input contract, or form submission architecture changed.

## Footer and Signing Controls

Cancel retains `btn btn-default`, its existing unspecified type, and the `cancelFormSubmission` handler calling `window.history.back()`. Complete Attestation retains `btn btn-primary`, `type="submit"`, and `:disabled="!submitable"`. Both remain visible in the footer.

The unchanged computed gate is `signable && signature`. Signature starts null; checking/unchecking updates the gate. When signable becomes false, the existing watcher clears signature, hides the signature region using v-show, and disables the checkbox and completion button. Re-enabling signable does not restore the cleared signature. Tests cover these branches and the cancel action without calling signing APIs. They also preserve the existing fact that submitting does not affect the gate.

Structural wrappers receive no ARIA roles. Heading, label, native inputs, and buttons retain their existing semantics. No new form element or live region was introduced.

## CardPlugin Removal

CardPlugin was removed only after the fresh inventory showed zero remaining consumers. The active plugin count is now **14**, down from 15:

- CollapsePlugin
- DropdownPlugin
- FormCheckboxPlugin
- FormDatepickerPlugin
- FormInputPlugin
- FormRadioPlugin
- FormTimepickerPlugin
- IconsPlugin
- InputGroupPlugin
- ModalPlugin
- PaginationPlugin
- PopoverPlugin
- TabsPlugin
- TablePlugin

The pre-existing commented-out `app.use(BootstrapVue)` is not an active registration. No other plugin or BootstrapVue dependency was removed. ProgressPlugin and BadgePlugin remain removed.

## Tests

- Starting frontend baseline: **52 passing** in America/New_York.
- Added: **4 focused tests** in `tests/Js/attestation-form-card.spec.js`.
- America/New_York: **56 passing**.
- UTC: **56 passing**.
- Relevant PHP/Blade baseline and final check: **3 tests / 26 assertions passing** on PHP 8.4.16.

The focused tests render without BCard/CardPlugin and cover native structure and slot order, heading updates, exact footer controls, signature gating, initial ineligibility, loss/restoration of eligibility, and cancel navigation. They isolate question internals and never submit an attestation.

PHP checks use `php vendor/bin/phpunit tests/Unit/SignedAttestationBladeCardTest.php --no-progress --do-not-cache-result` with the existing developer-workspace vendor tree. Those isolated Blade tests do not bootstrap application/database services or generate view-cache assets.

## Build Verification

The starting working tree was copied to `%TEMP%/ccdb-phase22/workspace`, then scoped changes were overlaid after baseline verification. Clean `npm ci --no-audit --no-fund` passed using the unchanged lock (Node 22.23.2 / npm 12.2.0). Existing deprecation notices and npm's default blocked install scripts remain unchanged.

- Baseline development build: passed with six existing warnings.
- Final development build: passed with the same six warnings.
- Development runtime smoke: passed, resolving 44 async components and loading 25 lazy chunks; 27 manifest entries/maps are valid. Root/compiler, current-user, loading-class, and SIRS fixture checks pass. Five existing smoke warnings remain.
- Production build: passed; webpack compiled successfully in 19.82 seconds.
- Production runtime smoke: passed with zero warnings. All 44 async components resolve; 25 lazy chunks, 27 manifest entries/maps, root/compiler, current-user, loading-class, and SIRS fixture checks pass.

All frontend tests/builds run in the disposable workspace; build output is not copied into the developer workspace. Smoke is a jsdom bundle/DOM integration check, not authenticated browser acceptance. Logs are under `%TEMP%/ccdb-phase22`, including `npm-ci-approved.log`, `baseline-tests.log`, `baseline-development.log`, `focused.log`, `tests-ny.log`, `tests-utc.log`, `development.log`, `dev-smoke.log`, `production.log`, and `prod-smoke.log`.

## Warning Impact

A fresh-process diagnostic rendered the component before and after with BCard available in both and isolated question/signature slot fixtures. DOM output is equivalent after removing empty comments and inter-element whitespace. Captured render warnings decreased **9 to 1**: two GLOBAL_EXTEND, two COMPONENT_FUNCTIONAL, and four INSTANCE_LISTENERS warnings from the card/header/body/footer chain disappear. The remaining RENDER_FUNCTION warning is from the test harness.

These are isolated diagnostic counts, not whole-application totals. Import-time messages and unrelated radio/input/modal/compat warnings were not suppressed or changed. Temporary diagnostic tests are not part of the permanent suite count.

## BootstrapVue Card Category Status

Active `b-card`/BCard usage is **zero**. CardPlugin imports and registrations are **zero**. All card consumers have been migrated to native Bootstrap 4 markup; BootstrapVue remains installed for the 14 other plugins listed above.

## Recommended Next Phase

Migrate the **InputGroup category**, currently used only by `resources/js/components/DateTime.vue` through `b-input-group :append="currentTimezone"`. Replace that presentational wrapper/append region while preserving DatePicker/TimePicker props, v-model contracts, timezone display, and all date/time logic; remove InputGroupPlugin only after a fresh zero-consumer audit. This is a smaller next category than tables or modals. It has not begun.

## Git Review

Phase 22-only files:

- `resources/js/components/attestations/AttestationForm.vue`
- `resources/js/register_bootstrapvue_plugins.js`
- `tests/Js/attestation-form-card.spec.js`
- `Documentation/bootstrapvue-attestation-form-card-removal.md`

The scoped component diff is 8 insertions / 6 deletions. The registry loses two lines. The test and report are new. Starting status, raw index, staged entries, and hashes of 1,100 starting files were captured before editing. Earlier staged changes in the component and registry are not attributed to this phase.

Final hash verification found only the scoped component and plugin registry changed among the starting files, plus the new test and report. Raw index bytes and staged entries match the snapshots exactly. Existing public assets, dependency manifests/locks, and every other starting file retain their hashes. `git diff --check` passes with line-ending conversion notices for files already containing mixed/LF endings.

Scoped status:

```text
MM resources/js/components/attestations/AttestationForm.vue
MM resources/js/register_bootstrapvue_plugins.js
?? Documentation/bootstrapvue-attestation-form-card-removal.md
?? tests/Js/attestation-form-card.spec.js
```

The first M on each existing file is its preserved pre-existing staged change. The second M is the unstaged Phase 22 change. Existing staging and unrelated working changes are preserved.

No commit is created. Phase 22 changes remain unstaged. Bootstrap 4.6.2 and Vue/@vue/compat 3.5.44 remain active; BootstrapVueNext remains outside the root app. Survey/admin/backend functionality, signing logic/APIs, question components, other UI categories, and dependency manifests/locks are unchanged.
