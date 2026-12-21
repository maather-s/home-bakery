# Home Bakery — extended project

A React + Tailwind customer interface, Express API and MongoDB (Mongoose) database for discovering and ordering from home bakeries. This is an extension of the original Home Bakery project, not a replacement technology stack.

## Quick start (Windows / VS Code)

Use Node.js 24 and npm. Extract the ZIP and open the folder that contains this README, `package.json`, `client` and `server`.

```powershell
npm run setup
npm run dev
```

Open http://127.0.0.1:5173. Keep the terminal running. Stop it with Ctrl+C when finished.

The first run may download a MongoDB executable. Local MongoDB data is stored in `.mongodb`; the project starts its own local database if MONGODB_URI is not configured. The startup timeout is 60 seconds. Never start two app instances using the same data directory.

If 5173 is already in use, stop your old project or run the two parts separately in two terminals (both starting in the root folder):

```powershell
# Terminal 1
cd server
npm run dev
```

```powershell
# Terminal 2
cd client
npm run dev -- --port 5174
```

Open http://localhost:5174 for this configuration. The API normally uses port 5000.

## Customer pages

Register or sign in, then explore the Home map and the All bakeries tab. The platform catalogue is separate from external OpenStreetMap listings:

- **All bakeries:** search by shop, location or product; filter by area and delivery.
- **Bakery details:** opening hours, area, location, description, product quantities and verified reviews.
- **Favourites:** save or remove bakeries; saved in MongoDB for your account.
- **Cart:** quantity controls, item totals, clear cart; one bakery per order. Cart is saved in the browser for each account.
- **Checkout:** choose pickup or delivery, confirm the current catalogue price, pay on receipt.
- **My orders / tracking:** view order history and statuses, cancel a pending order, review completed catalogue orders.
- **Profile:** edit name and phone.
- **About / Contact:** explanation of the project plus a support inbox where you can send messages and read admin replies.

For external nearby map listings the original "save order details" flow remains; those records are labelled **Saved**, not sent to the external business, and have no price or payment.

## Administrator

1. Register a normal account through the website using an email you control.
2. Stop both servers (Ctrl+C).
3. In the project root, promote that account with:

```powershell
npm run admin -- your-email@example.com
```

Replace the example email with the actual account email. Do not share passwords.
4. Run `npm run dev` again.
5. Use the Admin login link on the login page and sign in with that account.

Administrator features: dashboard, list of users, add/edit/archive/restore bakeries, add/edit/remove products, assign existing user accounts as bakery owners, manage all catalogue orders, report completed order value, and read/reply to support messages. Archiving removes a listing from the customer catalogue without removing its orders.

## Bakery owner

1. Have the bakery owner register a normal account.
2. Sign in as an administrator and open Manage bakeries.
3. Enter the registered owner's email under the appropriate bakery and click Save owner.
4. When that account signs in again through the ordinary Login page (not Admin login), its owner dashboard appears.
5. Owners may manage their assigned active bakeries, products and orders only. They cannot assign owners, archive shops, access the user directory or read platform support messages.

## Existing data and configuration

The ZIP omits `.env`, `.mongodb`, `.git`, generated `dist` and `node_modules`. In a fresh folder, the six original fictional/sample shops will be seeded and clearly marked as demonstrations. The example rating counts and distances are no longer displayed as factual; reviews are computed from actual completed catalogue orders.

For an existing local installation, stop all servers and back up `.mongodb` before copying the new source files into your Git clone. No database reset is required; the new models add fields and collections, and uniquely matching legacy catalogue orders are linked to their bakery ID at startup. Orders whose old shop name cannot be matched uniquely remain historical records and may not be eligible for owner management or reviews.

To use your own MongoDB database, set MONGODB_URI in a private server/.env or root .env file to your own database connection string, then restart. The default is local. Do not upload private files to GitHub. Switching databases does not migrate records. If credentials have been exposed, rotate them.

Optional: administrators may provide coordinates for the public business location, with permission. Registered shops with coordinates appear on the map. Location search and map tiles need network access and browser location permission for the nearby search.

## Testing

```powershell
npm test
npm run lint
npm run build
```

The integration test starts an isolated MongoDB database and exercises the original account, password reset, order and persistence flows plus favourites, owner permissions, price checks, support replies, completed-order reviews, archive/restore, and product management.

Manual browser checklist:
1. Login or register using a new test account.
2. Open All bakeries. Search, filter, save a bakery, check Favourites.
3. Open a bakery, add products, edit quantities, checkout and track the order.
4. Sign in as an admin, add a bakery and product, assign a second account as owner.
5. Sign in as the owner; verify only assigned shops/orders are visible, update order status.
6. Return as customer after the order becomes Completed; submit a review.
7. Send a support message, reply as admin, check the customer inbox.
8. Check layout at desktop and narrow phone widths.

Production build: run `npm run build`, then `npm start`. This project is intended for a local educational demonstration. No real payment gateway, bakery delivery integration or production deployment is included. Before real public use, add production authentication controls (including login rate limits and HTTPS), backups, privacy controls, data retention processes and independent security review. Do not use real customer information for demonstrations. For contact messages, replies remain within the app; no real email delivery is implied.

## Updating your GitHub clone

See UPDATE-GUIDE.md for safe steps.
