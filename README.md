# Point

Point helps two people who live in different cities find a fair city and dates to meet. It ranks meeting cities by how fair the trip is for both people and by the total price.

Individual project, Fontys ICT semester 4, weeks 15 to 17.

## Stack

- Vite, React and TypeScript
- Vitest and Testing Library for tests
- oxlint and Prettier
- GitHub Actions for CI, Netlify for hosting and the API function

## Run it locally

You need Node 22 (see `.nvmrc`).

```bash
npm install
npm run dev
```

## Scripts

| Command                | What it does                    |
| ---------------------- | ------------------------------- |
| `npm run dev`          | Start the dev server            |
| `npm run build`        | Type check and build to `dist/` |
| `npm test`             | Run the tests once              |
| `npm run test:watch`   | Run the tests on every change   |
| `npm run lint`         | Lint with oxlint                |
| `npm run format`       | Format all files with Prettier  |
| `npm run format:check` | Check formatting (used in CI)   |

## How I work

- Every change goes through a pull request. `master` is protected and only merges with green CI.
- Branch names and commit messages start with the Jira key, for example `POINT-9-setup` and `POINT-9 Add CI workflow`.
- CI runs lint, format check, tests and build on every pull request.
- Netlify deploys `master` and makes a preview link for every pull request.

## Secrets

The Travelpayouts token is never in the code or the repo. Locally it goes in `.env` (copy `.env.example`). On Netlify it is an environment variable called `TRAVELPAYOUTS_TOKEN`. Only the serverless function in `netlify/functions` reads it, so the browser never sees it.
