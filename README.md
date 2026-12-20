# Home Bakery

React and Tailwind with an Express API and Mongoose. Use Node 24 and npm from the folder containing package.json.

## Local setup

1. Run `npm run setup` from the project root on a new checkout.
2. Run `npm run dev` and open http://127.0.0.1:5173.
   To run separately, use `npm run dev` in `server/` (API port 5000) and `npm run dev` in `client/` (Vite port 5173). Each folder has its own package.json and lockfile. Set API_TARGET in the client shell if you change the API address.
3. On the default login page, choose Create account. Save your recovery code somewhere private. Resetting your password replaces the code. Signing in replaces your previous session.
4. Open a bakery, choose quantities and select pickup or delivery where available. Orders are payable on receipt. Use the account menu to view orders, cancel pending orders or edit your profile.
5. To grant admin privileges, stop the app and run `npm run admin -- your-email@example.com` with the email of an existing account. Restart and use Admin login to manage order status.

## Storage

The default local setup downloads a MongoDB executable on first use. It runs on loopback and stores WiredTiger data in .mongodb in the project folder. Keep that directory private and backed up. Only run one app instance per data directory.

To use your own MongoDB deployment instead, set MONGODB_URI in server/.env or the existing root .env file to a connection string including a dedicated database name. For example, `MONGODB_URI=mongodb://127.0.0.1:27017/home_bakery`. Restart the server. Switching databases does not migrate existing orders.

The six bakery listings and sample menus in server/seed.js are inserted only for missing shops. Prices are integer baisa. The nearby map uses browser location, OpenStreetMap and Overpass.

## Verification

- `npm test` starts an isolated temporary database and checks account and order flows across a restart.
- `npm run lint` checks source files.
- `npm run build` creates client/dist. Run `npm start` to serve it with the API.

This setup is for local development. Before exposing the app publicly, configure authenticated database access, HTTPS, login rate limits and backups.


