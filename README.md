# Trade Finance Services 🚀

This TFS micro-service is a centralised API for internal UKEF services.

This API provides integrations and endpoints for reading and writing to the following services:

- **ACBS** (Advanced Commercial Banking System)
- **GIFT** (Guarantee, Insurance, & Financing Tracker). Replaces ACBS

**Status** 🚦

[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-%23FE5196?logo=conventionalcommits&logoColor=white)](https://conventionalcommits.org)

**CI** 💫

![Lint](https://github.com/UK-Export-Finance/tfs-api/actions/workflows/lint.yml/badge.svg)
![SCA](https://github.com/UK-Export-Finance/tfs-api/actions/workflows/sca.yml/badge.svg)
![QA](https://github.com/UK-Export-Finance/tfs-api/actions/workflows/test.yml/badge.svg)
![Release](https://github.com/UK-Export-Finance/tfs-api/actions/workflows/publish.yml/badge.svg)

**CD** 🚀

![Release](https://github.com/UK-Export-Finance/tfs-api/actions/workflows/deployment.yml/badge.svg?branch=dev)
![Release](https://github.com/UK-Export-Finance/tfs-api/actions/workflows/deployment.yml/badge.svg?branch=staging)
![Release](https://github.com/UK-Export-Finance/tfs-api/actions/workflows/deployment.yml/badge.svg?branch=production)

## Install 💻

```bash
npm ci
```

When committing changes - If the pre-commit hook does not run, execute the following command:

```bash
npx husky
```

## Environment Variables 👨🏼‍💻

On first setup you will need to create a `.env` file in the route of the project, refer to `.env.sample` for the required variables. A member of the team should
send an encrypted copy of the `.env` file.

Environment variable tips:

- USE_PINO_PRETTY_LOG_FORMATER - Pino pretty should be enabled just in Dev laptop, as pino-pretty is development
- GIFT HTTP error logs exclude request configuration, including API keys, regardless of the REDACT_LOGS setting.
- ACBS_USE_RETURN_EXCEPTION_HEADER - When true an additional request header 'ReturnException' is sent to ACBS. The 'ApiResult' and 'ErrorResult' response headers
can be used for debugging.
- ACBS_AUTHENTICATION_ID_TOKEN_CACHE_TTL_IN_MILLISECONDS - A value of 0 will cache the first id token PERMANENTLY but ACBS accepts tokens just for 30 minutes.

## Compilation / Build ⚙️

### TypeScript Configuration

This file configures how TypeScript compiles your code:

tsconfig.build.json

### Extends 🔱

The `extends` property specifies the path to the base configuration file which is set to `./tsconfig.json`.

## Compiler Options 🔧

The `compilerOptions` property specifies the compiler options.

- `types` specifies the types that should be included in the compilation, `node` in this case.

## Include 📂

The `include` property specifies the files that should be included in the compilation.

## Exclude 🚫

The `exclude` property specifies the files that should be excluded from the compilation.

- `node_modules` excludes the `node_modules` directory.
- `test` excludes the `test` directory and all files that end with `.test.ts`.
- `dist` excludes the `dist` directory.
- `docker-compose*.yml` excludes all files that start with `docker-compose` and end with `.yml`.
- `Dockerfile` excludes the `Dockerfile` file.
- `logs` excludes the `logs` directory.

## Run 💡

How to run `tfs` on local environment as `dev` runtime mode.

```bash
# using docker-compose
$ docker compose up --build
```

```bash
# without docker-compose
$ npm run start:dev
```

To view the Swagger API documentation visit [localhost:{PORT}/docs](http://localhost:3001/docs). You will be prompted for a username & password, these are the
Swagger credentials in your `.env`.

To view the API documentation in YAML format visit [localhost:{PORT}/openapi/yaml](http://localhost:3001/openapi/yaml).

Note: `PORT` will default to `3001` if it's not assigned a value in the `.env` file.

## ACBS Integration 📍

The Trade Finance Services API supports integration with ACBS (Advanced Commercial Banking System).

Extensive documentation can be found on [SharePoint](https://ukef.sharepoint.com/sites/pmo-PRO211/Shared%20Documents/Forms/AllItems.aspx?id=%2Fsites%2Fpmo%2DPRO211%2FShared%20Documents%2F1%2E%20TO%20USE%20New%20file%20plan%2FAPIM%20TFS%2C%20ACBS%20integration&viewid=c6186b2e%2D090e%2D45fe%2Dad32%2D4311e04fa0a1&as=json)

## GIFT Integration 🎁

The Trade Finance Services API supports integration with GIFT (Guarantee, Insurance, & Financing Tracker) for certain operations.

Extensive documentation can be found on [SharePoint](https://ukef.sharepoint.com/sites/pmo-PRO211/Shared%20Documents/Forms/AllItems.aspx?id=%2Fsites%2Fpmo%2DPRO211%2FShared%20Documents%2F1%2E%20TO%20USE%20New%20file%20plan%2FDTFS%2C%20APIM%2C%20GIFT%20integration&viewid=c6186b2e%2D090e%2D45fe%2Dad32%2D4311e04fa0a1&as=json):

### Feature Flag

GIFT integration is controlled via the `FF_GIFT_ENABLED` environment variable:

- `FF_GIFT_ENABLED=true` - Enables GIFT module and endpoints
- `FF_GIFT_ENABLED=false` - Disables GIFT module (default)

### Environment Variables

To enable GIFT integration, configure the following environment variables in your `.env` file:

```bash
# GIFT Feature Flag
FF_GIFT_ENABLED=true

# GIFT API Configuration
GIFT_API_URL=https://gift-api-endpoint.example.com
GIFT_API_KEY=your-api-key-here
GIFT_API_MAX_REDIRECTS=5
GIFT_API_TIMEOUT=30000
GIFT_HTTP_VERSION=2

# GIFT Queue Storage (Azure Queue Storage)
GIFT_QUEUE_STORAGE_ACCOUNT_NAME=your-storage-account
GIFT_QUEUE_STORAGE_CONNECTION_STRING=DefaultEndpointsProtocol=https;AccountName=...
```

### GIFT Endpoints

When GIFT is enabled (`FF_GIFT_ENABLED=true`), the following endpoints are available:

- **Facilities**: Create, retrieve, and amend GIFT facilities
- **Currencies**: Retrieve supported currencies
- **Fee Types**: Retrieve available fee types

Full documentation is available via the Swagger API docs at [localhost:{PORT}/docs](http://localhost:3001/docs) when GIFT is enabled.

### Testing GIFT Endpoints

```bash
# Run all GIFT API tests
npm run api-test:gift

# Run specific GIFT test file
npx jest --testPathPatterns="gift"
```

### API Key Authentication

GIFT endpoints require an API key header for authentication. Include the following in your requests:

```http
X-API-KEY: your-api-key-value
```

The API key is configured via the `GIFT_API_KEY` environment variable.

## Test 💹

We are running several test suites as part of our CI/CD pipeline.

- Unit test :   These tests are written using Jest and ends with `*.test.ts` extension.
- API test  :   These tests are written using Jest and ends with `*.api-test.ts` extension.

```bash
# unit tests
$ npm run unit-test

# api tests
$ npm run api-test

# api tests with nock debugging (very useful if tests are failing)
$ DEBUG=nock.* npm run api-test
```

## Docker 📦

### 1. Dockerfile

Dockerfile is used to build and run a Node.js application in a containerized environment.

#### Stage 1: `Build`

It specifies the base image as `node:19.9-alpine3.16`, which is a minimalistic image of Node.js 19.9 running on Alpine Linux 3.16. The RUN command installs bash
and curl packages, then deletes the cache to reduce the image size.

The `WORKDIR` command sets the working directory to `/app`. The `COPY` command copies package.json and package-lock.json to the /app directory, followed by the
npm ci command, which installs the dependencies listed in package.json while ensuring compatibility with peer dependencies.
The COPY command copies the rest of the files in the current directory to the /app directory. The `npm run build` command builds the application.
Finally, the npm ci command installs **only** the dependencies listed in `package.json`, ignoring the `devDependencies`, thus reducing the final build image size.

#### Stage 2: `Production`

This section sets up the production stage of the Dockerfile. It specifies the same base image as the build stage. The `WORKDIR` command sets the working
directory to `/app`.
The `COPY` command copies package.json, package-lock.json, node_modules/, and dist/ directories only from the build stage to the /app directory (production stage).
Finally, the `USER` command switches the user to the node user, and the CMD command runs the npm `run start:prod` command to start the application in production
mode.

#### Conclusion

Overall, the Dockerfile sets up a secure build and deployment environment for the Node.js application, with a non-root user and a lean production image
containing only the necessary dependencies and files.

### 2. docker-compose.yml

This is a Docker Compose file used to define and configure the `api` service.

The first section defines the version of the Compose file syntax being used (version `3.8`), and the services that will be run.

Under the api **service**, the following options are specified:

- `build`: specifies the build context for the Docker image. In this case, it is set to the current directory (.), which means that Docker will look for a
Dockerfile in the current directory to build the image.
- `image`: specifies the name of the Docker image that will be built.
- `container_name`: specifies the name of the Docker container that will be created from the image.
- `restart`: specifies that the container should always be restarted if it stops running.
- `command`: specifies the command that should be run when the container starts. In this case, it is set to `npm run start:prod`.
- `ports`: specifies the ports that should be exposed by the container. In this case, it is set to ${PORT}:${PORT}, which means that the value of the PORT
environment variable will be used for both the host and container ports.
- `volumes`: specifies any directories or files that should be mounted as volumes inside the container. In this case, it is set to `./:/app/src:rw`, which means
that the current directory on the host machine will be mounted as a **read-write** volume at `/app/src` inside the container.
- `environment`: specifies any environment variables that should be set inside the container. In this case, a list of environment variables is provided, but
their values are not specified in the file since they will be referred from local `.env` file. (Please refer to `.env.sample` for getting started).

The next section defines a **healthcheck** for the container, which will periodically check if the container is running correctly. The options specified are:

- `test`: specifies the command that should be run to test the health of the container. In this case, it is set to
  `['CMD', 'curl', '-f', 'http://localhost:${PORT}']`, which means that the healthcheck will run the curl command to make a
  request to the container's web server and check if it receives a response.
- `retries`: specifies the number of times that the healthcheck should be retried before considering the container as unhealthy.
- `interval`: specifies the interval at which the healthcheck should be run.
- `timeout`: specifies the maximum amount of time that the healthcheck command can run before being considered as failed.
- `start_period`: specifies the amount of time to wait before running the first healthcheck after the container has started.

## Deployment & Branching Strategy 🌿

### Branch Structure

The TFS API follows a multi-environment branching strategy:

- **`main`** - Integration branch for PR merges and development
- **`dev`** - Development environment deployment branch
- **`staging`** - Staging environment deployment branch  
- **`production`** - Production environment deployment branch (may be ahead with hotfixes)

### Deployment Process

Deployments are executed using the deployment script:

```bash
./deploy.sh
```

Automatic deployments are triggered when commits are pushed to any of the deployment branches (`dev`, `staging`, `production`).
These are handled by the GitHub Actions CI/CD pipeline (`.github/workflows/deployment.yml`).

### Environment-Specific Deployments

- **Dev** - Auto-deploys on push to `dev` branch
- **Staging** - Auto-deploys on push to `staging` branch
- **Production** - Auto-deploys on push to `production` branch or manual dispatch

### Handling Branch Divergence

⚠️ **Important**: The production branch may be ahead of dev/staging due to hotfixes. When preparing a production deployment:

1. **Check branch status** - Verify that production is ahead and understand what changes are only in production:

   ```bash
   git log dev..production --oneline
   git log staging..production --oneline
   ```

2. **Hotfix/branch sync - dev branch** - After a production hotfix is complete - create a PR

   ```bash
   # Back-merge production changes to dev branch
   
   git checkout dev
   git pull origin dev
   git checkout -b chore/merge
   git merge production
   git push origin chore/merge
   ```

3. **Post-hotfix sync - dev deployment** - After the dev merge PR is merged - trigger a deployment to dev environment

4. **Post-hotfix sync - staging** - After the dev deployment is complete - trigger a deployment to staging environment. This will update the staging branch.

## Code ⌨️

### Generating new resources

To simplify the generation of new resources, you can use the boilerplate [CRUD](https://docs.nestjs.com/recipes/crud-generator)

```bash
nest g resource users
```

### Writing logs using PinoJS

```bash
# error
this.logger.error({ id: 'your message here' }, 'context-name');

# info
this.logger.info({ id: 'your message here' }, 'context-name');
```

### Authentication

The Trade Finance Services API requires an API Key in order to access its resources.
This can be achieved by providing a randomised API Key as an environment variable (`API_KEY`) which defines the name of the header passed to the API.

### Caching

Currently, only the ID token that is used for authenticating our requests to ACBS is cached.
The lifetime of this cache is controlled by the `ACBS_AUTHENTICATION_ID_TOKEN_CACHE_TTL_IN_MILLISECONDS` environment variable.
This token has a lifetime of 30 minutes, so it is safe to set this variable to any value between 1 and 180000000.

Do NOT set the variable to 0, as this will cache the ID token permanently.

We do not have a setting to disable this cache, but setting the TTL to 1ms will _essentially_ disable it.

### Writing Conventional Commits

The most important prefixes you should have in mind are:

1. `fix:` which represents bug fixes, and correlates to a [SemVer](https://semver.org/) **patch**.
2. `feat:` which represents a new feature, and correlates to a [SemVer](https://semver.org/) **minor**.
3. `feat!:`, `fix!:` or `refactor!:`, etc., which represent a breaking change (indicated by the `!`) and will result in a [SemVer](https://semver.org/) **major**.
