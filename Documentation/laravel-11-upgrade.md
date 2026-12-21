# Phase 2: Laravel 11 compatibility

## Framework result

Laravel **11.57.0**, Passport **12.4.3**, PHP **8.4.16** (CLI), Composer 2.8.11.
The application boots, normal installation from the lock succeeds without a
platform override, and installed package versions/source references match the lock.
The root PHP requirement remains `^8.2`. No Laravel 12/13 changes are included.

Work remains uncommitted on `CCDB-56-modernization-of-ccdb`.
The pre-existing README changes and untracked Phase 0/1/admin-restoration documents
were left alone. Frontend dependencies, compiled assets, survey XML, survey rules,
routes and the existing application skeleton were not changed.

## Baseline and resolution method

The initial lock contained Laravel 10.38.1, Passport 11.10.0, PHP `^8.2`, no
Backpack packages, and both SIRS packages. Initial vendor versions and source
references matched every lock entry; there was no baseline divergence.

Resolution used an explicit package allowlist with `--with-all-dependencies
--minimal-changes`, starting with dry runs. Locked packages that excluded
Illuminate 11 or Symfony 7 were then explicitly allowed to update. The solver
identified dump-server 1.x and Slack channel 2.x as additional major constraints.
Neither SIRS package was unlocked. No unconstrained update or platform bypass
was used. Install with `composer install`, not `composer update`.

### Changed direct dependencies

Versions below are old lock to final lock. An unchanged constraint means only its
lock entry changed. Compatible releases were selected within the existing major
except where a new major was required.

| Package | Old version | New version | Constraint old → new | Reason |
| --- | --- | --- | --- | --- |
| laravel/framework | 10.38.1 | 11.57.0 | `^10.0` → `^11.0` | Target framework. |
| laravel/passport | 11.10.0 | 12.4.3 | `^11.0` → `^12.0` | Passport 11 excludes Illuminate 11. |
| laravel/legacy-factories | 1.3.2 | 1.4.2 | `^1.1` unchanged | Adds Illuminate 11 / Symfony 7 compatibility; keeps legacy factories. |
| laravel/slack-notification-channel | 2.5.0 | 3.10.0 | `^2.0` → `^3.0` | Version 2 excludes Illuminate 11; existing webhook message classes remain available. |
| laravel/tinker | 2.8.2 | 2.11.1 | `^2.0` unchanged | Illuminate 11 / Symfony 7 support. |
| laravel/ui | 4.3.0 | 4.6.3 | `^4.0` unchanged | Illuminate 11 support; no scaffolding generated. |
| lab404/laravel-impersonate | 1.7.4 | 1.7.8 | `^1.3` unchanged | Old framework constraint excludes 11. |
| lorisleiva/laravel-actions | 2.7.1 | 2.12.0 | `^2.4` unchanged | Illuminate 11 support, including compatible Lody. |
| spatie/laravel-activitylog | 4.7.3 | 4.12.3 | `^4.0` unchanged | Illuminate 11 support. |
| barryvdh/laravel-debugbar | 3.9.2 | 3.16.5 | `^3.2` unchanged | Illuminate 11 / Symfony 7 support. |
| beyondcode/laravel-dump-server | 1.9.0 | 2.1.0 | `^1.5` → `^2.0` | Version 1 excludes Illuminate 11 / Symfony 7. |
| nunomaduro/collision | 6.4.0 | 8.4.0 | `^6.1` → `^8.1` | Laravel 11 console/testing integration and Symfony 7. |
| phpunit/phpunit | 9.6.15 | 10.5.66 | `^9.0` → `^10.5` | Collision 8 conflicts with PHPUnit below 10.5.1. No wholesale test rewrite. |
| mpdf/mpdf | 8.2.2 | 8.3.1 | `^8.0` unchanged | Old PHP upper bound excludes 8.4. |
| laravel/helpers | 1.7.0 | 1.8.3 | `^1.3` unchanged | Removes observed PHP 8.4 implicit-nullability startup deprecations. |
| mockery/mockery | 1.6.7 | 1.6.15 | `^1.0` unchanged | Removes observed PHP 8.4 implicit-nullability startup deprecations. |

Intentionally unchanged: `spatie/laravel-permission` 6.2.0 already supports
Illuminate 11; DBAL 3.7.2 remains required by SIRS; OpenSpout 4.28.5 already
supports PHP 8.4. Ignition 1.11.3 and its dependencies resolve with Symfony 7.
No direct packages were added or removed.

### Lock review

85 version updates, 2 additions, 4 removals. The appendix classifies every version
change. Framework-support packages, PHP compatibility packages, and their
transitives account for the changes.

Laravel 11.57 raises minimum versions for Guzzle, Flysystem, CommonMark, URI,
Prompts, cron-expression, Carbon 2, dotenv and portable-ascii. Those changes and
their child dependencies are intentional. Carbon stays on **2.73.0**, avoiding
Carbon 3 date-difference semantics. Symfony framework components use **7.4**;
translation stays on **6.4** for Carbon 2.

PHP upper bounds also required changes to cocur/slugify, lcobucci/jwt,
lcobucci/clock, nette/schema and nette/utils. Monolog, translation and translation
contracts were updated after actual PHP 8.4 startup warnings were observed.

PHPUnit 10 explains the Sebastian/coverage/parser/tokenizer changes and the
removal of doctrine/instantiator, sebastian/resource-operations and webmozart/assert.
Debugbar replaces maximebf/debugbar with php-debugbar/php-debugbar.
symfony/polyfill-php85 is a dependency of the updated Symfony error handler.

Unexpected proposals were investigated: Symfony 8 and lcobucci/clock 3.6 would
raise the effective PHP minimum, so the final lock uses Symfony 7.4 and clock
3.3.1 (PHP 8.2–8.4). The unchanged firebase/php-jwt 6.10.0 entry has refreshed
GitHub organization URLs (`firebase` → `googleapis`); its source/dist commit is
unchanged. No unexplained source-reference changes remain.

## SIRS compatibility

Both original package entries are byte-for-byte equivalent as decoded lock
metadata, including source references:

- `sirs/surveys` 4.0.x-dev: `e1b56611e1f54d07c30b73970568b9f10e536fe7`.
- `sirs/dbimport` 2.0.x-dev: `da1554d44ef6d7c8b8dc5e967972c4a052c3e20f`.

Surveys requires PHP >=7.1, Laravel >=5.4, Sluggable >=4.1, Revisionable 1.* and
DBAL >=2.7. Dbimport requires PHP >=5.4 and Laravel >=5.1. Neither package itself
blocks resolution. Their development-only Testbench/PHPUnit requirements are not
installed as root dependencies.

Sluggable moves from 10.0.0 to 11.0.1; Revisionable moves from 1.40.0 to 1.43.0
because the old versions exclude Laravel 11. Reviewed service providers, routes,
controllers, dynamic response models, custom revision logging, observer/workflow
events, Blade integration, validators and migration commands. Dynamic response
table selection, finalized_at casting, observer registration and custom validators
pass focused tests. The existing application/follow-up routes remain registered.
All four top-level survey documents parse and validate: application (52 questions),
priorities (20), six-month (10), three-month (23). Blade compilation passes.

Laravel 11 removed `getDoctrineSchemaManager()`. Four historical response-table
migrations now use native `Schema::getIndexes()` keyed by name. This preserves
the existing index-existence condition and index definitions. The application
subclasses SIRS's migration generator and replaces only that expression in its
upstream template. The existing command binding and Artisan registration resolve
to the subclass, including calls from `survey:new` / `survey:migrations-all`.
No vendor file was edited, no package was replaced, and no new migration/schema
change was introduced.

The existing `adv_cert` change migration already restates its nullable modifier;
there are no omitted default/unsigned/comment modifiers on that column. Column
renames can use Laravel's native MySQL implementation. No current response
migration uses the changed float/double signatures. Model/data logic in historic
migrations remains intact. Full migration replay was not executed.

Dbimport's provider and command load; `php artisan help db:import` succeeds. Its
MySQL SQL/shell import operations have no identified Laravel 11 API blocker.
An actual import was not executed because it drops/replaces data. This is not a
claim of end-to-end import verification.

Survey persistence, revisions, branching, finalization and workflow side effects
still need the existing database-backed suite on a populated test database.

## Passport and deployment

Passport 12.4.3 preserves the session → CreateFreshApiToken → Axios → API guard
architecture. The focused test issues a real Passport cookie, encrypts it,
authenticates it with the Passport guard and an Axios-style X-XSRF-TOKEN header,
and rejects an incorrect CSRF token. Only user retrieval is mocked; this does
not claim a real database login or bearer-token round trip.

`AuthServiceProvider` explicitly enables the password grant because Passport 12
otherwise disables a previously available grant. OAuth routes, existing keys,
tables and token functionality were retained. No hash/key/credential command ran.

Passport 12 no longer auto-loads migrations. CCDB already tracks all five OAuth
migration filenames, so do **not** republish with `--force`, duplicate them, or
recreate tables. Install the lock, regenerate package discovery and deployment
config/view/route caches as appropriate, restart long-lived workers, retain the
existing APP_KEY and OAuth keys, and check normal login/cookie API and existing
OAuth clients against the deployment database before rollout.

Historical OAuth migrations predate today's package definitions (for example,
oauth_clients lacks provider and has a non-null secret). That discrepancy already
exists with Passport 11; schema reconciliation is deferred, not silently applied
as part of this upgrade. Inspect the actual deployed schema during deployment
review. No production database operation was performed.

## Application compatibility files

| File | Required change |
| --- | --- |
| `app/Providers/AuthServiceProvider.php` | Keep the existing password grant available under Passport 12. |
| `config/hashing.php` | Set rehash_on_login=false to preserve Laravel 10 login behavior instead of introducing password writes. |
| `app/Providers/AppServiceProvider.php` | Bind the existing survey migration command to the compatibility subclass. |
| `app/Console/Commands/CreateSurveyMigrationsFromDocument.php` | Adapt only the removed Doctrine expression in the package template. |
| `database/migrations/0000_00_00_000001_create_survey_rsp_Application_1.php` | Native index inspection. |
| `database/migrations/0000_00_00_000001_create_survey_rsp_priorities_1.php` | Native index inspection. |
| `database/migrations/0000_00_00_000001_create_survey_rsp_volunteer_six_month_1.php` | Native index inspection. |
| `database/migrations/0000_00_00_000001_create_survey_rsp_volunteer_three_month_1.php` | Native index inspection. |

Also changed: composer.json/composer.lock, phpunit.xml (10.5 schema, source filter,
renamed static-backup setting, removed unsupported conversion attributes), and
`tests/Unit/Laravel11CompatibilityTest.php` (four database-independent integration
checks). Existing tests were not removed or weakened. No middleware, route,
exception-handler, scheduler, queue/job, event/listener, mail, filesystem, model,
factory or survey-rule source change was required by the inspected upgrade APIs.

## Verification

| Command/check | Result |
| --- | --- |
| Constrained Composer dry runs and updates | Final resolution succeeds; no platform overrides. |
| `composer --no-plugins install --no-interaction --no-progress` | Exit 0; nothing to install/update/remove; post-autoload discovery and storage-link script succeed. |
| `composer validate --no-check-publish` | Exit 0; only existing exact dev-branch warnings for SIRS. |
| `composer check-platform-reqs --lock` | Exit 0; PHP 8.4.16 and every listed extension/API requirement pass. |
| Installed/lock version and source-reference comparison | Zero divergence. |
| `composer --no-plugins dump-autoload` | Exit 0; package discovery succeeds, including both SIRS providers. |
| `php artisan --version` | Exit 0: Laravel Framework 11.57.0. |
| `php artisan about` | Exit 0; application/config bootstrap succeeds. |
| `php artisan route:list --json` | Exit 0; 145 routes in local debug environment, zero admin/elFinder/Basset routes. |
| `php artisan view:cache` | Exit 0; Blade templates compile. |
| `php artisan schedule:list` | Exit 0; volunteers:notify-followup at 01:00 and applications:clean at 00:01. |
| `php artisan help db:import` | Exit 0; command available, import not run. |
| Isolated config cache build and cached bootstrap | Exit 0; config cache used and then cleared. |
| `php -l` over tracked non-Blade PHP plus new PHP files | 486 files, 0 syntax failures, 0 lint deprecations. |
| `php vendor/bin/phpunit tests/Unit/Laravel11CompatibilityTest.php --no-progress` | Exit 0: 4 tests, 23 assertions. Final run has no startup deprecation output. |
| `php vendor/bin/phpunit --filter 'CurationGroupDeleteTest\|TakeCustomSurveyTest\|ApplicationTest\|LastLoginCaptureTest' --stop-on-error --no-progress` | Exit 2: 1 test attempted, 0 assertions, 1 error, SQLSTATE 1049 Unknown database 'testing'. Remaining selected tests and full suite not run. |
| Direct SIRS SurveyDocument parsing/validation | All four top-level XML files pass. |
| `git diff --check` | Pass. |

The earlier Phase 1 report counted 144 routes under its testing-environment probe;
the current local debug route list includes package debug routes and is not the
same environment. No application route files changed.

Intermediate checks: an initial PHPUnit invocation raced the Composer autoload
rebuild and failed to find PHPUnit's new Application class; after installation
completed, the checks above passed. An isolated cache probe using an absolute
Windows drive path failed because Laravel treated it as relative; repeating with
an isolated workspace-relative cache path passed. No configuration-path workaround
was added to application code. Initial startup deprecations were resolved with
the five targeted package updates described above.

## Deferred issues and verification limits

- Populate a dedicated test database and run the existing business suite and
  historical migrations before deployment. No SQLite substitution or application
  behavior change was made to conceal the missing MySQL test database.
- Complete real session login, OAuth bearer/refresh/password/client-credential
  smoke tests, survey persistence/finalization/report exports, queue processing
  and mail delivery in staging. Focused tests and static inspection do not replace
  those checks. No email/Slack notification or import was triggered.
- Composer reports remaining security advisories; the package audit is recorded
  below. No unrelated security/authorization cleanup was included.
- SIRS still has legacy code such as dynamic properties, `$dates`, an observer's
  `finalize_at` spelling, old import shell handling and broad framework constraints.
  These were not redesigned. Passing metadata/boot checks does not certify all
  execution paths as warning-free under PHP 8.4.
- OAuth schema reconciliation, admin replacement, survey product redesign,
  Vue 2/Mix migration, wholesale factory/testing modernization, unrelated cleanup,
  and Laravel 12/13 are deferred.

## References

- [Laravel 11 upgrade guide](https://laravel.com/docs/11.x/upgrade)
- [Passport 12 upgrade guide](https://github.com/laravel/passport/blob/12.x/UPGRADE.md)

The dependency decisions also use installed/locked Composer requirements, rather
than assuming that a package's broad Laravel constraint proves runtime support.

## Complete lock-change classification

| Package | Old | New | Category |
| --- | --- | --- | --- |
| barryvdh/laravel-debugbar | v3.9.2 | v3.16.5 | Required framework compatibility |
| beyondcode/laravel-dump-server | 1.9.0 | 2.1.0 | Required framework compatibility |
| cocur/slugify | v4.5.1 | v4.7.1 | Required PHP compatibility |
| cviebrock/eloquent-sluggable | 10.0.0 | 11.0.1 | Required framework compatibility |
| doctrine/instantiator | 2.0.0 | removed | Transitive |
| dragonmantank/cron-expression | v3.3.3 | v3.6.0 | Transitive |
| graham-campbell/result-type | v1.1.2 | v1.2.0 | Transitive |
| guzzlehttp/guzzle | 7.8.1 | 7.15.5 | Transitive |
| guzzlehttp/promises | 2.0.2 | 2.5.3 | Transitive |
| guzzlehttp/psr7 | 2.6.2 | 2.13.1 | Transitive |
| lab404/laravel-impersonate | 1.7.4 | 1.7.8 | Required framework compatibility |
| laravel/framework | v10.38.1 | v11.57.0 | Required framework compatibility |
| laravel/helpers | v1.7.0 | v1.8.3 | Required PHP compatibility |
| laravel/legacy-factories | v1.3.2 | v1.4.2 | Required framework compatibility |
| laravel/passport | v11.10.0 | v12.4.3 | Required framework compatibility |
| laravel/prompts | v0.1.13 | v0.3.25 | Transitive |
| laravel/slack-notification-channel | v2.5.0 | v3.10.0 | Required framework compatibility |
| laravel/tinker | v2.8.2 | v2.11.1 | Required framework compatibility |
| laravel/ui | v4.3.0 | v4.6.3 | Required framework compatibility |
| lcobucci/clock | 3.2.0 | 3.3.1 | Required PHP compatibility |
| lcobucci/jwt | 5.2.0 | 5.6.0 | Required PHP compatibility |
| league/commonmark | 2.4.1 | 2.10.3 | Transitive |
| league/flysystem | 3.23.0 | 3.36.0 | Transitive |
| league/flysystem-local | 3.23.0 | 3.35.3 | Transitive |
| league/uri | 7.4.0 | 7.8.1 | Transitive |
| league/uri-interfaces | 7.4.0 | 7.8.1 | Transitive |
| lorisleiva/laravel-actions | v2.7.1 | v2.12.0 | Required framework compatibility |
| lorisleiva/lody | v0.4.0 | v0.7.1 | Transitive |
| maximebf/debugbar | v1.19.1 | removed | Transitive |
| mockery/mockery | 1.6.7 | 1.6.15 | Required PHP compatibility |
| monolog/monolog | 3.5.0 | 3.12.1 | Required PHP compatibility |
| mpdf/mpdf | v8.2.2 | v8.3.1 | Required PHP compatibility |
| myclabs/deep-copy | 1.11.1 | 1.14.0 | Transitive |
| nesbot/carbon | 2.72.1 | 2.73.0 | Transitive |
| nette/schema | v1.2.5 | v1.3.6 | Required PHP compatibility |
| nette/utils | v4.0.3 | v4.1.5 | Required PHP compatibility |
| nikic/php-parser | v4.18.0 | v5.9.0 | Transitive |
| nunomaduro/collision | v6.4.0 | v8.4.0 | Required framework compatibility |
| nunomaduro/termwind | v1.15.1 | v2.3.1 | Transitive |
| phar-io/manifest | 2.0.3 | 2.0.4 | Transitive |
| php-debugbar/php-debugbar | added | v2.2.6 | Transitive |
| phpoption/phpoption | 1.9.2 | 1.10.0 | Transitive |
| phpunit/php-code-coverage | 9.2.29 | 10.1.16 | Transitive |
| phpunit/php-file-iterator | 3.0.6 | 4.1.0 | Transitive |
| phpunit/php-invoker | 3.1.1 | 4.0.0 | Transitive |
| phpunit/php-text-template | 2.0.4 | 3.0.1 | Transitive |
| phpunit/php-timer | 5.0.3 | 6.0.0 | Transitive |
| phpunit/phpunit | 9.6.15 | 10.5.66 | Required framework compatibility |
| psy/psysh | v0.11.22 | v0.12.24 | Transitive |
| sebastian/cli-parser | 1.0.1 | 2.0.1 | Transitive |
| sebastian/code-unit | 1.0.8 | 2.0.0 | Transitive |
| sebastian/code-unit-reverse-lookup | 2.0.3 | 3.0.0 | Transitive |
| sebastian/comparator | 4.0.8 | 5.0.5 | Transitive |
| sebastian/complexity | 2.0.2 | 3.2.0 | Transitive |
| sebastian/diff | 4.0.5 | 5.1.1 | Transitive |
| sebastian/environment | 5.1.5 | 6.1.0 | Transitive |
| sebastian/exporter | 4.0.5 | 5.1.4 | Transitive |
| sebastian/global-state | 5.0.6 | 6.0.2 | Transitive |
| sebastian/lines-of-code | 1.0.3 | 2.0.2 | Transitive |
| sebastian/object-enumerator | 4.0.4 | 5.0.0 | Transitive |
| sebastian/object-reflector | 2.0.4 | 3.0.0 | Transitive |
| sebastian/recursion-context | 4.0.5 | 5.0.2 | Transitive |
| sebastian/resource-operations | 3.0.3 | removed | Transitive |
| sebastian/type | 3.2.1 | 4.0.0 | Transitive |
| sebastian/version | 3.0.2 | 4.0.1 | Transitive |
| spatie/laravel-activitylog | 4.7.3 | 4.12.3 | Required framework compatibility |
| spatie/laravel-package-tools | 1.16.1 | 1.93.3 | Transitive |
| symfony/console | v6.4.1 | v7.4.20 | Transitive |
| symfony/error-handler | v6.4.0 | v7.4.20 | Transitive |
| symfony/event-dispatcher | v7.0.0 | v7.4.17 | Transitive |
| symfony/finder | v6.4.0 | v7.4.20 | Transitive |
| symfony/http-foundation | v6.4.0 | v7.4.20 | Transitive |
| symfony/http-kernel | v6.4.1 | v7.4.20 | Transitive |
| symfony/mailer | v6.4.0 | v7.4.19 | Transitive |
| symfony/mime | v6.4.0 | v7.4.19 | Transitive |
| symfony/polyfill-intl-grapheme | v1.28.0 | v1.43.0 | Transitive |
| symfony/polyfill-php83 | v1.28.0 | v1.43.0 | Transitive |
| symfony/polyfill-php85 | added | v1.43.0 | Transitive |
| symfony/process | v6.4.0 | v7.4.19 | Transitive |
| symfony/psr-http-message-bridge | v2.3.1 | v7.4.8 | Required framework compatibility |
| symfony/routing | v6.4.1 | v7.4.20 | Transitive |
| symfony/string | v7.0.0 | v7.4.19 | Transitive |
| symfony/translation | v6.4.0 | v6.4.44 | Required PHP compatibility |
| symfony/translation-contracts | v3.4.0 | v3.7.1 | Required PHP compatibility |
| symfony/uid | v6.4.0 | v7.4.20 | Transitive |
| symfony/var-dumper | v6.4.0 | v7.4.18 | Transitive |
| theseer/tokenizer | 1.2.2 | 1.3.1 | Transitive |
| venturecraft/revisionable | 1.40.0 | 1.43.0 | Required framework compatibility |
| vlucas/phpdotenv | v5.6.0 | v5.7.0 | Transitive |
| voku/portable-ascii | 2.0.1 | 2.1.1 | Transitive |
| webmozart/assert | 1.11.0 | removed | Transitive |

Category totals (including additions/removals): Required framework compatibility: 16, Required PHP compatibility: 11, Transitive: 64.

Metadata-only refresh: firebase/php-jwt URLs; version and commit unchanged.

## Remaining Composer audit findings

`composer audit --locked --format=json` exits 1 with 15 advisories across five packages. No abandoned packages reported. This phase does not claim a clean security audit.

| Package | Advisory | Severity | Title |
| --- | --- | --- | --- |
| firebase/php-jwt | PKSA-y2cr-5h3j-g3ys | low | php-jwt contains weak encryption |
| laravel/framework | PKSA-d5tc-s1qs-h781 | low | Laravel: XSS in Debug Page Information |
| laravel/framework | PKSA-m5cs-t1y6-qpcs | medium | Laravel Framework: Temporary Signed URL Path Confusion |
| laravel/framework | PKSA-3r5d-mb8f-1qw9 | high | Laravel Framework: CRLF injection in default email rule |
| laravel/framework | PKSA-mdq4-51ck-6kdq | unrated | Laravel CRLF injection in default email rule |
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

PHP 8.2 metadata check: `composer prohibits php 8.2.0 --locked` reports no installed package with an incompatible PHP constraint. Actual runtime verification used PHP 8.4.16 only.

## Git review snapshot

Full workspace status (includes the four pre-existing user changes):

```text
 M README.MD
 M app/Providers/AppServiceProvider.php
 M app/Providers/AuthServiceProvider.php
 M composer.json
 M composer.lock
 M config/hashing.php
 M database/migrations/0000_00_00_000001_create_survey_rsp_Application_1.php
 M database/migrations/0000_00_00_000001_create_survey_rsp_priorities_1.php
 M database/migrations/0000_00_00_000001_create_survey_rsp_volunteer_six_month_1.php
 M database/migrations/0000_00_00_000001_create_survey_rsp_volunteer_three_month_1.php
 M phpunit.xml
?? "CCDB Modernization Phase 1 Remove Backpack.md"
?? "CCDB Modernization — Phase 0 Repositor.md"
?? Documentation/admin-restoration.md
?? Documentation/laravel-11-upgrade.md
?? app/Console/Commands/CreateSurveyMigrationsFromDocument.php
?? tests/Unit/Laravel11CompatibilityTest.php
```

`git diff --stat` (Git does not include untracked files in this statistic):

```text
 README.MD                                          |    4 +-
 app/Providers/AppServiceProvider.php               |    3 +
 app/Providers/AuthServiceProvider.php              |    3 +
 composer.json                                      |   12 +-
 composer.lock                                      | 2946 ++++++++++----------
 config/hashing.php                                 |    3 +
 ...0_00_000001_create_survey_rsp_Application_1.php |    2 +-
 ...00_00_000001_create_survey_rsp_priorities_1.php |    4 +-
 ...001_create_survey_rsp_volunteer_six_month_1.php |    4 +-
 ...1_create_survey_rsp_volunteer_three_month_1.php |    2 +-
 phpunit.xml                                        |   11 +-
 11 files changed, 1533 insertions(+), 1461 deletions(-)
```

Additional Phase 2 files shown as untracked above: the survey migration command adapter, focused compatibility tests, and this report. No changes are staged and no commit was created.
