# Phase 9: reproducible Vue 2 regression baseline

Date: 2026-10-13. This phase retains Vue 2, Vuex 3, Bootstrap 4, BootstrapVue 2, Mix 5 and webpack 4. It adds characterization tests and test configuration only; it does not migrate the frontend or fix the observed application defects.

## Reproducible Toolchain

The verified environment is **Windows, Node 22.23.2 and npm 12.2.0**. A disposable copy was created at `%TEMP%\ccdb-phase9\workspace` from tracked and nonignored untracked working-tree files. It contains the reviewed application state, without copying the developer's node_modules, vendor, .git or .env. Existing Git status, index entries and file hashes were saved before changes in `%TEMP%\ccdb-phase9`.

`package-lock.json` matches the committed JSON; its checkout line endings differ from Git's blob. The disposable copy used those same checkout bytes. **`npm ci --no-audit --no-fund` succeeded, installing 1,520 packages.** The initial sandbox attempt failed with registry EACCES; the approved network retry succeeded. No lock regeneration or package update was necessary.

All **1,520 installed locked locations match their exact locked versions**, with zero mismatches. Six optional locations are absent on Windows: the three fsevents entries, bindings, file-uri-to-path and nan. The lockfile remains byte-identical to the starting checkout.

| Dependency | Locked and clean-installed version |
| --- | --- |
| Vue / vue-template-compiler | 2.7.13 / 2.7.13 |
| Vuex | 3.6.2 |
| Bootstrap | 4.6.2 |
| BootstrapVue | 2.22.0 |
| Laravel Mix | 5.0.9 |
| webpack | 4.46.0 |
| Axios | 0.21.4 |
| Mocha / mocha-webpack | 5.2.0 / 2.0.0-beta.0 |
| @vue/test-utils | 1.3.0 |
| Sass / sass-loader | 1.55.0 / 7.3.1 |

The successful install emitted no peer-resolution or deprecation warnings. npm 12 did report blocked dependency install scripts for bootstrap-vue, core-js, ejs, es5-ext, nodent-runtime and purifycss-webpack. None was enabled; this default policy was sufficient for the verified builds/tests. Do not assume another npm major has identical install-script behavior.

Installation deliberately omitted the audit request so dependency reproduction and advisory retrieval could be distinguished. A separate approved `npm audit --json --fetch-retries=0` succeeded in retrieving advisories and exited 1: **160 affected packages: 13 low, 79 moderate, 53 high, 15 critical**. This is npm's package-level count, including transitive/build dependencies, not 160 distinct advisories or a measure of reachable application vulnerabilities. No `npm audit fix` or security upgrade ran. The earlier clean Composer audit concerns a different dependency ecosystem.

## Build Baseline

| Check | Result |
| --- | --- |
| Unmodified `npm run development`, Node 22 default crypto | Fails with `ERR_OSSL_EVP_UNSUPPORTED` in webpack 4 hashing |
| Development with temporary legacy OpenSSL provider | Pass, exit 0; compilation approximately 40 seconds |
| Production with temporary legacy OpenSSL provider | Pass, exit 0; compilation approximately 91 seconds |
| Application source / exported config edits required | None |

Node documents `--openssl-legacy-provider` as a temporary compatibility workaround for older algorithms under OpenSSL 3 ([Node release notes](https://nodejs.org/en/blog/release/v17.0.0)). It was scoped to individual build/test processes. No global environment setting, system OpenSSL change, dependency patch or permanent platform override was added. An older Node/npm pair was not required for the tested paths, so none was downloaded or recommended.

The development command was the existing webpack command with the progress display omitted and the Node flag added:

```powershell
# Run inside the disposable copy, after npm ci.
$env:NODE_ENV = 'development'
node --openssl-legacy-provider node_modules/webpack/bin/webpack.js --hide-modules --config=node_modules/laravel-mix/setup/webpack.config.js
```

Production used the same config through a disposable headless wrapper, removing only `WebpackNotifierPlugin` to avoid desktop notifications. Its entire content was:

```javascript
const config = require('./node_modules/laravel-mix/setup/webpack.config.js');
config.plugins = config.plugins.filter(plugin => plugin.constructor.name !== 'WebpackNotifierPlugin');
module.exports = config;
```

```powershell
$env:NODE_ENV = 'production'
node --openssl-legacy-provider node_modules/webpack/bin/webpack.js --hide-modules --config=phase9-headless.webpack.js
```

This wrapper lives only in the disposable copy. Loaders, application entries, optimization, cleanup, source maps and versioning were retained. The regular production script has not been rewritten.

Both builds reported outdated caniuse-lite/Browserslist data. Neither successful build reported Sass deprecation warnings or webpack compilation warnings/errors. Several production bundles are marked `[big]` in the asset table; this phase did not optimize bundle sizes. PowerShell wraps native stderr messages as `NativeCommandError` in redirected logs even when webpack exits successfully; the command exit codes and webpack compilation results are the relevant outcome.

Generated structure:

- Development: `public/js/app.js`, `public/css/app.css` and 36 named `js/modules/*.bundle.js` chunks, 38 JS/CSS files total. JavaScript contains inline source maps; no standalone maps were emitted. The development manifest maps paths to themselves.
- Production: the same main JS/CSS paths, 32 content-hashed module JS chunks, 34 standalone `.map` files and license sidecars; 84 files under public/js and public/css. The manifest has 68 entries, including maps; every referenced file exists. Main assets use `?id=` version hashes. Different development/production chunk counts reflect optimization, not missing component registrations.
- These main paths, lazy-module directory, maps and versioned manifest follow the existing checked-in asset layout. Existing developer assets were not used to claim binary reproducibility; content hashes are not expected to match an older build from a divergent installation.
- Mix's existing cleanup plugin deletes/replaces generated JS/CSS in the **disposable copy**. No generated file was copied back.

The `prod` alias and `hot` script invoke `php artisan config:export`; the lower-level development/production paths above do not. Config export was not run, and `resources/js/configs.json` stayed unchanged. This verifies compilation from the checked-in export, not export freshness, PHP deployment, HMR or a live browser session.

## Existing Test Runner

The original Mocha/mocha-webpack command failed on the same webpack/OpenSSL error. Adding only the temporary Node flag allowed a disposable trivial Vue mount test to pass with the original Mix-based configuration. Thus **Mocha itself works**; no Jest, Vitest, Mocha, Test Utils or Vue upgrade was needed. That exploratory smoke spec is not part of the submitted suite.

The submitted test configuration avoids running Mix's application asset pipeline:

- `package.json`: only `scripts.test` changes, selecting the test webpack config and passing the temporary Node flag explicitly.
- `tests/Js/webpack.config.js`: uses the locked webpack/vue-loader/Babel stack, Node externals and browser SFC compilation (`optimizeSSR: false`). Without that last option, a Node-targeted vue-loader build generates SSR helpers such as `_ssrList`, which cannot render in jsdom; this was a test-configuration failure, not an application defect.
- `tests/Js/style-stub-loader.js`: excludes styles from DOM/event tests. Real styles were compiled in both application builds.
- `tests/Js/setup.js`: gives jsdom a localhost origin and exposes its storage objects, enabling actual localStorage/sessionStorage behavior. Vue startup tips are disabled; Vue warnings/errors are not globally suppressed.

Run `npm test` **from the clean installed copy**. No NODE_OPTIONS variable is needed for tests because the script scopes the flag itself. No business database, browser driver, real API or backend server is required. Dependencies are externalized so Vue Test Utils and the imported components use the same Vue runtime. Application SFCs, resource functions and store modules still compile from their real source.

## Added Regression Tests

The final suite contains **13 tests**, grouped below. **All 13 passed under both `TZ=America/New_York` and `TZ=UTC`**, exercising the date contract independently of the machine's default timezone. These are characterization tests, not assertions that every existing behavior is desirable.

| File | Test / protected behavior |
| --- | --- |
| `tests/Js/inputs.spec.js` | DateInput renders the local calendar date and emits its normalized initial ISO value through `input`, not update:modelValue |
| same | Null date renders empty; choosing a date emits the exact ISO string and `change` with no payload |
| same | Clearing currently throws RangeError and emits no input; explicitly records unsupported clearing |
| same | RadioGroup selects its initial option and emits the exact numeric input value plus payload-free change |
| `tests/Js/permission.spec.js` | UserCan hides an unloaded/unauthorized user, shows a permitted user, and hides again after permission removal, through Vuex getUser and the actual User class |
| `tests/Js/volunteer-provider.spec.js` | Real provider/resource/query helper sends page, sort, filters, highest_ed and priority includes; consumes rows and meta.total |
| same | Default page one, ascending sort, omission of priority includes for assigned lists, and sort-triggered page reset |
| same | HTTP rejection leaves total unchanged, never invokes the callback and returns no promise |
| same | Assignment-save refresh calls the table's public refresh method and reloads the current volunteer |
| `tests/Js/store-loading.spec.js` | Actual store creation, empty loading module, initial state and root increment/decrement behavior |
| same | Message mutations work, but no actions are exported |
| same | Actual app.js Axios interceptors balance the counter on successful HTTP |
| same | Actual app.js Axios interceptors balance the counter on failed HTTP and propagate the error |

Provider tests shallow-mount the unchanged component, including its mounted hook, and use an in-memory Axios adapter. BootstrapVue's public table refresh method is represented by a small stub; its internal provider scheduler, modal focus and browser layout are intentionally not simulated. The failure test observes the actual request continuation and attaches a test-only rejection observer so the known unhandled failure does not terminate Node. It does not add an application catch handler.

Interceptor checks execute the unmodified registration block read from app.js against the real imported store and Axios instance. They do not bootstrap all survey plugins, mount the application root or duplicate the interceptor implementations. The boundary assertion intentionally fails if that block is moved during later work. Full browser startup remains a manual check.

## Vuex Characterization

The reproducible build treats loading.js as a CommonJS module with an empty export object. Vuex therefore accepts an **empty loading module** and starts successfully. Its internal state/getters/mutations are not exported and never register. Root loading counters are active and are not doubled; the suspected overlap is dormant in this baseline, not an installation-specific artifact. Exporting that module later without addressing its names would change behavior and potentially introduce duplicate handlers/getters.

The root starts at requestCount 0/loading false. Each tested request increments once and decrements once on success or rejection. This does not establish behavior for interceptor ordering changes, cancellations or arbitrary unmatched removeRequest commits.

The messages module exports mutations/getters/state but not its declared action. The info mutation path works; dispatching the missing action is not a supported path. No store reorganization or defect fix was performed.

## Manual Smoke Checklist

**Not executed in this phase.** Use sanitized development/staging data and record environment, user role, browser, date and result for each item. Compilation/jsdom success does not substitute for these checks.

| Area | Checks |
| --- | --- |
| Application | Log in; inspect navbar and dropdown/collapse; confirm current-user permissions load and loading indicator settles; test impersonation/return if available; log out and confirm session state clears |
| Volunteer list | Load both list modes; filter/search; sort both directions; page forward/back; save an assignment and verify refresh; open/cancel/confirm a modal and check focus/keyboard behavior |
| Volunteer detail | Edit profile and demographics; cancel and save; upload/download a test document; change assignment/status and verify refreshed values and validation |
| Training | Load/filter training list; manage attendees; preview/send a test invitation; edit/save rich text; verify date/time display and stored values in the selected timezone |
| Reports | Submit a permitted report, verify download/result; test missing/invalid input validation and denied access |
| Survey branching | Traverse conditional questions; toggle skip branches; verify checkbox/mutually-exclusive selection and retained/cleared values |
| Survey widgets | Exercise datepicker/timepicker; populate curation activity/group choices, including no available group; verify timezone hidden value |
| Survey navigation | Back/next, save/resume, finalize once with test data, then inspect read-only response view; verify required-field errors and CSRF/session behavior |

Do not enable survey autosave (currently disabled), change XML/field names or rebuild survey controls for this checklist.

## Known Baseline Issues

- **Confirmed application behavior:** DateInput clearing throws instead of emitting an empty value; the volunteer provider neither catches nor returns its failing promise, so its callback is never called after HTTP failure and the previous total remains. Tests preserve these findings; fixes require a separate scope.
- **Dormant store code:** loading module contents and messages action are unexported as described above. Startup/root counters work in the locked build.
- **Test coverage limits:** UserCan is covered for its string permission contract, not its problematic array branch. Tables/modals, CKEditor, survey DOM ownership, HMR and live authentication still require browser checks.
- **Toolchain debt:** webpack 4 needs the temporary OpenSSL flag on the verified Node version; Browserslist data is old; npm reports the legacy security backlog. No security modernization was bundled into this baseline.
- **Deferred migration findings:** transitive q import, unused crypto import, BootstrapVue 2.23 compatibility bridge, CKEditor changes, Bootstrap 5, Vue 3/Vuex 4, Vite, survey replacement and admin rebuild remain untouched.

## Recommended Node/npm Baseline

Use **Node 22.23.2 + npm 12.2.0**, with the process-scoped legacy-provider flag for Mix 5/webpack 4 builds. This is the exact tested pair, not a claim that arbitrary Node 22/npm 12 releases behave identically. Preserve npm 12's observed default install-script policy and use `npm ci`, not an install that refreshes the lock. No additional version declaration was introduced; this document is the lightweight baseline record.

For future verification, create a disposable copy of the reviewed source (including these tests/config), omit node_modules/.git/vendor/.env, run the verified clean-install command, then the development/production commands above and `npm test`. Run from that copy, not the developer checkout. If desired, set `$env:TZ='America/New_York'` or `$env:TZ='UTC'` only in the test shell. Never copy its public assets or exported config back as part of baseline verification.

## Recommended Next Phase

**Exactly one: Mix 5 / webpack 4 to Mix 6 / webpack 5 while retaining Vue 2.** The lock install, both application builds and focused regression suite establish the automated baseline for that bounded change. Complete the manual smoke checklist as a before/after acceptance gate; no claim of browser-wide stability is made here. Restrict the next phase to necessary build/test-loader compatibility, compare lazy assets/manifests/styles and remove the legacy OpenSSL workaround when the new build proves it unnecessary. Do not combine it with Vue 3, BootstrapVue replacement, Bootstrap 5 or Vite. This next phase was not started.

## Git Review

Phase 9-only files:

```text
 M package.json                         # scripts.test only
 M tests/Js/setup.js
?? tests/Js/inputs.spec.js
?? tests/Js/permission.spec.js
?? tests/Js/store-loading.spec.js
?? tests/Js/style-stub-loader.js
?? tests/Js/volunteer-provider.spec.js
?? tests/Js/webpack.config.js
?? Documentation/vue2-regression-baseline.md
```

The pre-existing modified README.MD, composer.lock, phpunit.xml, Laravel11CompatibilityTest.php and all pre-existing untracked work are preserved. Initial complete `git status --short`, index snapshot and file hashes are retained in `%TEMP%\ccdb-phase9`; the final full status is recorded there as `status-final`.

No package dependency declaration or package-lock.json changed. No application source, generated asset, exported config, survey, admin, backend or deployment file changed. The developer's existing node_modules was not installed into or removed. No Git commit was created and the index is unchanged; all Phase 9 changes remain unstaged. **`git diff --check` passed** (only Git's existing LF/CRLF conversion notices). Hash comparison of all 1,053 starting files confirmed that only package.json and tests/Js/setup.js changed; the seven added paths are exactly those listed above. A separate hash comparison confirmed that tests did not change the disposable build assets or exported config.

Detailed local evidence is in `%TEMP%\ccdb-phase9`: clean-install logs, lock-consistency.json, original and compatible build/runner logs, development-assets.json, production-assets.json, timezone-specific test logs and npm-audit.json. These disposable outputs are not repository changes.
