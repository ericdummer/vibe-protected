# Syncing Changes Across Repos

This repository is a GitHub template. When new repos are created from it, they get a fresh git history with no shared commits — so you can't cherry-pick or merge across them directly. Use a patch file instead.

## Applying uncommitted changes to another repo

**Step 1 — In this repo, stage everything and generate a patch:**

```bash
git add -A
git diff --cached > ~/changes.patch
git restore --staged .   # unstage so nothing is accidentally committed here
```

`git add -A` stages modified files, new (untracked) files, and deleted files together. `git diff --cached` then captures all three categories into the patch. `git restore --staged .` puts everything back to unstaged so your working tree is unchanged.

**Step 2 — Apply to the target repo:**

```bash
cd /path/to/other-repo
git checkout -b your-branch-name
git apply ~/changes.patch
```

`git apply` applies the diff to the working tree without touching git history, which is why it works across repos that don't share commits.

**If there are conflicts**, use `--reject` to apply what it can and write `.rej` files for the rest:

```bash
git apply --reject ~/changes.patch
# fix .rej files manually, then delete them
```

## Applying committed changes from a branch

If you want to sync changes that have already been committed (e.g., from a feature branch vs. main):

```bash
# In the source repo:
git diff main...HEAD > ~/changes.patch

# In the target repo:
git checkout -b your-branch-name
git apply ~/changes.patch
```
