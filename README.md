# SIGAP

**Smart Intelligent Guide for Activity Planning**: a web app that combines map, weather, air quality, traffic and flood data for a location, and uses Gemini to turn it into one decision: is it a good idea to go out, and when?

Built for the #JuaraVibeCoding national hackathon (May 2026). The user interface is in Indonesian.

## The problem

To answer "should I leave now or wait?", people in Indonesian cities check a weather app, a maps app, an air quality index and flood reports separately, then weigh them by hand. SIGAP collects those signals in parallel and returns a single recommendation with its reasons.

## What it does

- **Short onboarding:** occupation, age group, main transport and optional health notes, used to personalise the advice.
- **Ask mode ("Tanya SIGAP"):** a free-form question about going out, answered using live conditions at your location.
- **Trip mode ("Rencanakan Perjalanan"):** origin and destination with Places Autocomplete, transport mode (motorcycle, car, walking, cycling, public transport) and departure time.
- **Decision panel:** risk level, suggested action, reasoning, confidence, best time window and a short timeline.
- **Route map:** the route drawn from the Routes API polyline, coloured by traffic speed where the API provides it, with travel time and delay.
- **Activity comparison:** a 0–100 comfort and safety score for seven activities.
- **Ground Truth sheet:** the source values behind the answer (BMKG, Visual Crossing, Google Air Quality, PetaBencana).

## Screenshots

<!-- Put images in docs/screenshots/ and uncomment the lines below.
![Decision panel](docs/screenshots/decision.png)
![Route map with traffic](docs/screenshots/route-map.png)
![Ground Truth sheet](docs/screenshots/ground-truth.png)
-->

_Screenshots coming soon._

## Architecture

A single Next.js App Router application: one page and one API route (`POST /api/recommendation`).

```mermaid
flowchart LR
  subgraph Browser
    GPS[Browser geolocation] --> UI[React UI]
    Places[Places Autocomplete] --> UI
    Map[Google map and route polyline]
  end

  UI -->|location, destination, mode, time, profile| API[/api/recommendation/]

  subgraph Server
    API --> Ctx[Context builder<br/>parallel fetch, per-source fallback]
    Ctx --> BMKG[BMKG forecast]
    Ctx --> VC[Visual Crossing]
    Ctx --> AQ[Google Air Quality]
    Ctx --> RT[Google Routes]
    Ctx --> SG[Stormglass]
    Ctx --> PB[PetaBencana]
    Ctx --> Gemini[Gemini<br/>structured JSON output]
    Gemini --> Check[Validation and fallback]
  end

  Check --> UI
  UI --> Map
```

### From map data to Gemini

1. The browser gets coordinates from GPS or Places Autocomplete. Reverse geocoding of the GPS position uses OpenStreetMap Nominatim.
2. The server queries all providers concurrently with `Promise.allSettled`, so one failing source does not block the others. Responses are cached in memory for 5 minutes.
3. Geospatial processing before the model sees anything:
   - BMKG forecasts are keyed by village code (`adm4`), so the server picks the village whose centroid is nearest to the coordinates (haversine over 83,761 villages). More than 50 km from all of them, the forecast is marked unavailable;
   - flood reports are queried by province (bounding-box lookup), then filtered to a 15 km radius with the haversine formula;
   - Routes API speed intervals are reduced to a congestion percentage and level;
   - the encoded polyline and per-segment intervals are removed from the prompt (they are only used to draw the map), which saves tokens.
4. Gemini receives the structured context, user profile and trip details, and must answer in a fixed JSON shape. The server validates every field and falls back to a rule-based recommendation if the call fails.

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| AI | Gemini API (`gemini-3.1-flash-lite` by default) |
| Maps | Google Maps JavaScript API, Places API (New), Routes API, `@vis.gl/react-google-maps` |
| Environmental data | BMKG, Google Air Quality API, PetaBencana, Visual Crossing, Stormglass |
| UI | Framer Motion, Radix Tabs, Lucide, tsParticles |
| Deployment | Docker, Cloud Build, Google Cloud Run |

## Running locally

Requires Node.js 20.9 or newer (the Docker image uses Node 22).

```bash
npm install
cp .env.example .env.local   # then fill in your keys
npm run dev
```

Open <http://localhost:3000>.

Other scripts: `npm run lint`, `npm run typecheck`, `npm run build`.

## Environment variables

| Variable | Needed for | Without it |
| --- | --- | --- |
| `NEXT_PUBLIC_GCP_API_KEY` | Map and Places Autocomplete (browser) | Map and suggestions do not load |
| `GEMINI_API_KEY` | AI recommendation (server) | Rule-based fallback |
| `GCP_API_KEY` | Routes and Air Quality APIs (server) | Placeholder traffic and air quality |
| `GEMINI_MODEL` | Optional model override | `gemini-3.1-flash-lite` |
| `VC_API_KEY` | Optional: hourly weather and UV index | Placeholder |
| `STORMGLASS_API_KEY` | Optional: wind and visibility | Placeholder |

BMKG and PetaBencana need no key.

`NEXT_PUBLIC_GCP_API_KEY` is compiled into the JavaScript sent to the browser, so anyone can read it. Restrict it in Google Cloud Console by HTTP referrer and to the Maps JavaScript and Places APIs, and use a different key for `GCP_API_KEY`.

## Deploying to Cloud Run

```bash
gcloud builds submit --config cloudbuild.yaml \
  --substitutions=_NEXT_PUBLIC_GCP_API_KEY=your_browser_key
```

Set the server-side variables on the Cloud Run service, preferably from Secret Manager:

```bash
gcloud run services update sigap-web --region asia-southeast2 \
  --update-secrets=GEMINI_API_KEY=GEMINI_API_KEY:latest,GCP_API_KEY=GCP_API_KEY:latest
```

## Data credits

- Weather forecast: [BMKG](https://data.bmkg.go.id/prakiraan-cuaca/) (Badan Meteorologi, Klimatologi, dan Geofisika).
- Village centroids: [cahyadsn/wilayah_boundaries](https://github.com/cahyadsn/wilayah_boundaries), MIT licence ([copy](src/data/LICENSE.wilayah_boundaries)).

## Known limitations

- The BMKG forecast area is chosen by nearest village centroid, not by village boundary, so near a boundary it can be the neighbouring village's forecast. Places just outside Indonesia, such as Singapore, get the forecast of the nearest Indonesian village.
- Traffic reflects current conditions, not the chosen departure time.
- The recommendation endpoint has no authentication or rate limiting.
- The profile, including health notes, is stored in the browser and sent with each request to the server and on to the Gemini API.
- External providers can refuse requests; the app then shows fallback values, or marks the weather forecast as unavailable.
- There are no automated tests.
