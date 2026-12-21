# Update your existing VS Code / GitHub project

You can run the new ZIP independently, or merge the new source into your cloned repository. You do not need to clone or download the GitHub repository again.

## Safest option: test separately first

1. Stop your old website with Ctrl+C in each running terminal.
2. Extract this ZIP to a new test folder.
3. Open the extracted folder in VS Code and run `npm run setup`, then `npm run dev`.
4. Open http://localhost:5173. Register test accounts; the fresh folder uses its own local database.

## Copy the update into your existing Git clone

1. Open the original cloned `Documents/home-bakery` folder in VS Code.
2. Run `git status` and `git remote -v`. Make sure the repository is the Home Bakery repository, not Tadreej.
3. Stop all running servers. Back up the original project and any local database directory securely. Do not overwrite uncommitted work.
4. Copy the updated `client/src` folder, `server/models` folder and these updated files from the new ZIP into the corresponding locations in the existing clone:

   - `server/catalog.js` (new)
   - `server/index.js`
   - `server/api.test.js`
   - `README.md`
   - `UPDATE-GUIDE.md`
   - `.gitignore` (merge with the original if you have other ignore rules)

   If you have modified the same files locally, compare and merge them instead of blindly replacing them.
5. Keep your original `.git`, private `.env`, and `.mongodb` untouched. The zip does not contain them. Never upload your local database or private credentials.
6. Run `npm run setup` and `npm run dev` from the root, then test using the README.

## Publish your updates

Before staging, run `git status --short`. Confirm that no personal database, secrets, customer data or `node_modules` appear. If your .env was previously tracked, safely remove it from tracking with `git rm --cached .env` (only if that is its exact path); rotate any password exposed in GitHub history. Do not force-push or discard history.

Stage the intended source files and inspect the diff before committing:

```powershell
git add client/src server/models server/catalog.js server/index.js server/api.test.js README.md UPDATE-GUIDE.md .gitignore
git diff --cached --stat
git diff --cached
git commit -m "Add customer pages and bakery management"
git push
```

If Git reports conflicts or rejected pushes, stop and resolve them rather than forcing changes. Changes are not automatically uploaded by this ZIP.
