# Working in this repo

## Start new work in a worktree

Several agent sessions work on OpenProblem at the same time. Two sessions editing the same checkout overwrite each other's uncommitted files without noticing: this already lost work once. So:

- **Start every new piece of work in its own git worktree and branch**, never in the main checkout (`~/workspace/openproblem`):
  ```sh
  git -C ~/workspace/openproblem fetch
  git -C ~/workspace/openproblem worktree add ../openproblem-<task> -b <task> origin/main
  cd ../openproblem-<task> && npm install
  ```
  (In Claude Code, the `EnterWorktree` tool does the same.)
- Commit small and often on your branch. To ship, rebase on `origin/main` and push to `main` as a fast-forward: `git fetch && git rebase origin/main && git push origin HEAD:main`. Never force-push `main`.
- When the work is on `main`, remove the worktree: `git worktree remove ../openproblem-<task>`.
- If you find uncommitted changes in a checkout that you didn't make, leave them alone and tell the user.

## UI

- Styles: tokens in `src/styles/tokens.css` (spec in `DESIGN.md`), look in `src/App.css` and `src/index.css`.
- Structure: screens build from the component library in `src/components/` (import from `src/components`). To change how something looks, edit the CSS; to change markup, edit the component, not each screen.
- `npm run dev`, then open `#/ui`: every component with sample data, no sign-in needed. Dev builds only.
- Feedback: confirm outcomes with `useToast()`; keep errors the person must fix inline. Actions that need an account use `<SignInPrompt>` / `useSignIn()` (`src/features/auth`), which opens the sign-in dialog in place.
