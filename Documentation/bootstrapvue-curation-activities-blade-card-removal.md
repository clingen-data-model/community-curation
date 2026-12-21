# Phase 17: Replace the Curation Activities Blade card

## Card Inventory

Active source contained six `b-card` consumers before this change: four Vue components and two Blade templates. Replacing the Curation Activities index shell leaves **five consumers**. No explicit `b-card-header`, `b-card-body`, or `BCard` imports occur in active application source. Historical reports, regression tests importing BootstrapVue, dependency distributions and generated bundles are not additional application consumers.

Search scope: `resources` (including Blade), `app`, `routes` and `config`. The only application file changed is `resources/views/curation_activities/index.blade.php`.

## Previous Blade Contract

The view extends `layouts.app` and defines its content section with an unconditional `b-card title="Curation Activities"`. BootstrapVue's defaults render:

```html
<div class="card">
    <div class="card-body">
        <h4 class="card-title">Curation Activities</h4>
        <!-- CurationActivityList -->
    </div>
</div>
```

The title belongs inside the body, not in a separate card header. There are no custom card classes, variants, conditions, images, links or footer. Bootstrap 4 supplies the existing border, body padding and title spacing.

The original child contract is:

```html
<curation-activity-list :initial-activities="{{$curationActivities}}"></curation-activity-list>
```

Blade escapes the collection's JSON into the attribute. Browser HTML parsing decodes those entities; the Vue compat root compiles the expression and passes an array to the component's camelCase `initialActivities` prop. The child list owns its table and navigation behavior.

## Native Replacement

The card now uses the explicit `div.card`, `div.card-body`, and `h4.card-title` structure above. The child tag, binding expression, content-section placement, parent layout and heading text are unchanged. Original end-of-file formatting is preserved. No generic component, stylesheet or dependency was added.

The visible h4 heading and list placement remain identical. Structural divs receive no extra ARIA roles; no meaningful accessible text, focus target or list content is hidden. A comparison of the old and new rendered shells confirms equivalent elements, text and attributes after excluding unused BootstrapVue comment placeholders and between-element whitespace. No separate browser visual/screen-reader session was performed.

## Blade/Vue Boundary

Two complementary checks were used:

1. **Actual Blade probe:** the existing Laravel Blade compiler rendered the real content section with an `Illuminate\Support\Collection`. A DOM host parsed the result, then the full compat `createApp` runtime mounted it with a stubbed CurationActivityList. Before and after, the stub received the same array, including quotes, ampersands, angle brackets, apostrophes, numeric IDs, booleans, null and nested object values. No database, controller or HTTP request was required.
2. **Repeatable JS regression tests:** read the actual Blade content section, require the unchanged `:initial-activities="{{$curationActivities}}"` expression, model only that escaped JSON interpolation, parse the HTML through a DOM host, and compile the resulting DOM template with the compat runtime through Test Utils. One case uses an empty collection; the other includes typed values, special characters and Unicode. No CardPlugin or BCard is registered. The nested list is an isolated prop-receiving stub, not its table implementation.

The JS helper is intentionally not a general Blade renderer. The separate PHP probe verifies the actual server-side escaping step; the tests protect the source expression, DOM parsing, kebab-case-to-camelCase prop mapping and compiled shell. The full asset smoke separately exercises the real application mount/root architecture, which was not changed.

The first whole-suite test run exposed a shared Test Utils shallow-render hook affecting direct `createApp` usage after earlier tests. The permanent tests now let Test Utils own mounting, and pass both independently and in the full suite. The actual `createApp`/Blade probe runs independently and remains valid. No production change or global warning suppression was used to accommodate testing.

## CardPlugin

CardPlugin remains imported and registered, with all **15 plugin registrations unchanged**. Five active consumers remain:

- `resources/js/components/curation_groups/CurationGroupDetail.vue`
- `resources/js/components/curation_groups/CurationGroupList.vue`
- `resources/js/components/attestations/AttestationForm.vue`
- `resources/js/components/notes/NotesList.vue`
- `resources/views/attestations/attestation.blade.php`

ProgressPlugin and BadgePlugin stay removed from earlier phases. BootstrapVue remains installed for the remaining controls. Bootstrap 4 and `@vue/compat` remain active; BootstrapVueNext is not added to the root app.

## Tests

The **39-test baseline** and development build passed before edits. Baseline verification used the prior disposable workspace after hash-comparing its resources, JS tests, packages/lockfile and Mix configuration against the Phase 17 starting snapshot: zero differences.

`tests/Js/curation-activities-blade-card.spec.js` adds two cases: empty activities and populated typed/special-character data. Both verify native card/body structure, the h4 title, list placement, presentation-only semantics, and exact prop values without CardPlugin. No list/table behavior is tested.

| Check | Result |
| --- | --- |
| Previous baseline | 39 passing |
| New boundary tests independently | 2 passing |
| Full suite, America/New_York | **41 passing** |
| Full suite, UTC | **41 passing** |

## Build Verification

The fresh disposable workspace is `%TEMP%/ccdb-phase17/workspace`. Node 22.23.2 / npm 12.2.0 are used with the unchanged root packages and lockfile.

| Check | Result |
| --- | --- |
| Clean `npm ci --no-audit --no-fund` | Pass: 1,308 packages |
| Development build | Pass: six existing warnings |
| Development asset smoke | Pass: 44 async components, 25 lazy chunk requests, 27 manifest entries and 27 source maps |
| Production build | Pass: webpack compiled successfully |
| Production asset smoke | Pass: all 44 async components, 25 lazy chunk requests, 27 manifest entries and 27 source maps; root/current-user/loading/SIRS checks pass, zero smoke warnings |

Asset smoke checks also cover root-template compilation/startup, current-user initialization, loading-class updates and the SIRS DOM/widget fixture. npm retains its existing deprecation notices and reports its default blocked install scripts for bootstrap-vue, ejs and purifycss-webpack; no script policy or dependency changes were introduced. Generated bundles, manifests, maps and npm installation remain in disposable workspaces and are not copied back to the developer workspace.

The temporary PHP probe and rendered fixtures are under `%TEMP%/ccdb-phase17`; it uses the existing Composer autoloader solely to compile the isolated content section. The JS suite does not gain a PHP/Composer dependency or a generated fixture.

## Warning Impact

The actual Blade-output comparison deliberately registers CardPlugin in both diagnostic runs so the changed template is the variable. The old path emits `COMPONENT_FUNCTIONAL` and `INSTANCE_LISTENERS` warnings for BCard, BCardBody and BCardTitle. These disappear for native markup. Captured warnings decrease from nine to three; the remaining messages concern plugin initialization and runtime compiler whitespace.

This does not claim that the whole application is warning-free. The nested list is stubbed in the comparison, and table/pagination/test-infrastructure warnings elsewhere are untouched. Development smoke still reports five existing warning categories; the development build retains six existing warnings. No compat setting or warning suppression was added.

## Recommended Next Phase

**Exactly one next migration: the static card shell in `curation_groups/CurationGroupList.vue`.** It has a `title="Curation Groups"` card around the existing search/provider table/pagination controls. Replace only that shell/title with equivalent Bootstrap 4 markup, preserving its content and isolating the nested controls in shell tests. Do not change the provider, filters, pagination or navigation. CardPlugin must remain for the other consumers. This next phase has not begun.

## Git Review

Before changes, `%TEMP%/ccdb-phase17` captured the complete short status, a byte copy of `.git/index`, raw staged entries, and hashes of starting tracked/untracked files (`status`, `index-file`, `index`, `hashes.json`). Earlier uncommitted modernization work is not attributed to this phase.

Phase 17-only files:

| File | Change |
| --- | --- |
| `resources/views/curation_activities/index.blade.php` | Native shell/title; binding unchanged |
| `tests/Js/curation-activities-blade-card.spec.js` | Two focused boundary tests |
| `Documentation/bootstrapvue-curation-activities-blade-card-removal.md` | This report |

Implementation diff: **one existing file, six insertions and three deletions**, plus the new test/report files.

Scoped status:

```text
 M resources/views/curation_activities/index.blade.php
?? tests/Js/curation-activities-blade-card.spec.js
?? Documentation/bootstrapvue-curation-activities-blade-card-removal.md
```

Final preservation checks confirm identical staged entries, exactly one changed starting file (the intended Blade view), and only the new test/report files. All other starting file hashes, including public assets, root packages/lockfiles, CurationActivityList, controllers and plugin registration, are unchanged. `git diff --check` passes with existing line-ending conversion notices; the new test/report have no trailing whitespace.

No commit was created, and Phase 17 changes remain unstaged. CardPlugin and the other consumers remain unchanged. Bootstrap 4 and `@vue/compat` remain active. Survey/admin/backend business behavior, CurationActivityList, its controller/API, previous card/progress/badge work and root dependencies are unchanged.
