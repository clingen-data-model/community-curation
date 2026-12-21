# Phase 28: Small BootstrapVue categories

Phase 28 removes Dropdown, Collapse and Tabs. Pagination, Popover and FormInput remain intact after inspection identified contracts that warrant separate migrations. Icons, Modal and Table remain out of scope. The result is **six registered plugins**, down from nine; the optional three-plugin target was not forced.

## Starting Plugin Inventory

Before production edits, Git status, raw index bytes, staged entries, and hashes of 1,110 starting files were saved in `%TEMP%/ccdb-phase28`. A clean disposable working-tree copy passed 73 frontend tests, the development build (six existing webpack warnings), and runtime asset smoke. Relevant PHP tests passed: three tests / 26 assertions.

Active source was searched across the application for component tags, component names, directives and plugin registrations. HTML-commented examples in `faq/FaqList.vue` were excluded. Starting counts are consumer files, not rendered instances:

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

Paths below are relative to `resources/js/components/` unless otherwise stated.

## Dropdown Migration

Consumers before: **two files**.

- `training_sessions/TrainingSessionDetail.vue`: Add to Calendar dropdown, small primary toggle disabled during loading; ordered `calendar_links` anchors retaining their URLs and `calendar-link` target; divider; Learn More action setting `showCalendarHelp`.
- `volunteers/VolunteerDetail.vue`: right-aligned light `...` menu without caret, retaining `user-menu-dropdown`; Update Status; conditional Make Comprehensive; conditional Impersonate action. Existing user/volunteer permission conditions and handlers are preserved.

`ui/ActionDropdown.vue` now owns open state and renders Bootstrap 4 toggle/menu markup. Consumers supply native links/buttons. It supports toggle click, action dismissal, outside click/focus dismissal, Escape with focus restoration, Arrow Up/Down and Home/End, disabled toggle/items, and normal link navigation. Document listeners and the positioning instance are removed on unmount. The already-installed `popper.js` retains bottom-start/bottom-end positioning, overflow handling and flipping; no dependency or jQuery behavior was added.

Tests exercise open/close, action invocation, right alignment, Escape/focus, outside click/focus, keyboard movement, disabled controls, real consumer labels/links/targets, status/convert actions, permission visibility, and calendar loading/help behavior. Popper runs with a test-only Range shim because jsdom 15 lacks `document.createRange`; geometry is not a visual acceptance assertion.

**DropdownPlugin removed. Zero active BootstrapVue dropdown tags remain.** The native wrapper retains the old `b-dropdown` CSS class for presentation; that class is not a component consumer.

## Collapse Migration

Consumers before: **three active files**, seven collapse templates:

- `volunteers/partials/DemographicInfo.vue`: race/ethnicity help, initially collapsed; retained `race-ethnicity-info` ID and all help content.
- `training_sessions/TrainingSessionDetail.vue`: three independent calendar help sections, initially expanded; retained `collapse-google`, `collapse-apple-outlook`, and `collapse-other` IDs and content.
- `resources/views/partials/no-mail.blade.php`: three mutually exclusive server-side mail/environment branches, each with an initially collapsed `no-mail-collapse` banner. All Blade conditions and text are unchanged.

Vue booleans now control native Bootstrap 4 `collapse`/`show` classes. Native button triggers have matching `aria-controls` and reactive `aria-expanded`. The mail banner uses `noMailExpanded` in the existing root app; the other states stay local to their components. Content stays mounted. Expansion is immediate rather than using BootstrapVue's height transition; there is no accordion/group behavior in these consumers.

Tests cover initial states, independent toggles and ARIA relationships for demographic/calendar help, and compile each Blade branch with the same root-owned state. Existing demographic radio/checkbox tests remain unchanged and pass.

**CollapsePlugin removed. Zero active BootstrapVue collapse/toggle consumers remain.** Commented FaqList examples remain untouched.

## Pagination Migration

**Intentionally deferred; PaginationPlugin retained because all three consumers remain active.** Exact usages:

- `GroupVolunteerInfo.vue`: two pagers sharing `currentPage`, local assignment count, 25 rows per page, conditional on more than 25 assignments; first/last buttons hidden; float-right layout. The same page drives BTable's local pagination.
- `curation_groups/CurationGroupList.vue`: two small pagers sharing `currentPage`, async `totalRows`, `pageLength` (25), hidden first/last buttons, and existing padding/margin classes; the same page drives the table provider.
- `volunteers/VolunteerIndex.vue`: one small pager with async `totalRows`, `pageLength`, shared `currentPage`, hidden first/last buttons, and border/padding classes; sorting/filtering and provider refreshes also affect page state.

These five controls span local pagination and asynchronous provider metadata. Replacing page buttons alone would not establish equivalence for clamping/reset behavior when rows shrink, filter changes, or outstanding provider responses arrive. Current provider regression tests isolate BTable internals. The task explicitly permits retaining pagination for the later Table work; this phase leaves the pagers, provider APIs, query parameters and page-change behavior unchanged. No pagination plugin was removed or partially migrated.

## Tabs Migration

Consumers before: **three files**, three groups with twelve tab templates:

- `training_sessions/TrainingSessionList.vue`: Upcoming/Past pills with live count badges; numeric `selectedTab`, initialized from `training-list-tab` localStorage and persisted by its existing watcher; existing popstate assignment remains unchanged.
- `volunteers/VolunteerDetail.vue`: Summary initially active, then Attestations, Trainings, Documents, conditional Priorities, Survey Data, and permission-dependent Notes. Existing content border/padding classes are retained.
- `volunteers/partials/tabs/SurveyResponses.vue`: vertical Application / 3 Month Followup / 6 Month Followup pills. Only tab navigation changed; the read-only survey-data children, props, fallback text and survey implementation are unchanged.

`ui/SectionTabs.vue` provides native buttons/panes with unique IDs, tablist/tab/tabpanel roles, linked ARIA attributes, selected state, and roving tabindex. Horizontal arrows or vertical arrows, Home/End, disabled skipping, and focus movement are supported. The `value`/`input` numeric contract remains available for TrainingSessionList. Existing active tabs retain their keys when conditional siblings change; removing an active tab falls back to its previous numeric position, or the last enabled tab if that position no longer exists, matching the inspected BootstrapVue selection rule.

All present panes remain mounted and are shown/hidden with `v-show`, preserving child state and eager rendering. None of these consumers used lazy rendering, disabled tabs, or custom tab event listeners. Switching is immediate rather than a BootstrapVue fade transition. Conditional panes are not rendered without their existing permission/type conditions.

Tests cover initial/persisted selection, numeric input emissions and external replacement, retained child state/DOM identity, keyboard/ARIA, disabled tabs, conditional fallback, volunteer order/permissions, training title badges, and the three mounted read-only survey panes. Two existing badge tests now stub SectionTabs title slots instead of BootstrapVue title slots; their assertions are unchanged.

**TabsPlugin removed. Zero active BootstrapVue tab consumers remain.**

## Popover Migration

**Intentionally deferred; PopoverPlugin retained because all four files remain active.** Exact usages:

- `assignments/StatusBadge.vue`: hover/focus popover containing an interactive assignment-status editor and saving state, targeted by assignment ID, with programmatic hide through its component ref after save.
- `reports/AssignmentsReportButton.vue`: conditional hover popover on `assignments-button`; title slot contains the dynamic filter list.
- `training_sessions/AttendeesManager.vue`: two hover popovers in repeated table cells, targeted by row IDs; prior invitation count and existing ClinGen memberships; conditional warning/icon triggers.
- `training_sessions/InvitedAttendees.vue`: conditional hover popover listing existing ClinGen memberships in repeated table rows.

This is five popover templates, including an interactive editor rather than just informational text. Replacing them with `title` would lose rich content and interaction. Focus transfer between trigger/editor, asynchronous save dismissal, positioning/clipping in table cells, and hover retention require a dedicated overlay characterization. The task permits deferral rather than a custom positioning framework. All five consumers, their default placement and content, their trigger modes, and the plugin remain unchanged; there is no partial popover migration or warning-reduction claim.

## FormInput Migration

**Intentionally deferred; FormInputPlugin retained because all four files remain active.** Exact usages:

- `volunteers/partials/DemographicInfo.vue`: three text inputs for self-description Other, education Other, and race Other; null initial details, retained text while hidden, existing conditions/placeholders/save values.
- `volunteers/VolunteerFilters.vue`: search input, `filter-input` ID, `filter rows` placeholder, small form-control classes, 250 ms debounce.
- `volunteers/VolunteerIndex.vue`: the corresponding provider-backed search input, 500 ms debounce and existing alignment classes.
- `training_sessions/AttendeesManager.vue`: trainable-name search input, 250 ms debounce, `search first or last` placeholder and small/margin classes.

Inspection of the installed BootstrapVue `form-text` implementation found an immediate string-valued `input` event distinct from its debounced model `update` event, forced model updates on change/blur, cancellation on prop replacement/unmount, and independent display/model values during a pending debounce. A mechanical native v-model replacement would change that timing and provider/filter behavior. A dedicated replacement should first characterize those contracts against real FormInput; the existing demographic tests isolate FormInput with stubs. This phase retains the category intact rather than introducing a broad input abstraction alongside navigation changes. All six FormInput tags/attributes/models are unchanged; checkbox/radio tests and business handlers are unchanged.

## Final BootstrapVue Inventory

| Plugin | Status | Active consumer files |
| --- | --- | ---: |
| DropdownPlugin | Removed | 0 |
| CollapsePlugin | Removed | 0 |
| TabsPlugin | Removed | 0 |
| PaginationPlugin | Intentionally deferred; retained because active | 3 |
| PopoverPlugin | Intentionally deferred; retained because active | 4 |
| FormInputPlugin | Intentionally deferred; retained because active | 4 |
| IconsPlugin | Retained; out of scope | 7 |
| ModalPlugin | Retained; out of scope | 19 |
| TablePlugin | Retained; out of scope | 10 |

The registry contains exactly **FormInputPlugin, IconsPlugin, ModalPlugin, PaginationPlugin, PopoverPlugin, TablePlugin**. Removed categories were audited for zero active consumers. No remaining plugin was removed.

## Tests

- Starting frontend total: **73 passing**.
- Added: **14** focused tests in `tests/Js/small-categories.spec.js`.
- Final America/New_York: **87 passing**.
- Final UTC: **87 passing**.
- Existing Phase 26 checkbox and Phase 27 radio test files are byte-for-byte unchanged and pass.
- Relevant PHP/Blade suite: `php vendor/bin/phpunit tests/Unit/SignedAttestationBladeCardTest.php --no-progress --do-not-cache-result`, **3 tests / 26 assertions passing**, before and after, PHP 8.4.16. PHP uses the main checkout's existing vendor installation.

The new suite captures unexpected Vue errors and fails on them. The Range shim and fixture stubs are confined to tests; no runtime warnings are suppressed. Component tests and the asset smoke are not authenticated visual browser acceptance.

## Build Verification

The disposable workspace is `%TEMP%/ccdb-phase28/workspace`. `npm ci --no-audit --no-fund` succeeded using the current lock and approved cache access. npm reported existing deprecated dependencies and blocked optional postinstall scripts; no installation policy or dependency files changed.

- Baseline development build/smoke: passed; six webpack warnings, 44 async components, 25 lazy chunks, 27 manifest entries/maps, root/current-user/loading/SIRS checks all true, five runtime warnings.
- Final development build/smoke: passed; six existing webpack warnings, 44 async components, 25 lazy chunks, 27 manifest entries/maps, root/current-user/loading/SIRS checks all true, five runtime warnings.
- Final production build/smoke: passed; webpack compiled without warnings, 44 async components, 25 lazy chunks, 27 manifest entries/maps, root/current-user/loading/SIRS checks all true, zero runtime warnings.

Smoke command: `node tests/Js/runtime-assets-smoke.js`. All generated builds, maps, manifests, logs and temporary diagnostic specs stayed in disposable storage. No generated public assets were copied to the main checkout.

## Warning Impact

An isolated render probe mounted old BootstrapVue and new equivalents with the same simple content. Warning messages whose component traces contained the migrated category measured:

| Category | Before | After |
| --- | ---: | ---: |
| Dropdown | 15 | 0 |
| Collapse | 6 | 0 |
| Tabs | 17 | 0 |

These are probe-specific message counts, subject to Vue's deduplication, not application-wide totals. The removed traces included legacy render/slot/listener/lifecycle/functional-component APIs; tabs also exercised legacy array watching and attribute handling. Unrelated Modal, Table, Icons, FormInput and Popover warnings were not repaired. The expanded test imports expose existing invalid table-markup warnings in additional components; those sources are unchanged.

## Recommended Next Phase

Migrate **FormInput** next as a focused category, with real-control characterization of immediate input versus debounced model updates, blur/change flushing, replacement/unmount cancellation, string/null values and demographic detail retention. Pagination has fewer files but remains coupled to the deferred Table/provider work; FormInput is the smallest safely separable retained category without interactive overlay behavior. The next phase has not begun.

## Git Review

Phase 28-only files and purpose:

| File | Change |
| --- | --- |
| `resources/js/components/ui/ActionDropdown.vue` | New native dropdown, keyboard/dismissal/positioning behavior |
| `resources/js/components/ui/SectionTabs.vue` | New native tab state, panes, ARIA and keyboard behavior |
| `resources/js/components/training_sessions/TrainingSessionDetail.vue` | Dropdown and calendar-help collapses |
| `resources/js/components/training_sessions/TrainingSessionList.vue` | Tabs and named count-title slots |
| `resources/js/components/volunteers/VolunteerDetail.vue` | Dropdown and conditional tabs |
| `resources/js/components/volunteers/partials/DemographicInfo.vue` | Help collapse only |
| `resources/js/components/volunteers/partials/tabs/SurveyResponses.vue` | Read-only tab navigation only |
| `resources/views/partials/no-mail.blade.php` | Native mail-banner collapse markup |
| `resources/js/app.js` | Root mail-banner boolean |
| `resources/js/register_bootstrapvue_plugins.js` | Three imports and three registrations removed |
| `tests/Js/small-categories.spec.js` | Fourteen new regressions |
| `tests/Js/badges.spec.js` | Update tab-title stub; retain badge assertions |
| `Documentation/bootstrapvue-small-categories-removal.md` | This report |

All modified tracked source files have unstaged Phase 28 changes; pre-existing staged modifications remain intact. The UI components, new regression file and report are untracked. The pre-existing untracked badge test remains untracked. Full Git diffs contain earlier phases, so this table describes only changes against the captured starting working tree.

Raw index bytes and staged entries match their snapshots. Hash comparison found only the nine listed pre-existing files changed; every other starting file is preserved. `git diff --check` passes with existing line-ending conversion notices. No commit was created and no Phase 28 changes were staged. No generated public assets or dependency manifest/lock changes were retained. Bootstrap 4.6.2 and Vue/@vue/compat 3.5.44 remain active; BootstrapVueNext remains outside the root app. Survey processing, admin implementation, backend/API handlers, and the excluded Icons/Modal/Table implementations are unchanged.
