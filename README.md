# **Expense Tracker**

A personal finance management web application designed to help users track daily income and expenses, manage budgets, monitor spending habits, and gain insights into their financial activities. Developed as a University Final Year Project.

## Git Workflow

This project uses one GitHub repository and three branch types.

| Branch      | Purpose                                                                                                                   |
| ----------- | ------------------------------------------------------------------------------------------------------------------------- |
| `main`      | Production branch. Receives merges only from `dev`. A merge into `main` is intended to trigger the production deployment. |
| `dev`       | Integration branch. All feature work lands here first through pull requests.                                              |
| `feature/*` | Short-lived branches created from `dev` for one logical change (for example, `feature/transactions`).                     |

### Workflow

1. Create a `feature/*` branch from `dev`.
2. Make the change using [Conventional Commits](https://www.conventionalcommits.org/) (for example, `feat: add budget copy endpoint`).
3. Push the feature branch and open a pull request into `dev`.
4. Wait for the GitHub Actions checks (install, lint, type-check, test) to pass, then review and merge the pull request.
5. Test and review the integrated work on `dev`.
6. When `dev` is ready for release, open a pull request from `dev` into `main`.
7. Merge into `main` after CI passes; production deployment is triggered from `main`.

Direct pushes to `main` are not part of the intended workflow.

### Branch protection status

`main` and `dev` are intended to require pull requests and passing CI checks. This remote branch protection has **not yet been configured**; it will be configured in the GitHub repository settings after the CI workflow is created, when the required check names are available.

Remote branch protection cannot be verified from the local repository. The repository is public, so branch protection rules are available on the GitHub plan in use.

Current Phase 0 working branch: `feature/phase-0-setup` (created from `dev`; local only until the project owner pushes it).
