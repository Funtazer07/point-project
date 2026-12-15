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

| Command                 | What it does                                   |
| ----------------------- | ---------------------------------------------- |
| `npm run dev`           | Start the dev server                           |
| `npm run build`         | Type check and build to `dist/`                |
| `npm test`              | Run the tests once                             |
| `npm run test:watch`    | Run the tests on every change                  |
| `npm run lint`          | Lint with oxlint                               |
| `npm run format`        | Format all files with Prettier                 |
| `npm run format:check`  | Check formatting (used in CI)                  |
| `npm run update:places` | Rebuild the city and airport lists (see below) |

## City and airport lists

The home-city fields and the airport choices use two files in `src/data/`. They are trimmed
copies of the public Travelpayouts reference data, so the browser never calls Travelpayouts
for places.

- `cities.json`: cities with an airport you can book. Name, city code and country.
- `airports.json`: real airports only, no railway or bus stations. Name, code, city code and
  location (2 decimals).

When someone picks a city, its own airports are ticked. Airports within 150 km are suggested
and start unticked. Anyone can add any other airport. Assumption: there is no limit on how many airports a
person ticks; each one is a price request later. Run `npm run update:places` to refresh both
files, for example when an airport opens.

## How I work

- Every change goes through a pull request. `master` is protected and only merges with green CI.
- Branch names and commit messages start with the Jira key, for example `POINT-9-setup` and `POINT-9 Add CI workflow`.
- Run `npm run check` before you push. CI runs lint, format check, type check, tests and build on
  every pull request, and a pull request only merges when they pass.
- Tests sit next to the file they test and are named as a sentence about behaviour.
- Imports include the file extension: `from './prices.ts'`.
- No new packages without a reason written in the pull request.
- Netlify deploys `master` and makes a preview link for every pull request.

## Price API

The app gets flight prices from one Netlify function: `GET /api/prices`.

| Parameter     | Example      | Notes                                   |
| ------------- | ------------ | --------------------------------------- |
| `origin`      | `EIN`        | Required. 3-letter airport or city code |
| `destination` | `PRG`        | Optional. Leave out for "anywhere"      |
| `departure`   | `2027-01`    | Required. `YYYY-MM` or `YYYY-MM-DD`     |
| `return`      | `2027-01-15` | Optional. Not with `oneWay=true`        |
| `oneWay`      | `true`       | Optional. Default `false`               |

It calls the Travelpayouts `prices_for_dates` endpoint and answers with
`{ currency, prices: [...] }`. Each price has `foundOn`, the day another user found it,
so the app can show how old the price is. The same search is cached for 24 hours on
Netlify's CDN. The function file `netlify/functions/prices.ts` stays small; the logic and its tests are in
`netlify/lib/`, so Netlify does not treat a test file as a function.

## Secrets

The Travelpayouts token is never in the code or the repo. Locally it goes in `.env` (copy `.env.example`). On Netlify it is an environment variable called `TRAVELPAYOUTS_TOKEN`. Only the serverless function in `netlify/functions` reads it, so the browser never sees it.
