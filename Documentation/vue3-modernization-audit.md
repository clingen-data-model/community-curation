# Phase 8: Vue 3 frontend migration audit

Audit date: 2026-10-13. **Audit and plan only.** No application, package, configuration, test or generated asset was changed. No install, build, config export or commit was performed. The lockfile is the intended baseline; the current node_modules tree is materially different.

Recommendation: first establish a reproducible Vue 2 regression safety net, then modernize the build to Mix 6/webpack 5 separately, prepare component contracts, and introduce Vue 3's compatibility build with Vuex 4 while retaining Bootstrap 4. Replace BootstrapVue behind application-owned interfaces in a later UI phase, then remove compatibility mode. Introduce Vite after the Vue/UI baseline is stable. Keep the Blade application, Options API and Vuex. Do not turn CCDB into a SPA or rebuild its admin/survey systems as part of this work.

## Current Frontend Baseline

`package-lock.json` is lockfile version 2. Key intended versions are Vue **2.7.13**, Vuex **3.6.2**, Bootstrap **4.6.2**, BootstrapVue **2.22.0**, Laravel Mix **5.0.9**, webpack **4.46.0**, vue-template-compiler **2.7.13** and Axios **0.21.4**. Installed Vue/compiler are both 2.7.16, but that does not change the committed baseline. Node currently reports 22.23.2 and npm 12.2.0; no repository-pinned Node environment was identified. A successful build on this toolchain was not established in this audit.

All declared frontend packages and selected build transitives are listed below. `transitive` means not declared directly in package.json. Installed versions were read from package metadata without modifying node_modules.

| Package | Declared | Locked | Installed |
| --- | --- | --- | --- |
| `@babel/core` | `transitive` | 7.19.3 | 7.29.0 **differs** |
| `@babel/plugin-syntax-dynamic-import` | `^7.8.3` | 7.8.3 | 7.8.3 |
| `@babel/preset-env` | `^7.11.0` | 7.19.4 | 7.29.2 **differs** |
| `@ckeditor/ckeditor5-build-classic` | `^19.0.2` | 19.0.2 | 19.0.2 |
| `@ckeditor/ckeditor5-vue` | `^1.0.1` | 1.0.3 | 1.0.3 |
| `@vue/test-utils` | `^1.0.0-beta.30` | 1.3.0 | 1.3.6 **differs** |
| `autotrack` | `^2.4.1` | 2.4.1 | 2.4.1 |
| `axios` | `^0.21.2` | 0.21.4 | 0.21.4 |
| `babel-loader` | `transitive` | 8.2.5 | 8.4.1 **differs** |
| `babel-plugin-dynamic-import-webpack` | `^1.1.0` | 1.1.0 | 1.1.0 |
| `bootstrap` | `^4.3.1` | 4.6.2 | 4.6.2 |
| `bootstrap-datepicker` | `^1.9.0` | 1.9.0 | 1.10.1 **differs** |
| `bootstrap-vue` | `^2.1.0` | 2.22.0 | 2.23.1 **differs** |
| `chart.js` | `^2.9.3` | 2.9.4 | 2.9.4 |
| `clean-webpack-plugin` | `^3.0.0` | 3.0.0 | 3.0.0 |
| `cross-env` | `^5.1` | 5.2.1 | 5.2.1 |
| `css-loader` | `transitive` | 1.0.1 | 1.0.1 |
| `expect` | `^24.9.0` | 24.9.0 | 24.9.0 |
| `jquery` | `^3.5.1` | 3.6.1 | 3.7.1 **differs** |
| `jsdom` | `^15.2.1` | 15.2.1 | 15.2.1 |
| `jsdom-global` | `^3.0.2` | 3.0.2 | 3.0.2 |
| `laravel-mix` | `^5.0.5` | 5.0.9 | 5.0.9 |
| `lodash` | `^4.17.19` | 4.17.21 | 4.18.1 **differs** |
| `material-design-icons` | `^3.0.1` | 3.0.1 | 3.0.1 |
| `mini-css-extract-plugin` | `^0.11.0` | 0.11.3 | 0.11.3 |
| `mocha` | `^5.0.0` | 5.2.0 | 5.2.0 |
| `mocha-webpack` | `^2.0.0-beta.0` | 2.0.0-beta.0 | 2.0.0-beta.0 |
| `moment` | `^2.29.2` | 2.29.4 | 2.30.1 **differs** |
| `moment-timezone` | `^0.5.31` | 0.5.38 | 0.5.48 **differs** |
| `moxios` | `^0.4.0` | 0.4.0 | 0.4.0 |
| `mutually-exclusive` | `^1.0.1` | 1.0.1 | 1.0.1 |
| `popper.js` | `^1.12` | 1.16.1 | 1.16.1 |
| `purify-css` | `^1.2.5` | 1.2.5 | 1.2.5 |
| `purifycss-webpack` | `^0.7.0` | 0.7.0 | 0.7.0 |
| `resolve-url-loader` | `^3.1.2` | 3.1.4 | 3.1.5 **differs** |
| `sass` | `^1.22.3` | 1.55.0 | 1.99.0 **differs** |
| `sass-loader` | `7.*` | 7.3.1 | 7.3.1 |
| `sirs-skiptrigger` | `^1.1.2` | 1.2.0 | 1.2.0 |
| `style-loader` | `transitive` | 0.23.1 | 0.23.1 |
| `timepicker` | `^1.11.15` | 1.14.0 | 1.14.1 **differs** |
| `vue` | `^2.6.11` | 2.7.13 | 2.7.16 **differs** |
| `vue-chartjs` | `^3.5.0` | 3.5.1 | 3.5.1 |
| `vue-date-pick` | `^1.4.1` | 1.5.1 | 1.5.1 |
| `vue-loader` | `transitive` | 15.10.0 | 15.11.1 **differs** |
| `vue-template-compiler` | `^2.6.11` | 2.7.13 | 2.7.16 **differs** |
| `vuex` | `^3.1.1` | 3.6.2 | 3.6.2 |
| `webpack` | `transitive` | 4.46.0 | 4.47.0 **differs** |
| `webpack-bundle-analyzer` | `^3.8.0` | 3.9.0 | 3.9.0 |
| `webpack-dev-server` | `transitive` | 3.11.3 | 3.11.3 |
| `webpack-manifest-plugin` | `^2.2.0` | 2.2.0 | 2.2.0 |
| `webpack-merge` | `^5.1.2` | 5.8.0 | 5.10.0 **differs** |

A path-by-path comparison of all 1,526 locked package locations found **1,057 matching versions, 353 different versions and 116 missing paths**. Missing nested locations can reflect changed hoisting/optional dependencies and are not all missing application capabilities; the result nevertheless proves that this is not a faithful lockfile installation. Do not use this node_modules tree to assert lockfile build reproducibility. No attempt was made to reconcile it during the audit.

Additional source/dependency observations:

- Active imports include Vue/Vuex, Axios, jQuery, Popper, Bootstrap/BootstrapVue, Moment/timezone, lodash, Chart.js, both CKEditor packages, datepicker/timepicker, sirs-skiptrigger and mutually-exclusive.
- `AssignmentStatusForm.vue` imports **`Promise` from transitive `q` 1.5.1**, then uses `Promise.all`; q is not a direct dependency. A future clean install/build must not rely on accidental hoisting. `VolunteerIndex.vue` imports Node's `crypto.randomBytes` without using it; webpack 5/Vite do not inherit webpack 4's browser Node polyfill assumptions.
- Chart.js is used directly in `charts/PieChart.vue`; `vue-chartjs` is declared but no source import was found. `vue-date-pick` is also declared without an active source import. The custom DatePicker/TimePicker components use native input elements; similarly named jQuery plugins serve survey pages.
- No Day.js, Vue Router, Vuelidate or vee-validate dependency/use was found. Validation is native/custom component logic plus backend validation and `ValidationError.vue`. Selectors use native `<select>`/BootstrapVue forms and custom components rather than a separate autocomplete library.
- Autotrack, material-design-icons and several build-analysis/purification packages are declared; declaration alone does not establish active runtime use. Material Icons are also loaded from Google Fonts in Blade. Commented Echo/Pusher/lodash bootstrapping is not an active import; lodash is actively imported elsewhere.

### Architecture

```mermaid
flowchart TD
  R[Laravel routes and controllers] --> B[Blade app or survey layout]
  B --> H[Server HTML and component props inside app root]
  E[resources/js/app.js] --> V[One conditional Vue root on #app]
  H --> V
  E --> G[44 global asynchronous component registrations]
  E --> S[Vuex user/config/loading/messages]
  E --> A[Axios and CSRF configuration]
  A --> API[Existing Laravel API routes]
  E --> J[jQuery survey plugins and plain DOM handlers]
  B --> J
```

`webpack.mix.js` has one application JS entry (`resources/js/app.js`) and one Sass entry (`resources/sass/app.scss`). app.js loads bootstrap.js, survey plugins, globals, BootstrapVue registration, global component registration, filters and Vuex. It creates **one** `new window.Vue({ el: '#app', store, ... })` when that element exists. `layouts/app.blade.php` and `layouts/survey.blade.php` each provide that mount on their own pages; they are not two roots on the same page. No second application Vue instance or custom event bus was found.

The root has no precompiled template/render function: Vue compiles the existing Blade-generated inner HTML. Mix 5's installed `WebpackConfig.js` aliases `vue$` to compiler-included `vue/dist/vue.common.js`. A Vue 3/Vite default runtime-only build cannot silently replace this arrangement. Preserve a compiler-enabled build during the bridge, then consider explicit page/component mounts only as a separately tested improvement. Vue 3 retaining the mount container also warrants checking root-level directives such as `:class="{loading: loading}"` currently on `#app`.

`register_components.js` globally registers 44 promise-factory components with named webpack chunks. Nested components are locally imported/registered via the Options API. Three global filters are registered separately. Seventeen BootstrapVue plugins are installed through `Vue.use`; Vuex is installed once in the store file.

Laravel routes select Blade views rather than client routes: volunteers index/detail, trainings/training-sessions, curation activities/groups, reports, FAQs and attestations render their matching component tags. For example, `volunteers/detail.blade.php` passes `:id="{{$volunteerId}}"` and serialized `:initial-volunteer="{{$volunteerJson}}"`; attestation pages pass the serialized attestation. Keep escaping, attribute casing and in-DOM parsing behavior intact. Native forms, links and browser navigation remain server-driven. There is no Vue Router package, router instance or router-view in the inspected application.

bootstrap.js makes Axios global, sets `X-Requested-With: XMLHttpRequest`, and reads the Blade CSRF meta tag into `X-CSRF-TOKEN`. Axios also supports the standard same-origin XSRF cookie/header behavior. No explicit cross-origin baseURL/withCredentials setup was found. app.js interceptors increment/decrement Vuex request counters for success and failure. The root fetches `/api/users/current` on mount; 401 is handled as no current user. Browser session/Passport-cookie semantics must remain unchanged, including impersonation and logout's sessionStorage clearing. The survey autosave code uses jQuery AJAX/form serialization instead of Axios.

Most API calls live in `resources/js/resources/**` and components, not Vuex. Blade/server HTML and Vue overlap across navbar, forms and page content. Bootstrap's jQuery navbar/dropdown behavior operates inside `#app`; survey scripts additionally own question DOM inside the survey root. These ownership boundaries are more consequential than the component count.

## Component Inventory

There are **92 `.vue` files**, not the earlier approximate 96: **90 Options API exports**, one template-only `HypothesisLink.vue`, and one empty `VariantProficiency.vue`. No Composition API, script setup, JSX or TypeScript SFCs were found. Existing Options API components do not need to be rewritten to Composition API.

| Functional directory | Files | Main concerns |
| --- | ---: | --- |
| volunteers | 25 | Remote table/filter provider, profile/contact/demographics, documents, assignment cards, survey-response display |
| shared top-level components | 18 | Authorization wrappers, editor, dates, alerts/progress, global modals |
| attestations | 10 | Old named slots, radio/value contracts, required-question validation; one empty file |
| assignments | 8 | Nested assignment updates, permission checks, native selectors and popover control |
| forms | 7 | Shared input value/input contracts, timezone conversion, named slots |
| training_sessions | 7 | Tables, attendees, dates, invitations, editor and uploads |
| passport | 3 | Legacy supplied client/token UI with jQuery modals; no current registration/view usage found |
| curation_activities / curation_groups | 2 / 2 | Lists/details, group provider sorting/pagination |
| faq / layout / notes / reports | 2 each | Modal content, slots, note/editor validation, report submission |
| aptitudes / charts | 1 each | Permission-sensitive activity controls; direct Chart.js canvas rendering |

There are no dedicated working-group or gene-admin SFC directories. Group/assignment components contain relevant gene/group behavior. These are not a reason to implement absent former-admin pages now.

The complete per-file inventory is in Appendix A. Flags identify observed migration characteristics, including BootstrapVue tags even where no removed Vue API occurs. Low risk means a small Vue surface, not that accessibility, authorization or behavior can be skipped. Dormant files are inventoried but should not be migrated before proving reachability.

## Vue 3 Compatibility Findings

Counts below are static textual occurrences in application SFCs, not rendered instance counts. Comments and dormant files can be included; the high-impact examples were read directly. Package internals are not included in these totals.

| Finding | Count / examples | Migration classification |
| --- | --- | --- |
| Options API | 90 exports; no Composition API | **No architectural change.** Retain data/computed/methods/props patterns. |
| Global mount/registration/plugins | One `new window.Vue`, 44 global factories, 17 BootstrapVue installs and Vuex install | **Moderate/high:** app instance APIs, bootstrap order, compiler-enabled Blade templates; use `defineAsyncComponent` for native Vue 3 factories. |
| Filters | 3 definitions (`ucfirst`, `formatDate`, `boolToHuman`); 12 template pipes in 11 SFCs; **6 additional `$options.filters` calls** | **Simple/moderate:** shared formatter functions plus explicit component use. Do not miss GroupVolunteerInfo's two table formatters, training attendee/root filter access, TrainingSessionList and DocumentsList. Preserve date/timezone output. |
| `.sync` | 9 in 3 SFCs: VolunteerIndex 3, TrainingSessionList 4, CurationGroupList 2 | **Moderate/high:** table sort/busy contracts. Native Vue 3 named v-model conversion must match the replacement table API, not just syntax. |
| Old named/scoped slots | 61 `slot=`/`slot-scope=` occurrences in 10 SFCs | **Mechanical with tests:** especially attestation forms and DemographicInfo. Convert to v-slot on Vue 2 before the runtime change. Existing b-table `v-slot:cell(...)` syntax is already modern, but slot payloads remain library-specific. |
| `v-model` | 127 sites in 45 SFCs; 13 literal `input` emissions in 11 SFCs | Native inputs mostly unchanged; **moderate** custom value/input contracts need modelValue/update:modelValue in native Vue 3. Radio/date/time, RichTextEditor, VolunteerFilters, AttestationQuestion and confirmation wrappers need coordinated parent/child edits. No explicit `model:` option found. |
| `$set` | 9 in 7 SFCs; no `$delete` / Vue.set / Vue.delete found | **Simple** reactive assignment after Vue 3; keep Vue 2 semantics until the runtime transition. Includes chart colors, question values, note fields, training state. |
| `$refs` | 13 in 8 SFCs | **Moderate/high:** DOM file fields versus exposed child methods must be distinguished. VolunteerIndex calls table.refresh; upload modal methods, report form submit, chart canvas and status popover `$emit('close')` are API contracts. |
| Watchers | 18 SFCs | **Moderate:** questions arrays in BaselineBasic/BaselineGenetic/GeneBasic already use deep watchers; chartData and volunteer filters also deep. NotesList's initialNotes watcher and RadioGroup valueCopy need mutation-versus-replacement tests. Do not add deep indiscriminately. |
| Transitions | 4 transition tags in 3 SFCs | **Simple/moderate:** Alerts, AttendeesManager, InvitedAttendees; `.slide-fade-enter` in app.scss needs Vue 3 enter-from naming. Verify insertion/removal and conditional slot roots. |
| DOM interaction | DocumentsList creates/clicks/removes a download anchor; TrainingSessionList reads DOM; helper copyToClipboard selects inputs | **Moderate:** preserve refs and timing. These are not all conflicting Vue mutations, but must be verified. |
| jQuery in SFCs | 12 `$()` occurrences in 2 legacy Passport SFCs | **High if reachable:** modal show/hide/focus hooks. No active global registration found; do not reintroduce these screens as part of the migration. |
| Event fallthrough/root assumptions | e.g. DeleteButton, Row/Col, UserCan and permission wrappers | **Moderate:** explicitly declare emitted events; prevent duplicate native click handling. Keep single-root attribute/class forwarding unless intentionally redesigned. Empty/conditional slot wrappers require tests. |
| Keys / if-for precedence | Index keys occur in selectors/lists; no same-opening-element if+for found by static scan | Mostly **no immediate rewrite**; review stable keys where rows reorder and conditional/template keys when updating slots. Avoid a blanket key rewrite. |

No application occurrences were found for `.native`, `$listeners`, `$attrs`, `$children`, `$parent`, `$scopedSlots`, direct `$slots`, `$on/$off/$once`, `Vue.prototype`, `Vue.mixin`, render functions, JSX, functional component options, dynamic `<component>`, beforeDestroy/destroyed or registered custom directives. `resources/js/directives/is_volunteer.js` is empty. Normal `<slot>` elements do exist and are not the removed slot API. Two `$root` references are filter access, not an event bus. Absence in CCDB code does not mean BootstrapVue/CKEditor internals are compatible.

Additional concrete hazards: DateInput already declares emits but still uses the Vue 2 input model; PieChart stores a third-party Chart instance in reactive data and lacks unmount cleanup; Vue 3 proxies can affect such instances. The CKEditor Vue 1.x adapter is Vue-2-era and needs a deliberately compatible Vue 3 adapter/editor combination, tested for initial content, edit events and modal focus; do not opportunistically upgrade editor features or licensing model. Vue Router is unnecessary for this migration.

## BootstrapVue Assessment

Global plugins: Badge, Card, Collapse, Dropdown, FormCheckbox, FormDatepicker, FormInput, FormTimepicker, FormRadio, Icons, InputGroup, Modal, Pagination, Popover, Progress, Tabs and Table. The all-in-one BootstrapVue import is commented out. `ScreenInfo.vue` locally imports `BEmbed`. No BootstrapVue utility-function import, `$bvModal`, `$bvToast` or `$bvBootstrapVue` use was found. Datepicker/timepicker plugins are registered without corresponding b-form-datepicker/timepicker tags in source.

Observed opening tags across resources Vue and Blade (includes dormant templates):

| BootstrapVue tag | Occurrences |
| --- | ---: |
| `b-modal` | 23 |
| `b-tab` | 12 |
| `b-table` | 11 |
| `b-collapse` | 8 |
| `b-card` | 7 |
| `b-form-input` | 6 |
| `b-dropdown-item` | 5 |
| `b-icon` | 5 |
| `b-pagination` | 5 |
| `b-popover` | 5 |
| `b-badge` | 4 |
| `b-form-radio` | 4 |
| `b-tabs` | 3 |
| `b-dropdown` | 2 |
| `b-form-checkbox` | 2 |
| `b-form-radio-group` | 2 |
| `b-dropdown-divider` | 1 |
| `b-embed` | 1 |
| `b-form-checkbox-group` | 1 |
| `b-icon-arrow-repeat` | 1 |
| `b-icon-box-arrow-up-right` | 1 |
| `b-icon-pencil` | 1 |
| `b-icon-trash` | 1 |
| `b-icon-x` | 1 |
| `b-input-group` | 1 |
| `b-modal-body` | 1 |
| `b-progress` | 1 |

Directives: **8 `v-b-toggle`** and **2 `v-b-modal`**. No tooltip directive was found; popovers use components. Grid/layout and most buttons are ordinary Bootstrap classes or CCDB Row/Col wrappers, not b-row/b-col/b-button. One `b-modal-body` tag exists; verify it rather than assuming it is an exported BootstrapVue component.

| Replacement difficulty | CCDB examples | Required behavior |
| --- | --- | --- |
| Trivial presentation | badge/card/progress/embed, icon presentation, layout/button markup | Preserve classes, text, accessibility labels; native HTML or small CCDB wrappers suffice. |
| Moderate controls | radio/checkbox groups, dropdowns, collapse, tabs, pagination | Value/change contracts, disabled state, keyboard navigation, focus and validation feedback. Native controls where practical. |
| Complex | 23 modals, 11 tables, 5 popovers; editor/file upload inside modals | Modal cancellation/OK lifecycle, backdrop/escape locks, focus trapping/return, table provider callbacks, remote sort/filter/pagination, busy state, refresh(), sticky headers, formatter/slot payloads and positioning. |

The two remote-provider tables (VolunteerIndex, CurationGroupList) are especially risky; the volunteer table uses callback-provided rows and meta.total, manual server sorting and explicit refresh after assignment changes. Training lists, attendee selection and documents combine local tables with form/modal state. Replacing b-table with a visually similar HTML table does not preserve these contracts.

Strategies evaluated:

1. **Bootstrap 5 + entirely own components:** maintainable for simple display/forms, but writing tables, accessible modal focus handling and popover positioning from scratch is excessive migration risk.
2. **Vue 3 Bootstrap library:** BootstrapVueNext is a reasonable candidate for complex behavior, not a chosen/installed dependency. Its APIs must be verified against CCDB's provider tables, slots, modal events and editor integration in a bounded spike. It is not a drop-in rename.
3. **Incremental BootstrapVue reduction:** introduce stable CCDB-facing interfaces for high-use controls, simplify presentation in Vue 2 first, then switch implementations after regression coverage. This keeps future admin screens from depending directly on whichever third-party API is selected.

**Recommended direction:** option 3, with ordinary HTML/Bootstrap for simple components and an evaluated Vue 3 library behind CCDB interfaces for complex components. Do not build a general design system or replace all 23 modals manually before testing one difficult case.

A practical bridge exists: [BootstrapVue's official Vue 3 guidance](https://bootstrap-vue.org/vue3/) requires **2.23.0+**, Bootstrap 4 and global/compiler compatibility MODE 2. CCDB's locked 2.22.0 does not meet that documented bridge baseline even though installed 2.23.1 does. Treat the bridge upgrade as a separate reviewed package change. Keep global MODE 2 until BootstrapVue is removed; opt individual eligible CCDB components into native behavior only when tested. [BootstrapVueNext](https://bootstrap-vue-next.github.io/bootstrap-vue-next/) targets Vue 3/Bootstrap 5; no replacement version is selected in this audit.

## Vuex Assessment

Vuex **3.6.2** is the Vue 2 line; the minimum major for Vue 3 is **Vuex 4**. Retain Vuex. The [official migration guide](https://vuex.vuejs.org/guide/migrating-to-4-0-from-3-x.html) keeps most store APIs and permits `new Store`; initialization changes to installing the store on the Vue app. Rewriting state management or adopting Composition API is unnecessary.

| Store/module | State | Getters | Mutations/actions/API |
| --- | --- | --- | --- |
| root `store/index.js` | configs JSON, User instance, requestCount | getUser, loading | setUser, addRequest, removeRequest; fetchUser action calls get_current_user -> `/api/users/current`; strict outside production |
| `messages` (namespaced) | info[], errors[] | info, errors, all | add/removeInfo, add/removeError; an addInfo action is declared but **not exported** in the module definition |
| `loading` (imported as module) | requestCount; omim/mondo/pubmed counters | loading, apiLoading, omimLoading | add/removeRequest, add/removeApiRequest; **file has no export default**, although root imports it as a default module |

The loading module is a baseline defect candidate, not a Vue 3 regression to silently fix. Root and nominal module also duplicate non-namespaced loading/getter/mutation names. Record actual startup/counter behavior in a lock-reproducible test before deciding whether the module is unused, broken or duplicated. Do not reorganize modules during the Vuex upgrade. The unused messages action has a similar baseline-versus-migration distinction.

There are 57 `$store`/mapping-helper textual references across 22 SFCs. Heavy consumers include volunteer detail/contact/demographics, assignment permissions, PrioritiesList, training attendee/email forms and global permission wrappers. Root interceptors also use the store for progress. Most resource API traffic stays outside Vuex. Preserve User class methods, permission behavior, namespaced message commits, request counter balance on errors, and strict-mode behavior under Vue 3 proxies; test class instances and non-serializable values rather than converting all state to plain objects speculatively.

## Bootstrap Assessment

Bootstrap 4 is used throughout Blade, Vue and Sass, independently of BootstrapVue. Static source counts (not generated/vendor CSS):

| Pattern | Vue | Blade | Implication |
| --- | ---: | ---: | --- |
| ml/mr/pl/pr spacing utilities | 43 | 7 | Review logical start/end counterparts |
| float-left/right or text-left/right | 27 | 10 | Logical-direction utilities |
| form-group/form-row/form-inline | 58 | 22 | Form layout changes |
| data-toggle/target/dismiss/parent | 8 | 7 | Native Bootstrap 5 data-bs attributes / event behavior |

No direct custom-control/custom-select/custom-file, input-group-append/prepend or sr-only occurrence was found in these application sources; BootstrapVue renders some old form markup internally, so zero source occurrences does not eliminate that work. `b-input-group`, legacy Passport modal markup, navbar dropdown-menu-right, and old survey panel/btn-default/pull-right remnants need page-level review. Sass imports Bootstrap 4 and BootstrapVue globally and styles card headers, modal backdrop, tables, editor and survey controls. The custom `$theme-colors` assignment appears after imports; preserve observed styling rather than assuming its placement has the intended effect.

Bootstrap 5 changes direction utilities, form layouts, data attributes and JavaScript integration; see the [official migration guide](https://getbootstrap.com/docs/5.3/migration/). **Keep Bootstrap 4 during the first Vue 3 compat cutover.** Migrate Bootstrap 5 in the later BootstrapVue replacement phase with its own visual/keyboard tests. Do not load competing Bootstrap 4 and 5 global styles on the same page. A survey-specific legacy bundle/layout can temporarily retain Bootstrap 4 on separate survey pages if needed; validate shared navbar/global components and assets explicitly. Bootstrap 5 does not justify deleting jQuery while SIRS plugins still require it.

## jQuery Assessment

| Category | Actual use | Risk / treatment |
| --- | --- | --- |
| Independent DOM utilities | Plain JS copyToClipboard, download anchors, browser navigation; not actually jQuery | Preserve behavior and DOM availability; do not count all DOM code as jQuery. |
| Bootstrap 4 dependency | bootstrap.js installs jQuery + Popper + Bootstrap JS; navbar/dropdown data APIs in both layouts | Shared Vue-root DOM; migration must avoid competing collapse/modal state owners. |
| Vue-adjacent jQuery | Legacy Passport Clients and PersonalAccessTokens: 12 `$()` calls for show/hide/focus/listeners | High if activated. No current registration/Blade use found; inventory separately from live-page work. |
| Survey-specific | Vendor survey ready handlers, skipTrigger, mutuallyExclusive, datepicker/timepicker, optional autosave | Preserve plugin initialization order, DOM selectors and serialized form payloads. |
| Third-party plugins | sirs-skiptrigger 1.2.0 and mutually-exclusive 1.0.1 are jQuery plugins, not Vue plugins | Legacy island; no Vue rewrite needed solely for compatibility. |

app.js also imperatively loads curation activities/panels and replaces select options, toggles disabled state, appends/removes notes and enforces distinct activity choices. These selectors target Blade survey questions inside `#app`, so a root rerender/remount can invalidate initialized DOM and handlers. Initial load ordering and repeated navigation must be tested. Static anomalies such as an unguarded `.not-accepting-note.remove()` are pre-existing behavior risks; this audit does not repair them or label them Vue 3 failures.

## Build Tool Assessment

- Mix 5.0.9 / webpack 4.46.0, vue-loader 15.10.0 and Vue 2 compiler are the locked SFC pipeline. No project Babel config was found; Mix defaults use preset-env with modules false, dynamic-import syntax, object-rest/spread and transform-runtime. Declared dynamic-import-webpack is not explicitly enabled by application configuration.
- Sass 1.55.0 with sass-loader 7.3.1; resolve-url-loader 3.1.4, css-loader 1.0.1 and style-loader 0.23.1 are legacy tooling. Installed Sass is 1.99.0, so its warnings/behavior would not certify the lock baseline.
- JS and CSS both call sourceMaps(). Production uses mix.version(), yielding mix-manifest.json query hashes. Async chunks use `js/modules/[name].[contenthash].js` in production and `[name].bundle.js` otherwise, publicPath `/`. There are 83 current files under public/js and public/css (including chunks/maps); no build was run to verify correspondence with source.
- Both Blade layouts call mix() for app.css/app.js. App layout defers JS; survey layout loads JS before stacked plugin scripts. Preserve ordering when moving to ESM imports or Vite.
- Custom hooks: direct assignment to `mix.config.webpackConfig.output`, CleanWebpackPlugin deleting JS/CSS output before build, conditional `if (mix.dev)` webpack configuration (mode, inline-source-map, dev server and Moment source alias), HMR host localhost:8081. That `mix.dev` condition needs verification against the installed Mix API; its mere presence does not establish that branch executes. No active explicit asset-copy rule; fonts/images are existing public assets and Sass URL processing.
- `npm run prod` and `hot` call `php artisan config:export`, which writes resources/js/configs.json; direct `production` does not. These commands are not read-only. Neither build/test command was run because Mix/CleanWebpack/config export can alter files. Purify CSS and extract-vendor settings are commented out.

| Path | CCDB-specific impact | Recommendation |
| --- | --- | --- |
| A: retain Mix/webpack family for Vue 3 | Upgrade to Mix 6/webpack 5 and matching loaders first, while Vue remains 2. Keep Blade mix(), chunk loading and globals initially. Resolve old CLI flags, crypto polyfill assumption, loader/plugins and mocha-webpack coupling. Then switch compiler/runtime independently. | **Preferred bridge.** Mix 5 itself is not the Vue 3 solution; [Mix 6 documents both Vue versions](https://laravel-mix.com/docs/6.0/vue). |
| B: Vue 3 + Vite together | Changes Vue runtime/compiler, CommonJS/global initialization, Blade asset tags, manifest/HMR, CSS URL handling and chunk delivery simultaneously. Legacy survey ready-handler ordering and compiler-included Blade roots make failures harder to isolate. | Avoid simultaneous cutover. Vite is the eventual target after Vue/UI stabilization. |

Introduce **Mix 6 before Vue 3**, retain it during compatibility/BootstrapVue work, and introduce **Vite after native Vue 3 is stable**. This is an extra temporary build step but reduces concurrent behavior changes. Vite's Laravel integration uses its own entry/manifest mechanism; plan replacement of mix() references and config export deliberately ([Laravel Vite documentation](https://laravel.com/docs/13.x/vite)). No build path was implemented or benchmarked.

## Survey Boundary

Current survey implementation consists of:

- `resources/views/layouts/survey.blade.php` and four overrides under `resources/views/vendor/surveys`: page container, address container, question_no_layout and checkbox_group_array.
- `vendor/sirs/surveys/src/Sirs/Surveys/Views/**`: rendered questions, containers, response/report views, `js/plugins.blade.php` and `js/autosave.blade.php`. The plugin/autosave scripts are vendor views, not local overrides.
- app.js's survey plugin requires and imperative curation-activity/group question population; `resources/sass/sirs-surveys.scss`; `resources/surveys/*.xml`; corresponding app/SIRS backend behavior.
- Display-only Vue components `ApplicationData`, `SurveyData`, `tabs/SurveyResponses`, and related demographics/priorities/profile UI. Attestation forms also use shared Vue question controls but are not a reason to rewrite the XML survey engine.

Vendor plugins initialize on document ready and manipulate data-skipTarget/checkbox state, date/time inputs and input-error classes. Autosave uses jQuery PUT plus serializeArray and global Moment; **config/surveys.php currently disables autosave**. Preserve that setting and test the conditional path separately if enabled in another environment; do not enable it for modernization. The page override sets timezone through plain DOM code.

Temporarily migrate Vue display components and shared input contracts only where necessary. Keep XML/questions/branching/response schema/server validation/vendor scripts unchanged. Isolate the actual survey form as a DOM region owned by its legacy scripts, with Vue mounting outside it or a deliberately tested non-reactive boundary; do not blindly apply v-pre to a region that contains live Vue controls. Prefer a separate legacy survey asset/layout boundary at the Bootstrap 5 phase if it avoids rewriting soon-to-be-replaced vendor markup. Preserve field names, IDs, skip-trigger attributes, submit navigation, finalize/read-only behavior, CSRF and timezone values. Survey replacement is a later project.

## Former Backpack / admin boundary

Existing volunteer/group/training/report pages remain migration scope; removed Backpack routes/screens are not. The future in-house users, working/curation groups, genes, options, campaigns, FAQs, categories, mail log and custom-survey administration can use the same Blade-hosted Vue components, shared HTTP/error conventions, Vuex permission state and small CCDB UI interfaces. No need for a new SPA, router, universal CRUD framework or survey-definition designer now. In particular, dormant Passport SFCs should not be registered merely to make an inventory item appear migrated.

## Testing Assessment

Only **tests/Js/setup.js** exists for JS testing; it calls jsdom-global. No `.spec.js`/JS unit test cases were found. package.json defines a Mocha 5/mocha-webpack 2 beta command targeting tests/Js/**/*.spec.js; @vue/test-utils 1.3.0, expect, moxios and jsdom 15 are locked. There is no Jest runner (the expect package is not Jest), Vitest, Cypress, Playwright, Dusk configuration or browser test suite found. Backend compatibility tests do not exercise rendered Vue behavior. A defined npm test command is not evidence of passing frontend coverage.

Minimum safety net:

- Reproduce the lock installation in an isolated workspace, pin a working Node/npm build environment, and record actual dev/production builds before changing Vue. Preserve the audited checkout's assets. Do not silently regenerate the lock to match today's node_modules.
- Add focused Vue 2 component tests using the existing Test Utils/Mocha setup: input payload/date semantics, one permission wrapper, and table provider query/pagination/error behavior. Mock HTTP rather than require the missing business test DB. Characterize store initialization/loading separately so baseline defects are not confused with migrations.
- Capture browser checks for volunteer list/filter/sort/page/assignment refresh, detail edits/upload/download, training invite/editor/calendar, reports and login/CSRF/impersonation. Include modal keyboard focus and cancellation. Use sanitized staging data; never replay mutation tests on production.
- Record survey question branching, date/time fields, activity/group options, save/back/next/finalize and read-only responses as a separate legacy-boundary checklist. Manual scripted checks are the minimum initially; a small browser automation smoke suite can be introduced in a later bounded testing task.
- During Mix 6 work, decouple the webpack-4-only mocha-webpack runner if necessary without simultaneously changing assertion/test semantics. At Vue 3, use Vue Test Utils 2 and matching compiler/runtime. A wholesale Jest/Vitest migration is not a prerequisite; do not change runtime, component library and test framework together.

## Recommended Migration Phases

| Phase | Goal and expected files/packages | Risk | Required validation | Explicitly untouched |
| --- | --- | --- | --- | --- |
| 1. Reproducible Vue 2 safety net | Isolated lock install/toolchain record; tests/Js setup/specs and minimal test-runner configuration if needed; current Vue/Test Utils/Mocha first | Low/moderate | Lock-identical install, focused tests, current build/smoke baseline; identify existing failures | Vue/Bootstrap/Mix package versions, product code, surveys/admin/backend |
| 2. Build bridge | Mix 6/webpack 5, compatible loaders/plugins and scripts; webpack.mix.js; narrowly necessary Node-core import/test-runner compatibility | Moderate | Development/production/HMR, async chunks, Blade mix(), CSS/fonts/images, tests and survey script order | Vue 2, Vuex 3, Bootstrap 4, BootstrapVue behavior, SIRS/backend |
| 3. Component/boundary preparation | Old slots, formatter imports, explicit event contracts, narrow UI interfaces, survey DOM ownership; small batches in resources/js and layouts | Moderate | Existing value/input behavior, dates, slots, permission rendering, legacy survey payloads | Runtime major versions, Bootstrap major, editor features, business rules |
| 4. Vue 3 compatibility bridge | Matching Vue/@vue/compat/compiler-sfc, Vuex 4, BootstrapVue >=2.23 bridge, required CKEditor adapter pairing, Test Utils 2; app/registration/store/compiler setup | High | MODE 2 runtime/compiler, cookie/API/CSRF, all page roots, async components, editor/modal, store loading, warning inventory | Bootstrap 4, Mix 6, URLs/API schemas, survey engine, admin rebuild |
| 5. UI library / Bootstrap migration | Replace BootstrapVue via CCDB interfaces; select complex controls only after provider-table/modal spike; Bootstrap 5 markup/Sass/JS; separate survey legacy bundle if needed | High | Remote providers, pagination, busy/refresh, keyboard focus, validation, responsive snapshots, survey boundary | Vue compat runtime until library removal, build family, survey definitions/data, product workflows |
| 6. Native Vue 3 completion | Remove remaining filters/input-model/async compatibility and private library dependencies; finish emits/fallthrough/lifecycle checks; remove @vue/compat | Moderate/high | Zero required compat flags/warnings, full focused/browser regression; mounts and date semantics | Mix, Bootstrap selection, Vuex approach, API routes/business behavior |
| 7. Vite separately | Vite + Laravel/Vue plugins, ESM entry ordering, Blade @vite integration, chunk/CSS/config-export replacement | Moderate | Production manifests, lazy assets, HMR, shared/legacy survey pages, deployment cache/asset behavior | Vue/UI behavior, Vuex, backend, surveys/admin functionality |

Use the [Vue migration build](https://v3-migration.vuejs.org/migration-build.html) temporarily, with an explicit removal phase. It covers public legacy APIs, not arbitrary dependencies on Vue 2 internals. Migrate low-dependency leaves first (ValidationError, layout Row/Col, HypothesisLink, simple badges/presentation), then radio/date wrappers and permission components, then forms/notes/attestations. Migrate provider-driven VolunteerIndex/CurationGroupList, training attendees/editor/upload modals and the survey mount boundary last. Do not turn every Options API component into a new implementation.

BootstrapVue should be reduced **before** the Vue cutover where cheap, retained only as a verified **compat bridge during** the cutover, and removed in its own UI phase. Bootstrap 5 follows the first Vue 3 compat deployment, before final compatibility removal. Vite follows both. These phase boundaries are intentional rather than a claim that every listed package combination is already tested.

## First Implementation Phase

**Exactly one recommended next task: establish a lock-reproducible Vue 2 frontend regression baseline.**

Use a disposable install from the existing lock, document a working Node/npm pair, and add a small test set for DateInput/RadioGroup value events, one permission wrapper, and VolunteerIndex provider sorting/pagination using mocked API responses. Include a store-startup/request-counter characterization check and a concise manual browser/survey smoke checklist. Reuse the existing Mocha/Test Utils 1 stack where workable; if its runner fails, document the failure and propose the smallest runner-only correction rather than upgrading Vue to make tests run. Completion requires actual passing focused tests and recorded baseline failures/limitations, with no runtime/UI major changes or product redesign. This implementation phase was **not** performed.

## Git Review

Only this audit document is added. No source, package/lock, generated asset, runtime configuration or test file was changed. No install/build/config-export command ran and no commit was created. Final verification confirmed that all 1,052 pre-existing tracked/untracked nonignored file hashes and the initial `git ls-files --stage -z` snapshot are unchanged. The only added path is this untracked report. All 92 Vue files have an inventory entry.

## Appendix A: every Vue component

Paths are relative to `resources/js/components/`. `Options` means an Options API default export; template-only and empty files are marked explicitly. Counts are source occurrences, not rendered instances. `BV` lists BootstrapVue opening-tag kinds in that file. `filters` includes template pipes **and** programmatic filter calls; DOM flags are conservative lexical indicators (a local variable called document can also match). Store refs include map helpers. All files were scanned; higher-risk integration paths were read directly. No runtime pass is implied by this static inventory.

| Component | Style | Migration characteristics | Risk |
| --- | --- | --- | --- |
| `Alerts.vue` | Options | transition 1, store 4 | Moderate |
| `aptitudes/SecondaryAptitudeControl.vue` | Options | No scanned breaking API | Low |
| `assignments/AssignActivityButton.vue` | Options | v-model 1, store 1 | Moderate |
| `assignments/AssignBaselineButton.vue` | Options | No scanned breaking API | Low |
| `assignments/AssignmentBriefList.vue` | Options | No scanned breaking API | Low |
| `assignments/AssignmentForm.vue` | Options | store 3; BV: icon-arrow-repeat | Moderate |
| `assignments/CurationGroupCell.vue` | Options | v-model 1, store 1 | Moderate |
| `assignments/GeneGroupSelector.vue` | Options | v-model 1, store 1 | Moderate |
| `assignments/StatusBadge.vue` | Options | refs 1; BV: popover | Moderate |
| `assignments/TrainingAndAttestationControl.vue` | Options | v-model 1, store 1 | Moderate |
| `attestations/AttestationForm.vue` | Options | old-slot 2, v-model 1, watch 1; BV: card | Moderate |
| `attestations/forms/ActionabilityBasic.vue` | Options | old-slot 9, v-model 4 | Moderate |
| `attestations/forms/AttestationQuestion.vue` | Options | old-slot 2, v-model 1, input-emit 1 | Moderate |
| `attestations/forms/BaselineBasic.vue` | Options | old-slot 3, v-model 1, set/delete 1, watch 1 | Moderate |
| `attestations/forms/BaselineGenetic.vue` | Options | old-slot 3, v-model 1, set/delete 1, watch 1 | Moderate |
| `attestations/forms/DosageBasic.vue` | Options | old-slot 5, v-model 2 | Moderate |
| `attestations/forms/GeneBasic.vue` | Options | old-slot 1, set/delete 1, watch 1 | Moderate |
| `attestations/forms/SomaticBasic.vue` | Options | old-slot 17, v-model 8 | Moderate |
| `attestations/forms/VariantBasic.vue` | Options | old-slot 13, v-model 6 | Moderate |
| `attestations/forms/VariantProficiency.vue` | Empty | No scanned breaking API | Dormant |
| `charts/PieChart.vue` | Options | refs 1, set/delete 2, watch 1 | Moderate |
| `curation_activities/CurationActivityDetail.vue` | Options | watch 1; BV: card | Moderate |
| `curation_activities/CurationActivityList.vue` | Options | No scanned breaking API; BV: table | High |
| `curation_groups/CurationGroupDetail.vue` | Options | watch 1; BV: card | Moderate |
| `curation_groups/CurationGroupList.vue` | Options | sync 2, v-model 3; BV: card, pagination, table; remote provider | High |
| `DateTime.vue` | Options | v-model 2, input-emit 1, watch 1; BV: input-group | Moderate |
| `DeleteButton.vue` | Options | No scanned breaking API; BV: icon-x | Moderate |
| `DemoWarning.vue` | Options | v-model 1; BV: modal | Moderate |
| `faq/ClosableAlert.vue` | Options | No scanned breaking API | Low |
| `faq/FaqList.vue` | Options | v-model 1; BV: collapse, modal | Moderate |
| `forms/inputs/BooleanRadioGroup.vue` | Options | v-model 1, input-emit 1 | Moderate |
| `forms/inputs/DateInput.vue` | Options | input-emit 1 | Moderate |
| `forms/inputs/DatePicker.vue` | Options | input-emit 1 | Moderate |
| `forms/inputs/RadioGroup.vue` | Options | v-model 1, input-emit 1, watch 1 | Moderate |
| `forms/inputs/RadioInput.vue` | Options | input-emit 1 | Moderate |
| `forms/inputs/TimePicker.vue` | Options | input-emit 1 | Moderate |
| `forms/QuestionBlock.vue` | Options | No scanned breaking API | Low |
| `GlobalProgress.vue` | Options | store 1; BV: progress | Moderate |
| `GroupVolunteerInfo.vue` | Options | v-model 2, filters 2; BV: pagination, table | High |
| `HelpButton.vue` | Options | filters 1, store 2; BV: modal | Moderate |
| `HypothesisLink.vue` | Template only | No scanned breaking API | Low |
| `ImpersonateControl.vue` | Options | v-model 3; BV: modal | Moderate |
| `layout/Col.vue` | Options | No scanned breaking API | Low |
| `layout/Row.vue` | Options | No scanned breaking API | Low |
| `NonVolunteer.vue` | Options | store 2 | Moderate |
| `notes/NoteForm.vue` | Options | v-model 1, set/delete 2, watch 1 | Moderate |
| `notes/NotesList.vue` | Options | filters 1, v-model 1, watch 1; BV: card, icon-pencil, icon-trash, modal | Moderate |
| `Notice.vue` | Options | No scanned breaking API | Low |
| `OnlyThisVolunteer.vue` | Options | store 2 | Moderate |
| `OnlyVolunteer.vue` | Options | store 2 | Moderate |
| `passport/AuthorizedClients.vue` | Options | No scanned breaking API; unregistered legacy UI | High |
| `passport/Clients.vue` | Options | v-model 4, jquery 7; unregistered legacy UI | High |
| `passport/PersonalAccessTokens.vue` | Options | v-model 1, jquery 5; unregistered legacy UI | High |
| `reports/AssignmentsReportButton.vue` | Options | No scanned breaking API; BV: popover | Moderate |
| `reports/ReportForm.vue` | Options | v-model 3, refs 3 | Moderate |
| `RichTextEditor.vue` | Options | input-emit 1; CKEditor Vue 2 adapter | High |
| `ScreenInfo.vue` | Options | v-model 1; BV: embed, modal | Moderate |
| `StickyFooter.vue` | Options | No scanned breaking API; BV: icon | Moderate |
| `training_sessions/AttendeeEmailForm.vue` | Options | v-model 3, refs 1, store 7 | Moderate |
| `training_sessions/AttendeesManager.vue` | Options | filters 2, v-model 4, refs 1, transition 1, watch 1, store 2; BV: form-input, icon, modal, popover, table | High |
| `training_sessions/InvitedAttendees.vue` | Options | set/delete 1, transition 2, watch 1, store 2, filters 1; BV: icon, popover, table | High |
| `training_sessions/InviteEmailPreview.vue` | Options | v-model 1; BV: modal | Moderate |
| `training_sessions/TrainingSessionDetail.vue` | Options | filters 1, v-model 2; BV: collapse, dropdown, dropdown-divider, dropdown-item, modal, modal-body | Moderate |
| `training_sessions/TrainingSessionForm.vue` | Options | filters 1, v-model 6, set/delete 1 | Moderate |
| `training_sessions/TrainingSessionList.vue` | Options | sync 4, v-model 3, dom 1, watch 1, filters 1; BV: badge, modal, tab, table, tabs | High |
| `UserCan.vue` | Options | store 2 | Moderate |
| `ValidationError.vue` | Options | No scanned breaking API | Low |
| `volunteers/assignments/AssignmentSummaryColumn.vue` | Options | No scanned breaking API; BV: icon-box-arrow-up-right | Moderate |
| `volunteers/ComprehensiveConvertConfirmation.vue` | Options | v-model 1, input-emit 3; BV: modal | Moderate |
| `volunteers/partials/AlreadyMemberNotice.vue` | Options | store 2 | Moderate |
| `volunteers/partials/ApplicationData.vue` | Options | No scanned breaking API; BV: table | High |
| `volunteers/partials/AssignmentCard.vue` | Options | filters 1, v-model 1, watch 1, store 4; BV: badge, modal | Moderate |
| `volunteers/partials/AssignmentStatusForm.vue` | Options | No scanned breaking API; transitive q.Promise | Low |
| `volunteers/partials/AssignmentStatusInput.vue` | Options | v-model 1 | Moderate |
| `volunteers/partials/AttestationsList.vue` | Options | filters 1; BV: modal | Moderate |
| `volunteers/partials/BasicInfoCard.vue` | Options | v-model 1; BV: modal | Moderate |
| `volunteers/partials/BasicInfoForm.vue` | Options | v-model 17, store 2 | Moderate |
| `volunteers/partials/DemographicInfo.vue` | Options | old-slot 6, v-model 10, watch 1, store 5; BV: collapse, form-checkbox, form-checkbox-group, form-input, form-radio, form-radio-group, modal | Moderate |
| `volunteers/partials/DocumentsCard.vue` | Options | refs 1 | Moderate |
| `volunteers/partials/DocumentsList.vue` | Options | filters 2, v-model 2, dom 7, store 2; BV: modal, table | High |
| `volunteers/partials/DocumentUploader.vue` | Options | v-model 4, refs 4; BV: modal | High |
| `volunteers/partials/HypothesisReminder.vue` | Options | No scanned breaking API | Low |
| `volunteers/partials/PrioritiesList.vue` | Options | filters 2, v-model 1, store 4 | Moderate |
| `volunteers/partials/StatusForm.vue` | Options | v-model 1 | Moderate |
| `volunteers/partials/SurveyData.vue` | Options | No scanned breaking API; BV: table | High |
| `volunteers/partials/tabs/SurveyResponses.vue` | Options | No scanned breaking API; BV: tab, tabs | Moderate |
| `volunteers/partials/tabs/VolunteerSummary.vue` | Options | No scanned breaking API | Low |
| `volunteers/partials/TrainingsList.vue` | Options | filters 1 | Moderate |
| `volunteers/partials/VolunteerStatusAlert.vue` | Options | No scanned breaking API | Low |
| `volunteers/VolunteerDetail.vue` | Options | v-model 3, store 5; BV: dropdown, dropdown-item, modal, tab, tabs | Moderate |
| `volunteers/VolunteerFilters.vue` | Options | v-model 5, input-emit 1, watch 1; BV: form-input | Moderate |
| `volunteers/VolunteerIndex.vue` | Options | filters 1, sync 3, v-model 8, refs 1, watch 1; BV: form-input, modal, pagination, table; remote provider, crypto import | High |
