# natureal Paris — Wig Wholesale Inventory Management

A full-stack inventory management system for wigs, with separate Admin and Seller portals.

## Features

- Admin dashboard for inventory, sellers, assignments, shipments, reorder, and chat.
- Seller portal for personal wig inventory, incoming shipments, stock requests, and recalls.
- Backend powered by Express + TypeScript.
- Supabase for wigs, sellers, assignments, shipments, requests, and recall flow.
- In-memory session auth with admin password and seller sign-in.

## Run locally

1. Copy `.env.example` to `server/.env` and fill in the values.
2. Run `npm install` from the repo root.
3. Run `npm run dev`.

Then open the client on the port shown by Vite and use the backend at `http://localhost:8080`.
