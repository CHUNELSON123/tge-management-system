# The Green Entrepreneur (TGE) Management System

A modular full-stack platform for TGE's public website and organisational operations, including administration, membership, programmes, cohorts, mentorship, resources, events, payments, communications, and the member business directory.

## Repository structure

- `client/` — Next.js web application (public pages and role-based portals).
- `server/` — Express API, authentication, authorisation, application workflows, and integrations.
- `database/` — Prisma schema, PostgreSQL migrations, and database scripts.
- `TGE Project Docs/` — requirements, architecture, planning, and testing documentation.
- `TGE UI/` — interface references and design assets.

## Runtime architecture

Browser → Next.js client → Express API → PostgreSQL (Prisma).

The server is organised as a modular monolith. Business logic and persistence are grouped by domain; the client is organised by application module.

## Prerequisites

- Node.js 22 or 24 (use the version selected by the deployment pipeline).
- npm.
- PostgreSQL.
- Environment variables configured separately for the client, server, and database packages.

## Local development

1. Create a PostgreSQL database for development.
2. Copy the relevant `.env.example` files to local `.env` files and replace all placeholders. Never commit real secrets.
3. Configure `DATABASE_URL` in the database package environment.
4. Install dependencies from the repository root using the package/workspace setup documented in the package manifests.
5. Generate the Prisma client and apply migrations using the database package scripts.
6. Start the API from `server/` and the web client from `client/`.

Consult the package scripts in each package before running database or deployment commands. Do not use production credentials for local tests.

## Required production configuration

The production environment must be owned and administered by TGE. At minimum, TGE should control:

- Domain registrar and DNS.
- GitHub organisation/repository and deployment integration.
- Frontend and backend hosting projects.
- Managed PostgreSQL project, backups, and database credentials.
- Email provider and verified sending domain.
- File/object storage and backups.
- Any future payment gateway accounts and webhook secrets.
- Monitoring, error reporting, and billing contacts.

Use separate least-privilege accounts for developers and operators. Store secrets in the relevant provider's secret manager/environment settings, not in source control.

## Resource file persistence

The current resource storage adapter writes files to the local filesystem. Its default path is `./storage/resources`, and it can be changed with `RESOURCE_STORAGE_ROOT`.

**Production warning:** a container/service filesystem may be ephemeral. If the deployment platform does not provide a persistent volume mounted at `RESOURCE_STORAGE_ROOT`, uploaded resources can be lost during redeploys, restarts, or instance replacement. Before production launch, either:

1. Attach a persistent disk/volume and set `RESOURCE_STORAGE_ROOT` to its mount path, then verify read/write access and backup/restore; or
2. Replace the local adapter with managed object storage and configure lifecycle, access control, and backups.

Do not treat a successful application deployment as proof that uploaded files are durable.

## Quality checks

GitHub Actions is configured to run database-backed checks, server tests, client lint/type/build checks, dependency auditing, and CodeQL. A green CI run is necessary but does not replace staging acceptance tests against real provider configuration.

## Deployment and handover

TGE should create and own production provider accounts and billing relationships. The implementation team can be invited with scoped access. Before handover, document the deployed URLs, environment-variable names (never values), migration procedure, backup/restore procedure, storage location, provider billing owner, and incident contacts.
