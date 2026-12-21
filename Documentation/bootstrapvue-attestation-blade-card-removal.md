# Phase 19: Signed attestation Blade card removal

## Card Inventory

Searching active `resources/` source for `<b-card`, `BCard`, and `CardPlugin` confirmed **four consumers before, three after**. Only `resources/views/attestations/attestation.blade.php` changed in application source.

Remaining consumers:

- `resources/js/components/curation_groups/CurationGroupDetail.vue`
- `resources/js/components/attestations/AttestationForm.vue`
- `resources/js/components/notes/NotesList.vue`

No other explicit BCard imports or card subcomponent tags were found in active source.

## Previous Contract

The existing `@if ($attestation->signed_at)` selects the completed-message card. BootstrapVue's untitled `<b-card class="lead">` renders an outer `div.card.lead` with `div.card-body`. It has no heading, header, footer, or alert behavior.

The exact message remains: **This attestation has already been completed.** The paragraph precedes one ordinary navigation anchor. The surrounding `layouts.attestation_form` inheritance and unsigned resolver/include path remain unchanged.

## Native Replacement

The shell is now `div.card.lead > div.card-body`. `.lead` stays on the outer card, preserving its inherited presentation. Message, conditions, anchors, and their relative order are unchanged; indentation reflects the added native body div. No component abstraction, dependency, CSS rule, or mount change was introduced.

## Navigation Branches

The exact check `Auth::user()->id == $attestation->user_id` remains unchanged, including loose equality.

| Signed-state branch | Visible anchor | Destination |
| --- | --- | --- |
| Current user matches attestation user | Go back home | `/` |
| Other current user | Back to volunteer | `/volunteers/{{$attestation->user_id}}` |

Tests use attestation user 7 and viewer IDs 7 and 8, assert exactly one anchor per branch, and verify `/` versus `/volunteers/7`. The signed message appears in both. The unsigned test confirms the existing resolver/include executes and neither signed message nor signed navigation appears. Authorization and signing behavior are untouched.

## Blade/Vue Boundary

Three PHP unit tests compile the actual content section with Laravel's installed BladeCompiler. Auth is isolated behind a temporary facade binding; the unsigned include uses a sentinel view instead of rendering a signing form. No database or application services are booted. The binding is restored after rendering.

Two frontend tests model only the exact signed branch selection, assert the existing Blade conditions, parse the resulting HTML into a DOM host, then compile it with the existing Vue compat runtime through Test Utils. They register neither BCard nor CardPlugin. PHP tests independently verify actual Blade execution; the frontend helper is not presented as a Blade interpreter.

Additionally, temporary probes render both original and replacement templates with the real Blade compiler and mount that output using `Vue.createApp({})`. Separate fresh Node processes avoid BootstrapVue's global plugin-install cache across roots. Each old/new pair has equivalent DOM after removing empty comments and inter-element whitespace. This verifies actual PHP output through root compilation without changing application mount architecture.

## Accessibility

The message remains plain paragraph content. Structural divs receive no roles or live-region attributes. Both branches retain ordinary anchors with exact readable labels and hrefs. Frontend checks confirm default keyboard focusability (tabIndex 0) without an explicit tabindex. No table, form, or heading semantics change.

## CardPlugin

CardPlugin remains imported and registered in `resources/js/register_bootstrapvue_plugins.js` for the three consumers above. The registry is unchanged; ProgressPlugin and BadgePlugin remain removed.

## Tests

- Baseline: **43 frontend tests passing** in America/New_York before editing.
- Added: **2 frontend tests**, one for each signed navigation branch.
- America/New_York: **45 passing**.
- UTC: **45 passing**.
- Added PHP coverage: **3 tests / 26 assertions passing** on PHP 8.4.16, using `php vendor/bin/phpunit tests/Unit/SignedAttestationBladeCardTest.php --no-progress --do-not-cache-result`.

The PHP test's isolated evaluation explicitly imports the application's Auth facade alias; it does not depend on Laravel's boot-time global alias registration. No attestation form/signature behavior is exercised or changed.

## Build Verification

The starting working tree was copied to `%TEMP%/ccdb-phase19/workspace`, followed by an approved `npm ci --no-audit --no-fund` using the unchanged lock. Node 22.23.2 / npm 12.2.0. Install passed with 1,308 packages; existing deprecation notices and npm's default blocking of three install scripts remain unchanged.

- Baseline development build: passed with six existing warnings.
- Final development build: passed with the same six warnings.
- Development runtime smoke: passed, 44 async components, 25 lazy chunks, 27 manifest entries and 27 source maps; root/compiler, current-user, loading-class, and SIRS fixture checks pass. Five existing smoke warnings remain.
- Production build: passed; webpack compiled successfully in 25.01 seconds.
- Production runtime smoke: passed with zero warnings; the same 44 async components, 25 lazy chunks, 27 manifest entries/maps, and all root/current-user/loading/SIRS checks pass.

Build output stays in the disposable workspace. Smoke is a jsdom bundle/DOM integration check, not authenticated browser acceptance. Logs are saved under `%TEMP%/ccdb-phase19` (`npm-ci-approved.log`, `baseline-tests.log`, `baseline-development.log`, `tests-ny.log`, `tests-utc.log`, `development.log`, `dev-smoke.log`, `production.log`, `prod-smoke.log`).

## Warning Impact

For each real Blade branch, a fresh-process old/new comparison with CardPlugin available in both shows **5 to 1 captured render warnings**. Two COMPONENT_FUNCTIONAL and two INSTANCE_LISTENERS warnings from BCard/BCardBody disappear. CONFIG_WHITESPACE remains. Plugin import/initialization messages outside the render handler are not included in these counts. Permanent frontend tests render without CardPlugin.

No warnings from AttestationForm, remaining BootstrapVue consumers, or other compatibility features were suppressed or addressed.

## Recommended Next Phase

Replace only the repeated untitled card shell in `NotesList.vue`. Its default body-only shell is simpler than CurationGroupDetail's header/content structure or AttestationForm's header/footer slots. Keep list conditions, note actions, formatting, API calls, and modal behavior unchanged, isolating those children in shell tests. This next phase has not begun.

## Git Review

Phase 19-only files:

- `resources/views/attestations/attestation.blade.php`
- `tests/Js/signed-attestation-blade-card.spec.js`
- `tests/Unit/SignedAttestationBladeCardTest.php`
- `Documentation/bootstrapvue-attestation-blade-card-removal.md`

The Blade diff is 11 insertions / 9 deletions, including indentation; ignoring whitespace, only the shell changes. The two test files and this report are new. Starting Git status, raw index, staged entries, and hashes of 1,093 starting files were captured before editing.

Final hash verification found only the scoped Blade file changed among all starting files, plus the two new tests and report. Raw index bytes and staged entries match the snapshots exactly. All existing public assets, dependency manifests/locks, plugin registration, and other starting files retain their hashes. A template comparison confirms every original directive and content line is preserved outside the card shell, apart from indentation. `git diff --check` passes; four unrelated pre-existing line-ending notices remain.

Scoped status:

```text
 M resources/views/attestations/attestation.blade.php
?? Documentation/bootstrapvue-attestation-blade-card-removal.md
?? tests/Js/signed-attestation-blade-card.spec.js
?? tests/Unit/SignedAttestationBladeCardTest.php
```

No commit is created. Phase 19 changes remain unstaged. Bootstrap 4.6.2 and Vue/@vue/compat 3.5.44 remain active; CardPlugin remains while needed. BootstrapVueNext remains outside the root app. Survey/admin/backend behavior, signing logic, permissions, forms, other card consumers, and dependency manifests/locks are unchanged. Prior modernization changes are not attributed to this phase.
