# Phase 3: Laravel 12 compatibility

## Framework result and baseline

CCDB now installs and boots on **Laravel 12.69.3**, with **PHP 8.4.16**
and Composer 2.8.11. The root PHP requirement remains **`^8.2`**.
Normal installation from the lock succeeds without platform overrides.
Installed versions and source references match the lock exactly.
PHP 8.2 compatibility was checked through Composer constraints; a PHP 8.2
runtime was not available for execution tests.

The approved baseline is the existing Laravel **11.57.0 working tree**, not HEAD.
HEAD remains `a7408f45` (Phase 1) on `CCDB-56-modernization-of-ccdb`.
The user explicitly approved proceeding with the partially staged Phase 2 tree.
Before changes, the lock and vendor matched, Passport was 12.4.3, PHP was `^8.2`,
and Backpack was absent. Baseline files, hashes, index entries, route collection
and generated survey migration hashes were saved outside the repository.
All Phase 3 changes are unstaged and uncommitted. The pre-existing index entries
are unchanged; pre-existing staged Phase 2 work remains staged.

## Composer changes

| Direct dependency | Laravel 11 lock | Laravel 12 lock | Root constraint | Reason |
| --- | --- | --- | --- | --- |
| laravel/framework | 11.57.0 | 12.69.3 | `^11.0` to `^12.0` | Requested framework major. |
| nunomaduro/collision | 8.4.0 | 8.8.3 | `^8.1`, unchanged | The old release conflicts with Laravel 12. |
| phpunit/phpunit | 10.5.66 | 11.5.57 | `^10.5` to `^11.5` | Compatible Collision releases require PHPUnit >=11.5.3; follows the Laravel 12 testing upgrade. |
| spatie/laravel-permission | 6.2.0 | 6.25.0 | `^6.0`, unchanged | The old release excludes Illuminate 12. |
| filp/whoops | 2.15.4 | 2.18.6 | `^2.0`, unchanged | Collision 8.8.3 requires Whoops ^2.18.1. |

Only the framework and PHPUnit root constraints changed. No direct dependencies
were added or removed. Resolution used dry runs and an explicit allowlist:

```text
composer --no-plugins --no-scripts update laravel/framework spatie/laravel-permission cviebrock/eloquent-sluggable nunomaduro/collision phpunit/phpunit spatie/flare-client-php --with=symfony/clock:~7.4.0 --with-all-dependencies --minimal-changes --no-interaction --no-progress
```

The final lock has **29 version updates, 3 additions, and no removals** relative
to the saved Laravel 11 baseline. No metadata-only or unexplained source changes
remain. The complete classification appears below.

Laravel 12 requires Carbon 3 (^3.8.4); Carbon moves from 2.73.0 to 3.14.2.
SIRS's Sluggable dependency moves from 11.0.1 to 12.0.0 because its old Illuminate
constraint excludes 12. Flare client moves from 1.4.3 to 1.11.1 because the old
release excludes Illuminate 12 and requires Carbon 2; Backtrace follows its new
minimum. PHPUnit 11 accounts for the coverage/Sebastian updates and the new
side-effects detector. Symfony clock is new through Carbon; polyfill-php84 is
new through Laravel. A proposed Symfony clock 8.1 release would raise the PHP
minimum, so resolution was constrained to 7.4.8. No PHP-only updates were needed.

The other inspected direct dependencies remain at their Laravel 11 lock versions:
Passport 12.4.3, UI 4.6.3, legacy-factories 1.4.2, Slack channel 3.10.0,
Tinker 2.11.1, Laravel Actions 2.12.0, activitylog 4.12.3, impersonate 1.7.8,
Collision's existing Symfony dependencies, Debugbar 3.16.5, dump-server 2.1.0,
Ignition 1.11.3, mPDF 8.3.1, OpenSpout 4.28.5, DBAL 3.7.2, helpers 1.8.3 and
Mockery 1.6.15. Compatible constraints and the exercised code paths did not
justify further updates. Revisionable remains 1.43.0.

## SIRS compatibility

Both SIRS lock entries, including all source metadata, remain unchanged:

- `sirs/surveys` 4.0.x-dev: `e1b56611e1f54d07c30b73970568b9f10e536fe7`.
- `sirs/dbimport` 2.0.x-dev: `da1554d44ef6d7c8b8dc5e967972c4a052c3e20f`.

Reviewed providers, route registration, controllers, dynamic models, observers,
workflow events, revisions, validation/custom validators, Blade integration and
migration generation. No SIRS source or application adapter change was required.
Both providers load; the migration command still resolves to the Phase 2 adapter.
All 145 routes have identical methods, URIs, names and controller actions to the
Laravel 11 snapshot. Templates compile. All four top-level survey XML documents
parse and validate: application (52 questions), priorities (20), six-month (10),
and three-month (23). Full generated migration text hashes match the baseline
for all four documents; generation was in memory, without creating migrations.

The Phase 2 native `Schema::getIndexes()` adapter and four historical migration
edits are untouched. Read-only inspection against the existing local database
succeeds for all four response tables (6, 5, 5 and 5 indexes respectively).
Existing `change()` modifiers, native column renames, model/data transformations
and raw MySQL expressions did not require another compatibility edit. No DDL,
migration replay, response-schema modification or database import was performed.
The dbimport command registers and its help renders; actual destructive import
behavior was not exercised.

Carbon 3 tests exercise real SIRS finalization date handling with only `save()`
mocked, Eloquent serialization, training date comparisons/calendar output and
report date formatting. These tests do not verify survey persistence, revisions,
branching, priority creation or workflow side effects. Those still require the
existing MySQL test suite. Broad package constraints alone do not prove every
legacy SIRS execution path is compatible.

## Passport and application compatibility

Passport **12.4.3** already supports Illuminate 12; its complete lock entry is
unchanged. Session login, CreateFreshApiToken, Axios and the Passport API guard
remain in place. The existing compatibility test issues/encrypts a real Passport
cookie, authenticates through the real guard and rejects invalid CSRF headers;
user retrieval is mocked. The enabled password grant and `rehash_on_login=false`
from Phase 2 remain untouched. No keys, clients, credentials, OAuth tables or
migrations were changed or republished. Historical `oauth_clients` differences
(missing `provider`, non-null `secret`) remain a separate schema review item.

No production application/configuration source changes were required in Phase 3.
The existing application structure is retained. Inspection covered authentication,
hashing, casts/dates, events, providers, middleware, queues/jobs, scheduler,
filesystem, mail/notifications, validation, schema, console, exception handling,
cache and sessions. Laravel 12's changed container handling of nullable class
defaults has no identified affected constructor. No affected UUID trait,
`mergeIfMissing`, concurrency result-key usage, token-repository constructor or
custom Blueprint/Grammar construction was found. The configured local disk still
explicitly uses `storage/app`; duplicate route names and affected SVG image rules
were not found. Carbon's removed APIs and changed difference/timestamp semantics
are not used by the inspected application/SIRS paths; date arithmetic uses numeric
values and comparisons supply actual dates.

Phase 3 file changes are limited to:

| File | Change |
| --- | --- |
| `composer.json` | Framework ^12.0 and PHPUnit ^11.5 constraints. |
| `composer.lock` | Constrained dependency resolution described above. |
| `phpunit.xml` | Schema URL 10.5 to 11.5 only, relative to Phase 2. |
| `tests/Unit/Laravel12CompatibilityTest.php` | Three focused Carbon 3 compatibility tests. |
| `Documentation/laravel-12-upgrade.md` | This review report. |

The Laravel 11 compatibility tests, legacy factories, XML, frontend dependencies,
Vue 2/Vuex/BootstrapVue/Mix, assets and pre-existing README/report changes are
untouched. No Vue/Vite or Laravel 13 work is included.

## Verification

| Command/check | Result |
| --- | --- |
| Constrained Composer update above | Exit 0; no platform override. |
| `composer --no-plugins install --no-interaction --no-progress` | Exit 0; normal lock installation, package discovery and storage-link script succeed. |
| `composer validate --no-check-publish` | Exit 0; only pre-existing exact SIRS dev-branch warnings. |
| `composer check-platform-reqs --lock` | Exit 0; PHP 8.4.16 and all extensions pass. |
| `composer prohibits php 8.2.0 --locked` | Exit 0; no incompatible PHP constraint reported. |
| Installed versions/source references versus lock | Zero divergence. |
| `php artisan --version` | Exit 0; Laravel Framework 12.69.3. |
| `php artisan about` | Exit 0; application boots, no startup warnings observed. |
| `php artisan route:list --json` | Exit 0; 145 routes, exact collection comparison passes. |
| `php artisan schedule:list` | Exit 0; existing volunteers:notify-followup and applications:clean schedules remain registered. |
| `php artisan help db:import` | Exit 0. |
| `php artisan view:cache` | Exit 0. |
| Isolated config cache/bootstrap check | `config:cache`, `about --only=cache`, `config:clear` each exit 0; cached bootstrap confirmed. |
| `php -l` over tracked non-Blade PHP plus the new test | 487 files, zero failures. |
| `php vendor/bin/phpunit tests/Unit/Laravel11CompatibilityTest.php --no-progress` | Exit 0; 4 tests, 23 assertions. |
| `php vendor/bin/phpunit tests/Unit/Laravel12CompatibilityTest.php --no-progress` | Exit 0; 3 tests, 12 assertions. |
| Existing test selection below | Exit 2; missing MySQL database `testing`, 1 test, 0 assertions, 1 error. |
| SIRS XML parse/validate and in-memory migration comparison | All four pass; generated text unchanged. |
| Native response-table index inspection | All four existing local tables pass, read-only. |
| `git diff --check` | Pass. |

Config testing used `APP_CONFIG_CACHE=storage/framework/cache/ccdb-phase3-config.php`
temporarily, then cleared that isolated cache and removed the environment override.
The normal runtime config remains uncached. Existing test command:

```text
php vendor/bin/phpunit --filter 'ApplicationTest|TakeCustomSurveyTest|CurationGroupDeleteTest|LastLoginCaptureTest|VolunteerFollowupNotificationsTest' --stop-on-error --no-progress
```

The first application test fails during DatabaseTransactions setup with SQLSTATE
HY000/1049, Unknown database `testing`, before an assertion. The remaining selected
tests and full suite were not run. No SQLite substitution or database creation was
used. PHPUnit also reports 210 deprecations from existing docblock test metadata;
conversion to attributes is deferred. Passing focused tests is not a claim that
database-backed workflows or real OAuth client flows passed.

## Deployment and deferred work

Install the committed lock when this change is approved, regenerate discovery and
normal deployment caches, restart long-lived workers as appropriate, and retain
the existing APP_KEY/OAuth keys and credentials. This phase adds no schema migration.
Before rollout, run the existing suite against a populated dedicated MySQL testing
database and smoke-test real login/cookie API access, OAuth grants, survey
persistence/finalization/revisions, exports and notification/queue delivery.
Historical migrations have not been replayed end to end.

Deferred separately: Laravel 13; unrelated authorization/security remediation;
admin replacement; survey redesign; Vue modernization; broader factory/test
modernization and docblock metadata migration; historical OAuth schema differences;
remaining legacy SIRS risks noted in the Phase 2 report. No notifications were sent.

## References

Compatibility review used the [Laravel 12 upgrade guide](https://laravel.com/docs/12.x/upgrade),
the [Carbon migration guide](https://carbon.nesbot.com/guide/getting-started/migration.html),
actual locked package constraints and local source/runtime evidence.

## Complete lock-change classification

| Package | Old | New | Category |
| --- | --- | --- | --- |
| cviebrock/eloquent-sluggable | 11.0.1 | 12.0.0 | Required Laravel 12 compatibility |
| filp/whoops | 2.15.4 | 2.18.6 | Transitive |
| laravel/framework | v11.57.0 | v12.69.3 | Required Laravel 12 compatibility |
| nesbot/carbon | 2.73.0 | 3.14.2 | Required Laravel 12 compatibility |
| nunomaduro/collision | v8.4.0 | v8.8.3 | Required Laravel 12 compatibility |
| phpunit/php-code-coverage | 10.1.16 | 11.0.12 | Transitive |
| phpunit/php-file-iterator | 4.1.0 | 5.1.1 | Transitive |
| phpunit/php-invoker | 4.0.0 | 5.0.1 | Transitive |
| phpunit/php-text-template | 3.0.1 | 4.0.1 | Transitive |
| phpunit/php-timer | 6.0.0 | 7.0.1 | Transitive |
| phpunit/phpunit | 10.5.66 | 11.5.57 | Required Laravel 12 compatibility |
| sebastian/cli-parser | 2.0.1 | 3.0.2 | Transitive |
| sebastian/code-unit | 2.0.0 | 3.0.3 | Transitive |
| sebastian/code-unit-reverse-lookup | 3.0.0 | 4.0.1 | Transitive |
| sebastian/comparator | 5.0.5 | 6.3.3 | Transitive |
| sebastian/complexity | 3.2.0 | 4.0.1 | Transitive |
| sebastian/diff | 5.1.1 | 6.0.2 | Transitive |
| sebastian/environment | 6.1.0 | 7.2.1 | Transitive |
| sebastian/exporter | 5.1.4 | 6.3.2 | Transitive |
| sebastian/global-state | 6.0.2 | 7.0.2 | Transitive |
| sebastian/lines-of-code | 2.0.2 | 3.0.1 | Transitive |
| sebastian/object-enumerator | 5.0.0 | 6.0.1 | Transitive |
| sebastian/object-reflector | 3.0.0 | 4.0.1 | Transitive |
| sebastian/recursion-context | 5.0.2 | 6.0.3 | Transitive |
| sebastian/type | 4.0.0 | 5.1.3 | Transitive |
| sebastian/version | 4.0.1 | 5.0.2 | Transitive |
| spatie/backtrace | 1.5.3 | 1.8.2 | Transitive |
| spatie/flare-client-php | 1.4.3 | 1.11.1 | Required Laravel 12 compatibility |
| spatie/laravel-permission | 6.2.0 | 6.25.0 | Required Laravel 12 compatibility |
| staabm/side-effects-detector | added | 1.0.5 | Transitive |
| symfony/clock | added | v7.4.8 | Transitive |
| symfony/polyfill-php84 | added | v1.43.0 | Transitive |

Category totals: 7 required Laravel 12 compatibility, 25 transitive, 0 required PHP compatibility, 0 unexpected retained changes.

## Security audit

`composer audit --locked --format=json` was run against both locks. The baseline reports 15 advisories across 5 packages; the final lock reports 11 across 4 packages (exit 1). Four advisories are resolved, none introduced. Two resolved entries describe the same CRLF issue; advisory counts are not distinct vulnerability counts. No abandoned packages are reported. Unrelated remediation remains deferred.

### Resolved naturally

| Package | Advisory | Severity | Title |
| --- | --- | --- | --- |
| laravel/framework | PKSA-d5tc-s1qs-h781 | low | Laravel: XSS in Debug Page Information |
| laravel/framework | PKSA-m5cs-t1y6-qpcs | medium | Laravel Framework: Temporary Signed URL Path Confusion |
| laravel/framework | PKSA-3r5d-mb8f-1qw9 | high | Laravel Framework: CRLF injection in default email rule  |
| laravel/framework | PKSA-mdq4-51ck-6kdq | unrated | Laravel CRLF injection in default email rule |

### Remaining

| Package | Advisory | Severity | Title |
| --- | --- | --- | --- |
| firebase/php-jwt | PKSA-y2cr-5h3j-g3ys | low | php-jwt contains weak encryption |
| phpseclib/phpseclib | PKSA-12sz-bcny-pk4m | medium | phpseclib — non-constant-time X25519 scalar multiplication permits full private-key recovery |
| phpseclib/phpseclib | PKSA-432p-hv1d-chf7 | medium | phpseclib: X.509 certificate validation sends attacker-controlled outbound requests (server-side request forgery) via Authority Information Access |
| phpseclib/phpseclib | PKSA-smrh-yx37-92ws | high | phpseclib has a CVE-2024-27355 mitigation bypass — OID amplification DoS in ASN1::decodeOID() |
| phpseclib/phpseclib | PKSA-zh4j-by9m-7mz8 | low | phpseclib has a variable-time HMAC comparison in SSH2::get_binary_packet() using != instead of hash_equals() |
| phpseclib/phpseclib | PKSA-km2b-zc3b-mjm3 | high | phpseclib's AES-CBC unpadding susceptible to padding oracle timing attack |
| phpseclib/phpseclib | PKSA-t5xz-td8w-f35v | high | phpseclib a large prime can cause a denial of service |
| phpseclib/phpseclib | PKSA-jsh4-f6tg-bwyq | high | phpseclib does not properly limit the ASN1 OID length |
| setasign/fpdi | PKSA-37cw-b473-k9np | medium | FPDI: Memory Exhaustion and Endless Loop in FPDI leads to Denial of Service |
| setasign/fpdi | PKSA-p3w6-ybvq-zfbx | medium | FPDI allows Memory Exhaustion (OOM) in PDF Parser which leads to Denial of Service |
| symfony/polyfill-intl-idn | PKSA-dwsq-ppd2-mb1x | low | CVE-2026-46644: symfony/polyfill-intl-idn accepts xn-- labels whose Punycode payload decodes to ASCII-only: insecure equivalence |

## Git review

Phase 3 changes remain unstaged and uncommitted. The pre-existing index is unchanged. Existing Phase 2 staging and unrelated working-tree files are preserved. Status and diff statistics below include that earlier work; they are not a Phase 3-only diff. Untracked files are omitted by `git diff --stat`.

```text
 M README.MD
A  app/Console/Commands/CreateSurveyMigrationsFromDocument.php
M  app/Providers/AppServiceProvider.php
M  app/Providers/AuthServiceProvider.php
 M composer.json
 M composer.lock
M  config/hashing.php
M  database/migrations/0000_00_00_000001_create_survey_rsp_Application_1.php
M  database/migrations/0000_00_00_000001_create_survey_rsp_priorities_1.php
M  database/migrations/0000_00_00_000001_create_survey_rsp_volunteer_six_month_1.php
M  database/migrations/0000_00_00_000001_create_survey_rsp_volunteer_three_month_1.php
 M phpunit.xml
A  tests/Unit/Laravel11CompatibilityTest.php
?? "CCDB Modernization Phase 1 Remove Backpack.md"
?? "CCDB Modernization — Phase 0 Repositor.md"
?? Documentation/admin-restoration.md
?? Documentation/laravel-11-upgrade.md
?? Documentation/laravel-12-upgrade.md
?? tests/Unit/Laravel12CompatibilityTest.php
```

`git diff --stat`:

```text
 README.MD     |    4 +-
 composer.json |   12 +-
 composer.lock | 3341 +++++++++++++++++++++++++++++++--------------------------
 phpunit.xml   |   11 +-
 4 files changed, 1855 insertions(+), 1513 deletions(-)
```

Phase 3-only line changes relative to the saved Laravel 11 working tree:

| File | Added lines | Removed lines |
| --- | --- | --- |
| composer.json | 2 | 2 |
| composer.lock | 1226 | 947 |
| phpunit.xml | 1 | 1 |

Additionally, the new Carbon compatibility test and this report are untracked Phase 3 additions.
