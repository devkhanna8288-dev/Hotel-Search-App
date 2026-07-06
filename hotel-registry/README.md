# The Guest Registry — Hotel Search

A responsive, front-end-only hotel search app built with plain **HTML, CSS and
JavaScript** (no frameworks, no build step), consuming the public
[Demo Hotels API](https://demohotelsapi.pythonanywhere.com/).

The visual concept treats each hotel like a card in an old hotel guest
registry / library card catalogue: ticket-stub index cards, an ink-stamp
rating badge, and a "ledger" search bar up top.

## Features

- **Live data** — fetches all 500 hotels from the API on load.
- **Search** — by hotel name or city, debounced as you type.
- **Filters** — by city, minimum rating, and maximum price (all combinable).
- **Sort** — by name, price (low↔high), or rating.
- **Pagination** — 12 results per page.
- **Hotel detail view** — modal with a photo carousel and full description.
- **Save / wishlist** — heart a hotel from its card or its detail view; saved
  hotels persist across visits (`localStorage`) and can be filtered to
  "Saved only".
- **Loading, empty and error states** — skeleton cards while loading, a
  friendly empty state when filters match nothing, and a retry button if the
  API request fails.
- **Responsive** — down to small mobile widths; keyboard-accessible cards and
  modal (Tab / Enter / Escape / Arrow keys).

## Why filtering happens in the browser

The live API's `/hotels/` endpoint always returns the **entire** dataset (500
hotels) in one response and ignores query-string parameters such as
`?location=`, `?limit=`, `?min_price=`, etc. — confirmed by calling it
directly. So instead of relying on server-side filtering that doesn't exist,
this app fetches the full list once, caches it in memory, and performs all
searching, filtering, sorting and pagination on the client. This keeps the
app fast (one network request total) and fully functional regardless of API
quirks.

## Project structure

```
hotel-registry/
├── index.html          # page structure & markup
├── css/
│   └── style.css       # design system + layout + components
├── js/
│   ├── api.js           # fetch wrapper around the Hotels API
│   ├── app.js            # state, rendering, filters, modal, wishlist
│   └── utils.js          # small shared helpers (debounce, formatting…)
├── assets/               # (reserved for any local icons/images)
└── README.md
```

## Running it locally

Because the app calls a remote API with `fetch`, some browsers are stricter
about CORS/security when a page is opened directly from `file://`. If the
hotel list doesn't load when you just double-click `index.html`, serve the
folder over a local HTTP server instead — for example:

```bash
# Option A — Python (built in on most systems)
python3 -m http.server 8080

# Option B — Node, if you have it
npx serve .
```

Then open `http://localhost:8080` (or whatever port is printed) in your
browser.

## Tech notes

- No dependencies, no bundler — just static files.
- All data fetched from `https://demohotelsapi.pythonanywhere.com/hotels/`.
- Fonts loaded from Google Fonts (Bitter, Work Sans, IBM Plex Mono).
- Wishlist state lives in `localStorage` under the key
  `guestRegistry.wishlist`.

## Credits

Hotel data courtesy of the Demo Hotels API
(`https://demohotelsapi.pythonanywhere.com/`), used for educational purposes.
