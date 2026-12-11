# How we merge Storic

Everyone works on a branch and opens a pull request (PR) into `main`. Robin coordinates merges roughly once an hour during the build. Julius checks the merged app on Windows. The team follows this process voluntarily. GitHub branch protection is currently off.

```text
Robin    · backend  ──┐
Julius   · frontend ──┤
Almir    · prompts  ──┼── pull requests → Robin reviews and merges → main → Julius’s Windows PC
Nodir    · demo     ──┘
```

See [AGENTS.md](AGENTS.md#areas) for file ownership. Coordinate shared files before editing. Almir (quality) and Robin agree on the checker and test files in the [image quality handoff](docs/image-quality.md). Keep each person's work in a separate checkout or worktree. The [team flow](docs/team-flow.md) shows who owns each pipeline step and quality gate.

## Start from GitHub’s current main

Run these commands from the repository root with a clean working tree. Replace `frontend` with your assigned branch throughout. Check for local work before switching.

```sh
git status --short --branch
git fetch origin
git rev-list --left-right --count origin/main...origin/frontend
```

The first number counts commits unique to GitHub’s main. The second counts commits unique to the work branch.

- **Second number is zero** — use the assigned branch. Run `git switch frontend`, then `git merge --ff-only origin/frontend` and `git merge --ff-only origin/main`. Stop if either fails or if you have unexpected local commits.
- **Second number is positive** — inspect `git log --oneline origin/main..origin/frontend`. For an active branch, keep its work and merge `origin/main` into it with the owner. For old or unfamiliar commits, leave the branch intact and start a fresh task branch with `git switch --no-track -c frontend-upload origin/main`. Tell Robin which branch you are using. Substitute that name below. Bring over only reviewed work.
- **At the initial handoff**, all four remote work branches have older commits outside main. Check the counts before starting. Never force-push or reset a shared branch to make it match main.

## Submit a working change

1. Keep commits small. Add a timestamped entry to [the log](docs/hackathon-log.md) for each step. Preserve other people's rows when resolving conflicts.
2. Run the relevant checks. Report new dependencies before merging so Julius can refresh and verify the Windows offline caches.
3. Review the staged diff and push only your work branch. Example for the frontend owner using the fresh branch above, after reviewing all changes under `app/`:

```sh
git add -- app/ docs/hackathon-log.md
git diff --cached --check
git diff --cached
git commit -m "Connect the upload form to the analysis endpoint"
git push -u origin frontend-upload
```

4. In GitHub, open a PR with **base** `main` and **compare** set to the branch you pushed. Include the change, how to test it, results, untested cases and any setup changes. Check **Files changed** for unrelated work. Ask Robin to review. Robin asks another teammate to review his own PRs.

## Merge and verify

- **Robin** checks the diff and reported tests, merges one ready PR at a time through GitHub and keeps main runnable. Use a merge commit for a continuing work branch so Git retains its history. If a PR conflicts, its author merges `origin/main` into the work branch, resolves conflicts with the affected owner, reruns checks and updates the PR. Never push directly to main.
- **Julius** keeps a clean demo checkout separate from frontend work. With network access, run the following in that checkout. If the fast-forward fails or the comparison prints commits, stop and inspect before testing. The demo must match GitHub’s main.

```powershell
git switch main
git pull --ff-only origin main
git log --oneline origin/main..HEAD
git rev-parse --short HEAD
```

- **Julius** refreshes any changed dependencies while online, sets `VITE_USE_MOCK=false` in the local `.env`, then follows the [offline rehearsal](docs/setup/offline-test.md) with `.\start.ps1 -Offline`. Verify upload, filing, search and the cited page with a synthetic PDF. Record the commit and outcome in [tested setups](docs/setup/tested-setups.md).
- **If the demo breaks**, pause merges. The author submits a fix or Robin opens a revert PR. Repeat the Windows check before declaring the build ready. Keep the last verified commit available for the demo.
