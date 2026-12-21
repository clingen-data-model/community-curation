# Phase 4: Laravel 13 compatibility

## Framework result

CCDB installs and boots on **Laravel 13.35.0**, **PHP 8.4.16**, Composer 2.8.11.
The PHP root requirement is now **`^8.3`**, because Laravel 13 itself requires
PHP 8.3. Composer finds no dependency excluding PHP 8.3.0; execution tests used
PHP 8.4.16 only. No platform bypass was used. PHPUnit remains **11.5.57**.

The compatibility suite passes **12 tests / 87 assertions**. This includes real
Passport cookie authentication and a signed password-grant/bearer-token round trip
with database repositories mocked. Database-backed business tests remain unverified:
the MySQL `testing` database is absent (1049), so that suite was not started.

Phase 4 changes are unstaged and uncommitted. Existing developer staging is
unchanged. No administration rebuild, survey redesign, frontend modernization,
compiled asset update, credential rewrite or database migration was performed.

## Baseline and dependency resolution

The approved baseline was the Laravel 12 working tree, including earlier uncommitted
work, on `CCDB-56-modernization-of-ccdb`. HEAD was `a7408f45` (Phase 1).
Before editing, Laravel was 12.69.3, Passport 12.4.3, and PHP required `^8.2`.
Backpack was absent. Installed versions and source commit references matched the
lock. Firebase JWT had only a vendor/lock GitHub URL difference (`firebase` versus
`googleapis`); its version and source commit were identical.

Saved the pre-existing index entries, file hashes, Composer files, PHPUnit config,
route collection and survey migration hashes under the local temporary directory
`ccdb-phase4-baseline`. Existing README and previous phase reports were left alone.

Resolution was an explicit partial update with a dry run first:

```text
composer --no-plugins --no-scripts update laravel/framework laravel/passport laravel/tinker barryvdh/laravel-debugbar beyondcode/laravel-dump-server nunomaduro/collision cviebrock/eloquent-sluggable --with-all-dependencies --minimal-changes --dry-run --no-interaction --no-progress
```

The actual update used the same command without `--dry-run`. The removed Dump
Server was included in the allowlist to make its removal explicit. No broad
unconstrained update, version alias, vendor patch or stability relaxation was used.

### Changed direct dependencies

| Dependency | Laravel 12 lock | Laravel 13 lock | Constraint change | Reason |
| --- | --- | --- | --- | --- |
| laravel/framework | 12.69.3 | 13.35.0 | ^12.0 to ^13.0 | Requested framework upgrade; requires PHP ^8.3. |
| laravel/passport | 12.4.3 | 13.9.0 | ^12.0 to ^13.0 | Passport 12 excludes Illuminate 13. |
| laravel/tinker | 2.11.1 | 3.0.2 | ^2.0 to ^3.0 | Tinker 2 excludes Illuminate 13. |
| barryvdh/laravel-debugbar | 3.16.5 | 4.4.4 | ^3.2 to ^4.0 | Version 3 excludes Illuminate 13; version 4 uses the Fruitcake namespace. |
| nunomaduro/collision | 8.8.3 | 8.9.5 | ^8.1 unchanged | Old release explicitly conflicts with framework >=13. |
| beyondcode/laravel-dump-server | 2.1.0 | removed | Removed dev requirement | Latest published release excludes Illuminate 13; no CCDB application usage found. The optional dump-server command is no longer available. |

PHPUnit 11 remains supported by the selected framework and Collision constraints,
so neither PHPUnit nor its XML schema needed another major upgrade. The framework's
own testing constraint includes ^11.5.50. No new testing framework was introduced.

Other inspected direct packages remain unchanged: UI 4.6.3, legacy-factories 1.4.2,
Slack notification channel 3.10.0, Actions 2.12.0, permission 6.25.0, activitylog
4.12.3, impersonate 1.7.8, Ignition 1.11.3, mPDF 8.3.1, OpenSpout 4.28.5 and
DBAL 3.7.2. The compatible lock also retains Carbon 3.14.2, Revisionable 1.43.0
and the existing Symfony 7.4 components. Predis remains unchanged; the configured
Redis connection and cached Eloquent collection round trip work on this runtime.

The lock changes comprise **14 updates, 6 additions and 3 removals**. Framework
requirements drive Brick Math and serializable-closure updates; Ramsey UUID moves
to accept the newer Math dependency. Passport drives OAuth2 Server 9, League Event,
phpseclib 4, PSR HTTP middleware interfaces and HTTP discovery. Debugbar drives its
core/bridge updates; Collision drives Termwind. Unneeded Nyholm PSR-7 and Lcobucci
Clock are removed. Existing Guzzle PSR-7 supplies the HTTP factory implementation.
New PHP polyfills are transitive requirements, not a reason to raise the PHP minimum.
The full package classification follows below; no unexplained changes remain.
One metadata-only refresh changes phpdotenv's GitHub organization from `vlucas`
to `phpdotenv`; its version and source/dist commit remain identical.

Composer's newly introduced `php-http/discovery` plugin is explicitly disabled
in `config.allow-plugins`. Its runtime discovery library still works, using the
existing PSR implementation. This avoids automatic dependency installation and
allows normal noninteractive `composer install` without a plugin approval prompt.

## SIRS compatibility and migrations

Both SIRS lock entries remain completely unchanged, including source metadata:

- `sirs/surveys` 4.0.x-dev: `e1b56611e1f54d07c30b73970568b9f10e536fe7`.
- `sirs/dbimport` 2.0.x-dev: `da1554d44ef6d7c8b8dc5e967972c4a052c3e20f`.

Sluggable moves from 12.0.0 to 13.0.1 because its old Illuminate constraints block
13. Revisionable stays at 1.43.0. No SIRS source, application survey adapter,
response model, XML, workflow, report or schema change was required.

Reviewed providers, routes, controllers, response models, observers/events,
revisions, custom validators, Blade integration and migration generation. Both
providers load; dbimport help and the survey command binding resolve. Dynamic
response models, validation, finalization date handling and reporting date formats
pass the retained tests. Model boot/trait inspection found no required change for
Laravel 13's nested-model-boot restriction.

All four top-level XML documents parse and validate: application (52 questions),
priorities (20), six-month (10) and three-month (23). Their complete in-memory
generated migration text hashes match the Laravel 12 snapshots exactly.

The existing native-schema adapter and all historical migrations are unchanged.
Read-only `Schema::getIndexes()` succeeds for the four existing response tables
(6, 5, 5 and 5 indexes). Reviewed `change()` (including retained nullable modifier),
column renames, model/data transformations and raw SQL usage; no further API
adjustment was identified. No destructive migration replay or import was run.
Full persistence, branching, revisions, priorities and follow-up side effects need
the database-backed suite; passing metadata/runtime probes does not certify them.

## Passport and authentication

Passport is now **13.9.0**. Session login, CreateFreshApiToken, Axios and the
Passport API guard remain the application architecture. `App\User` implements
Passport's new `OAuthenticatable` contract while retaining `HasApiTokens`.
Password grants remain enabled. Integer client IDs and all 15 previous OAuth
routes are retained; new device-grant routes are disabled. Route switches are set
in the provider's `register()` method, before Passport registers routes.

Passport 13 no longer ships its consent view. The exact prior Passport 12 view is
retained as `resources/views/auth/oauth/authorize.blade.php` and registered through
`Passport::authorizationView`. This is preservation of the existing OAuth screen,
not a new administration interface or frontend build.

Passport 13 hashes new client secrets. `App\Auth\PassportClientRepository` accepts
existing plaintext secrets with constant-time comparison and uses the configured
hasher for recognized hashes. It rejects missing/incorrect credentials and never
accepts the stored hash itself as a plaintext credential. It does not rewrite any
client or secret. Grant eligibility remains enforced by the OAuth server. No
`passport:hash`, key generation or credential rotation was performed.

`App\Auth\PassportClient` retains Passport 12's inferred grant eligibility for
legacy rows: ordinary confidential user-owned clients can still use client
credentials, while password/personal clients do not gain authorization-code access.
An explicit `grant_types` value remains authoritative. The registered model is
also used by the bearer guard, keeping grant interpretation consistent with the
authorization server. No client rows or schema columns are rewritten.

The retained cookie test exercises the actual encrypted cookie and CSRF guard.
Its only required edit removes TokenRepository from the changed TokenGuard
constructor. New tests cover old/new client secrets, rejection paths, integer
IDs, OAuth routes/consent view, CSRF and real signed token issuance/validation.
The password-grant test mocks user/client lookup, token persistence and revocation
lookup; it uses the real authorization server, signing keys and bearer guard.
It does not claim database login, persistence, refresh-token rotation or a deployed
client's end-to-end behavior passed.

### Deployment implications and limitations

Keep APP_KEY, OAuth key files, existing client identifiers and credentials.
Do not republish migrations or hash existing client secrets as part of this phase.
Passport's key permission checks must pass on the deployment OS; Windows testing
does not prove Linux key permissions. The existing OAuth tables remain untouched.

**Release caveat:** Passport 13 rejects ambiguous bearer tokens where the user ID
equals the client ID and that client supports `client_credentials`. Legacy integer
IDs and inferred grant types can encounter this condition. The upstream guard is
not weakened to bypass it. Inventory deployed clients and test all used grants
before rollout; the focused test uses distinct IDs and does not resolve this risk.
Historical missing `provider`/non-null `secret` schema differences remain deferred.
Passport's legacy-schema support is not proof that every historical CCDB client
creation/personal-token path works against that schema.

OAuth2 Server 9 also changes invalid-refresh error responses and Passport now
returns an AccessToken wrapper for bearer tokens. No CCDB code relying on the old
token class or error payload was found. The library supports older integer IDs in
refresh-token payloads; existing deployed refresh tokens were not exercised.
The deprecated JSON management routes remain, but upstream client creation returns
`plain_secret` for the newly generated secret; external consumers need smoke testing.

## Application compatibility changes

| File | Phase 4 change and reason |
| --- | --- |
| `composer.json` | PHP/framework and incompatible package constraints; remove Dump Server; explicit discovery-plugin setting. |
| `composer.lock` | Reviewed constrained resolution. |
| `app/User.php` | Implement Passport 13's OAuthenticatable contract. |
| `app/Providers/AuthServiceProvider.php` | Preserve OAuth route/client/grant settings, consent view and existing-secret adapter; retain parent provider registration. |
| `app/Auth/PassportClientRepository.php` | Authenticate existing secrets without changing stored credentials. |
| `app/Auth/PassportClient.php` | Preserve inferred legacy client grant eligibility under Passport 13. |
| `app/Http/Middleware/VerifyCsrfToken.php` | Extend renamed PreventRequestForgery and retain token checks even for same-origin requests. |
| `resources/views/auth/oauth/authorize.blade.php` | Unchanged copy of the removed Passport 12 consent view. |
| `resources/lang/en.json` | Preserve the existing password-reset email subject despite the new framework default. |
| `tests/Unit/Laravel11CompatibilityTest.php` | Adapt the Passport guard constructor; assertions retained. |
| `tests/Unit/Laravel13CompatibilityTest.php` | Five tests for actual changed compatibility surfaces. |
| `Documentation/laravel-13-upgrade.md` | This report. |

Laravel 12 tests and PHPUnit configuration are unchanged. Existing hashing settings
remain unchanged. No application directory restructuring was done.

Cache/Redis prefixes and the session cookie are already explicitly configured.
Session serialization still resolves to PHP and cache object deserialization is
unchanged; the new skeleton's JSON/allowlist defaults were not copied into CCDB.
An actual Redis round trip restores an Eloquent collection/model correctly using
a unique 30-second probe key, deleted afterward. No session was invalidated.

Inspection found no affected custom framework contract implementation, nullable
class-default method injection, custom HTTP response override, domain route
precedence dependency, empty-uniqueBy upsert, joined/limited delete, custom morph
pivot naming, queue-event property use, manager callback binding, removed paginator
view reference or legacy array_first/array_last call requiring changes. Queued
model/event code has no identified dependency on dropping eager-loaded relations.
No production queue or notification execution was attempted.

The route count changes from 145 to 144 because Debugbar 4 consolidates development
asset routes and changes its internal controllers/cache endpoint. All non-Debugbar
route URIs, names and actions remain present. Laravel 13 adds `QUERY` to four
existing any-method routes (two SIRS report endpoints and the two redirects);
all previously accepted methods remain. No route source or survey package edit
was made to suppress that framework-level addition.

## Tests and verification

| Command/check | Result |
| --- | --- |
| Constrained Composer dry run and update above | Exit 0; 14 updates, 6 additions, 3 removals. |
| `composer install --no-interaction --no-progress` | Exit 0; normal lock install, scripts/discovery/storage link succeed, no platform override. |
| `composer validate --no-check-publish` | Exit 0; only existing exact SIRS development-branch warnings. |
| `composer check-platform-reqs --lock` | Exit 0; PHP 8.4.16 and all listed requirements pass. |
| `composer prohibits php 8.3.0 --locked` | Exit 0; no incompatible package constraint. |
| Lock/vendor comparison | All installed versions and source references match; SIRS full entries unchanged. |
| `php artisan --version` | Exit 0; Laravel Framework 13.35.0. |
| `php artisan about` | Exit 0; application boots. |
| `php artisan route:list --json` | Exit 0; 144 routes, differences explained above. |
| `php artisan view:cache` | Exit 0. |
| `php artisan schedule:list` | Exit 0; volunteers:notify-followup at 01:00 and applications:clean at 00:01 retained. |
| `php artisan help db:import` | Exit 0; command registers, no import executed. |
| Isolated `config:cache`, `about --only=cache`, `config:clear` | Each exit 0; cached bootstrap confirmed and isolated cache removed. |
| PHP lint | 489 tracked/untracked project non-Blade PHP files initially, plus the subsequently added client adapter (490 total); all pass. Edited files checked again. |
| Compatibility command below | Exit 0; 12 tests, 87 assertions. |
| Read-only testing-connection probe | MySQL 1049: database `testing` unavailable; business suite not run. |
| Survey XML, generation and native index probes | Four documents pass; generated text unchanged; all four index queries pass. |
| Redis serialization and password-reset subject probes | Pass; old subject remains `Reset Password Notification`. |
| `git diff --check` and index snapshot comparison | Pass; existing staging preserved. |

```text
php vendor/bin/phpunit tests/Unit/Laravel11CompatibilityTest.php tests/Unit/Laravel12CompatibilityTest.php tests/Unit/Laravel13CompatibilityTest.php --no-progress
```

Config-cache testing temporarily set
`APP_CONFIG_CACHE=storage/framework/cache/ccdb-phase4-config.php`, then cleared
that cache and removed the override. Normal application config remains uncached.
No testing database was created and SQLite was not substituted.

Intermediate failures were resolved: an early boot check ran while Composer was
still rebuilding autoload files; stale discovery referenced the removed Debugbar
namespace until normal installation cleared/rebuilt manifests. New test fixtures
needed original-attribute synchronization and the request parameter expected by the
consent view. Fresh-process probing exposed Passport route switches being set too
late in `boot()`; moving them to `register()` restored the OAuth routes.

## Deferred work

Before deployment, run the existing database-backed suite on a populated dedicated
MySQL testing database and validate real login, all used OAuth grants/client IDs,
existing refresh tokens, survey persistence/finalization/revisions, reporting and
follow-up delivery. Install from the reviewed lock, rebuild deployment manifests
and caches, and restart long-lived workers. Do not run the destructive Composer
`setup` script for this upgrade.

Keep separate: unrelated authorization/security remediation; administration
replacement; survey redesign; Vue/Mix modernization; broader test/factory/docblock
modernization; OAuth schema reconciliation. No work beyond Laravel 13 is included.

## References

- [Laravel 13 upgrade guide](https://laravel.com/docs/13.x/upgrade)
- [Laravel framework dependency requirements](https://github.com/laravel/framework/blob/13.x/composer.json)
- [Passport 13 upgrade guide](https://github.com/laravel/passport/blob/13.x/UPGRADE.md)
- [OAuth2 Server 9 changelog](https://github.com/thephpleague/oauth2-server/blob/9.4.1/CHANGELOG.md)

Package decisions were checked against actual locked constraints and installed
source, rather than treating broad version constraints as runtime proof.

## Complete lock-change classification

| Package | Old | New | Category |
| --- | --- | --- | --- |
| barryvdh/laravel-debugbar | v3.16.5 | v4.4.4 | Required Laravel 13 compatibility |
| beyondcode/laravel-dump-server | 2.1.0 | removed | Required Laravel 13 compatibility |
| brick/math | 0.11.0 | 1.0.0 | Transitive |
| cviebrock/eloquent-sluggable | 12.0.0 | 13.0.1 | Required Laravel 13 compatibility |
| laravel/framework | v12.69.3 | v13.35.0 | Required Laravel 13 compatibility |
| laravel/passport | v12.4.3 | v13.9.0 | Required Laravel 13 compatibility |
| laravel/serializable-closure | v1.3.3 | v2.1.0 | Transitive |
| laravel/tinker | v2.11.1 | v3.0.2 | Required Laravel 13 compatibility |
| lcobucci/clock | 3.3.1 | removed | Transitive |
| league/event | 2.2.0 | 3.0.3 | Transitive |
| league/oauth2-server | 8.5.4 | 9.4.1 | Transitive |
| nunomaduro/collision | v8.8.3 | v8.9.5 | Required Laravel 13 compatibility |
| nunomaduro/termwind | v2.3.1 | v2.4.0 | Transitive |
| nyholm/psr7 | 1.8.1 | removed | Transitive |
| php-debugbar/php-debugbar | v2.2.6 | v3.8.0 | Transitive |
| php-debugbar/symfony-bridge | added | v1.1.0 | Transitive |
| php-http/discovery | added | 1.20.0 | Transitive |
| phpseclib/phpseclib | 3.0.34 | 4.0.2 | Transitive |
| psr/http-server-handler | added | 1.0.2 | Transitive |
| psr/http-server-middleware | added | 1.0.2 | Transitive |
| ramsey/uuid | 4.7.5 | 4.9.4 | Transitive |
| symfony/polyfill-php82 | added | v1.43.0 | Transitive |
| symfony/polyfill-php86 | added | v1.43.0 | Transitive |

Categories for version changes/additions/removals: 7 required Laravel 13 compatibility, 16 transitive, 0 PHP-only package changes, 0 unexpected retained changes. PHP itself moves to ^8.3 because of the framework. Additionally, phpdotenv 5.7.0 has the investigated metadata-only URL refresh described above; its commit is unchanged.

## Security audit

`composer audit --locked --format=json` reports **4 remaining advisories across 3 packages**, exit 1. The baseline had 11 advisories across 4 packages. **Seven resolved; none introduced.** All resolved advisories affect phpseclib, which had to move to 4.0.2 for Passport 13.9. No unrelated package was upgraded to obtain a clean audit. No abandoned packages were reported.

### Resolved

| Package | Advisory | Severity | Title |
| --- | --- | --- | --- |
| phpseclib/phpseclib | PKSA-12sz-bcny-pk4m | medium | phpseclib — non-constant-time X25519 scalar multiplication permits full private-key recovery |
| phpseclib/phpseclib | PKSA-432p-hv1d-chf7 | medium | phpseclib: X.509 certificate validation sends attacker-controlled outbound requests (server-side request forgery) via Authority Information Access |
| phpseclib/phpseclib | PKSA-smrh-yx37-92ws | high | phpseclib has a CVE-2024-27355 mitigation bypass — OID amplification DoS in ASN1::decodeOID() |
| phpseclib/phpseclib | PKSA-zh4j-by9m-7mz8 | low | phpseclib has a variable-time HMAC comparison in SSH2::get_binary_packet() using != instead of hash_equals() |
| phpseclib/phpseclib | PKSA-km2b-zc3b-mjm3 | high | phpseclib's AES-CBC unpadding susceptible to padding oracle timing attack |
| phpseclib/phpseclib | PKSA-t5xz-td8w-f35v | high | phpseclib a large prime can cause a denial of service |
| phpseclib/phpseclib | PKSA-jsh4-f6tg-bwyq | high | phpseclib does not properly limit the ASN1 OID length |

### Remaining

| Package | Advisory | Severity | Title |
| --- | --- | --- | --- |
| firebase/php-jwt | PKSA-y2cr-5h3j-g3ys | low | php-jwt contains weak encryption |
| setasign/fpdi | PKSA-37cw-b473-k9np | medium | FPDI: Memory Exhaustion and Endless Loop in FPDI leads to Denial of Service |
| setasign/fpdi | PKSA-p3w6-ybvq-zfbx | medium | FPDI allows Memory Exhaustion (OOM) in PDF Parser which leads to Denial of Service |
| symfony/polyfill-intl-idn | PKSA-dwsq-ppd2-mb1x | low | CVE-2026-46644: symfony/polyfill-intl-idn accepts xn-- labels whose Punycode payload decodes to ASCII-only: insecure equivalence |

## Git review

Phase 4 changes remain **unstaged and uncommitted**. The saved index entries match byte for byte. Status and diff statistics include earlier Phase 2/3 work; Git omits new untracked files from `git diff --stat`.

`git status --short`:

```text
 M README.MD
A  app/Console/Commands/CreateSurveyMigrationsFromDocument.php
 M app/Http/Middleware/VerifyCsrfToken.php
M  app/Providers/AppServiceProvider.php
MM app/Providers/AuthServiceProvider.php
 M app/User.php
 M composer.json
 M composer.lock
M  config/hashing.php
M  database/migrations/0000_00_00_000001_create_survey_rsp_Application_1.php
M  database/migrations/0000_00_00_000001_create_survey_rsp_priorities_1.php
M  database/migrations/0000_00_00_000001_create_survey_rsp_volunteer_six_month_1.php
M  database/migrations/0000_00_00_000001_create_survey_rsp_volunteer_three_month_1.php
 M phpunit.xml
AM tests/Unit/Laravel11CompatibilityTest.php
?? "CCDB Modernization Phase 1 Remove Backpack.md"
?? "CCDB Modernization — Phase 0 Repositor.md"
?? Documentation/admin-restoration.md
?? Documentation/laravel-11-upgrade.md
?? Documentation/laravel-12-upgrade.md
?? Documentation/laravel-13-upgrade.md
?? app/Auth/
?? resources/lang/en.json
?? resources/views/auth/oauth/
?? tests/Unit/Laravel12CompatibilityTest.php
?? tests/Unit/Laravel13CompatibilityTest.php
```

`git diff --stat`:

```text
 README.MD                                 |    4 +-
 app/Http/Middleware/VerifyCsrfToken.php   |    8 +-
 app/Providers/AuthServiceProvider.php     |   18 +
 app/User.php                              |    3 +-
 composer.json                             |   20 +-
 composer.lock                             | 4571 ++++++++++++++++-------------
 phpunit.xml                               |   11 +-
 tests/Unit/Laravel11CompatibilityTest.php |    2 -
 8 files changed, 2640 insertions(+), 1997 deletions(-)
```

Phase 4-only summary: Composer constraints/lock, Passport model/provider/adapters/consent view, CSRF middleware, password-reset subject translation, the guard constructor in the retained test, focused Laravel 13 tests and this report. Earlier schema adapters, migrations, Laravel 12 tests, PHPUnit config, README, previous reports and all frontend assets/dependencies are unchanged.
