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
| `npm run record:demo`   | Save real prices for demo mode (see Demo mode) |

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

## Results

After the search form, the results screen asks `/api/prices` for "anywhere" prices from every
ticked airport, once per month (at most three months of a date range). It keeps the cheapest
price per destination city and lists up to 15 cities.

- Each person's cost is their fare plus 10 euros for every hour of travel (Assumption). A city
  scores both costs added plus half the difference between them (Assumption), and the lowest
  score comes first. So a city with two 20 hour trips no longer beats a short trip that costs a
  little more, and a city that is much worse for one of you moves down. When a travel time is
  missing, the total price decides.
- The two people must be in the city on the same nights: for each city the app picks the
  lowest scoring pair of trips that share at least the chosen number of nights, and the
  card says how many nights you are together. A city where no pair overlaps stays in the list,
  below the cities where you meet, and says the trips do not overlap.
- A city with a price for only one person stays in the list, below the cities with two prices,
  and says "no recent price" for the other person.
- Each price shows its age ("checked 3 days ago") and the airports. The page says that prices
  are not live and that the booking site shows the real price.
- "See the trips and booking links" opens one city. Each person gets the outbound and the
  return flight (day, time, airports, transfers) and a link to Aviasales that opens in a new
  tab. The link is the one the price API returned. Only a secure `aviasales.com` address is
  shown as a link. Back to the cities keeps the list, without new requests.
- Assumption: the return flight leaves from the airport where the outbound lands, and the time
  shown is the clock time at the airport the flight leaves from.
- Travel time is the `duration` Travelpayouts returns: both directions together, with waits at
  transfers, from airport to airport. It is not door to door.
- Assumption: a round trip one night longer or shorter than the chosen length still counts,
  because cached round trips are rare.
- Assumption: a round trip that starts in a month also ends in that month.
- `npm run dev` has no `/api/prices`, so the results screen shows an error there. Run the app
  with the Netlify CLI (`npx netlify dev`) and a token in `.env` to see real prices.

## Demo mode

For the Expo, or when the price API has gaps or is down, open the app with `/?demo`. The results
then come from `src/data/demo-prices.json`, real answers of the price function that were saved
earlier. The app never calls `/api/prices` in demo mode and shows a banner: "Demo mode. These are
saved prices from <date>, not live prices." The banner has a "Use live prices" button. When the
live prices fail, the error also offers "Use the saved demo prices".

- The saved file covers only the airports and months that were recorded. For anything else the
  demo says it has no saved prices. The file starts with Eindhoven (EIN) for January 2027.
- Record more with the price function running (`npx netlify dev`, token in `.env`):

```bash
npm run record:demo -- EIN,RIX 2027-01,2027-02
```

The two arguments are the airports and the months. Recorded answers are merged into the file.
Every recorded answer is one API request, so keep the lists short.

- The file is loaded only in demo mode, as a separate chunk.
- Assumption: ages such as "checked 12 days ago" are counted from today, so they grow as the
  saved file gets older. Record again before the Expo.

## Secrets

The Travelpayouts token is never in the code or the repo. Locally it goes in `.env` (copy `.env.example`). On Netlify it is an environment variable called `TRAVELPAYOUTS_TOKEN`. Only the serverless function in `netlify/functions` reads it, so the browser never sees it.
