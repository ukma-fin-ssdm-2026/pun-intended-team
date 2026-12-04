# Provider Fixtures

Real responses saved on 3 November 2026, and Karabas pages saved on 7 and 14 November 2026 (their names carry the date), for the event import adapters. The unit and e2e tests read these files, so CI never calls the live sites or the ArtWizard API. Keep the samples as saved; do not reformat them. The public `push-key` on the Karabas pages, which gitleaks reads as an API key, is replaced with `REDACTED`; so are the CSRF tokens, and tracking parameters are removed. The adapter reads none of them. The pages of 14 November were saved by a script with the import's User-Agent, as the adapter requests them, not from the browser. The ArtWizard API key is never saved: it is sent in the request URL only, and the responses were checked not to contain it.

| File | Source | Contents |
|---|---|---|
| `artwizard/events-page-1.json` | `GET https://api.artwizard.io/events?apiKey=REDACTED&city=kyiv&filter[event_occurrences_data.date_from:lt]=date:2026-12-01&page_size=20&page=1` | Page 1 of 4: 20 of 74 Kyiv events, from exhibitions running since August to events on 5 November |
| `artwizard/events-page-2.json` | The same request with `page=2` | Page 2 of 4: the next 20 events, 5–8 November |
| `karabas/kyiv-concerts.html` | https://kyiv.karabas.com/concerts/ | 20 events (`MusicEvent`, `TheaterEvent`, `ScreeningEvent`) |
| `karabas/kyiv-clubs.html` | https://kyiv.karabas.com/clubs/ | 20 events (`MusicEvent`, `Event`) |
| `karabas/kyiv-sport.html` | https://kyiv.karabas.com/sport/ | 1 event (`SportsEvent`) |
| `karabas/kyiv-concerts-2026-11-07-page-1.html` | https://kyiv.karabas.com/concerts/ on 7 November 2026 | 20 events, 7–8 November; its "load more" link is `/concerts/?time=1794150000&page=2` |
| `karabas/kyiv-concerts-2026-11-07-page-2.html` | `/concerts/?time=1794150000&page=2&per-page=20`, the same day | 20 events, 8–13 November; links to page 3, which was not saved |
| `karabas/kyiv-sport-2026-11-07.html` | https://kyiv.karabas.com/sport/ on 7 November 2026 | 1 event, no "load more" link: a section of one page |
| `karabas/kyiv-sport-2026-11-07-no-events.html` | `kyiv-sport-2026-11-07.html`, edited | The same page with an empty event list, for a page without events |
| `karabas/kyiv-sport-2026-11-07-no-json-ld.html` | `kyiv-sport-2026-11-07.html`, edited | The same page without its JSON-LD blocks, for a page the adapter cannot use |
| `karabas/kyiv-sport-2026-11-07-broken-json-ld.html` | `kyiv-sport-2026-11-07.html`, edited | The same page with JSON-LD that does not parse, for a page the adapter cannot use |
| `karabas/kyiv-exhibitions-2026-11-14.html` | https://kyiv.karabas.com/exhibitions/ on 14 November 2026 | 20 events (`ExhibitionEvent`, `Event`). Runs of days with an end time on a later day: "Київський музей медуз" and "Київський океанаріум", 10:00 on 14 November to 14:00 on 1 May, and "Музей Miniland.UA" twice, one of them from 2024. Four guitar museum tours with "Тривалість екскурсії 70 хвилин" in the description, two workshops with "Тривалість орієнтовна від 1 години", which is no length; the others end at the next midnight. Links to page 2, which was not saved |
| `karabas/kyiv-theatres-2026-11-14.html` | https://kyiv.karabas.com/theatres/ on 14 November 2026 | 20 events (`TheaterEvent`, `ChildrensEvent`), all on 14 November. One run with an end time on a later day, pinned to the top: "Світ у горіховій шкаралупі", 17:00 on 14 November to 21:00 on 29 November; no run ending at a later midnight. The others end at the next midnight. Links to page 2, which was not saved |
| `karabas/kyiv-sport-2026-11-14.html` | https://kyiv.karabas.com/sport/ on 14 November 2026 | 2 events (`SportsEvent`): a boxing evening with a real end the same day, 16:00–23:00 on 5 December, and a tournament that ends at the next midnight |
| `nominatim/search.json` | https://nominatim.openstreetmap.org/search for "Володимирський узвіз, 2, Київ" | One result: Національна філармонія України; the e2e tests' local server answers every geocoder request with it |

## AI Usage Note

Pages saved by Daryna Halytska from the browser; this README was prepared with Claude and checked against the live pages.
