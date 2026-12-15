# Guide for AI agents

How to work in this repository as an AI coding agent. The README stays the source for details; this
file says what to read, what to run, and what not to do.

Point is a web app for two people who live in different cities and want to meet. It ranks meeting
cities by how fair the trip is for both people (difference in travel time) and by total price, and
links to a booking site. It is an individual Fontys ICT project (weeks 15 to 17) and a proof of
concept.

## Before you start a task

1. Find the Jira story (project key `POINT`, on point-project.atlassian.net). Jira is the source of
   truth for scope and the sprint. If Jira and this repository disagree, do not pick a side: show
   both versions and ask which one is right.
2. Read the project plan and the API test report in Confluence (space `Point`) when the task
   touches prices, fairness, calendars or what the app promises.
3. Read [README.md](README.md) for the scripts, the price API and how work is merged.
4. Find an existing file that does something similar and follow it.

## Commands

```
npm run dev      start the dev server
npm run check    lint, format check, type check and tests
npm run build    type check and production build
npm run format   let Prettier fix the formatting
```

Before you say a task is done, run `npm run check` and `npm run build`. CI runs both and blocks the
merge when either fails. Run one test file with `npx vitest run netlify/lib/prices.test.ts`.

## Ask first

Stop and ask before you do any of these:

- **Commit, push or open a pull request.** The owner commits and pushes himself. Leave the changes
  in the working tree and say they are ready.
- **Add a package** (`npm install ...`) or a new kind of tool: router, state library, UI kit, date
  library, another price or hotel API. Explain why the current stack is not enough.
- **Change settings** in GitHub, Netlify, Jira, Confluence or Travelpayouts.
- **Change scope**: build something the story does not ask for, or leave out something it does.
- **Resolve a conflict between Jira and the repository.**

Never add AI attribution: no `Co-Authored-By` line in commits and no "Generated with ..." line in
pull requests.

## Stack

Vite, React 19, TypeScript, plain CSS, Vitest with Testing Library, oxlint, Prettier. Netlify hosts
the app and one serverless function. Flight prices come from the Travelpayouts (Aviasales) Data API.
There is no router and no state library for now.

## How the code is organised

- `src/App.tsx` decides which screen is shown.
- `src/features/<feature>/` holds everything for one feature (search, results, trip, calendar):

  | File                | What goes in it                                                    |
  | ------------------- | ------------------------------------------------------------------ |
  | `results.ts`        | Types and plain logic (ranking, fairness), no React                |
  | `useResults.ts`     | A hook that loads data and returns `{ ...data, isLoading, error }` |
  | `ResultsScreen.tsx` | One component, default export, props type right above it           |
  | `results.css`       | The feature's styles, class names prefixed with the feature name   |
  | `*.test.ts(x)`      | Tests, next to the file they test                                  |

- `src/components/` is for UI used by more than one feature, `src/lib/` for helpers without UI.
  Move code there only when a second feature needs it.
- `netlify/functions/` holds only the function entry files. Every `.ts` file there becomes a
  function, so logic and tests go in `netlify/lib/`.

Things that are easy to miss:

- Imports include the file extension: `from './prices.ts'`, `from './App.tsx'`.
- The browser calls `/api/prices`, never Travelpayouts directly.
- API answers are snake_case and are mapped to a camelCase type in one `toX(item)` function.
- Data functions throw on error. The hook catches and turns it into a short sentence for the user.

## Tests

- New logic comes with a test. Test names are full sentences about behaviour:
  `'a wrong search is refused before the API is called'`.
- Component tests check what the user sees and find elements by role and name.
- Tests never reach the real API. Mock `fetch` with `vi.stubGlobal` and the token with
  `vi.stubEnv`, and reset both in `afterEach` (see `netlify/lib/priceRequest.test.ts`).

## Rules that come from what the app is

- **Secrets:** the repository is public. The Travelpayouts token lives only in Netlify environment
  variables (and in `.env` locally, which git ignores). Only the function reads it. Document a new
  variable in `.env.example`.
- **Prices are not live:** they are fares other users found in the last days. Never call a price
  live. Show how old it is ("about €X, checked N days ago"), and say that the booking site shows the
  real price.
- **No price is not no city:** when a city has no recent price, keep it in the list and say so.
- **Airports:** show the airport someone lands at, not only the city code (WAW can be Modlin).
- **Calendars:** an imported `.ics` file is read in the browser and only "busy or free" per day is
  used. The file and its events are never sent to a server or stored.
- **Proof of concept limits:** about 15 destination cities, round trips up to 7 nights, and EIN,
  AMS and BRU as the airports near Eindhoven. Keep API requests low; the same search is cached for
  a day.
- **Assumptions:** when you guess a limit, a default or a behaviour, mark it with `Assumption:` in
  a comment or the docs.
- **Accessibility:** the whole flow works with a keyboard only. Real `<button>` and `<label>`
  elements, text contrast at least 4.5:1, sizes in `rem`, never colour alone for meaning.
- **Text:** user-facing text is English, written as whole sentences inside the component.

## Writing style

- Few comments. Write one only when the code cannot say it: a non-obvious why, a workaround, an
  `Assumption:`. Keep it to one or two short lines.
- No Jira keys or dates in code comments. Those belong in branch names, commits and pull requests.
- Docs use short sentences. When behaviour changes, update the doc that describes it in the same
  change.
- No `console.log`, no commented-out code, no `any` without a comment saying why.
- Keep components under roughly 100 lines; split a part out when they grow.

## Git

- `master` is protected: changes only go in through a pull request with a green `check`.
- One branch per Jira story: `POINT-13-price-function`.
- Commit messages and pull request titles start with the key: `POINT-13: price function`.
- Pull requests are small and use `.github/pull_request_template.md`.
