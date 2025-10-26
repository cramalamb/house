# Home Hunt Dashboard

A responsive, single-page dashboard for researching homes while you hunt for your next place. Type an address to surface curated
property facts, recent market context, environmental considerations, and nearby amenities in one glance.

## Features

- 🔍 **Fast address lookup** – client-side search indexes each property so results appear instantly.
- 🧾 **Rich property profile** – price, specs, highlights, and custom notes for every home.
- 📊 **Market intelligence** – comparable sale range plus linked comps that explain why they matter.
- 🌿 **Environmental context** – quick read on neighborhood noise and air quality metrics.
- ☕ **Lifestyle snapshot** – coffee and lunch picks with walk times and 7 PM drive estimates.
- 🗺️ **Interactive Google Map** – embedded map you can pan and zoom, with a link out to the full map.

## Getting started

Serve the project with any static file server, then visit it in your browser:

```bash
cd /path/to/house
python3 -m http.server 8000
```

Open `http://localhost:8000` and search for an address such as `2541 Waterside Dr NW, Washington, DC 20008`.

## Extending the dataset

Property records live in [`data/houses.json`](data/houses.json). Each entry follows this shape:

```json
{
  "address": "10 Oak Street",
  "price": 410000,
  "details": {
    "bedrooms": 3,
    "bathrooms": 2,
    "square_feet": 1650,
    "lot_size": 0.18,
    "year_built": 1978,
    "walk_score": 72
  },
  "market": {
    "price_change": "+0.4% last 30 days",
    "days_on_market": "9 days",
    "comp_range": "$395k - $430k",
    "comps": [
      {
        "property": "12 Oak Street",
        "range": "$390k - $420k",
        "link": "https://example.com/listing/12-oak-street",
        "reason": "Same floor plan and renovation level, closed within the last 60 days."
      }
    ]
  },
  "highlights": [
    "Any notable features"
  ],
  "environment": {
    "noise": "Noise notes",
    "air_quality_index": 45,
    "air_quality_category": "Air quality context"
  },
  "location": {
    "map_embed": "https://maps.google.com/maps?q=10%20Oak%20Street&t=&z=16&ie=UTF8&iwloc=&output=embed",
    "map_link": "https://www.google.com/maps/place/10+Oak+Street/"
  },
  "nearby": {
    "coffee": [
      {
        "name": "Cafe Name",
        "walking_time": "5 min walk",
        "drive_time_evening": "3 min by car at 7 PM",
        "link": "https://example.com"
      }
    ],
    "lunch": []
  },
  "notes": "Additional context for decision making."
}
```

Lowercase and trim addresses before indexing so lookups are case-insensitive. Optional sections (like comparables or nearby spots)
are ignored automatically when omitted.

## Property snapshots

- `3644.json` — US Property Data (principal edition) for 3644 Kanawha St NW, Washington DC.

