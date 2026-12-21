# Phase 30: BootstrapVue Icons removal

All active BootstrapVue icons are replaced by a narrow app-owned inline SVG component. The exact nine active shapes are retained, with explicit accessible names for icon-only actions. IconsPlugin is removed; four plugins remain.

## Icon Inventory

The fresh audit found **seven active consumer files, nine icon templates, and nine distinct icon names**. The dynamic footer contributes two shapes; the member badge is used in two files. Paths below are relative to `resources/`.

| Consumer | Icon(s) | Existing context and contract |
| --- | --- | --- |
| `js/components/StickyFooter.vue` | `chevron-down`, `chevron-up` | Dynamic, icon-only toggle; `btn btn-light border float-right mr-2`, plus `btn-sm` expanded / `btn-xxs` collapsed. Click toggles `expanded`. |
| `js/components/DeleteButton.vue` | `x` | Icon-only `btn btn-xs border`; danger variant; emits the existing `click` event. Parent-supplied disabled/title attributes continue to reach the native button. |
| `js/components/notes/NotesList.vue` | `pencil`, `trash` | Two icon-only `btn btn-default border btn-sm` actions per note; `editNote(note)` and `deleteNote(note)`; inside the existing populated-note branch. |
| `js/components/training_sessions/AttendeesManager.vue` | `exclamation-triangle-fill`, `person-badge-fill` | Warning appears only for `item.training_sessions_count > 0`, yellow `#ffc107!important`, `cursor-pointer`, stopped click opens status editing and selects the item. Member badge appears only for `item.already_clingen_member`, `SteelBlue!important`. Existing row-specific popover target spans and hover content remain. |
| `js/components/training_sessions/InvitedAttendees.vue` | `person-badge-fill` | Conditional existing-member indicator in attendee cells, `SteelBlue!important`, existing row-specific target and membership hover content. |
| `js/components/volunteers/assignments/AssignmentSummaryColumn.vue` | `box-arrow-up-right` | Paired with group name in a link, only when the sub-assignment has a URL; existing URL, `target="curation-group"`, and `title="curation group info page"` retained. |
| `views/layouts/app.blade.php` | `arrow-clockwise` | Paired with visible “Refresh session user” text in `btn btn-xs btn-light border`; existing `refreshUser` handler and programmer/impersonation Blade condition retained. |

No active consumer supplied icon fontScale, scale, rotation, animation, or title props. Defaults were `viewBox="0 0 16 16"`, `1em` width/height, inherited font size, `currentColor`, and `-0.15em` vertical alignment. The only explicit icon variant was danger on DeleteButton.

The commented `b-icon-arrow-repeat` in `assignments/AssignmentForm.vue` is not active and remains untouched. Historical reports, dependencies, generated assets, test stubs, and isolated spikes were excluded from consumer counts.

## Previous Icon Contracts

The old rendered SVGs used `role="img"`, `focusable="false"`, and generated shape-name labels such as “chevron down” and “x”. No explicit application icon titles were present. Several icon-only buttons relied on those technical shape names rather than action names.

Footer, delete, and note icons identify actions. Group-link and session-refresh icons accompany visible text and are decorative. Member badges convey status. The invitation warning conveys prior invitations and is itself clickable; its stopped click selects the volunteer and opens the existing status form. Its hover popover still supplies the invitation count/context.

## App-Owned Replacement

`resources/js/components/ui/Icon.vue` renders inline SVG with path attributes from `ui/icon-paths.js`. It supports only the active name set, optional meaningful `label`, and the existing variant color behavior. Caller classes/styles fall through to the SVG. The app-owned `ccdb-icon` class reproduces the old display, overflow, and vertical alignment rules; library-generated `b-icon`/`bi-*` classes are no longer needed.

All nine path definitions were taken from the installed BootstrapVue 2.23.0 distribution, which identifies its source as Bootstrap Icons 1.5.0. An independent comparison against the clean locked installation confirmed every path and fill-rule attribute matches. There is no shape approximation, new icon package, raw dynamic HTML, external sprite, or runtime library lookup. Source attribution and the distributed MIT license are included with the copied definitions.

Decorative SVGs use `aria-hidden="true"`; meaningful status SVGs use `role="img"`, an explicit label, and matching title text. SVGs remain non-focusable. There are no shared title IDs or sprite references, so multiple instances do not interfere.

Six Vue consumers import the component locally. The root app registers `app-icon` synchronously for the Blade refresh control. The existing 44 async registrations are unchanged.

## Dynamic Icons

StickyFooter's original computed state is unchanged:

| State | Shape | Button size | Action name |
| --- | --- | --- | --- |
| Expanded (initial) | `chevron-down` | `btn-sm` | Collapse footer |
| Collapsed | `chevron-up` | `btn-xxs` | Expand footer |

The same click expression toggles `expanded`, and the same `v-if` controls slot content. The button now exposes its action name and expanded state. Tests toggle one of two instances, verify shape/size/content/name changes, and confirm the other instance remains unchanged.

## Interactive Controls

- DeleteButton retains danger styling, emitted click, inherited disabled/title behavior, and native button interaction; its default accessible name is “Delete”.
- Note buttons retain classes and edit/delete handlers and now have “Edit note” / “Delete note” names.
- Footer retains its toggle behavior with the state-specific accessible name above.
- These icon-only actions explicitly use `type="button"`.
- The attendance warning's old SVG click target is now a native, unstyled button named “Update volunteer status”, containing the same yellow icon. Padding/border are removed and font/line-height inherited to retain cell layout. The original `@click.stop="showUpdateStatus = true; currentVolunteer = item"` expression is unchanged. Native button keyboard handling replaces the inaccessible SVG-only action.
- Existing link destinations, targets, visible text, and title are unchanged. The Blade refresh control retains its existing visible name and handler.

No modal APIs, save handlers, attendee requests, permission rules, or navigation logic were refactored.

## Status Indicators

Both member indicators keep `item.already_clingen_member`, their SteelBlue color, existing positioning, and existing popovers. Their explicit SVG name is “Already a ClinGen member”. The invitation warning keeps the positive-count condition, yellow color and cursor class. The original `attendence-warning-${item.id}` spelling and `already-clingen-member-${item.id}` IDs remain unchanged so existing popover targeting is preserved.

Tests render real consumer slots through a table boundary stub, change status/count values, verify conditional disappearance and color/meaning, and invoke the status button while checking propagation is stopped. Table and Popover internals are intentionally not migrated.

## IconsPlugin Removal

After replacing all consumers, the active-source audit found zero icon tags/imports/IconsPlugin references after excluding comments. Only the IconsPlugin import and `app.use(IconsPlugin)` line were removed from the registry. ModalPlugin, PaginationPlugin, PopoverPlugin and TablePlugin remain registered.

## Tests

Before edits, status, raw index bytes, staged entries, and hashes of **1,117 starting files** were captured. The clean baseline passed **101 frontend tests**, **3 Blade tests / 26 assertions**, and development build/runtime smoke.

Nine new tests in `tests/Js/icons.spec.js` cover:

- All nine shapes rendering without IconsPlugin; native SVG dimensions and currentColor.
- Decorative versus meaningful semantics and caller classes/styles/variant.
- Footer state mapping and independent instances.
- Delete action, accessible name, red X, title, and disabled behavior.
- Note action names and edit/delete wiring.
- External group link text, URL, target and title.
- Invitation/member conditions, colors, target IDs, and stopped status action.
- Invited-member indicator condition and meaning.
- The real Blade refresh button template and click binding.

Existing note-card tests now check actual app-owned SVGs rather than BootstrapVue stubs; their card, metadata and action assertions remain. Runtime smoke now includes the root-registered Blade icon while retaining its existing 44-async-component assertions.

- Focused icon + note suite: **13 passing**.
- Final America/New_York suite: **110 passing**.
- Final UTC suite: **110 passing**.
- `php vendor/bin/phpunit tests/Unit/SignedAttestationBladeCardTest.php --no-progress --do-not-cache-result`: **3 tests / 26 assertions passing**, before and after, PHP 8.4.16.

PHP tests use the existing main-checkout vendor installation. Frontend tests/builds use the disposable workspace. These tests verify component and bundle behavior; they are not a pixel-level or authenticated browser acceptance pass.

## Build Verification

`%TEMP%/ccdb-phase30/workspace` is a disposable copy of the current reviewed working tree. `npm ci --no-audit --no-fund` succeeded with approved cache access and the current lock. Existing deprecation and postinstall-policy notices did not prevent installation; no policy or dependency files changed.

- Baseline development build: passed, six existing webpack warnings.
- Baseline smoke: 44 async components, 25 lazy chunks, 27 manifest entries/maps, root/current-user/loading/SIRS checks true, five existing runtime warnings.
- Final development build/smoke: passed; six existing webpack warnings, 44 async components, 25 lazy chunks, 27 manifest entries/maps, Blade icon and root/current-user/loading/SIRS checks true, five existing runtime warnings.
- Final production build/smoke: passed; webpack compiled without warnings, 44 async components, 25 lazy chunks, 27 manifest entries/maps, Blade icon and root/current-user/loading/SIRS checks true, zero runtime warnings.

Command: `node tests/Js/runtime-assets-smoke.js`. Generated public assets, manifests, maps and diagnostic logs stayed in disposable storage; none were copied back.

## Warning Impact

An isolated old/new render probe recorded **four icon-traced warning messages for the old chevron render**, and **three additional messages for the old X render** in the same process. The new Icon render recorded **zero**. The old traces involved legacy listeners, global extension and functional component APIs; the initial test-harness render warning was excluded from the icon-specific count.

Counts are specific to that probe and Vue's warning deduplication, not an application-wide total. A new SVG object-binding-order compiler warning was corrected in the new component before final verification. No unrelated Modal/Table/Popover/Pagination warning was suppressed or repaired.

## Icon Category Status

Active BootstrapVue icon consumers: **0**. IconsPlugin imports/registrations: **0**. The single commented AssignmentForm example remains excluded from the active audit.

## Final BootstrapVue Inventory

| Remaining plugin | Active consumer files |
| --- | ---: |
| ModalPlugin | 19 |
| PaginationPlugin | 3 |
| PopoverPlugin | 4 |
| TablePlugin | 10 |

Exactly **four plugins** remain. Counts exclude comments, historical documentation, generated assets and spikes.

## Recommended Next Phase

Migrate **Popover** as a focused overlay phase, characterizing the interactive assignment-status editor and repeated table-cell targets before replacement. Keep Table and Pagination together, then Modal last. No work on those categories began here.

## Git Review

Phase 30-only files:

| File | Change |
| --- | --- |
| `resources/js/components/ui/Icon.vue` | New native SVG component and accessibility/styling defaults |
| `resources/js/components/ui/icon-paths.js` | Exact nine-shape definitions and MIT attribution |
| `resources/js/components/StickyFooter.vue` | Dynamic app icon and named toggle |
| `resources/js/components/DeleteButton.vue` | Danger X and named native button |
| `resources/js/components/notes/NotesList.vue` | Pencil/trash replacements and action names |
| `resources/js/components/training_sessions/AttendeesManager.vue` | Status icons and accessible stopped-click button |
| `resources/js/components/training_sessions/InvitedAttendees.vue` | Member indicator replacement |
| `resources/js/components/volunteers/assignments/AssignmentSummaryColumn.vue` | Decorative external-link icon |
| `resources/views/layouts/app.blade.php` | Decorative refresh icon |
| `resources/js/app.js` | Synchronous Blade icon registration |
| `resources/js/register_bootstrapvue_plugins.js` | Two IconsPlugin lines removed |
| `tests/Js/icons.spec.js` | Nine new regression tests |
| `tests/Js/notes-list-card.spec.js` | Native icon assertions instead of obsolete stubs |
| `tests/Js/runtime-assets-smoke.js` | Verify root icon renders alongside existing checks |
| `Documentation/bootstrapvue-icons-removal.md` | This report |

Raw index bytes and staged entries match their starting snapshots. Eleven pre-existing files changed, all listed above; the component, definitions, new test and report are new files. Existing state/computed/business methods in affected consumers remain unchanged. All other starting files, including dependency manifests/locks and public assets, retain their hashes. Full Git diffs include prior phases, so this inventory describes only the Phase 30 delta against the starting working tree.

No commit was created, and Phase 30 changes remain unstaged. Existing staging is preserved. `git diff --check` passes with existing line-ending conversion notices. Bootstrap 4.6.2 and Vue/@vue/compat 3.5.44 remain active; BootstrapVueNext remains outside the root app. No generated public assets or dependency changes were retained. Survey/admin/backend behavior and the four remaining BootstrapVue categories are unchanged.
