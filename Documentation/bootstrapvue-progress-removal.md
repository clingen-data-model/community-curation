# Phase 14: Remove BootstrapVue progress usage

## Previous Behavior

`GlobalProgress.vue` reads the root Vuex `loading` getter, which is true when `requestCount > 0`. The existing Axios interceptors increment/decrement that counter; overlapping requests keep the indicator visible until the final request completes. Neither the store nor interceptors changed.

Previously, `b-progress` received `value=100`, `max=100`, `animated`, `height="10px"`, and `v-show="loading"`. Its actual rendered structure was a `.progress` container and a full-width `.progress-bar.progress-bar-striped.progress-bar-animated`. No percentage or label was visible. The container was fixed at top/left/right zero, with border-radius zero and z-index 2000. It stayed mounted while hidden. Its child exposed `role="progressbar"`, minimum 0, maximum 100, and current value 100, without an accessible name. That current value implied completion even though the bar represented outstanding requests rather than measured progress.

## New Implementation

The component now renders those two `div` elements directly with the same Bootstrap 4 classes, width, position, height, border radius, and stacking level. The Vuex computed property and `v-show` behavior are unchanged. There are no new props, dependencies, stylesheets, or reusable UI abstractions.

Bootstrap 4's existing progress CSS still provides the default color, stripes, animation, and reduced-motion behavior. Full width remains a visual treatment, not a numeric completion value. No BootstrapVue progress component is mounted. This simple markup can be styled under Bootstrap 5 in a later authorized phase; Bootstrap 4 remains active now.

## Accessibility

The inner bar retains `role="progressbar"`, `aria-valuemin="0"`, and `aria-valuemax="100"`, and gains `aria-label="Loading"`. It deliberately omits `aria-valuenow` because request completion percentage is unknown. The default bounds describe a range without asserting a current value. No visible or announced fake percentage is generated.

When idle, the container's `display:none` from `v-show` hides its descendants visually and from the accessibility tree. No new focus behavior or repeated live announcements are introduced. DOM tests cover the attributes and visibility; no new visual or screen-reader acceptance session was performed.

## BootstrapVue Dependency Removal

Application-source searches for `b-progress`, `BProgress` (including progress-bar variants), and `ProgressPlugin` found only GlobalProgress and its plugin import/registration before the change. After replacement, no such usage remains in resources, application code, routes, configuration, tests, or spike source (excluding installed dependencies).

Only the `ProgressPlugin` import and `app.use(ProgressPlugin)` call were removed from `register_bootstrapvue_plugins.js`. The other 16 plugin registrations remain. BootstrapVue itself, root packages/lockfile, Bootstrap 4, the compat runtime, and Mix configuration are unchanged. Historical documentation and generated assets can still mention the old component; they are not active source usage and were not rewritten.

## Tests

The existing 29 tests and development build passed before source edits. Baseline verification used the earlier disposable workspace after comparing its resources, JS tests, root packages/lockfile and Mix configuration against the Phase 14 starting snapshot: zero mismatches.

Three focused tests were added in `tests/Js/global-progress.spec.js`, using the existing runner, Test Utils, and actual application Vuex store:

1. The bar is hidden with no outstanding requests.
2. A request makes a native, labeled, indeterminate bar visible, preserving Bootstrap classes, width, height and fixed placement.
3. Two overlapping requests keep the same mounted bar visible after one finishes; the last completion hides it, and a later request shows it again.

The tests mount without BootstrapVue plugins, component registration, or stubs. They reject unresolved components and progress-component warnings. Test Utils can emit an unrelated root render-function warning when this group runs alone; that warning is printed rather than suppressed. Store state is restored after each test.

Final results from the freshly installed Phase 14 disposable workspace:

| Check | Result |
| --- | --- |
| America/New_York | 32 passing: 29 existing + 3 new |
| UTC | 32 passing: 29 existing + 3 new |
| New group run independently | 3 passing |

## Build Verification

Environment: Node 22.23.2, npm 12.2.0. Verification ran under `%TEMP%/ccdb-phase14/workspace`, copied from the actual working tree, including earlier uncommitted changes. Only the Phase 14 source/test edits were subsequently copied into that workspace.

| Check | Result |
| --- | --- |
| `npm ci --no-audit --no-fund` | Pass, 1,308 packages from the unchanged root lockfile |
| Development build | Pass, six existing warnings |
| Development runtime asset smoke | Pass: all 44 async components, 25 lazy chunk requests, 27 manifest entries and 27 source maps |
| Production build | Pass, webpack compiled successfully |
| Production runtime asset smoke | Pass: all 44 async components, 25 lazy chunk requests, 27 manifest entries and 27 source maps; zero smoke warnings |

The initial sandboxed install failed because npm could not access its cache; the authorized retry completed. npm 12 reported its default blocking of install scripts for bootstrap-vue, ejs and purifycss-webpack. No script approvals, package changes, lock changes, or ignore-scripts overrides were introduced. Builds and tests ran against that installation. Existing dependency deprecation notices remain outside this phase's scope.

The asset smoke also verifies root-template compilation, current-user initialization, loading-class toggling, and the existing SIRS DOM/widget fixture. All bundles, manifest changes, source maps and dependency installations stay in disposable workspaces; none were copied back into the developer workspace.

## Warning Impact

A separate before/after render probe used each version's actual SFC template/script with the same compat/Test Utils environment. The old render emitted `RENDER_FUNCTION` and `INSTANCE_SCOPED_SLOTS` warnings with `BProgress`/`BProgressBar` traces, plus related `GLOBAL_EXTEND` traces. Those progress-component traces disappear in the replacement.

The probe intentionally retained the same ProgressPlugin registration in both diagnostic runs to isolate component rendering from registration. Its captured warning list decreased from 10 to 4; the remaining warnings came from plugin/harness initialization and runtime template compilation. This diagnostic count is not a claim that the entire application is warning-free. The real application no longer registers ProgressPlugin, and the focused tests do not register it at all.

The development asset smoke still reports five existing warning categories. The build still reports six warnings from other components. No unrelated compat behavior was changed or warnings disabled.

## Recommended Next Phase

**One batch: replace the four presentational `b-badge` occurrences with native Bootstrap 4 badge markup.** Two show upcoming/past counts in `TrainingSessionList.vue`; two show volunteer/assignment status in `volunteers/partials/AssignmentCard.vue`. Preserve their text, variants and spacing, test dynamic count/status rendering, and remove BadgePlugin only after a fresh whole-application usage check.

This is narrower than migrating cards/icons together and directly removes another simple plugin dependency. Leave the surrounding tabs, tables and modals untouched. Do not add Bootstrap 5 or BootstrapVueNext. This batch has not begun.

## Git Review

Phase 14-only files:

| File | Change |
| --- | --- |
| `resources/js/components/GlobalProgress.vue` | Replace BootstrapVue progress markup and add indeterminate accessible labeling |
| `resources/js/register_bootstrapvue_plugins.js` | Remove only two ProgressPlugin lines |
| `tests/Js/global-progress.spec.js` | Add three focused tests |
| `Documentation/bootstrapvue-progress-removal.md` | This report |

Scoped `git status --short`:

```text
 M resources/js/components/GlobalProgress.vue
MM resources/js/register_bootstrapvue_plugins.js
?? tests/Js/global-progress.spec.js
?? Documentation/bootstrapvue-progress-removal.md
```

The first `M` on the plugin-registration file represents earlier staged work; the second represents this phase's two-line unstaged removal. No existing staged content was changed. The complete starting status, raw index listing and file hashes are retained under `%TEMP%/ccdb-phase14/{status,index,hashes.json}`. This scoped listing does not attribute earlier modernization changes to Phase 14.

Tracked Phase 14 diff summary (working tree versus the preserved index):

```text
 resources/js/components/GlobalProgress.vue    | 22 ++++++++++++++--------
 resources/js/register_bootstrapvue_plugins.js |  2 --
 2 files changed, 14 insertions(+), 10 deletions(-)
```

Additionally, the new test file has 78 lines and this report is new; both are untracked. `git diff --check` passes, with only existing Git line-ending conversion notices for earlier files. The final snapshot comparison confirms exactly these four Phase 14 paths and no other modifications or additions.

The starting-file hash comparison identifies only the two intended implementation files as changed. The raw `git ls-files --stage -z` listing remains identical to the snapshot. No commit was created, and all Phase 14 changes are unstaged. Bootstrap 4 and `@vue/compat` remain active; BootstrapVueNext was not added to the root application. Survey/admin/backend implementation and behavior, the Phase 13 spike, root packages/lockfile, and developer public assets are unchanged.
