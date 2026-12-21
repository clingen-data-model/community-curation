# Phase 20: NotesList card shell removal

## Card Inventory

Searching active `resources/` source for `<b-card`, `BCard`, and `CardPlugin` confirmed **three consumers before, two after**. Only `resources/js/components/notes/NotesList.vue` changed in application source.

Remaining consumers:

- `resources/js/components/curation_groups/CurationGroupDetail.vue`
- `resources/js/components/attestations/AttestationForm.vue`

No other explicit BCard imports or card subcomponent tags remain in active source.

## Previous NotesList Contract

An untitled, body-only b-card appeared inside each `li v-for="note in notes" :key="note.id" class="mb-2"`, beneath `ul.list-unstyled` when `notes.length > 0`. The card had no extra classes, variants, header, or footer. BootstrapVue rendered `div.card > div.card-body`.

Each body contains the right-floating edit/delete icon buttons, `p.lead` with escaped note content, then the creation date and creator name. The exact date format remains `YYYY-MM-DD hh:mm a`. Cards follow array order. The original loading and empty-state messages and both create controls remain unchanged.

Edit/delete buttons have no component-level permission conditions. Their original conditions, icon components, classes, and handlers are preserved; no authorization policy was added or removed.

## Native Replacement

Each b-card is replaced by `div.card > div.card-body`, with its existing content reindented inside the body. The loop stays on the li. There are no new components, styles, dependency changes, or child API changes.

A comparison against the saved starting file confirms the script is byte-identical, including existing line endings, and all template content/directives outside the shell are unchanged apart from indentation. An isolated old/new mount produces equivalent HTML after removing empty comment nodes and inter-element whitespace.

## Loop and Reactivity

The existing loop, `note.id` key, list conditions, and ordering remain unchanged. Tests replace and reorder the initialNotes prop, verify the same DOM li nodes follow their keys, mutate note text, append a note, and remove a note. Card counts and visible content update correctly. Loading/empty tests start with populated notes, then replace the prop with an empty array, avoiding the existing mounted network fetch.

## Note Actions

The script, note resources, NoteForm, and b-modal are unchanged. Tests stub modal/form/icon internals, check edit passes the selected note plus notable type/ID into the form, verify modal visibility and canceled/saved event wiring, and check both create controls. The delete method is replaced only on the mounted test instance to verify its click receives the correct note without invoking confirmation or an API request.

No create/edit/delete implementation, API request, emitted event, or form/modal behavior was migrated.

## Accessibility

Note paragraphs, author/date text, list semantics, and keyboard-focusable buttons remain intact. Structural card divs receive no extra roles. Existing icon-only button semantics are preserved, without changing labels or the icon components in this shell-only phase.

## CardPlugin

CardPlugin remains imported and registered in `resources/js/register_bootstrapvue_plugins.js` for CurationGroupDetail and AttestationForm. The registry is unchanged. ProgressPlugin and BadgePlugin remain removed. NotesList's focused tests use neither BCard nor CardPlugin.

## Tests

- Starting frontend baseline: **45 passing** in America/New_York.
- Added: **4 tests** in `tests/Js/notes-list-card.spec.js`.
- America/New_York: **49 passing**.
- UTC: **49 passing**.
- Relevant existing PHP baseline and final check: **3 signed-attestation Blade tests / 26 assertions passing**, PHP 8.4.16.

The tests cover native structure and card counts, literal escaped content, unchanged date/author output, keyed-node reuse/reactive updates, action/form bindings, and loading/empty states. Local date fixtures assert literal expected text in both time zones. The real modal, form, and network behavior remain outside the shell test scope.

PHP checks used `php vendor/bin/phpunit tests/Unit/SignedAttestationBladeCardTest.php --no-progress --do-not-cache-result` in the developer workspace with the existing vendor tree; they do not bootstrap database/application services or generate view-cache assets.

## Build Verification

The starting working tree was copied to `%TEMP%/ccdb-phase20/workspace`, then the scoped changes were overlaid. Clean `npm ci --no-audit --no-fund` passed using the unchanged lock (1,308 packages; Node 22.23.2 / npm 12.2.0). Existing package deprecation notices and npm's default blocked install scripts are unchanged.

- Baseline development build: passed with six existing warnings.
- Final development build: passed with the same six warnings.
- Development runtime smoke: passed, resolving 44 async components and loading 25 lazy chunks; 27 manifest entries/maps are valid. Root/compiler, current-user, loading-class, and SIRS fixture checks pass. Five existing smoke warnings remain.
- Production build: passed; webpack compiled successfully in 27.08 seconds.
- Production runtime smoke: passed with zero warnings. All 44 async components resolve; 25 lazy chunks, 27 manifest entries/maps, root/compiler, current-user, loading-class, and SIRS fixture checks pass.

All frontend tests/builds run in the disposable workspace. Build outputs are not copied into the developer workspace. Runtime smoke is a jsdom bundle/DOM integration check, not authenticated browser acceptance. Logs live under `%TEMP%/ccdb-phase20`, including `baseline-tests.log`, `baseline-development.log`, `npm-ci-approved.log`, `tests-ny.log`, `tests-utc.log`, `development.log`, `dev-smoke.log`, `production.log`, and `prod-smoke.log`.

## Warning Impact

A fresh-process diagnostic mounted one populated note before and after, with BCard available in both and modal/form/icons stubbed. Captured render warnings decreased **9 to 3**. Two GLOBAL_EXTEND, two COMPONENT_FUNCTIONAL, and two INSTANCE_LISTENERS warnings from the BCard/BCardBody chain disappear.

RENDER_FUNCTION (test harness), WATCH_ARRAY (existing initialNotes watcher), and ATTR_FALSE_VALUE (diagnostic modal stub) remain. Counts describe the isolated diagnostic, not the entire app. Import-time BootstrapVue messages, real modal/form compatibility behavior, and other warnings were not suppressed or changed. Temporary probes are not included in the permanent test count.

## Recommended Next Phase

Migrate only `CurationGroupDetail.vue` next. Its single header slot and default body are simpler than AttestationForm's header/footer slots around signing-related controls. Preserve the header link/title, sections, conditional volunteer child, and notes child; isolate those children in shell tests. This next phase has not begun.

## Git Review

Phase 20-only files:

- `resources/js/components/notes/NotesList.vue`
- `tests/Js/notes-list-card.spec.js`
- `Documentation/bootstrapvue-notes-list-card-removal.md`

The scoped component diff is 9 insertions / 7 deletions, including indentation; ignoring whitespace, only the card shell changes. The test and this report are new. Starting status, raw Git index, staged entries, and hashes of 1,096 starting files were captured before editing. Earlier staged NotesList modernization is not attributed to this phase.

Final hash verification found only NotesList changed among the starting files, plus the new test and report. Raw index bytes and staged entries match their snapshots exactly. All existing public assets, dependency manifests/locks, plugin registration, and other starting files retain their hashes. `git diff --check` passes, with line-ending conversion notices for files already containing mixed/LF line endings.

Scoped status:

```text
MM resources/js/components/notes/NotesList.vue
?? Documentation/bootstrapvue-notes-list-card-removal.md
?? tests/Js/notes-list-card.spec.js
```

The first `M` on NotesList is its preserved pre-existing staged change. The second `M` is the unstaged Phase 20 shell replacement. Existing staging and unrelated working changes are preserved.

No commit is created. Phase 20 edits remain unstaged. Bootstrap 4.6.2 and Vue/@vue/compat 3.5.44 remain active; CardPlugin remains while needed. BootstrapVueNext remains outside the root app. NoteForm, modal behavior, note APIs, the other two cards, survey/admin/backend functionality, and all dependency manifests/locks are unchanged.
