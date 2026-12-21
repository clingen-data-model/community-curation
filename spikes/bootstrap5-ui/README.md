# Bootstrap 5 UI architecture spike

This is a separate native Vue 3 document with fake volunteer data and a simulated document confirmation. It never uploads a file. It is not registered in CCDB routes, Blade, Mix, or the application bundle. Exactly two components adapt the candidate library: `CcdbRemoteTable.vue` and `CcdbModal.vue`.

From this directory (verified with Node 22.23.2 / npm 12.2.0):

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run development
npm run production
```

Open `node_modules/.cache/ccdb-ui-spike/public/index.html` in a browser after either build. All generated files stay under the ignored `node_modules` directory. Dependencies are locked separately; do not install this package into the application's root package. The tests import CCDB's existing volunteer request resource and compare the adapter with the actual `VolunteerIndex` provider method, so run this inside a complete repository copy.

The root application's Mix build and `@vue/compat` remain unchanged. The spike uses webpack 5 directly to keep its dependencies, native Vue runtime, and Bootstrap 5 CSS out of application and survey pages. The old Mocha/jsdom tooling intentionally matches the existing test harness generation; npm emits legacy transitive dependency deprecations. This package is an evaluation artifact, not a production deployment package.

## Browser acceptance still required

The seven jsdom tests cover requests, remote table interactions, stale responses, and modal state/events. They do not establish visual or accessibility acceptance. In the standalone document:

1. Filter, sort, page, and refresh; check visible busy status and totals, narrow-screen layout, and keyboard table/pagination controls.
2. Focus **Add Document** and activate it with the keyboard. Confirm focus enters the modal, its title is announced, and Tab/Shift+Tab remain inside it.
3. Enter a name/select a file; confirm, cancel, press Escape, and dismiss by clicking outside the dialog on separate openings. Check focus returns to **Add Document** each time.
4. Reopen several times; verify focus, body scrolling, and backdrop cleanup. Check nested controls retain the intended values. Input reset after a real upload remains the caller's responsibility.
5. Before migrating DocumentUploader, repeat with actual async success/failure and its page's surrounding controls. The prototype performs no upload/API write.

See [the Phase 13 report](../../Documentation/bootstrap5-ui-migration-spike.md) for contracts, limitations, and the proposed next batch.
