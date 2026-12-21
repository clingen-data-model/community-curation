# Phase 13: BootstrapVue replacement architecture spike

## Candidate Library

Evaluated **BootstrapVueNext 1.2.2**, the current registry version at this audit, with **Bootstrap 5.3.8** and native **Vue 3.5.44** in an isolated package. Its declared peers require Vue `^3.5.13` and Bootstrap `^5.3.0`. Vue Router is optional and was not added. The package's installed public exports, declarations, and implementation were inspected, not just component names. The application retains BootstrapVue 2.23.0, Bootstrap 4.6.2, Vue/`@vue/compat` 3.5.44, Vuex 4.1.0, and Mix 6.0.49 / webpack 5.99.9.

Candidate references: [table API](https://bootstrap-vue-next.github.io/bootstrap-vue-next/docs/components/table.html), [table migration](https://bootstrap-vue-next.github.io/bootstrap-vue-next/docs/migration-data/components/btable.html), [modal API](https://bootstrap-vue-next.github.io/bootstrap-vue-next/docs/components/modal.html), and [modal migration](https://bootstrap-vue-next.github.io/bootstrap-vue-next/docs/migration-data/components/bmodal.html). Exact behavior below was checked against the locked 1.2.2 distribution and executable tests; online documentation may move independently.

## Table Compatibility

Representative: `resources/js/components/volunteers/VolunteerIndex.vue`. The live component is unchanged. The isolated adapter imports its existing `get_page_of_volunteers` resource and query builder. Tests execute the original provider method body for both prioritized (`curation_activity_id = -1`) and ordinary activity filters and compare requests and results.

| CCDB requirement | Candidate API and adaptation | Evidence |
| --- | --- | --- |
| Callback provider | `BTable :provider` returns rows or a promise. Adapter resolves `{rows,total}` into rows. | Actual GET path/query and response data match the original provider. |
| Pagination | `currentPage`, `perPage`; separate `BPagination` model | Page 2 causes a new remote request with the same page semantics. |
| Server sort | Candidate `sortBy` is an array of `{key,order}` | Wrapper maps the first entry to scalar `sortBy`/`sortDesc`; sort resets page 1. Provider performs sorting, not local sorting. |
| Object filters | Candidate receives a serialized filter key for change detection | Provider uses the caller's filter object; parent replaces query and resets page to 1. Filter fields and null omission remain governed by the original query builder. |
| Busy | `update:busy` | Forwarded as owned `busy` event; verified during pending load and after errors. |
| Total metadata | Not inferred from returned page length | Adapter reads `response.data.meta.total`; wrapper supplies pagination total and emits `total`. |
| Custom cells | `cell(key)` slot includes item/value/index | Wrapper exposes `cell-key` with `{row,value,index}`. Test verifies ID link and displayed formatted value. |
| Formatter | 1.2.2 calls `formatter({value,key,item})` | Wrapper preserves owned positional `(value,key,row)` signature. Passing the old formatter directly failed; the adapter is required. |
| Refresh | Exposed async `BTable.refresh()` | Wrapper `refresh()` requests and renders fresh rows. |
| `.sync` equivalents | Explicit update events | One owned `v-model:query` replaces independently synchronized paging/sort props. |
| Concurrent requests | Candidate provider context includes an AbortSignal; stale rows are discarded | Wrapper also suppresses stale total/error events. Test resolves a newer request before the older one and verifies rows and metadata agree. |
| Load failure | Wrapper catches rejection | Emits `load-error`, clears returned rows, retains last successful total, and allows busy to clear. Caller must display an error state. |

The adapter retains `highest_ed=1` and the three conditional `with[]` relationships: `priorities`, `priorities.curationActivity`, `priorities.curationGroup`. No API controller, route, schema, or serializer changes. The existing request helper does not cancel transport; stale results are ignored after completion. This is not a complete VolunteerIndex replacement: row navigation outside custom links, selection, empty-state presentation, and every field/relationship renderer need acceptance when that screen migrates.

## Modal Compatibility

Representative: `volunteers/partials/DocumentUploader.vue`. Its confirm handler prevents default closing while uploading, disables footer actions, closes after success, and retains the dialog on failure. The spike simulates this interaction with nested name/file inputs and explicit completion; it does not submit an upload.

| CCDB requirement | Candidate API / owned mapping | Evidence |
| --- | --- | --- |
| Programmatic open/close and synchronization | `modelValue` / `update:modelValue` behind `v-model:open` | Open button, caller-driven completion, and dismissal update state. |
| Confirm / async save | `ok` cancellable event -> owned `confirm` decision | Synchronous `preventDefault()` keeps modal open; busy disables OK/cancel. Parent closes after simulated completion. |
| Cancel / close reasons | `hide` trigger -> owned `cancel` and `before-close` | Reasons map to confirm, cancel, escape, backdrop, close, or programmatic. Programmatic completion is not reported as a cancel. |
| Escape | Key listener on modal element | Keyboard event from nested input dismisses; configurable `closeOnEscape`. |
| Backdrop | Modal outer-surface mousedown / backdrop click | Outer-surface dismissal tested; configurable `closeOnBackdrop`. |
| Lifecycle | `show`, `shown`, `hidden` | Mapped to opening/opened/closed; repeated open/cancel tested. |
| Focus trap / return | Default BModal activated focus trap; no `noTrap` override | Installed implementation activates on visibility, traps focus, and uses focus-trap's return-on-deactivate default. Browser acceptance pending. |
| Nested inputs | Default slot | Name editing, file control presence, repeated opening and retained name tested. |

Owned decision objects expose `reason`, `defaultPrevented`, and `preventDefault()`; third-party event objects do not escape. `before-close` can veto dismissal synchronously. The wrapper preserves the distinction between disabling footer actions and allowing Escape/backdrop, as in the existing uploader; a future caller can explicitly disable those dismissals. Multi-modal stacking, upload failures in an authenticated page, CKEditor focus integration, screen-reader announcements, and actual Tab/Shift+Tab/focus return need browser validation. jsdom does not prove these behaviors visually or accessibly. The README contains the checklist.

## CCDB-Owned Interface Proposal

Only two wrappers are implemented. Neither is registered globally or installed in production.

```text
CcdbRemoteTable
  props: query {page, perPage, sortBy, sortDesc, filter}
         fields [{key, label?, sortable?, formatter?(value,key,row)}]
         load(context) -> Promise<{rows,total}>
  context: {currentPage, perPage, sortBy, sortDesc, filter}
  emits: update:query, busy(boolean), total(number), load-error(error)
  slots: cell-<key>({row,value,index})
  method: refresh() -> Promise
  parent: replaces query on filter change, resets page to 1, displays errors

CcdbModal
  props: open, busy, title, confirmLabel, closeOnEscape, closeOnBackdrop
  emits: update:open, opening, opened, confirm(decision),
         cancel(decision), before-close(decision), closed
  slot: default content
  async save: synchronously preventDefault(), await save in caller,
              then set open=false; caller owns input/error/reset state
```

Fields deliberately expose only the small tested subset, not arbitrary BTable configuration. Table internals own vendor sort arrays, formatter objects, provider cancellation checks and pagination. Modal internals own vendor triggers/events. These contracts are proposed boundaries, not a new general design system or a guarantee that every legacy component is covered.

## Bootstrap 5 Impact

`resources/sass/app.scss` currently imports Bootstrap 4, BootstrapVue CSS, SIRS Sass, and application overrides into one sheet. Replacing this import globally would restyle both application and survey markup. The spike instead serves its own HTML with Bootstrap 5 and BootstrapVueNext CSS; it never loads the application stylesheet. No Bootstrap JS bundle is loaded alongside the Vue components.

Actual application markup includes `mr-*`/`ml-*`/`pr-*`, `float-right`, `border-right`, `form-inline`, and `badge-light`; examples occur in VolunteerIndex, CurationGroupList, Notice, attestations, and both Blade layouts. A later cutover must audit logical spacing/direction classes, badge colors, forms, input groups, grid gutters, custom sizing, modal layering, and Sass variable/override order. Local `.btn-xs`/`.btn-xxs` and component styles also need review. Renaming Vue tags alone is insufficient.

Transition at the **document/layout boundary**: prepare separate legacy Bootstrap 4 and new Bootstrap 5 entries, migrate a whole page's reachable component tree, then opt only that page into the new layout. Never load both frameworks globally in one finished document. Shared presentational components can first shed BootstrapVue using native markup compatible with the existing stylesheet. New complex BootstrapVueNext controls remain isolated until their entire page can use Bootstrap 5. Do not promote this prototype's separate webpack build into an application build-system replacement; eventual entries remain in Mix until separately authorized.

## Spike Implementation

All Phase 13 implementation is new under `spikes/bootstrap5-ui/`:

- `CcdbRemoteTable.vue`, `CcdbModal.vue`: the two small owned wrappers.
- `volunteer-loader.js`: existing volunteer GET resource adapter.
- `contracts.spec.js`, `setup.js`: seven focused tests and jsdom environment.
- `demo.js`, `index.html`: fake-data standalone document, with no API writes.
- `package.json`, `package-lock.json`: separately pinned candidate/runtime/tool dependencies.
- `build.js`: isolated webpack 5 test/development/production builds.
- `.gitignore`, `README.md`: ignored output and reproduction/browser checklist.

This report is the only other Phase 13 file. No root dependency or build configuration changed. No application component was replaced. The spike pins the existing Mocha/jsdom generation to limit tooling scope; clean install emits legacy tooling deprecation notices. It is not a hardened deployment package.

## Tests

Verification uses Node 22.23.2 / npm 12.2.0 in disposable copies, keeping generated bundles and dependency installation out of the working tree. The Phase 12 disposable workspace's resources, JS tests, package files and Mix configuration were hash-compared with this phase's starting files: zero mismatches.

| Check | Result |
| --- | --- |
| Before changes: original tests, America/New_York | 29 passing |
| Before changes: original development build | Pass, six existing warnings |
| Original tests, UTC | 29 passing |
| Original development bundle smoke | 44 async registrations resolve; 25 lazy chunk requests, 27 manifest entries and 27 source maps; compiler-root/current-user/loading-class/SIRS fixture checks pass |
| Original production build / bundle smoke | Pass; all 44 async components resolve, 27 manifest entries/maps, the same root and SIRS fixture checks pass, zero production smoke warnings |
| Isolated package clean `npm ci --ignore-scripts --no-audit --no-fund` | Pass, 264 packages |
| Focused native Vue tests | Seven passing; no compat runtime involved |
| Isolated development / production builds | Pass; production reports three webpack size/performance warnings for the approximately 278 KiB demo bundle |
| Isolated production demo DOM smoke | Native Vue mounts and renders five rows and the 26-result total from fake data |

The seven focused tests cover two exact-provider comparisons, table interactions/formatting, rejection/busy handling, stale rows/metadata, async modal confirmation/reopening/cancel, and Escape/backdrop/input retention. Existing compat warnings remain in the application; no warning suppression was added. Browser acceptance remains pending as described above.

## Recommended UI Strategy

**Choose B: mixed approach.** Use BootstrapVueNext behind the two owned interfaces for provider tables and modals; use semantic HTML/Bootstrap styling for badges, cards, basic progress and simple native inputs. Evaluate other complex controls individually when their batches arrive.

The candidate meets the tested hard contracts with small adaptations. Building a table/provider or accessible modal implementation from scratch (C) would add keyboard, focus, cancellation and lifecycle maintenance without evidence of a fundamental library blocker. Wrapping every simple Bootstrap primitive (A applied universally) adds unnecessary interfaces and library dependence. Native presentational markup has lower migration and maintenance cost; complex controls benefit from maintained Vue-native implementations.

API stability is managed by exact version/lockfile pinning, owned contracts and interaction tests: 1.2.2's formatter signature already demonstrates why a direct rename is unsafe. Accessibility support is promising from inspected source, but browser sign-off is a prerequisite to production adoption. CSS/layout cutover, rather than the two wrappers themselves, is the larger migration effort. Bootstrap 5 and native Vue are supported without compat in this spike; that does not mean the whole application can yet remove compat.

## Migration Batches

Phase 8 inventories 17 global BootstrapVue plugins, 23 modal tags, 11 table tags, five pagination tags, eight collapses, three tab containers/12 tabs, five popovers, seven cards, four badges and one progress tag; these are source occurrences, not independent screens. ScreenInfo also imports BEmbed locally.

1. Presentational primitives: badges/cards/progress/icons, preserving public props and current Bootstrap 4 presentation until page cutover. Start with the concrete progress batch below. Do not migrate a containing modal just to replace a card/icon.
2. Basic forms/input groups: explicit models, validation, disabled/required behavior and accessible labels. Radio/checkbox groups and date/time controls require dedicated interaction checks.
3. Collapse/dropdowns: open state, keyboard navigation and controlled visibility.
4. Tabs: active state and lazy content. Keep TrainingSessionList's coupled tabs/table/modal until its dependencies are ready.
5. Pagination together with the owning table query contract; avoid an independently drifting page model.
6. Popovers: focus/hover/target lifecycle and programmatic close, particularly AssignmentForm and StatusBadge.
7. Simple local tables: field/formatter/slot inventory and row actions; distinguish these from provider tables.
8. Provider tables: VolunteerIndex, CurationGroupList, TrainingSessionList and other remote consumers, using the proven provider boundary plus real screen coverage.
9. Complex modals last, after nested inputs/editors and page layout are ready: DocumentUploader, DemographicInfo, RichTextEditor, attestations and attendee workflows. Simple modals can move with an otherwise-ready page, but only after browser focus acceptance.

Layout isolation must be ready before activating Bootstrap 5 widgets on any real page. Keep the most coupled volunteer, training, uploader and editor screens last. Dates/charts and remaining application compat APIs are separate follow-up work, not implied additions to these UI batches.

## Native Vue 3 Impact

Replacing BootstrapVue 2 removes the need for its component-level compat paths: legacy render functions/functional components, Vue 2 model and event/listener conventions, instance event APIs and other warnings originating in its internals. The exact warning set depends on which controls mount. The isolated table/modal tests run native Vue without those compatibility warnings.

Warnings from CCDB's own filters, `.sync`, old slots/models, `$set`/`$delete`, and unreplaced date/chart packages do not disappear merely by changing the UI library. Phase 12's application MODE 2 and `@vue/compat` stay in place until those dependencies and application usages are separately removed and tested.

## Survey Boundary

Keep SIRS on a dedicated legacy Bootstrap 4 layout/stylesheet until survey replacement. Today `survey.blade.php` and the shared Sass/app assets still belong to the existing system; none was changed. Before the first production Bootstrap 5 page, split the legacy survey asset responsibility from the new application entry so shared imports cannot pull Bootstrap 5 into SIRS. Retain its existing jQuery widgets/initialization and DOM ownership. Do not rewrite generated survey XML, question names, branches, values or serialization as part of this UI migration.

## Recommended Next Phase

**Exactly one batch: replace the single `GlobalProgress.vue` BootstrapVue progress control with native accessible progress markup.** Preserve its store-driven loading visibility, animation, fixed placement, 10px height and current Bootstrap 4 appearance; use an accessible structure that can also be styled by Bootstrap 5 later. Add a focused visibility/accessibility test and retain the 29-test baseline. Remove only the now-unused ProgressPlugin registration if repository usage confirms it is unused. Do not change page layouts, install Bootstrap 5 globally, or migrate tables/modals in that batch. This batch has not begun.

## Git Review

Phase 13-only paths: `Documentation/bootstrap5-ui-migration-spike.md` and the 12 files listed under `spikes/bootstrap5-ui/` above. All are new and unstaged. The initial status, raw index entries, and hashes were recorded under `%TEMP%/ccdb-phase13`; compare against these rather than treating earlier uncommitted changes as Phase 13 work.

Final verification: every pre-existing tracked/untracked file in the starting snapshot is byte-identical (zero changed files), and raw `git ls-files --stage -z` output is identical to the saved index entries. `git diff --check` passes; Git emits existing line-ending conversion notices for four earlier files. Phase 13 paths are untracked, with no staged additions.

No commit created. Existing staging is preserved. `@vue/compat` and Mix 6 remain. Survey/admin/backend implementations, application packages/lockfile, existing tests, and public generated assets are unchanged. Build artifacts remain in disposable workspaces under ignored cache directories; none are retained as Phase 13 source changes.
