# Aurelia Beauty House — salon website + booking system

Demo site for a fictional South African lash, brow & nail studio, with its own online booking and a studio dashboard. Built by [Ferion](https://ferion.co.za) in React + TypeScript.

- **Website:** clients pick a studio, treatment, team member, date and an open time slot, then get a booking reference (plus a calendar file).
- **Dashboard:** `/#/admin` (or "Staff login" in the footer). Includes an overview, a day calendar per team member, bookings (complete / no-show / cancel / reschedule, phone & walk-in bookings, CSV export), blocked time, services & prices, team, opening hours and booking rules.

## Two modes

| | Demo mode | Live mode |
|---|---|---|
| Where | GitHub Pages | Your server (Docker / Coolify) |
| Data | Saved in each visitor's browser (sample bookings included) | SQLite database on the server, shared by every device |
| Admin login | `demo@aurelia.co.za` / `demo1234` (pre-filled) | `ADMIN_EMAIL` / `ADMIN_PASSWORD` |
| Build | `npm run build` | `npm run build:live && npm run build:server` |

Demo mode is what GitHub Pages deploys on every push to `main`, so prospects can try the booking flow and the dashboard straight away.

## Demo mode on your own domain

Set the build variable `DEMO_MODE=true` in Coolify and redeploy: the site then runs in demo mode (private sandbox per visitor, demo login pre-filled) on your domain, e.g. nailsalon.ferion.co.za.

## Deploying live on Coolify

1. In Coolify, add a new resource from this GitHub repo with build pack **Dockerfile**.
2. Set environment variables:
   - `ADMIN_EMAIL`: the salon owner's email
   - `ADMIN_PASSWORD`: at least 10 characters. Changing it later and redeploying resets the password.
3. Add a **persistent volume** mounted at `/data` (this holds the database, so don't skip it).
4. Port `3000`, then set the domain (e.g. `aurelia.ferion.co.za`). HTTPS is required for the login cookie.

The server double-checks every booking inside a database transaction, so two people can't book the same slot.

## Local development

```bash
npm install
npm run dev                         # demo mode
npm run dev:server & npm run dev:live   # live mode against a local API (admin@aurelia.local / change-me-please)
```

## Where things are

```
src/App.tsx, src/App.css      the website
src/components/BookingFlow    online booking box
src/admin/                    studio dashboard
src/booking/                  shared booking logic (availability, seed data, demo + live API clients)
server/                       Hono + SQLite API for live mode
```

Re-skinning for another salon: edit `src/booking/seed.ts` (studios, team, services, hours), `src/data/site.ts` (name, WhatsApp, categories) and the website text in `src/App.tsx`.
