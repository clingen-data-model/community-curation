# Phase 6: PHP 8.4 runtime and deployment baseline

Reviewed 2026-10-13. CCDB now declares PHP `^8.4` and selects a verified shared PHP 8.4 image in Compose and a new Helm values override. Laravel remains 13.35.0 and Passport remains 13.9.0. All locked package versions and source references are unchanged. This is a repository baseline, not a deployment or certification of a running production container.

## Image selection and evidence

Selected image: **`ghcr.io/clingen-data-model/cgwi-php-13.2-8.4:v1.1.11`**.

This tag was not inferred solely from its name:

- The shared image repository's `v1.1.11` tag resolves to `adbeda6d2d16af25c15bb26d32e17efaf9aea3f4`. Its [release workflow](https://github.com/clingen-data-model/cgwi-php/blob/adbeda6d2d16af25c15bb26d32e17efaf9aea3f4/.github/workflows/docker-publish.yml) builds Debian 13.2 with PHP 8.3, 8.4 and 8.5, using the image name suffixes shown above. `13.2` identifies Debian, not Laravel.
- A read-only GHCR manifest request confirmed that this exact tag exists for Linux amd64 and arm64. The index digest observed was `sha256:826d0ba165f25cb2ac3612d1036a4daead4529e708944132756deb1aa30307be`.
- The amd64 image configuration declares `PHP_VERSION=8.4`, working directory `/srv/app`, entrypoint `bash`, and the same source revision/release label. The manifest was inspected without pulling or running a container. The image's exact PHP patch version and loaded extensions still need a runtime check; it is not claimed to contain local PHP 8.4.16.
- The [Dockerfile at that revision](https://github.com/clingen-data-model/cgwi-php/blob/adbeda6d2d16af25c15bb26d32e17efaf9aea3f4/Dockerfile) installs versioned CLI/FPM packages, sets the `php` alternative to that version, and supplies nginx/FPM configuration. A custom rebuild must pass `PHP_BUILD_VERSION=8.4`: the Dockerfile's default alone is 8.5.

The local GeneTracker checkout is not a consistent PHP 8.4 precedent: its app service references `cgwi-php-13.2-8.5:v1.1.11`, while nginx/queue/scheduler still reference the old PHP 8.2 image. No GeneTracker files were changed. CCDB history and current files did not provide an existing PHP 8.4 selection; the upstream release plus registry evidence establish this selection.

The selected tag is versioned but tags can move. Recheck its digest during rollout; record deployed `imageID` digests and use an immutable reference under the deployment team's existing image policy. No image was built, pushed or deployed in this phase.

## Architecture and every runtime reference

| Location | Role / finding / result |
| --- | --- |
| `docker-compose.yml`: app, nginx, scheduler, queue | All four previously defaulted to `ghcr.io/clingen-data-model/cgwi-php-11.7-8.2:v1.1.6`. All four now default to the verified PHP 8.4 image. `DOCKER_IMAGE` still overrides each consistently. |
| `scripts/entrypoint.sh` | Runs initialization/Artisan via unversioned `php`, then `php-fpm${PHP_VERSION} -F -O`. The verified image sets both CLI alternative and PHP_VERSION to 8.4. Commands are unchanged. |
| Compose nginx | Starts `/usr/sbin/nginx -g "daemon off;"` from the shared image. Upstream nginx points to `app:9000`; FPM listens on 9000. No nginx configuration change is needed for PHP 8.4. |
| Compose queue | Still waits for DB, then runs `php /srv/app/artisan queue:work --verbose --tries=3 --timeout=90`. |
| Compose scheduler | Still waits for DB, then runs `php artisan schedule:run --verbose --no-interaction` in its existing 60-second loop. No timing/workflow changes. |
| CLI commands | `docker compose run --no-deps --rm --entrypoint php app ...` uses the same app image. Host `php`/Composer can differ; validate them separately. |
| `.openshift/deploy.sh` | Uses the executing container/host's unversioned `php`; contains no image pin. Existing migrations, seeding and cache commands remain unchanged and were not executed. |
| `.openshift/queue/service.yaml`, `.openshift/scheduler/service.yaml` | Legacy Service objects, not pod/workload definitions; they select existing deployments and do not set runtime images. No evidence here of the actual deployed workload version. |
| `.openshift/crons/artisan-schedule-run.cron` | Legacy administrative recipe invokes `php artisan schedule:run` through an external OpenShift cron helper/deployment. Its helper image is not a PHP 8.4 application image. Audit whether this old path is still used; updating Compose cannot update its target deployment. Not executed or rewritten. |
| `.openshift/backup-cronjobs.yaml` and backup scripts | MySQL 8.0 backup/cleanup/S3 tooling, not PHP runtimes. Unchanged. |
| `.docker/mysql/db-init` | MySQL initialization, unrelated to PHP image selection; not executed. |
| `.docker.env` | Legacy Xdebug settings, no PHP image/version pin. Compose does not explicitly include it via `env_file`; no changes needed for the runtime pin. |
| `.github` / build configuration | Only issue templates in CCDB; no checked-in image Dockerfile, Helm chart, PHP build workflow, or application CI workflow was found. Image builds occur in the external shared repository. |
| README | Identifies the shared ClinGen PHP image and Helm chart. Added PHP 8.4 selection and rollout documentation links. |
| `.openshift/php84-values.yaml` (new) | An image-only override for the external chart; does not contain credentials, scheduler changes or deployment commands. |

No `DOCKER_IMAGE`, `PHP_VERSION` or `PHP_BUILD_VERSION` override was found in the current local `.env` or `.env.example`. These files were not modified. A shell, private deployment values file, or existing workload can still override the runtime; inspect effective configuration before rollout.

## Helm/OpenShift boundary

The [shared chart](https://github.com/clingen-data-model/cgwi-php-helm/tree/2f4bbfd57d37f36b83b1604a2d379c8479e427ba) was inspected at revision `2f4bbfd57d37f36b83b1604a2d379c8479e427ba`. Its default PHP image is **8.5**, not 8.4. The StatefulSet's app/nginx/queue containers and scheduler CronJob all consume `image.repository` and `image.tag`. Its clone job also needs review when rendering the installed chart. The current chart includes a separate Caddy image; changing the PHP override must not imply a chart/Caddy/MySQL upgrade.

Use `.openshift/php84-values.yaml` **after** private environment values so its image values win. Keep the existing approved chart version and verify that version's rendered templates use those keys. Private production values are held outside CCDB (the chart documents its protected `cgwi-configs` submodule); they and the live release were not available for inspection. No claim is made that production has changed.

Example offline review command, from a checkout of the approved chart version (substitute local paths):

```text
helm template <existing-release> <approved-chart-path> -f <private-environment-values> -f C:/xampp/htdocs/ccdb/.openshift/php84-values.yaml
```

Review the rendered output locally, including image references, without publishing embedded Secrets. Verify PHP app, worker, scheduler and any clone/init/deployment jobs use the PHP 8.4 image. Do not adopt upstream chart defaults or run a Helm upgrade merely to validate rendering. Helm is unavailable in this workspace, so a full chart render was not performed here.

## Composer requirement and compatibility

Laravel 13.35.0 declares PHP `^8.3`; Passport 13.9.0 declares `^8.2`. Neither requires CCDB to keep PHP 8.3 support. Retaining application `^8.3` would continue advertising/installing on PHP 8.3, contrary to the chosen deployment baseline. With no requested PHP 8.3 support obligation, the application requirement is now **`^8.4`**.

`^8.4` means PHP >=8.4.0 and <9.0, not exactly the 8.4 minor. The deployment image selects 8.4 explicitly; the reviewed lock further restricts what can actually be installed. In particular, OpenSpout 4.28.5 accepts 8.2/8.3/8.4 and excludes 8.5. Do not substitute the shared chart's PHP 8.5 default just because the root caret constraint permits it.

`composer update --lock --no-install --no-scripts --no-interaction --no-progress` refreshed only `content-hash` and `platform.php`. The `packages` and `packages-dev` arrays are byte-equivalent as parsed JSON, with all versions/source references unchanged. No broad update, platform override or ignored PHP requirement was used. SIRS revisions remain `da1554d44ef6d7c8b8dc5e967972c4a052c3e20f` (dbimport) and `e1b56611e1f54d07c30b73970568b9f10e536fe7` (surveys). Existing security advisories remain outside this phase.

All **122 production packages** were inspected for their locked PHP constraints. Distinguish install compatibility from evidence of upstream testing:

| Evidence category | Packages / interpretation |
| --- | --- |
| PHP 8.4 explicitly named in constraint | `cocur/slugify` 4.7.1, `dragonmantank/cron-expression` 3.6.0, `lcobucci/jwt` 5.6.0, `league/oauth2-server` 9.4.1, `mpdf/mpdf` 8.3.1, `openspout/openspout` 4.28.5. |
| Bounded range includes 8.4 | `nette/schema` 1.3.6 (`8.1 - 8.5`), `nette/utils` 4.1.5 (`8.2 - 8.5`). |
| Broad compatible range (112 packages) | Includes Laravel `^8.3`, Passport `^8.2`, Symfony components, Carbon, Spatie packages and older packages. Their constraints admit PHP 8.4; a broad constraint alone does not prove a dedicated 8.4 upstream test run. |
| No PHP constraint (2 packages) | `mpdf/psr-http-message-shim` 2.0.1 and `mpdf/psr-log-aware-trait` 3.0.0. No declared PHP conflict; not independent proof of full runtime support. |

Treat SIRS (`>=5.4.0` / `>=7.1.0`), Predis 1.1.10 (`>=5.3.9`), Parsedown 1.7.4 (`>=5.3.0`), Doctrine DBAL 3.7.2 (`^7.4 || ^8.0`), FPDI 2.6.0 (`^5.6 || ^7.0 || ^8.0`) and revisionable 1.43.0 (`>=5.4.0`) as constraint-compatible with limited explicit PHP 8.4 evidence. Existing focused tests provide CCDB-specific evidence for the exercised SIRS/auth/date paths, not blanket compatibility for all business behavior. No dependency was upgraded to improve this categorization.

## PHP extension and runtime inventory

Production Composer requirements, derived from the current lock (all specify `*`):

| Extensions | Principal consumers |
| --- | --- |
| ctype, filter, hash, mbstring, openssl, session, tokenizer | Laravel; mbstring also mPDF, slugify, Parsedown, CommonMark and console tooling |
| json, openssl | Passport, OAuth2 server, Defuse encryption; JSON also Guzzle, Carbon and parser tooling |
| sodium | lcobucci/jwt |
| fileinfo | Flysystem, MIME detection, OpenSpout |
| dom, libxml | OpenSpout, HTML-to-Markdown, CSS inlining |
| xml | HTML-to-Markdown |
| xmlreader, zip | OpenSpout spreadsheet reading/writing |
| gd | mPDF |
| zlib | FPDI |
| pcre | dotenv |

Composer can satisfy ctype/mbstring through installed polyfills; **deploy native ctype and mbstring** as the intended runtime. Local PHP has both. Core/built-in facilities such as JSON, hash, filter, SPL, Reflection, date and standard functions still need to remain available; several do not require separate distribution packages.

Additional application/runtime requirements and recommendations:

| Facility | Classification and evidence |
| --- | --- |
| PDO + pdo_mysql | **Application required** for CCDB's MySQL connections. A package platform check alone cannot validate the selected DB driver. MySQL client tools are separate from PDO. |
| SimpleXML + libxml | **Application required**: SIRS constructs `SimpleXMLElement` to parse survey documents despite not declaring this extension in its package requirements. |
| pcntl (Linux CLI workers) | **Operationally required for existing worker timeout/signal behavior**. Laravel only installs asynchronous signal/alarm handling when pcntl is loaded; preserving `--timeout=90` semantics needs it. Windows CLI lacks pcntl and cannot validate this aspect. Scheduler itself does not mandate pcntl. |
| XMLWriter, Phar | **Development/tooling Composer requirements** from PHPUnit/coverage/manifest dependencies; Phar also supports the Composer executable. Not additional production OpenSpout requirements in this lock. Keep XMLWriter in the common image's XML bundle. |
| Redis transport | CCDB defaults `REDIS_CLIENT=predis`; Predis uses PHP streams/sockets, not the native redis extension. Redis service/connectivity and configured authentication are needed. Native redis is required only if an environment explicitly selects `phpredis`; the shared image includes it. |
| intl | **Recommended, not Composer/application mandatory** for current flows; native IDN/Unicode behavior avoids reliance on polyfills. Local PHP lacks intl, and upstream Dockerfile does not explicitly install php8.4-intl. This phase does not treat intl as installed or modify dependencies to compensate. Existing IDN advisory remains documented in Phase 5. |
| curl | **Recommended** for Composer/Guzzle/network transport; installed by the shared image. Some libraries can fall back to streams. |
| iconv | **Recommended** for encoding conversion; OpenSpout can use mbstring as an alternative. Present locally. |
| opcache | **Recommended production performance**; verify effective FPM configuration. Not a Composer requirement. |
| posix | **Recommended Linux worker support**, including signal-based process termination; not a substitute for pcntl. |
| bcmath | Optional mPDF features such as IMB barcodes; no requirement from current CCDB certificate path established. |
| imap, rdkafka, sqlite3, pcov, Xdebug | Included by the shared image or present locally but not needed for the reviewed MySQL/Passport/SIRS production paths. Disable debugging/coverage overhead in production according to existing image policy. |

The shared Dockerfile installs versioned `cli`, `fpm`, `mysql`, `xml`, `zip`, `gd`, `mbstring`, `curl` and additional packages. XML bundles normally provide DOM/SimpleXML/XMLReader/XMLWriter; common/CLI packages supply other core extensions. **Package names are build evidence, not a measured extension list from the image.** Verify the actual CLI and FPM SAPIs in the selected image, particularly sodium and Linux pcntl. Local PHP 8.4.16 has all mandatory Composer/application extensions above except Linux-only worker facilities; it lacks intl and native redis, with Predis configured.

## Deployment script review (behavior preserved)

No deployment script was run against a database, and their behavior was not redesigned:

- `scripts/entrypoint.sh` runs Composer only if vendor is missing or `APP_DO_INIT` is set. It defaults to no dev dependencies and uses `--no-plugins --no-scripts`; an existing vendor directory can therefore survive an image change. Explicitly run the reviewed lock install in the release preparation step, without platform ignores. Verify package discovery rather than assuming skipped Composer scripts ran.
- It always runs `artisan migrate --force`. A PHP image rollout is not permission to apply unreviewed migrations; check migration state and preserve the Phase 5 OAuth schema caveats. This phase adds **no schema migration** and changes no Passport tables.
- It attempts `passport:keys` without `--force`, and can generate APP_KEY if neither environment nor `.env` provides a base64 key. Preserve existing key material/APP_KEY/client secrets and mounted storage before allowing the normal entrypoint to run. Do not use key generation to test the new runtime.
- Outside `CONTAINER_ENV=local`, it builds config/routes/views/events caches, runs `clear-compiled`, and sends `notify:deployed`. These are existing side effects; no notifications were sent during this review. Skipping Composer scripts during image initialization means explicit `package:discover` is part of rollout verification.
- `.openshift/deploy.sh` runs migrations, a roles/permissions seeder, application cache clearing, config/routes/events caches and storage linking. It is a mutating deployment hook, not a safe PHP version probe. Review whether the active chart uses it. Existing use of an unqualified seeder name is not remediated by changing PHP.
- Queue and scheduler commands are unchanged. Restart/recreate long-running workers during a real rollout so they cannot keep the old executable/configuration. Existing host cron jobs, chart overrides, `DOCKER_IMAGE`, or a manually overridden `PHP_VERSION` can leave processes on a different runtime.

## Rollout verification for the deployment owner

Use the existing release process; this checklist does not perform deployment:

1. Verify the selected image/tag/digest, every effective PHP container reference and the correct architecture. Apply the image-only Helm override to the approved chart; do not upgrade the chart or database as a side effect. Check clone/init/deployment jobs and legacy cron targets as well as app/queue/scheduler.
2. Probe without running the application's entrypoint: `docker compose run --no-deps --rm --entrypoint php app -v`, then `... app -m`; check `php-fpm8.4 -v` separately. Do not run `docker compose up` solely for a version check, because the entrypoint migrates/generates keys. Compare CLI/FPM extension availability and configuration; require pcntl for Linux queue behavior.
3. Install the reviewed lock on PHP 8.4 using the existing release workspace: `composer install --no-dev --prefer-dist --optimize-autoloader --no-interaction`, `composer check-platform-reqs --lock --no-dev`, and `php artisan package:discover`. Do not use a platform override, broad update or ignored requirements. Ensure the environment and writable directories are ready for existing Composer scripts.
4. Preserve APP_KEY, existing Passport keys/secrets and persistent uploads/certificates. Keep `/srv/app`, FPM port 9000, nginx configuration and expected UID/GID/storage permissions consistent. Rebuild config/routes/views/events caches under the intended runtime; restart workers through the existing supervisor/rollout mechanism. Do not flush shared Redis accidentally.
5. Confirm runtime versions in the actual app, worker and scheduler containers after rollout. Check scheduler execution through the established schedule, without manually invoking business jobs for this verification. Keep production debug/Xdebug disabled and ensure package discovery and shared storage work.
6. Run the focused compatibility suite in the isolated test environment, then staging browser/API, certificate/PDF, import/export, Redis and survey smoke tests. The missing `testing` database and other Phase 5 blockers remain; follow that report's database preparation recipe. No business-suite coverage is inferred from a runtime/image pin.

## Verification and limits

The registry manifest/config and upstream source evidence above were verified. Compose configuration parsing resolved all four application services to the selected image using an empty environment file (without printing credentials); expected warnings concerned missing unrelated DB/Redis variables. No local `.env` was changed. The Docker daemon is unavailable (`docker_engine` pipe absent), so no container was started, image pulled, or containerized FPM/worker check claimed. Helm is not installed; chart rendering and private/live deployment checks remain external.

| Check | Result |
| --- | --- |
| Normal `composer install --no-interaction --no-progress` | Passed on PHP 8.4.16, including package discovery and storage-link scripts; no packages installed/updated/removed |
| `composer validate --no-check-publish` | Passed; existing SIRS development-branch constraint warnings |
| `composer check-platform-reqs --lock` and `--lock --no-dev` | Both passed |
| `composer prohibits php 8.4.0 --locked` | No locked dependency prohibits PHP 8.4.0 |
| `artisan --version` | Laravel 13.35.0 |
| Laravel 11/12/13 + Passport stabilization tests | 19 tests, 127 assertions passed on PHP 8.4.16; 210 existing PHPUnit doc-comment metadata deprecations |
| Compose image resolution | App, nginx, queue and scheduler all resolve to the verified PHP 8.4 image |
| Container/Helm/live deployment validation | Not run: Docker daemon unavailable, Helm unavailable, private deployment values not accessed |
| Business suite | Not run; Phase 5 test-database readiness limitation remains |

## Phase 6 Git review

Only these files changed relative to the Phase 6 starting working tree:

- `composer.json`: root PHP constraint `^8.3` to `^8.4`.
- `composer.lock`: corresponding `platform.php` and `content-hash` only.
- `docker-compose.yml`: four image defaults, with worker/scheduler commands unchanged.
- `.openshift/php84-values.yaml`: new image-only Helm override.
- `README.MD`: runtime/deployment guidance and links.
- This report: provenance, architecture, compatibility, extension inventory and rollout limits.

All Phase 6 changes remain unstaged and uncommitted; earlier developer staging is preserved. The index is compared with the initial `git ls-files --stage -z` snapshot. Frontend, application behavior, surveys, OAuth/schema and unrelated security dependencies are unchanged. `git diff` includes earlier phases; review the Phase 6 file list above separately. No deployment, migration, key generation or notification was performed.
