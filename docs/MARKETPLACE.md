# GitHub Marketplace

The Marketplace lists only an `action.yml` at the **root** of a repository, one listing per repository. So there are two listings:

| Listing | Repository | Status |
|---|---|---|
| Claimable good first issue audit | this one (`action.yml` at the root) | ready; needs a release with the Marketplace box ticked |
| Claimable claim bot | `perezamadorluisenrique-gif/claimable-bot` (new, public) | content generated here; the repository does not exist yet |

## The bot repository

`node scripts/build-bot-repo.js <dir>` writes the whole repository: root `action.yml`, `bot/main.ts`, only the `src/` files the bot imports, `README.md` (the bot guide with the new `uses:` line), `LICENSE`. `test/marketplace.test.ts` builds it and runs it from the new layout. Re-run it and push whenever `bot/` or `src/` change; the new repository is a copy, never edited by hand.

## Steps that need the laptop (Marketplace and tags cannot be done from the cloud)

1. Create the public repository `claimable-bot` (empty, no README).
2. `node scripts/build-bot-repo.js C:\tmp\claimable-bot`, then in that folder `git init`, commit, push to `main`.
3. Release `v1.0.0` there and move the tag `v1`. In the release form, tick "Publish this release to the GitHub Marketplace", choose categories **Project management** and **Utilities**, and accept the Marketplace developer agreement the first time (needs two-factor authentication on the account).
4. In this repository: tags `v0.5.0` and `v1` (see `cola-laptop.md`), then a release with the same Marketplace box ticked for the audit action.
5. After step 3, change the guide and the README here from `claimable/bot@v1` to `claimable-bot@v1` and run `npm run check:docs -- --fix`.

Marketplace names must be unique and must not match a user, organisation or product name: if "Claimable claim bot" or "Claimable good first issue audit" is refused, change `name:` in `bot/action.yml` or `action.yml` and re-run the build.

## Listing text

Short description (under 125 characters, it is the `description:` of each `action.yml`). Screenshots are not required; `docs/demo.svg` is the demo for the audit action.
