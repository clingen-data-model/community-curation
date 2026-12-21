# Phase 7: narrow dependency security remediation

Completed 2026-10-13 on PHP 8.4.16. **All four previously reported Composer advisories are resolved.** No remaining or introduced advisories and no abandoned packages were reported by the final locked audit. This is the audit result on the review date, not a guarantee against future advisories.

## Baseline and resolution discipline

The starting lock retained Laravel 13.35.0, Passport 13.9.0 and application PHP `^8.4`. Installed package versions and source commit references matched the lock. Two installed source URLs differed from locked URLs because of upstream repository moves (`firebase` to `googleapis` for PHP-JWT and `vlucas` to `phpdotenv`); neither indicated a different installed version/commit.

Before changing dependencies, the index and working-tree file hashes were captured. The initial locked audit was refreshed, then the following dry run was reviewed:

```text
composer update firebase/php-jwt setasign/fpdi symfony/polyfill-intl-idn --with-all-dependencies --minimal-changes --dry-run --no-scripts --no-interaction --no-progress
```

The proposed graph contained only three requested updates and one obsolete transitive removal. It was applied with:

```text
composer update firebase/php-jwt setasign/fpdi symfony/polyfill-intl-idn --with-all-dependencies --minimal-changes --no-interaction --no-progress
```

No root constraint changes, broad Composer update, platform overrides or ignored requirements were used. Every other locked package record remains unchanged, including mPDF, Laravel, Passport and both SIRS packages. The actual graph matched the reviewed dry run; no unexpected changes were accepted.

## Security result

Before: `composer audit --locked --format=json` exited **1**, with four advisories affecting three packages and no abandoned packages. After: the same command exited **0**, with `advisories: []` and `abandoned: []`.

| Resolved advisory | Severity | Package |
| --- | --- | --- |
| CVE-2025-45769 / PKSA-y2cr-5h3j-g3ys | Low | firebase/php-jwt |
| CVE-2025-54869 / PKSA-p3w6-ybvq-zfbx | Medium | setasign/fpdi |
| CVE-2026-45802 / PKSA-37cw-b473-k9np | Medium | setasign/fpdi |
| CVE-2026-46644 / PKSA-dwsq-ppd2-mb1x | Low | symfony/polyfill-intl-idn |

The fixes concern JWT key-size enforcement, crafted imported-PDF denial of service, and invalid ASCII-only Punycode labels. See the [JWT maintainer release](https://github.com/firebase/php-jwt/releases/tag/v7.0.0), FPDI advisories for [2025](https://github.com/Setasign/FPDI/security/advisories/GHSA-jxhh-4648-vpp3) and [2026](https://github.com/Setasign/FPDI/security/advisories/GHSA-2mgw-7q6p-8grg), and [Symfony's IDN advisory](https://symfony.com/cve-2026-46644).

## Composer changes

| Package | Old | New | Classification / reason |
| --- | --- | --- | --- |
| firebase/php-jwt | 6.10.0 | 7.2.1 | Requested security update. The fix requires 7.x; Passport 13.9 already permits `^6.4\|^7.0`. No Passport update needed. |
| setasign/fpdi | 2.6.0 | 2.6.8 | Requested patch security update; fixes both parser advisories within mPDF 8.3.1's `^2.1` constraint. |
| symfony/polyfill-intl-idn | 1.28.0 | 1.43.0 | Requested compatible 1.x security update; no Symfony component update required. |
| symfony/polyfill-php72 | 1.28.0 | Removed | Transitive graph cleanup: updated IDN polyfill no longer requires it and no other locked package requires it. Composer pruned the unused node; it was not a separate security target or an unrelated upgrade. |

Unchanged anchors:

- Laravel **13.35.0**; Passport **13.9.0**; mPDF **8.3.1**; root PHP **`^8.4`**.
- `sirs/dbimport` `2.0.x-dev` at `da1554d44ef6d7c8b8dc5e967972c4a052c3e20f`.
- `sirs/surveys` `4.0.x-dev` at `e1b56611e1f54d07c30b73970568b9f10e536fe7`.
- PHP 8.4 Docker/Helm image selection, OAuth schema, client data, frontend dependencies and all product code.

## JWT verification

The existing Laravel 11 compatibility test creates a real first-party Passport cookie, performs Laravel cookie encryption, authenticates it with the real Passport guard, and rejects an incorrect CSRF token. It passes with PHP-JWT 7.2.1. Other existing tests cover password/bearer issuance, hashed and plaintext client secrets, refresh rotation, ambiguous client/user ID rejection, consent and same-origin CSRF enforcement.

The new `DependencySecurityCompatibilityTest` additionally signs and verifies HS256 with `Passport::tokenEncryptionKey($app['encrypter'])`, checks user/CSRF claims, and rejects a modified signature. It uses the current APP_KEY-derived key without logging its value or creating a replacement. This validates the existing local key against the new key-size enforcement. Production key strength is not independently established here; retain the existing key and verify its suitability in the deployment environment rather than bypassing validation.

Cookie creation/validation and signing format remain intact for tested behavior. No APP_KEY rotation, OAuth key generation, key-format change, `passport:hash`, client-secret writes or authentication code changes were performed. OAuth bearer signing uses the separate League/lcobucci stack, which was unchanged and remains covered by the focused tests.

## PDF / FPDI verification

Inspected `app/Actions/TrainingCertificateGenerate.php`, `DocumentCreate`, the certificate Blade view and `tests/Feature/Integration/Training/CertificateGeneratonTest.php`. The action queries curation activities, renders local certificate HTML with custom fonts/images using mPDF, writes a PDF, then persists an upload record. Searches of app and SIRS PHP code found no `setSourceFile`, `importPage`, `useTemplate` or `useImportedPage` calls. No application path importing external PDF pages was identified. Rendering HTML to PDF is not evidence that the vulnerable imported-PDF parsing paths were exercised.

A temporary, database-independent smoke probe instantiated the existing action (and therefore its actual mPDF/font configuration), obtained its configured converter via reflection, rendered the unchanged certificate Blade with synthetic name/activity/date data, and produced a **167,668-byte PDF** with a PDF header and EOF marker. The probe resolved the view's public image URLs to their existing local files to avoid HTTP access, and returned PDF bytes in memory. It did not call the action's database-backed `handle()` method, create an upload, write a certificate to application storage, or change application/test architecture. mPDF's normal temporary/font cache files may be generated.

The existing certificate integration test requires a populated MySQL `testing` database, reference data and transactions. That database still returns **1049 (unknown database)**. It was not run against another database. PDF rendering compatibility is established at the smoke-probe level; database persistence, event/listener dispatch, HTTP image delivery and end-to-end certificate workflow remain unverified. mPDF itself remains at 8.3.1 and no new PDF behavior was introduced.

The temporary probe was executed as `php "$env:TEMP/ccdb-phase7-pdf-smoke.php"`. Its essential rendering sequence was:

```php
$action = app()->make(\App\Actions\TrainingCertificateGenerate::class);
$converter = (new \ReflectionProperty($action, 'converter'))->getValue($action);
$html = view('certificate', ['name' => 'Compatibility Test',
    'type' => 'somatic-variant', 'curationActivity' => 'Somatic Variant',
    'date' => \Carbon\Carbon::parse('2026-10-13')])->render();
$html = str_replace('src="/images/',
    'src="'.str_replace('\\', '/', public_path('images')).'/', $html);
$converter->WriteHTML($html);
$pdf = $converter->Output('', \Mpdf\Output\Destination::STRING_RETURN);
```

## IDN verification

The new database-independent tests verify Laravel's existing email rule accepts normal ASCII and Unicode-domain addresses and rejects malformed input. Symfony Mime's `Address` preserves the ASCII address and encodes `bücher.example` to `xn--bcher-kva.example`. No mail is sent.

A focused advisory regression explicitly calls the IDN polyfill with the documented UTS46 flags. It rejects `poc.xn--kc1zs4-.com` and `poc.kc1zs4.xn--` with the invalid-ACE-label error while retaining valid international-domain conversion. Calling the polyfill directly keeps that regression meaningful on hosts that also have native intl. The local runtime lacks native intl, so application email/mail encoding exercises the fallback as well. No validation rules or mail configuration were modified.

## Regression verification

| Exact command / check | Result |
| --- | --- |
| `composer audit --locked --format=json` before/after | Four advisories to zero; exit 1 to 0; no abandoned packages |
| Targeted dry run and update shown above | Passed; reviewed graph only |
| `composer install --no-interaction --no-progress` | Passed normally, including package discovery and storage-link scripts; no further package operations |
| `composer validate --no-check-publish` | Passed; existing SIRS development-branch warnings only |
| `composer check-platform-reqs --lock` | Passed on PHP 8.4.16 |
| `php artisan package:discover --no-ansi` | Passed, exit 0 |
| `php artisan --version` / `php artisan about` | Passed; Laravel 13.35.0, PHP 8.4.16 |
| `php artisan route:list --json` | Passed; all 144 methods/URIs/names/actions unchanged against the prior runtime snapshot |
| `php artisan view:cache` | Passed |
| `php -l` on PHP files under app/config/database/routes/tests | 485 files passed |
| `php vendor/bin/phpunit --filter 'Laravel11CompatibilityTest\|Laravel12CompatibilityTest\|Laravel13CompatibilityTest\|PassportStabilizationTest\|DependencySecurityCompatibilityTest' --no-progress` | **22 tests, 140 assertions passed**; 210 existing PHPUnit doc-comment metadata deprecations |
| `php "$env:TEMP/ccdb-phase4-probe.php"` (retained read-only probe) | Four survey XML documents parse/validate; generated migration hashes unchanged; response counts 52/20/10/23 questions; test DB unavailable (1049) |
| PDF smoke probe described above | Passed; actual certificate renderer, no database persistence |
| `git diff --check` | Passed |

The pipes in the PHPUnit filter above are regex alternation characters, not shell pipes (keep the filter quoted). SIRS migration text was generated in memory, not written/executed. The normal business suite and certificate integration test remain blocked by the missing test database; no business-suite pass is claimed and no database was created or modified. Docker/Helm execution was outside this dependency-only phase.

## Git review

Phase 7-only file list:

- `composer.lock`: three security updates and one obsolete transitive removal; 45 insertions / 110 deletions.
- `tests/Unit/DependencySecurityCompatibilityTest.php`: three focused JWT/IDN/email regressions.
- `Documentation/dependency-security-remediation.md`: this report.

`composer.json` is unchanged. The initial index snapshot is preserved byte-for-byte; only the lock changed among pre-existing working-tree files. The other files listed by `git status` belong to earlier work. All Phase 7 changes remain **unstaged and uncommitted**, and no commit was created. Laravel, Passport, mPDF and SIRS versions/revisions remain unchanged. Work stops at this targeted remediation.

Final `git status --short` (includes earlier work):

```text
 M README.MD
 M composer.lock
 M phpunit.xml
 M tests/Unit/Laravel11CompatibilityTest.php
?? .openshift/php84-values.yaml
?? "CCDB Modernization Phase 1 Remove Backpack.md"
?? "CCDB Modernization \342\200\224 Phase 0 Repositor.md"
?? Documentation/admin-restoration.md
?? Documentation/dependency-security-remediation.md
?? Documentation/laravel-11-upgrade.md
?? Documentation/laravel-12-upgrade.md
?? Documentation/laravel-13-backend-stabilization.md
?? Documentation/laravel-13-upgrade.md
?? Documentation/php-84-runtime.md
?? resources/lang/en.json
?? tests/Unit/DependencySecurityCompatibilityTest.php
?? tests/Unit/Laravel12CompatibilityTest.php
?? tests/Unit/Laravel13CompatibilityTest.php
?? tests/Unit/PassportStabilizationTest.php
```
