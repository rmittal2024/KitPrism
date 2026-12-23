# KitPrism

**Shop Smarter. Build Better.**

KitPrism is a sample tech-accessories store built with React, Vite, Node.js, Express, and MongoDB using Mongoose.

## Run locally

Install Node.js 22.12 or newer. Extract the ZIP and open the **KitPrism** folder (the folder with the root `package.json`) in VS Code. In its terminal, run:

```sh
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite proxies API requests to the Express server on port 5000.

The app starts in demo mode when `MONGODB_URI` is unset. Accounts, orders, wishlist changes, and catalog edits last until the backend stops. Your cart stays in your browser. Use sample account details when trying the demo.

## Use MongoDB and enable the admin screen

1. Start a local MongoDB instance or create a MongoDB Atlas database.
2. Duplicate `backend/.env.example` as `backend/.env` and set `MONGODB_URI`. The example points to a local database named `kitprism`.
3. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` to credentials you choose. Use a password of at least 8 characters and at most 72 UTF-8 bytes. The backend creates or updates the admin account when it starts.
4. Restart `npm run dev`. Sign in with the configured admin credentials and select **Manage products** from **Account**.

With MongoDB enabled, KitPrism stores accounts, sessions, wishlists, orders and product edits between restarts. The starter catalog is added automatically. To try the admin screen in demo mode, leave `MONGODB_URI` blank and set the two admin variables.

## What you can try

- Browse or search the catalog, filter by category, and sort by price.
- Compare up to three products by price, connection, operating system, stock, and specifications.
- Build a kit by selecting your operating system, available connections, budget and accessory categories. The recommendation selects the cheapest in-stock compatible accessory in each requested category and reports missing options or a budget overrun. Compatibility uses the sample specs in the catalog.
- Add products or a full kit to your cart, adjust quantities, register, save items, and place a demo order. Checkout does not collect payment.
- Use the admin view to add products and edit specifications, prices and availability.

## Build

```sh
npm run build
npm start
```

Open [http://localhost:5000](http://localhost:5000). Express serves the built frontend and API from the same origin. If you change the API port while using Vite, set `KITPRISM_API_URL` to the new backend URL before running `npm run dev`.

`frontend/src` contains the React screens and styling. `backend/server.js` defines the API, `backend/store.js` implements storage, and `backend/catalog.js` contains the sample products.
