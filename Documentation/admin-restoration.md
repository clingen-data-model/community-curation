# Administration restoration checklist

Phase 1 removes Backpack without replacing its administration interface. Laravel
remains locked at 10.38.1. No domain tables, stored uploads, survey definitions,
authentication guards, or ordinary application APIs were removed.

## Capabilities to restore in a later phase

This carries forward the Phase 0 replacement inventory. Use the pre-removal Git
revision for the original fields, permissions, validation rules, and templates;
the entries below are a restoration checklist, not authorization to rebuild now.

| Area | Former capability to consider when rebuilding |
| --- | --- |
| Users | List/create/edit/delete users; roles, additional permissions, country/timezone, and impersonation entry point. |
| Volunteers | Admin listing, type/status/profile editing, deletion, and links into the ordinary volunteer detail and impersonation workflows. Ordinary volunteer pages remain. |
| Working groups | Listing and editing, relationships to curation groups, and the controller's intended deletion guard when groups remain. Its old endpoint test is removed with the controller; restore this guard deliberately in the replacement. |
| Curation groups | CRUD, activity/working-group selection, URL and accepting-volunteers flag. Model deletion side effects and their domain tests remain. |
| Genes | CRUD, hypothesis-group fields, protocol upload/replacement/removal and original filename capture. Existing protocol downloads remain. |
| Volunteer types/statuses | Administration of the existing lookup records. |
| Custom surveys | CRUD/show, group/type configuration and generated survey links. Volunteer-facing group application routes remain. |
| Campaigns | Listing, creation/editing, dates and display ordering. |
| Goals, interests, motivations, self descriptions | Survey-option administration and configured ordering. |
| Upload categories | Lookup administration; ordinary curator upload workflows remain. |
| FAQs | CRUD, ordering, rich answer editing and screenshot upload/removal. Public FAQ rendering and existing screenshot URLs remain. |
| Email log | Read-only list/search/detail of sent messages. Email logging remains. |
| Survey definitions | Admin definition listing/inspection. The survey package, XML, validation and persistence remain. |
| Dashboard | Global/activity metrics and logged-in users presentation. Shared chart components and metrics APIs remain. |
| Account and navigation | Former account UI, sidebar/topbar and environment branding. Normal login/logout, session auth, roles and permissions remain. |
| Files and logs | Admin elFinder browser and Laravel Log Viewer. Existing stored files and log production remain. |
| Report shortcuts | Former admin-menu links to follow-up exports. The report routes and generators remain. |

## Model and upload boundary

Removed `CrudTrait` from AssignmentStatus, Campaign, Country, CurationActivity,
CurationGroup, CustomSurvey, EmailLogEntry, Faq, Gene, Goal, Interest, Motivation,
SelfDescription, UploadCategory, User, VolunteerStatus, VolunteerType and
WorkingGroup. Repository searches for methods supplied by the trait found only
the Gene upload mutator and FAQ screenshot upload helper outside the deleted
administration code. Both upload entry points belonged to that UI and were
removed; no alternative upload implementation was introduced.

Gene protocol path/filename attributes and the download controller remain. FAQ
screenshots retain their array cast and display URLs. Relationships, model events,
revision/activity logging and business logic otherwise remain unchanged.
`VolunteerAdminRequest` remains because the ordinary volunteer API uses it.

Only three endpoint-specific test files were removed: VolunteerAdminTest,
DeleteWorkingGroupTest and CreateCustomSurveyTest. CurationGroupDeleteTest,
TakeCustomSurveyTest and the other business tests remain unchanged.

## Dependency changes and deployment

Removed direct packages: `backpack/crud`, `backpack/pro`,
`backpack/theme-coreuiv2`, `barryvdh/laravel-elfinder` and
`rap2hpoutre/laravel-log-viewer`. The latter two had no independent application use.
Removed orphan dependencies: `backpack/basset`,
`barryvdh/elfinder-flysystem-driver`, `creativeorange/gravatar`,
`intervention/image`, `prologue/alerts` and `studio-42/elfinder`.
Every surviving lock package entry is unchanged; DBAL, Guzzle, Passport,
surveys, revision logging and authentication dependencies remain.

Install from the lock on a compatible PHP runtime and refresh package discovery
and deployment caches. The private package repository and its example/Docker
credential requirement were removed. Do not reuse a cached route/config/provider
manifest from the previous deployment. Generated Mix assets are included so the
retired dashboard chunks and broken administration links are not served.

The local PHP 8.4.16 runtime cannot satisfy the unchanged dependency baseline:
mPDF 8.2.2, lcobucci/jwt 5.2.0 and cocur/slugify 4.5.1 exclude PHP 8.4. Composer
removal initially failed on those constraints. A lock-only removal with
`--ignore-platform-req=php+` produced 11 removals and zero installs/updates. Its
exit status was still 1 because the old packages remained installed under
`--no-install`; subsequent installation reconciled vendor to the resulting lock.
No surviving package versions or source references changed. That local install
also used the upper-bound override solely for verification; it does not establish
PHP 8.4 compatibility. No platform override was committed.

## Verification in this workspace

- `composer --no-plugins --no-scripts validate --no-check-publish`: passed,
  with existing exact dev-branch warnings for the two SIRS packages.
- Lock comparison: all surviving package entries unchanged. Installed package
  versions/source references subsequently matched the resulting lock.
- `composer --no-plugins dump-autoload`: passed, including package discovery.
- `php -l`: all 484 remaining tracked non-Blade PHP files passed.
- `npm run production`: passed with Sass deprecation warnings. Existing local
  node_modules was used; package.json and package-lock.json were not modified.
  Local frontend dependencies already differed from the npm lock (including Vue
  2.7.16 installed versus 2.7.13 locked); this build is not a clean npm-lock replay.
- Generated manifest: all 62 entries resolve to files.
- Testing-environment bootstrap smoke: Laravel 10.38.1, 144 registered routes,
  zero admin/elFinder/Basset routes, all 18 affected models instantiated; stored
  upload attributes and FAQ array casting passed. Application, group application,
  follow-up, login and protocol routes remain registered. This enumerated the
  route collection without instantiating report controllers.
- Standard `php artisan route:list --json`: blocked by MySQL connection refusal
  (SQLSTATE 2002) while ApplicationReportGenerator queries the surveys table.
- Existing PHPUnit selection `CurationGroupDeleteTest|TakeCustomSurveyTest`
  with `--stop-on-error`: stopped at the first database transaction setup;
  1 test, 0 assertions, 1 error (MySQL connection refused). No functional test
  pass or full-suite coverage is claimed.
- `composer check-platform-reqs --lock`: fails the PHP upper bound, reporting
  cocur/slugify. PHP 8.4 deprecations also occur; an initial standalone bootstrap
  probe hit recursive error handling around Conditionable. Testing-environment
  smoke verification avoids deprecation logging but does not fix compatibility.
- Final source/bundle coupling search: no runtime references remain. The tracked
  `.php_cs.cache` retains three historical formatter-cache path keys under
  config/backpack and routes/backpack; they are inert, not loaded by the app.
  This document and the user's untracked Phase 0 document intentionally discuss
  the removed framework. Dependency caches/Git history are not application code.

## Deferred work

Laravel/PHP and dependency modernization; Passport/authentication review;
authorization/security cleanup (including generic API access); survey-engine
modernization; Vue/Mix/Bootstrap modernization and reproducible frontend builds;
new admin UI and regression coverage; new survey/product work. No fixes for
these areas are included in Phase 1.
