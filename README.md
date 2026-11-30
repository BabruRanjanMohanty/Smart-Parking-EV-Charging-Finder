# VoltPark — Smart Parking & EV Charging Finder

A full-stack city-wide **Smart Parking & EV Charging Finder** built with **React.js** (frontend) and **Next.js App Router** (backend API routes).

## Features

- **Live Geolocation & Interactive Map**: Built with Leaflet + OpenStreetMap tiles; detects your current GPS location (`Use My Location`) and dynamically surfaces nearby parking & EV charging hubs sorted by distance.
- **Availability & Charger Specs**: View real-time open parking spots, available EV chargers, connector types (`CCS2`, `Type 2`, `CHAdeMO`, `NACS`), and charging power (`kW`).
- **INR (`₹`) Pricing & Stay Duration**: Calculate costs in Indian Rupees (`₹`) across customizable parking durations (`1h`, `2h`, `4h`, `8h`, or `1h–24h` slider) with promo code support (`EVFREE20`, `PARK50`, `GREEN15`).
- **Turn-by-Turn Navigation**: Draws route polylines on the map with distance (`km`), ETA (`min`), step-by-step instructions, and a direct Google Maps handoff link.
- **Reservations & QR Passes**: Pick individual parking spots or EV bays, check in, extend duration (`+1h`), or cancel with automatic bay release.
- **Digital Payments & Wallet**: Simulated UPI, Debit/Credit Card, and VoltPark Wallet (`₹`) checkout with top-ups and itemized receipts.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.
