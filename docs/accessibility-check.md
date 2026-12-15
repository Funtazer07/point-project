# Accessibility check

Checked on 16 December 2026 on https://point-project.netlify.app, before the fix below was deployed.

## Keyboard only

| Step                                           | Result                                           |
| ---------------------------------------------- | ------------------------------------------------ |
| Pick both home cities from the suggestions     | Works                                            |
| Open the airport list and reach the checkboxes | Works                                            |
| Pick a month and submit                        | Works                                            |
| Submit with a city missing                     | Focus moves to that field and the error is shown |
| Open a city and reach both booking links       | Works                                            |
| Back to the cities                             | Focus moves to the list heading                  |
| Change the search                              | Focus moves to the first field                   |
| Tab after typing a full city name              | Failed: the airports of that city were skipped   |

Fix: Tab now picks the typed city before the focus moves. A test covers it. It still has to be
tried on the deployed site.

## Text contrast

Measured in the browser for the visible text of the search form, the city list and the trip screen.
The lowest ratio is 6.39 : 1, above the 4.5 : 1 that is required. The demo banner, the date range
fields and the price error state were not measured.

## Lighthouse

Lighthouse 13.8.0, accessibility only, on the start page: **100 out of 100**. The full report is in
[lighthouse-report.html](lighthouse-report.html).

## axe

axe-core 4.14.1 in Chrome, run on every screen. **No violations.**

| Screen                                                 | Violations | Passed rules |
| ------------------------------------------------------ | ---------- | ------------ |
| Search form                                            | 0          | 34           |
| Search form with errors                                | 0          | 34           |
| Airport list open                                      | 0          | 35           |
| Date range fields                                      | 0          | 35           |
| City list                                              | 0          | 28           |
| Trip screen                                            | 0          | 30           |
| Demo banner                                            | 0          | 34           |
| Price error (the price request was blocked on purpose) | 0          | 32           |

axe marks one point "needs review" on each screen: it could not test inside the frame of the
Netlify badge. axe checks contrast too, so the screens not measured by hand above are covered.

## Also seen

- The "Powered by Netlify" badge floats over the bottom right of the page. It is not part of the app.

## Still to do

- Try the Tab fix on the deployed site.
- A pass with the NVDA screen reader.
