# CCDB Modernization — Phase 1: Remove Backpack

We have completed the repository audit.

A project decision has now been made:

**Backpack will be removed completely from CCDB.**

We do **not** need to preserve Backpack itself or investigate whether Backpack can support Laravel 11/12/13.

However, we must preserve the underlying CCDB domain behavior and data. The administration functionality currently provided through Backpack will be rebuilt later, after the backend and frontend modernization are stable.

This phase is only about removing Backpack and its direct application coupling.

## Scope

Remove Backpack from CCDB while keeping the application on its **current Laravel 10 framework version**.

Do not perform a Laravel major-version upgrade in this phase.

Do not rebuild the admin interface.

Do not implement the new survey.

Do not perform Vue modernization.

Do not combine unrelated security fixes, survey changes, authentication changes, or dependency modernization with this work.

The result should be one logical commit whose purpose is:

> Remove Backpack and Backpack-specific application code in preparation for Laravel modernization.

---

# 1. Remove Backpack Composer dependencies

Remove dependencies that exist specifically for Backpack:

- `backpack/crud`
- `backpack/pro`
- `backpack/theme-coreuiv2`

Also evaluate Backpack-specific transitive/direct dependencies such as Basset.

Only remove packages that are actually Backpack-specific.

Do **not** remove a package simply because Backpack uses it if CCDB uses it independently elsewhere.

For example, the audit specifically noted that dependencies such as DBAL and Guzzle may also be used independently.

Keep dependency changes as narrow as possible.

Update `composer.lock` accordingly without intentionally upgrading unrelated packages.

Report any unavoidable dependency graph changes.

---

# 2. Remove Backpack registration/configuration

Remove Backpack-specific application configuration and registration, including as applicable:

- Backpack config files
- Backpack route registration
- Backpack middleware integration
- Backpack-specific providers or boot logic
- environment branding using Backpack
- Backpack authentication helpers
- Backpack menu/topbar/layout integration

Remove usages of helpers such as:

- `backpack_auth()`
- `backpack_user()`
- `backpack_url()`
- `backpack_view()`

Do not replace these with a new admin framework.

---

# 3. Remove Backpack admin controllers and routes

Remove the existing Backpack CRUD/admin implementation.

This includes the audited Backpack pages for:

- users
- volunteers
- working groups
- curation groups
- genes
- volunteer types
- volunteer statuses
- custom surveys
- campaigns
- goals
- interests
- motivations
- self descriptions
- upload categories
- FAQs
- email log

Also remove Backpack-specific:

- dashboard
- account-management UI
- admin navigation
- custom CRUD views
- custom fields/columns
- admin-only Backpack templates

These interfaces are intentionally allowed to be temporarily unavailable.

Do **not** replace them in this phase.

---

# 4. Preserve domain behavior and data

Removing the Backpack UI must **not** mean removing the underlying CCDB domain concepts.

Do not delete domain models or database tables merely because Backpack managed them.

Preserve models/data such as:

- `User`
- `WorkingGroup`
- `CurationGroup`
- `Gene`
- `VolunteerType`
- `VolunteerStatus`
- `CustomSurvey`
- `Campaign`
- `Goal`
- `Interest`
- `Motivation`
- `SelfDescription`
- `UploadCategory`
- `Faq`
- `EmailLogEntry`

Preserve their non-Backpack:

- relationships
- model events
- observers
- casts
- scopes
- revision/activity logging
- application APIs
- survey integration
- reporting behavior
- workflow side effects

Do not create migrations to remove their tables.

---

# 5. Remove `CrudTrait` safely

The audit found Backpack `CrudTrait` on numerous models.

Remove Backpack `CrudTrait` imports/usages where they exist.

For every affected model, verify that no non-Backpack application code depends on a method supplied by that trait.

If removing a trait exposes an actual non-admin dependency, stop and document that dependency rather than introducing replacement architecture during this phase.

---

# 6. Backpack-dependent uploads

Pay particular attention to:

- Gene protocol uploads
- FAQ screenshots
- any Backpack upload fields/mutators

Do not delete existing stored files.

Do not redesign file handling.

If the upload behavior is only reachable through Backpack, it is acceptable for the UI operation to become temporarily unavailable.

Preserve model data and any file-access behavior used elsewhere in CCDB.

---

# 7. elFinder and log viewer

The audit identified:

- admin elFinder file-manager functionality
- Laravel Log Viewer exposed through the Backpack admin area

Determine whether either package has any use outside the Backpack administration interface.

If a package/function is exclusively part of the Backpack admin experience, remove it as part of this phase.

If it has independent application usage, preserve it and document that usage.

Do not create replacement file-manager or log-viewer interfaces.

---

# 8. Survey behavior

Backpack currently exposes:

- survey-definition inspection
- custom survey administration

Removing those **admin interfaces is acceptable**.

Do not modify:

- survey XML definitions
- `sirs/surveys`
- survey response tables
- survey validation
- application workflow
- follow-up surveys
- survey routes used by volunteers
- survey persistence
- priority creation
- report generation

The existing volunteer-facing survey behavior must remain unchanged.

The future survey redesign is explicitly outside this phase.

---

# 9. Authentication and authorization

Do not redesign authentication or authorization.

Preserve:

- normal session login
- Passport
- Spatie roles/permissions
- impersonation used outside Backpack
- existing web/API guards

Backpack-specific authentication integration may be removed.

Do not fix unrelated authorization issues discovered in the audit during this phase. Record them for later work instead.

---

# 10. Frontend

Do not migrate Vue.

Do not migrate Laravel Mix.

Do not introduce Vite.

Do not upgrade Bootstrap/BootstrapVue.

Remove frontend code only when it exists solely to support Backpack pages that no longer exist.

Be especially careful because the audit found that ordinary CCDB pages and Backpack dashboard functionality share the main `app.js` bundle.

Do not remove shared Vue components merely because they were displayed on the Backpack dashboard if they are also used elsewhere.

---

# 11. Existing tests

Adjust or remove tests only when they specifically test Backpack interfaces that intentionally no longer exist.

Do not weaken tests for underlying business/domain behavior.

Do not use this phase to modernize PHPUnit or introduce new testing frameworks.

If safe in the available environment, run the relevant existing backend tests.

If full tests cannot be run due to database/environment requirements, clearly state that.

Also run reasonable static/bootstrap checks such as:

- PHP syntax
- Laravel application boot
- route listing
- Composer validation

Do not claim functional verification for tests that were not executed.

---

# 12. Dependency reproducibility caveat

The audit found that installed `vendor/` dependencies differ materially from `composer.lock`, and local PHP 8.4 does not satisfy the current locked dependency graph.

Do not silently treat the installed dependency versions as the canonical source.

The repository lock file is the dependency baseline.

If the current local PHP runtime prevents a legitimate Composer operation, document the exact issue rather than broad-upgrading dependencies to make it work.

Do not turn this phase into the Laravel/PHP modernization phase.

---

# 13. Local Telescope cleanup
The audit found these untracked local Telescope files:
- app/Providers/TelescopeServiceProvider.php
- config/telescope.php
- database/migrations/2018_08_08_100000_create_telescope_entries_table.php
Remove these files from the local working tree. Telescope is not part of the CCDB application modernization baseline and can be installed separately later as a local development tool if needed.
Do not add Telescope to Composer or otherwise configure Telescope as part of this phase.
Because these files are currently untracked, their removal should not become part of the Backpack-removal commit.

---

# 14. Verification

Before finishing, search the repository for remaining Backpack coupling, including:

- `Backpack`
- `CrudTrait`
- `backpack_`
- `backpack/`
- `backpack_url`
- `backpack_view`
- `backpack_user`
- `backpack_auth`

Classify every remaining occurrence as either:

1. intentionally retained for a documented reason, or
2. accidental remaining coupling that should be removed.

The intended end state is **no application dependency on Backpack**.

---

# Required final report

When finished, report:

## Changes Made

Files and areas removed or modified.

## Composer Changes

Packages removed and any unavoidable lock-file changes.

## Preserved Behavior

Important domain/application behavior deliberately retained.

## Temporarily Removed Admin Functionality

List the Backpack capabilities that are now unavailable and will need later replacement.

Use the previous Backpack Replacement Inventory as the restoration checklist.

## Remaining Backpack References

Ideally none. Explain any remaining occurrence.

## Verification

Commands/tests run and their exact results.

## Deferred Issues

Record findings that belong to later phases, including:

- Laravel/PHP modernization
- Passport/authentication
- authorization/security cleanup
- survey modernization
- Vue modernization
- new admin UI
- new survey/product work

Do not fix those issues in this commit.

## Repository State

Show final `git status`.

Confirm that the local untracked Telescope files were removed and that no Telescope-related changes were added to the commit.

---

# Commit boundary

This phase should produce **one logical commit** for Backpack removal.

Do not begin the Laravel upgrade after completing it.

Stop and report back so the next modernization phase can be determined from the resulting repository state.