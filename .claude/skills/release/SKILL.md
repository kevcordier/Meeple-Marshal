---
name: release
description: Cut a release - bump the npm version of every workspace package (api, web, shared, kept in sync), commit it and create the matching git tag vX.Y.Z. Use when the user asks to release, bump the version or tag a version.
argument-hint: "patch | minor | major | <x.y.z>"
---

# Release

Goal: one commit `chore(release): vX.Y.Z` that sets the same version in `apps/api`, `apps/web` and
`packages/shared`, plus an annotated tag `vX.Y.Z` on it. The root `package.json` has no version and stays untouched.

Deploy is not triggered by the tag: it runs when a **GitHub release is published** on it
(see [docs/DEPLOY-GCP.md](../../../docs/DEPLOY-GCP.md)).

## Steps

1. **Preconditions** - stop and tell the user if any fails:
   - on `main`, working tree clean (`git status --short` empty), up to date with `origin/main` (`git fetch` then
     `git status -sb` shows no `behind`);
   - the argument is `patch`, `minor`, `major` or a semver `x.y.z` (ask if missing; default suggestion: `patch`).
2. **Golden rule**: `pnpm build && pnpm test && pnpm check && pnpm --filter api test:e2e`. Any failure → stop, report
   the output, no bump.
3. **Bump** all workspace packages at once (the root is excluded by `-r`):
   ```sh
   pnpm -r exec npm version <arg> --no-git-tag-version
   ```
   Check that the three `package.json` now hold the same version `X.Y.Z` and that the tag `vX.Y.Z` does not exist yet
   (`git tag -l vX.Y.Z` empty).
4. **Patch notes** since the last tag (whole history if there is no tag yet):
   ```sh
   LAST=$(git describe --tags --abbrev=0 2>/dev/null)
   git log --no-merges --pretty='- %s' ${LAST:+$LAST..}HEAD
   ```
   Prepend a section to the root `CHANGELOG.md` (create it with a `# Changelog` heading if missing):
   `## vX.Y.Z - YYYY-MM-DD`, then the commits grouped under `### Features` (`feat`), `### Fixes` (`fix`),
   `### Games` (`chore(game)`) and `### Other` (the rest), each line rewritten as a short user-facing sentence
   without the type prefix. Drop empty groups. Show the section to the user before committing.
   Write the same section, without its `##` heading, to `$TMPDIR/release-notes.md` for step 7.
5. **Registers**: one line in [.claude/memory/EVALS.md](../../memory/EVALS.md) with the verification results of step 2 (git-ignored, stays local).
6. **Commit and tag** (the tag message is the patch notes; `verbatim` keeps the `###` headings, which git strips as comments):
   ```sh
   git add apps/api/package.json apps/web/package.json packages/shared/package.json CHANGELOG.md
   git commit -m "chore(release): vX.Y.Z"
   git tag -a vX.Y.Z --cleanup=verbatim -F "$TMPDIR/release-notes.md"
   ```
7. **Push - ask first** (irreversible). Only on the user's explicit yes:
   ```sh
   git push origin main --follow-tags
   ```
   Then offer, again with an explicit yes, to publish the GitHub release that deploys:
   ```sh
   gh release create vX.Y.Z --title vX.Y.Z --notes-file "$TMPDIR/release-notes.md"
   ```

## Undo (before push only)

```sh
git tag -d vX.Y.Z && git reset --hard HEAD~1
```
