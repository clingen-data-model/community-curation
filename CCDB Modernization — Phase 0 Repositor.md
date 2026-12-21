# CCDB Modernization — Phase 0 Repository Audit

We are beginning a modernization of CCDB. Before proposing or making any changes, perform a thorough audit of the repository as it exists today.

## Important constraints

- **Do not modify any code, configuration, dependencies, migrations, lock files, or generated files.**
- Do not run dependency upgrades.
- Do not automatically fix deprecated code.
- Do not create migrations.
- Do not refactor.
- Do not remove Backpack.
- Do not implement the new survey.
- Preserve the working tree exactly as you found it.
- You may run safe read-only inspection commands and existing tests/build commands when appropriate.
- Base conclusions on the actual repository rather than assumptions from other ClinGen applications.
- If something cannot be determined, explicitly say so rather than guessing.

At the end, confirm that `git status` is clean or identify any pre-existing changes that were present before the audit.

The goal is to produce an **inventory and modernization risk assessment**, not an implementation plan or code changes.

---

# 1. Backend/framework inventory

Determine the current:

- Laravel version
- PHP requirement and likely PHP runtime version(s)
- Composer version/format if relevant
- `composer.json` direct dependencies
- important versions resolved in `composer.lock`
- Laravel Passport version and usage
- authentication-related packages
- Backpack packages and versions
- testing packages
- queue/event-related packages
- file/upload packages
- API/integration packages
- other major backend dependencies

Identify dependencies that are:

- deprecated
- abandoned
- incompatible with newer Laravel/PHP versions
- likely blockers for upgrading Laravel
- custom forks or unusually pinned versions

Do not upgrade anything.

---

# 2. Laravel application architecture

Document the important backend structure, including:

- service providers
- middleware
- route files
- controllers/actions/services
- models
- observers/listeners
- events
- jobs
- queues
- console commands
- scheduled commands
- policies/gates
- API resources
- notifications/mail
- filesystem/storage usage

Identify application areas that appear tightly coupled to the current Laravel version or third-party packages.

---

# 3. Authentication and authorization

Trace the current authentication system.

Determine:

- how normal users authenticate
- whether Passport is used and exactly what it is used for
- whether session/web authentication is also used
- API authentication mechanisms
- roles and permissions
- admin authorization
- middleware involved
- authorization checks in controllers/actions/routes
- any server-to-server authentication
- token/client management
- login/logout/password/reset flows if present

Describe the flows rather than proposing replacements.

Flag authentication behavior that could be sensitive during a Laravel/Passport upgrade.

---

# 4. Backpack audit

Determine the exact Backpack version and identify **every user-facing or operational function currently provided by Backpack**.

For each Backpack area/page, document:

- route/URL if identifiable
- controller or CRUD controller
- model(s)
- operation(s): list/create/edit/delete/show/etc.
- fields displayed or editable
- filters/search functionality
- validation
- permissions/authorization
- relationships being managed
- custom Backpack views/widgets/operations
- uploads/files managed through Backpack
- any business logic triggered by Backpack actions

Also identify:

- Backpack-specific traits on models
- Backpack middleware
- Backpack service providers
- Backpack configuration
- Backpack routes
- dependencies used only by Backpack
- application code that assumes Backpack is installed

Produce a **Backpack Replacement Inventory** that we can later use to verify that all required administrative functionality is restored.

Do NOT build the replacement interface yet.

---

# 5. Existing survey architecture

This is particularly important because a future project will replace the current survey.

Document how the existing survey works from end to end.

Identify:

- where survey definitions/questions are stored
- whether questions are hard-coded, database-driven, JSON/config-driven, or mixed
- survey-related models
- database tables
- migrations
- controllers/actions/services
- Vue components/views
- routes
- validation
- response storage
- answer formats/types
- conditional questions/branching if present
- scoring/calculation logic if present
- completion/status logic
- admin configuration
- reports/exports
- emails/notifications
- certificates or other downstream workflows
- any jobs/events/listeners triggered by survey activity
- external systems that consume survey data

Trace approximately:

`survey definition -> UI -> submission -> validation -> persistence -> downstream usage`

Identify code that assumes specific question IDs, field names, response structures, or survey versions.

Do **not** recommend JSON vs database storage yet. We first need to understand the existing behavior and dependencies.

---

# 6. Frontend inventory

Determine the current:

- Vue version
- Vuex version and store organization
- Vue Router version
- Bootstrap / BootstrapVue / other UI framework versions
- build tooling
- webpack/Laravel Mix/Vite configuration
- npm/yarn package manager
- Node requirements if documented
- frontend test framework
- browser/E2E framework

Describe the frontend structure:

- application entry points
- router
- stores/modules
- components
- pages/views
- shared components
- API/client layer
- authentication state handling
- layouts
- admin-related frontend code if any

Identify Vue 2-specific libraries or patterns likely to block Vue 3.

Do not convert anything to Vue 3.

---

# 7. External integrations and Data Exchange

Inventory external systems and APIs.

Pay particular attention to ClinGen/Data Exchange usage.

For each integration identify, where possible:

- purpose
- direction: inbound/outbound/both
- authentication
- endpoints/topics
- services/classes responsible
- events/jobs involved
- retry/error handling
- configuration/environment variables
- payload/schema dependencies

Also identify webhook endpoints and scheduled synchronization processes.

Do not expose actual secrets in the report.

---

# 8. Uploads and file handling

If CCDB handles uploads/files, document:

- upload endpoints
- validation
- size/type restrictions
- storage disks
- local vs remote storage
- public/private access
- download routes
- generated files
- certificates/PDFs if applicable
- admin-managed files
- cleanup/deletion behavior

Identify anything dependent on PHP/nginx/Apache/container upload limits.

---

# 9. Queues, jobs, events, and scheduling

Inventory:

- queue connections
- queued jobs
- events/listeners
- failed-job handling
- scheduled commands
- cron expectations
- long-running workers
- retry behavior
- deployment/runtime requirements for workers

Identify modernization-sensitive behavior, especially behavior where framework changes could alter execution or serialization.

---

# 10. Database and migrations

Document:

- database engine expected by the application
- database version if available from repository/deployment configuration
- major domain tables
- survey-related tables
- authentication tables
- Backpack/admin-related tables
- upload/file tables
- integration/message tables
- queue tables

Identify migrations or raw SQL that may depend on a particular database engine/version.

Identify schema areas likely to be touched by:

1. framework modernization,
2. Backpack removal/replacement,
3. future survey redesign.

Do not create or modify migrations.

---

# 11. Test infrastructure

Inventory all existing testing.

Separate:

### Backend
- PHPUnit/Pest version
- unit tests
- feature/integration tests
- database test strategy
- factories/fixtures
- authentication tests
- survey tests
- admin/Backpack tests
- API/integration tests
- queue/event tests

### Frontend
- Jest/Vitest/etc.
- component tests
- store tests
- router tests

### Browser/E2E
- Cypress/Dusk/Playwright/etc.
- major workflows covered

Run existing test suites only when reasonably safe and document:

- command
- pass/fail result
- failures
- environmental prerequisites that prevent execution

Do not modify tests merely to make them pass.

Identify critical application behavior that appears to have little or no automated coverage.

---

# 12. Containers and deployment

Inspect:

- Dockerfiles
- docker-compose files
- container images
- PHP runtime
- web server
- queue worker containers
- cron/scheduler setup
- Node/build containers
- database containers
- deployment scripts
- OpenShift/Kubernetes manifests if present
- CI/CD configuration
- environment configuration examples

Document runtime requirements and likely constraints for newer Laravel/PHP/Node versions.

Do not modify deployment files.

---

# 13. Modernization blockers and risks

Based strictly on the audit, identify likely risks/blockers.

Categorize each as:

**A. Framework modernization**
Required to keep the application/runtime/framework supported.

Examples:
- PHP upgrade
- Laravel upgrade
- Passport compatibility
- Composer dependency conflicts
- Node/build tooling compatibility

**B. Existing-behavior restoration/replacement**
Functionality that already exists and must eventually be preserved or deliberately replaced.

Most importantly:
- Backpack admin functionality
- authentication behavior
- uploads
- operational/admin workflows

**C. New product work**
Behavior that changes or extends what CCDB currently does.

Most importantly:
- new survey design
- admin-maintainable survey definitions
- new survey workflows
- unrelated feature tickets

Do not treat category C work as a prerequisite for category A unless repository evidence demonstrates a genuine technical dependency.

---

# 14. Upgrade dependency map

Without proposing a detailed implementation yet, identify dependencies between modernization areas.

For example:

`PHP version -> Laravel version -> Passport/package compatibility`

or:

`Backpack dependency -> Laravel upgrade blocker`

or:

`Vue 2 UI dependency -> Vue 3 migration`

The purpose is to help determine which work must happen first and which work can remain isolated.

Pay special attention to whether Backpack must be removed before a Laravel upgrade, can survive an intermediate Laravel version, or is otherwise an upgrade blocker.

Do not remove it yet.

---

# Required final report

Produce the audit in this structure:

## 1. Executive Summary

Current high-level architecture and the most important findings.

## 2. Version Inventory

Backend, frontend, runtime, testing, build, and major dependencies.

## 3. Backend Architecture

Important application structure and patterns.

## 4. Authentication & Authorization

Current flows and modernization-sensitive areas.

## 5. Backpack Replacement Inventory

Complete inventory of existing admin functionality.

## 6. Survey Architecture

Current survey definition, rendering, submission, persistence, and downstream dependencies.

## 7. Frontend Architecture

Vue application structure and major dependencies.

## 8. External Integrations / Data Exchange

Integration inventory and relevant runtime behavior.

## 9. Files / Uploads

Current file handling and constraints.

## 10. Jobs / Queues / Events / Scheduler

Operational background behavior.

## 11. Database & Migrations

Important schema areas and compatibility concerns.

## 12. Test Coverage

Current test infrastructure, results, and major coverage gaps.

## 13. Deployment / Runtime

Containers, OpenShift/deployment setup, and runtime requirements.

## 14. Deprecated / Abandoned / Blocking Dependencies

Include evidence for why each dependency is a concern.

## 15. Modernization Risk Assessment

For each significant risk include:

- risk
- affected area
- evidence/file references
- severity: Low / Medium / High
- why it matters
- whether it belongs to A, B, or C

Where:

- **A = Framework modernization**
- **B = Existing behavior restoration/replacement**
- **C = New product work**

## 16. Upgrade Dependency Map

Show what depends on what, without yet creating the implementation roadmap.

## 17. Open Questions

Anything that cannot be answered from the repository alone.

## 18. Repository State

Confirm that no files were intentionally changed during the audit and provide final `git status`.

---

## Evidence requirement

For important findings, include specific repository evidence such as:

- file path
- relevant class/component/config name
- package/version
- route
- migration/table
- test name

Avoid vague statements such as "the app appears to use Passport" when the repository can establish exactly how it is used.

Do not generate implementation code.

Do not begin modernization.

Do not produce the next coding-agent prompt.

Stop after delivering the repository audit.





