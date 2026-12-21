# Phase 5: Laravel 13 backend stabilization

Review date: 2026-10-12. This phase used the existing Phase 4 working tree, including its developer staging. **Recommendation: targeted backend remediation before freezing the backend or starting frontend modernization.** The framework boots and the focused compatibility checks pass, but historical OAuth schema support is incomplete for client creation/personal token issuance, the default deployment image names an unsupported PHP runtime, and the business suite still lacks its test database.

No application authentication changes, schema migrations, dependency updates, production operations, key generation, credential changes, or frontend changes were made in this phase. Database operations were read-only connection/schema checks. The new tests mock database repositories and never persist tokens or clients.

## Backend baseline

| Component | Verified result |
| --- | --- |
| Laravel | 13.35.0, source `a413a9da94884e5e9d58f4e6612884f712827804` |
| PHP requirement | `^8.3`; verification CLI is PHP 8.4.16 |
| Passport | 13.9.0, source `fe069acef0e1be32fbd80d33304f7affaa85f0f1` |
| Composer | 2.8.11; ordinary `composer install --no-interaction --no-progress` passed, including scripts |
| SIRS dbimport | `2.0.x-dev`, `da1554d44ef6d7c8b8dc5e967972c4a052c3e20f` |
| SIRS surveys | `4.0.x-dev`, `e1b56611e1f54d07c30b73970568b9f10e536fe7` |
| Dependency consistency | Installed versions/source references match the lock; Composer files unchanged from Phase 5 start |
| Backpack | Absent from installed/locked dependencies |
| Frontend | Vue 2 and all frontend source, dependencies, manifests and generated assets unchanged |

`composer validate --no-check-publish` passed with the existing warnings about the two SIRS development-branch constraints. `composer check-platform-reqs --lock` passed without ignoring requirements. Install exercised package discovery and the existing storage-link script. This is a local installed-lock verification, not a fresh production-image build.

## Passport 13 review

| Phase 4 file/change | Assessment |
| --- | --- |
| `app/User.php`: implements `OAuthenticatable` | Required by Passport 13's typed user contract; existing `HasApiTokens` provides the behavior. No authorization-policy or role changes. |
| `AuthServiceProvider::register()` | Integer client IDs and legacy JSON API routes must be selected before Passport boots. Device-code grant stays disabled, avoiding a new grant and new table requirement. Custom client model registration is required for the historical grant mapping. |
| `AuthServiceProvider::boot()` | Explicit password-grant enablement preserves the previously enabled flow; consent view restores Passport's removed bundled UI; repository binding retains existing secrets. Existing policies remain. Route registration is not evidence that every database-backed management operation works. |
| `PassportClient::grantTypes()` | For historical rows without explicit `grant_types`, reproduces Passport 12 bridge eligibility: authorization code for neither password nor personal clients; client credentials for confidential clients; password/personal grants controlled by their old flags; refresh eligible. It deliberately retains client-credentials support even for user-owned confidential clients, which Passport 13's default inference would restrict. That preserves prior eligibility rather than adding a new grant. Server-level grant enablement still applies; implicit and device grants are not enabled by this adapter. |
| Explicit `grant_types` | Delegated to Passport 13 and authoritative. The historical schema has no such column. If a deployment has already added it, inspect its values and old flags together: inconsistent explicit grants and flags are not proven equivalent to Passport 12's combined checks. Do not backfill grants by blindly copying the fallback list. |
| `PassportClientRepository::validateClient()` | Active-client lookup; missing/empty secrets rejected; recognized password hashes checked by Laravel's hasher; legacy plaintext checked with `hash_equals`. The stored hash itself does not authenticate as the secret. Validation never saves or rehashes a client. The OAuth server separately enforces grant eligibility through the bridge client. Newly assigned client secrets use Passport's hashing mutator. Tests exercise both formats and rejection. |
| `VerifyCsrfToken` | Extends Laravel 13's `PreventRequestForgery`; origin shortcut disabled so even same-origin writes still need the existing CSRF token. The inherited safe-method/exemption behavior remains. No CSRF bypass was added. |
| `auth/oauth/authorize.blade.php` | Restored stock Passport 12 consent form; escaped client/scope output; CSRF fields, state, client and authorization token retained; POST approval and DELETE denial. The new test resolves Passport's registered response contract, rather than only rendering a template directly. |

These adapters are appropriate for existing integer-ID clients and the tested authentication paths. They **do not make the entire historical OAuth schema compatible** with every Passport 13 management operation. No adapter was changed in Phase 5. No `passport:hash`, secret rewrite, grant expansion, Sanctum switch or security-check bypass was performed.

## Client-ID collision risk

In `vendor/laravel/passport/src/Guards/TokenGuard.php`, `authenticateViaBearerToken()` first validates the signed access token and active client/provider, then rejects user authentication when:

```php
empty($oauthUserId)
    || ($oauthUserId === $psr->getAttribute('oauth_client_id')
        && $client->hasGrantType('client_credentials'))
```

It returns before user-provider lookup. Normal JWT claims supply string IDs, so integer database columns do not avoid the strict equality. A client-credentials token represents the client and must never authenticate a coincidentally numbered human user.

The condition does not inspect the token's original grant. **Password-grant tokens are affected too**, as the new test reproduces with user `7` and client `7`; refreshing that token retains the collision. Authorization-code and personal-access bearer tokens are also subject to the same condition whenever their resolved client permits `client_credentials`. Cookie authentication uses a different path and is unaffected. Equal IDs can therefore produce a correctly signed token which the human-user guard refuses.

Both historical tables allocate integer IDs independently. On a fresh seeded local database, `UsersTableSeeder` creates low-numbered users (including the programmer at ID 1); OAuth client IDs also start low. No OAuth seeder guarantees disjoint IDs. Existing Phase 4 grant tests used client 7/user 123 and could not expose this. These are reasons to check deployment data, not evidence that production contains an affected pair.

Repository searches found no configured machine-only API routes or declared server-to-server clients. This cannot establish that externally provisioned clients do not exist. Existing confidential clients are eligible for client credentials under the legacy rules. Passport's `CheckToken` can validate such a signed token and scopes without authenticating a human, as the new test demonstrates; it also accepts user tokens and is **not** a machine-only authorization policy. No route middleware was changed.

Run the following with a read-only account on the intended deployment database. This is a review recipe; it was not run against production. First inspect the schema:

```sql
SELECT DATABASE() AS inspected_database;
SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('oauth_clients', 'oauth_access_tokens',
                    'oauth_refresh_tokens', 'oauth_auth_codes',
                    'oauth_personal_access_clients')
ORDER BY TABLE_NAME, ORDINAL_POSITION;
```

For the **historical schema without `grant_types`**, this finds active confidential clients sharing a human ID and counts their currently unexpired, unrevoked human tokens:

```sql
SELECT c.id AS client_id, u.id AS user_id,
       c.password_client, c.personal_access_client,
       COUNT(t.id) AS current_user_tokens
FROM oauth_clients AS c
JOIN users AS u ON u.id = c.id
LEFT JOIN oauth_access_tokens AS t
  ON t.client_id = c.id AND t.user_id = u.id
 AND t.revoked = 0 AND t.expires_at > CURRENT_TIMESTAMP
WHERE c.revoked = 0 AND c.secret IS NOT NULL AND c.secret <> ''
GROUP BY c.id, u.id, c.password_client, c.personal_access_client
ORDER BY c.id;
```

No secret, token value, name or email is returned. Zero current tokens does not exclude a future collision or an otherwise valid legacy token with a null stored expiry; the ID pair itself requires review. Revoked users/soft-delete rules, provider differences and historical data can make this a conservative candidate list.

For a deployment with explicit grant storage, use the application model's actual grant interpretation instead, in Tinker under read-only credentials:

```php
\Laravel\Passport\Passport::client()->newQuery()
    ->where('revoked', false)->orderBy('id')
    ->chunkById(100, function ($clients) {
        foreach ($clients as $client) {
            if ($client->hasGrantType('client_credentials')
                && \App\User::query()->whereKey($client->getKey())->exists()) {
                echo json_encode(['client_id' => $client->getKey(),
                    'user_id' => $client->getKey()]).PHP_EOL;
            }
        }
    });
```

Before deployment, inventory actual client owners and grant usage, run these checks, and exercise affected flows in staging. If collisions are used, design a reviewed client/grant migration and token reissuance plan. Do not remove the guard condition, cast IDs to evade it, remove all client-credentials eligibility, or renumber live records without understanding consumers.

## OAuth schema review

Compared repository migrations with the installed Passport 13 migrations, model and `ClientRepository`. Production schema may differ; inspect it before deciding what to migrate.

| Difference | Classification and consequence |
| --- | --- |
| Missing `oauth_clients.provider` | **Future migration before production use of client creation or personal-access issuance, if absent in deployed schema.** Passport 13 `ClientRepository::create()` always inserts `provider`, even null, and `personalAccessClient()` queries it. Both fail on the historical table. Existing bearer/password lookup can read a missing attribute as null. This is a concrete incompatibility in retained management paths, not a requirement merely to boot Laravel. |
| Integer client PK/FKs versus new UUID client IDs | **Compatible as-is** with `Passport::$clientUuids = false`. Preserve existing IDs and relationships. UUID conversion is unnecessary and would require coordinated token/client migration. |
| `secret VARCHAR(100) NOT NULL` versus nullable 255 | **Compatible for existing plaintext secrets and default bcrypt hashes; validate staging.** Existing 40-character secrets and 60-character bcrypt hashes fit. **Future migration before public-client creation** because Passport writes null; also review width before changing hash algorithm/options. No widening or nullability migration added here. |
| Legacy `redirect` versus `redirect_uris` | **Compatible as-is** through Passport's legacy accessor and repository column detection; validate actual redirect matching in staging. |
| `password_client` / `personal_access_client`, no `grant_types` | **Compatible for legacy grant eligibility through the adapter; staging validation required** for real grant inventories and collisions. Explicit grant storage is a possible future reconciliation, not an automatic backfill in this phase. |
| `user_id` ownership versus `owner_type` / `owner_id` | **Compatible as-is** through Passport's legacy ownership handling; no polymorphic-owner migration required for existing users. |
| `oauth_personal_access_clients` link table | **Irrelevant to Passport 13's client selection**; selection now uses the clients table, provider and grant eligibility. Keep the historical table/data; no reason to drop it here. Validate existing personal clients after provider reconciliation. |
| Access/auth/refresh token ID strings up to 100 versus new CHAR(80) | **Compatible as-is**: old fields can hold current generated IDs. No shortening required. |
| Older integer user/client columns versus new bigint user/UUID client columns; auth-code index differences | **Validate staging** for actual ID range, relationship types, indexes and query load. Retain matching integer client IDs; widening is not needed just for the tested runtime. |
| Token scopes, revoked flags, timestamps, nullable expirations | **Compatible in the inspected historical definitions**; inspect deployed contents and expiry/revocation behavior in staging. |
| Missing device-code table | **Irrelevant to current usage**, because device-code grant is explicitly disabled. |

**No new migration is required to run the verified existing login/password/bearer/refresh paths, and no migration was added.** A deployment still using the historical client table needs targeted schema reconciliation before claiming full support for the retained client-creation and personal-access issuance routes. This phase does not declare those endpoints production-ready or copy Passport's fresh UUID migrations over existing tables.

## Remaining security advisories

`composer audit --locked --format=json` returned exit 1: four advisories affecting three packages, no abandoned packages. Package versions remain unchanged.

| Package / advisory | Chain and applicability | Recommended action |
| --- | --- | --- |
| `firebase/php-jwt` 6.10.0; CVE-2025-45769 / PKSA-y2cr-5h3j-g3ys; **low** | Direct dependency Passport 13.9 requires `^6.4\|^7.0`. Passport uses it for first-party cookie JWTs; OAuth bearer signing/verification uses the League/lcobucci path. The advisory concerns insufficient key-size enforcement. The local cookie signing key meets the HS256 32-byte minimum; production key strength is unverified. | Version 7.0.0 adds enforcement; a compatible 7.x exists. It is a major change to this transitive library, not a Laravel/Passport major change. Verify deployed key sizes and repeat cookie tests during a targeted update. Do not rotate keys automatically. [Maintainer release](https://github.com/firebase/php-jwt/releases/tag/v7.0.0). |
| `setasign/fpdi` 2.6.0; CVE-2025-54869 / PKSA-p3w6-ybvq-zfbx and CVE-2026-45802 / PKSA-37cw-b473-k9np; **medium** | Direct dependency `mpdf/mpdf` 8.3.1 requires `^2.1`. Advisory paths parse crafted imported PDFs, causing memory exhaustion/loops. CCDB's certificate action renders local HTML with mPDF; no `setSourceFile` / imported-page path was found in app/SIRS code. Storing uploaded files does not itself invoke FPDI parsing. No vulnerable parser invocation established, but this is not a guarantee about all future uses. | Compatible 2.6.7+ fixes both; schedule a narrow patch update and certificate regression. [2025 maintainer advisory](https://github.com/Setasign/FPDI/security/advisories/GHSA-jxhh-4648-vpp3), [2026 advisory](https://github.com/Setasign/FPDI/security/advisories/GHSA-2mgw-7q6p-8grg). |
| `symfony/polyfill-intl-idn` 1.28.0; CVE-2026-46644 / PKSA-dwsq-ppd2-mb1x; **low** | Direct dependency Laravel brings `egulias/email-validator` and `symfony/mime`, which use IDN handling. The polyfill mishandles certain ASCII-only `xn--` labels. Local PHP lacks native `intl`, so the fallback is relevant to validation/mail address processing. No CCDB hostname allowlist/SSRF exploit was demonstrated. | Compatible 1.38.1+ fixes it; update with email/domain regression checks. Confirm native `intl` presence separately on each deployed runtime. [Symfony advisory](https://symfony.com/cve-2026-46644). |

A registry-backed **dry run only** of:

```text
composer update firebase/php-jwt setasign/fpdi symfony/polyfill-intl-idn --dry-run --no-scripts --no-interaction --no-progress
```

resolved JWT 7.2.1, FPDI 2.6.8, IDN polyfill 1.43.0 and removal of obsolete `symfony/polyfill-php72`. No other packages needed changes, including Laravel, Passport and SIRS. This establishes constraint compatibility, not runtime compatibility. Composer's dry-run audit still reports the unchanged installed/locked vulnerable baseline; no fix is claimed as installed. Remediation is justified and can be scoped within the recommended next backend phase.

## SIRS status

Both package providers load. All 144 route definitions (methods, URI, name and action) match Phase 4, including survey routes. No package or application survey code changed.

| Survey XML | Questions | Generated migration SHA-256 (unchanged) |
| --- | ---: | --- |
| `application.xml` | 52 | `57e6cd8d48b16d391d602d0f3becd5ec8104ea1d55eea5c06e8d42e2bc8606e7` |
| `priorities.xml` | 20 | `f15785231b20b8bf3b416483befdc87981185e602f6a6a123869f9fdb8f0a78b` |
| `six_month_volunteer.xml` | 10 | `8ff17ab750e3ae691451beda5c82a8598d5923775a71613b764ce2df80a8de5e` |
| `three_month_volunteer_followup.xml` | 23 | `32b8cfc16f6a0ed967adbe463f6f1fd77b44aafb3f948551e34e0d8766bae2f9` |

All four documents parse and validate. Migration text was generated in memory, not written/executed. Existing compatibility tests verify dynamic response model boot, validators, response observer registration, finalization with Carbon dates, serialized date handling and report date formatting. Read-only native `Schema::getIndexes()` succeeded on local response tables with 6/5/5/5 indexes respectively. End-to-end survey persistence still needs the business test database; these checks do not establish full workflow coverage.

## Test database setup

The read-only `testing` connection attempt still returns MySQL error **1049 (unknown database)**. The business suite was not run against a substitute database. No database was created, seeded, imported or migrated.

`config/database.php` defines a MySQL `testing` connection, default database `testing`, selected by `DB_TEST_DATABASE`. Host defaults to `database`, with shared `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SOCKET` and optional `MYSQL_ATTR_SSL_CA`. Both normal and testing connections accept `DATABASE_URL`, which can override individual settings. Phase 5 forces the PHPUnit connection to `testing` and clears that URL. It also corrects `MAIL_DRIVER` to `MAIL_MAILER=array`, the setting actually read by CCDB. These guards do not validate the database name/server or override a prebuilt Laravel config cache.

The Docker initialization script uses the different variable **`DB_DATABASE_TEST`**, which Compose sets to `testing`. Laravel uses **`DB_TEST_DATABASE`**. The script creates an empty test database only during MySQL initialization; it does not populate its schema/reference data. Do not delete an existing Docker volume to trigger initialization.

Use the following preparation procedure later, with explicit authorization to create the isolated database. None of these provisioning operations were executed in this phase.

1. Use a separate checkout/runtime and disposable storage, with no production credentials, shared storage mounts, queue workers or scheduler. Use an isolated MySQL server where possible. Have its administrator create `testing` with `utf8mb4` / `utf8mb4_unicode_ci` and a dedicated user granted access **only to `testing.*`**. The restricted grant is essential even if a configuration mistake selects another connection.
2. Obtain a trusted, sanitized CCDB fixture dump containing schema, completed migration ledger, survey registrations/response tables and the reference data below. No dump is checked in. The README explicitly recommends an existing dump because seeding has accumulated technical debt. Remove real user/volunteer information and live OAuth tokens/secrets; supply deterministic test fixtures where needed. Review the dump for cross-database `USE`, `CREATE DATABASE`, qualified table writes, `DEFINER`, grants, triggers and routines before importing. Use a dump whose migration ledger matches its schema.
3. Import only into the new isolated database using the restricted user. For example, open `mysql --host=127.0.0.1 --port=3306 --user=ccdb_test --password --database=testing`; verify `SELECT DATABASE();`, then use the MySQL client's `SOURCE C:/path/to/reviewed-ccdb-test-fixture.sql;`. Never point this step at the developer's existing CCDB database. Decompress a reviewed `.sql.gz` separately. Import is not wrapped by test transactions.
4. In that checkout, create a private `.env.testing` using the template below. Use a test-only APP_KEY and test-only Passport RSA key pair; provision these only in the disposable environment. Existing local compatibility tests used the available local keys without changing them. Do not copy production keys into a test fixture or run `composer setup` (it generates keys and runs `migrate:fresh`).
5. Set `APP_ENV=testing` and `APP_CONFIG_CACHE=bootstrap/cache/testing-config.php` in the shell as well, with that cache file absent. Check for inherited shell variables that override `.env.testing`. Do not clear another application's shared caches. Run the read-only preflight below before any suite command. Do not run `migrate:fresh`, all seeders, or pending migrations blindly over the imported fixture.
6. Verify the schema/reference checklist, then run the focused tests, followed by `php vendor/bin/phpunit --no-progress --display-skipped` in the disposable checkout. Run serially first; parallel testing needs its own separately provisioned databases. Record failures and generated files before disposing of the environment. Avoid `composer test` here: its preparatory cache-clear commands can use the regular environment before PHPUnit isolation applies.

Example `.env.testing` (replace placeholders locally; never commit real secrets):

```dotenv
APP_ENV=testing
APP_DEBUG=false
APP_URL=http://localhost
APP_KEY=<test-only base64 key>
APP_CONFIG_CACHE=bootstrap/cache/testing-config.php
DB_CONNECTION=testing
DATABASE_URL=
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=testing
DB_TEST_DATABASE=testing
DB_USERNAME=ccdb_test
DB_PASSWORD=<isolated test password>
DB_SOCKET=
CACHE_DRIVER=array
SESSION_DRIVER=array
QUEUE_CONNECTION=sync
MAIL_MAILER=array
BROADCAST_DRIVER=log
DB_MAIL_LOG_CONNECTON=testing
```

`DB_MAIL_LOG_CONNECTON` is the actual spelling in `config/db_mail_log.php`. Keep mail/activity log connections on the isolated default database; inspect all configured custom connections. Provision test keys at the default `storage/oauth-private.key` / `storage/oauth-public.key` locations, or use `PASSPORT_PRIVATE_KEY` / `PASSPORT_PUBLIC_KEY` supported by `config/passport.php`. Unset unrelated webhook/service credentials. Keep the normal APP_ENV testing (not local) so development-account seeders do not run accidentally.

Read-only preflight after loading that environment, for example in `php artisan tinker --env=testing`:

```php
throw_unless(app()->environment('testing'), new \RuntimeException('Wrong environment'));
throw_if(app()->configurationIsCached(), new \RuntimeException('Unexpected config cache'));
throw_unless(config('database.default') === 'testing', new \RuntimeException('Wrong connection'));
throw_unless(config('mail.default') === 'array', new \RuntimeException('Mail is not isolated'));
throw_unless(config('cache.default') === 'array', new \RuntimeException('Cache is not isolated'));
throw_unless(config('session.driver') === 'array', new \RuntimeException('Session is not isolated'));
$db = \Illuminate\Support\Facades\DB::connection('testing');
throw_unless($db->selectOne('SELECT DATABASE() AS db')->db === 'testing',
    new \RuntimeException('Wrong database'));
echo "Isolation preflight passed\n";
```

Then `php artisan migrate:status --env=testing --database=testing` is read-only. Resolve unexpected pending migrations against the fixture before attempting the full suite. A `.env.testing` filename alone is insufficient when shell variables or cached config override it.

Required baseline and remaining uncertainty:

- All application migrations' resulting tables, including users, role/permission pivots, volunteer/assignment/curation relationships, training, attestations, uploads, preferences, mail/activity logs and the historical OAuth tables.
- `surveys` registrations and all four generated `rsp_*` tables. The early response migrations call application/SIRS models, so schema replay is not a sequence of independent DDL statements.
- `DatabaseSeeder` (namespace `Database\Seeders`, files in `database/seeds`) orders countries, genes, assignment statuses, roles/permissions, campaigns, curation activity types/activities, volunteer types/statuses, working groups, upload categories, curation groups, goals, interests, motivations, self-descriptions and aptitudes. Preferences are seeded by a migration. Tests/factories rely on these roles and fixed reference IDs/relationships; the aptitude seeder uses activity IDs 1–6, volunteer type IDs 1/2 and aptitude IDs 1–8. Validate the fixture against these seeders instead of blindly rerunning them over data.
- Users/Faqs seeders only run in the `local` environment; business tests normally create their users with factories. Do not switch the test environment to local to obtain seeded users.
- Fresh migration-plus-seed replay is **not validated** and is not an equivalent proven recipe. For example, `2020_04_01_161456_alter_table_aptitudes_add_is_active.php` uses an unqualified `AptitudesTableSeeder` on its populated-table branch, although the class is namespaced. Historical data migrations require a separate replay audit before promising a fresh-install baseline. A tested fixture dump is the current prerequisite, not something this phase fabricated.

`Tests\TestCase` uses `DatabaseTransactions` on the default connection and disables the application's CSRF middleware in its ordinary business tests. This does not roll back filesystem changes, external requests, work done on other connections, or queued work outside the transaction. The standalone compatibility tests extend Laravel's base test case instead and test real CSRF checks explicitly. Upload tests write/delete files; certificate generation creates PDFs and mPDF temporary files under storage; synchronous jobs/listeners can send notifications and write mail/activity logs. The corrected array mailer prevents SMTP delivery for normal mail paths, but is not a blanket external-service fake. Use disposable storage and unavailable external credentials, and preserve the fixture before testing. Do not run the scheduler or deployment notification during test setup.

## Deployment checklist

- Validate **PHP 8.3+** in web/FPM, CLI, queue and scheduler containers. The current Compose default `ghcr.io/clingen-data-model/cgwi-php-11.7-8.2:v1.1.6` names PHP 8.2 and is not a validated Laravel 13 image. Supply/rebuild a verified compatible image via `DOCKER_IMAGE`; no replacement tag was invented or deployed here. Local PHP 8.4 success does not certify the container.
- Install from the reviewed lock using production Composer settings (`install --no-dev --prefer-dist --optimize-autoloader`), without ignoring platform requirements. Run `composer check-platform-reqs --lock --no-dev` inside the actual image. Retain package discovery; if scripts are disabled in an image build, explicitly run `artisan package:discover` after deployment configuration is available. Never use `composer update` during deployment.
- Preserve the existing **APP_KEY**, Passport private/public key pair, client IDs/secrets and token records. All web/worker instances need consistent keys and storage. Do not run `passport:hash`, `passport:install`, force key generation, or credential rotation as upgrade steps. Mount existing key material with appropriate ownership/read permissions. A missing production key is a deployment configuration failure to investigate.
- Review `scripts/entrypoint.sh` before rollout: it automatically runs `migrate --force`, tries `passport:keys`, may generate APP_KEY when absent, and sends `notify:deployed`. It also installs with `--no-scripts`. Do not run it against production merely to test readiness. Ensure verified schema/migration state and preserved keys before permitting this existing automation.
- **This phase adds no migration.** Inspect actual OAuth schema and pending historical migrations; reconcile `provider` before retained client-creation/personal-token paths if missing, and secret nullability before public-client creation. Preserve integer IDs. Obtain staging evidence and backups before a separately reviewed migration. Do not publish/run Passport's fresh UUID migrations on existing tables.
- Run the collision inventory and real staging login, browser-cookie API, password/bearer/refresh, consent authorization-code flow, relevant client-management and personal-token checks. Authorization-code route/view coverage here does not replace a persisted authorization-code exchange. Inventory server-to-server clients before changing grant configuration.
- Build config/routes/views/events caches for the release after its environment/keys are available. Clear/rebuild application bootstrap caches deliberately; do not flush shared Redis blindly. A temporary config-cache/bootstrap check passed locally using a relative cache path; Windows drive-prefixed environment paths were not accepted by Laravel's cache-path resolution. Preserve expected session/cache serialization settings and Redis configuration.
- Gracefully restart long-running queue workers on the new release; ensure supervisor restart policy and failed-job handling. Verify the scheduler uses the same PHP/runtime/config and runs once at the intended cadence. `schedule:list` showed `volunteers:notify-followup` at 01:00 and `applications:clean` at 00:01 (application timezone UTC); jobs were not executed.
- Preserve shared uploads, certificates, OAuth keys and public-storage link. Make `storage` (including framework/cache/session/view/log and PDF temporary directories) and `bootstrap/cache` writable by the application user; private keys should not be publicly served. Confirm file ownership across queue/web containers.
- Platform checks cover the lock's extension requirements: DOM, fileinfo, filter, GD, hash, JSON, libxml, OpenSSL, PCRE, Phar, session, sodium, tokenizer, XML/XMLReader/XMLWriter, ZIP and zlib, with ctype/mbstring polyfills accepted locally. Also provide **PDO MySQL** for CCDB, SimpleXML for surveys, and the configured Redis transport (Predis is installed; native redis is not inherently required). Validate native intl availability and any Linux worker extensions such as pcntl needed by the worker configuration. Run checks in every runtime, not just developer CLI.
- Complete the isolated business suite and staging smoke checks before declaring the backend frozen. Resolve or explicitly review the documented advisories through the narrow remediation candidate, without mixing frontend changes into it.

## Verification

| Check | Result |
| --- | --- |
| Normal Composer install, validation, platform check | Passed; existing SIRS constraint warnings only |
| Composer audit | Four advisories / three packages; exit 1 documented above |
| Package discovery | Passed; SIRS providers loaded |
| Artisan version / about / route list | Passed; Laravel 13.35.0; 144 route definitions unchanged |
| `view:cache` / `schedule:list` | Passed; schedule listed without executing jobs |
| Config cache and cached bootstrap | Passed using isolated `bootstrap/cache/ccdb-phase5-config.php`; cleared that cache afterward |
| PHP syntax / whitespace | 484 PHP files under app, config, database, routes and tests passed lint; `git diff --check` passed |
| Inherited test environment | Isolation assertion passed with deliberately inherited `DB_CONNECTION=mysql`, nonempty `DATABASE_URL` and `MAIL_MAILER=smtp`; both PHPUnit server and environment database entries are forced because Laravel reads server variables first |
| Laravel 11/12/13 and new Passport tests | **19 tests, 127 assertions passed** |
| PHPUnit notices | 210 existing doc-comment metadata deprecations discovered when loading the full suite for a filter; no test failures. New test alone: 7 tests, 40 assertions, no deprecations. |
| SIRS XML / migration output / indexes | Passed as detailed above |
| Business suite | **Not covered**: test database unavailable (1049); no alternate database used |

Reproduce focused verification with:

```text
php vendor/bin/phpunit --filter "Laravel11CompatibilityTest|Laravel12CompatibilityTest|Laravel13CompatibilityTest|PassportStabilizationTest" --no-progress
```

Coverage includes real first-party cookie authentication/CSRF rejection, signed password and bearer tokens, client credentials without user impersonation, ambiguous password/refreshed token rejection, hashed-client issuance, legacy integer-user refresh payloads and rotation/replay rejection, invalid secrets, tampered signatures, retained authorization-code routes, and registered consent response output. Existing plaintext/hash validation tests also ensure credentials are not rewritten. Database repositories are mocked, so SQL persistence, production client inventory and full OAuth browser exchanges remain staging obligations.

## Recommended next phase

**Targeted backend remediation.** Address the deployment runtime/image, verify deployed OAuth schema and reconcile demonstrated missing-column/public-client issues according to actual usage, inventory and resolve used ID collisions without bypassing Passport, provision a safe test fixture and run the business suite, and apply/test the three narrowly compatible security updates. These are concrete readiness gaps. Do not start Vue modernization until that result is reviewed. None of that next phase was begun here.

## Git review

Phase 5 changes only:

- `phpunit.xml`: use/force `MAIL_MAILER=array`; force `DB_CONNECTION=testing` and clear inherited `DATABASE_URL` in both server and environment variables.
- `tests/Unit/PassportStabilizationTest.php`: seven database-independent regression tests.
- This report: findings, read-only collision checks, schema classifications, test setup and deployment requirements.

The pre-existing index was snapshotted and compared byte-for-byte using `git ls-files --stage -z`. It is unchanged. Pre-existing working-tree files were hash-compared: only `phpunit.xml` changed during Phase 5. Composer files, SIRS, authentication adapters and frontend files retain their starting hashes. All Phase 5 changes remain **unstaged and uncommitted**; earlier developer staging intentionally remains staged. Ordinary `git diff --stat` includes earlier modernization work and omits new untracked files, so it is not a Phase 5-only summary.

Final `git status --short` (including earlier work):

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
?? "CCDB Modernization \342\200\224 Phase 0 Repositor.md"
?? Documentation/admin-restoration.md
?? Documentation/laravel-11-upgrade.md
?? Documentation/laravel-12-upgrade.md
?? Documentation/laravel-13-backend-stabilization.md
?? Documentation/laravel-13-upgrade.md
?? app/Auth/
?? resources/lang/en.json
?? resources/views/auth/oauth/
?? tests/Unit/Laravel12CompatibilityTest.php
?? tests/Unit/Laravel13CompatibilityTest.php
?? tests/Unit/PassportStabilizationTest.php
```

Final `git diff --stat` (tracked unstaged changes across phases):

```text
 README.MD                                 |    4 +-
 app/Http/Middleware/VerifyCsrfToken.php   |    8 +-
 app/Providers/AuthServiceProvider.php     |   18 +
 app/User.php                              |    3 +-
 composer.json                             |   20 +-
 composer.lock                             | 4571 ++++++++++++++++-------------
 phpunit.xml                               |   18 +-
 tests/Unit/Laravel11CompatibilityTest.php |    2 -
 8 files changed, 2645 insertions(+), 1999 deletions(-)
```
