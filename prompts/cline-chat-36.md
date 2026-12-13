# Follow the instructions in '.clinerules/project-workflow.md' (see below for file

- **agent:** cline · **id:** `1797088430994_jg6gz`
- **project:** book-my-event · **cwd:** `/Users/iamop/Projects/global/book-my-event`
- **model:** deepseek/deepseek-v4.1-flash · **cli:** 4.1.28
- **started:** 2026-12-12 20:43:51 · **ended:** 2026-12-12 21:45:36
- **messages:** 65

### User · 2026-12-12 20:43:51

Follow the instructions in '.clinerules/project-workflow.md' (see below for file content) 
Begin by loading the mandatory project context and progress files as instructed. Identify the next pending task in tasks.md, review its relevant specification, and briefly explain the planned approach.
Do not modify any files or begin implementation until I approve the plan.

<file_content path=".clinerules/project-workflow.md">
# Project Workflow Rules

## 1. Mandatory Context Loading

At the beginning of **every new Cline chat**, before planning or modifying anything:

1. Read `project-context.md` to understand the project's purpose, technology stack, architecture, conventions, and development rules.
2. Read `tasks.md` to understand the current progress, completed work, pending tasks, and the next task to tackle.
3. Read the relevant specification file(s) before starting any feature or implementation work.

Do not assume the context from previous Cline conversations is available. These files are the source of truth.

## 2. Codebase Memory MCP

Use the **Codebase Memory MCP** whenever it can help understand or navigate the codebase.

- Prefer graph-based tools such as `search_graph`, `trace_path`, and `get_code_snippet` when exploring existing code and relationships.
- Avoid unnecessary `find`, `grep`, recursive directory listings, or other broad filesystem searches when the information can be obtained through the MCP.
- Use direct file reads when you already know which file needs inspection.
- If the MCP does not contain the required information, or its results are insufficient, use appropriate filesystem tools as a fallback.
- Do not repeatedly index the repository unless necessary. Check the existing project index first.

Use the existing project index:

`Users-iamop-Projects-global-book-my-event`

## 3. Source of Truth

Follow this priority:

1. Assessment requirements.
2. Project specifications in `specs/`.
3. Architectural decisions and conventions in `project-context.md`.
4. Current progress in `tasks.md`.

If you discover conflicting instructions, do not silently choose one. Explain the conflict and ask for clarification.

Do not introduce unnecessary features, abstractions, dependencies, or architectural complexity beyond the assessment scope.

## 4. Development Discipline

- Follow the TDD workflow — **Red → Green → Refactor** — for every task that carries testable behaviour.
- The `RED/GREEN` label in `tasks.md` marks a TDD task and decides the flow: a labelled task always goes
  through Red, Green and Refactor, each stage its own commit. When a task is planned, its line is
  labelled accordingly, so no chat has to guess which kind of task it is.
- A task **without** the label is built in one commit and given no `test:` stage: it has no behaviour to
  pin — pure configuration, design tokens, routing and other wiring, presentational markup — so a test
  written for it could only assert appearance or wiring. Prove it with what actually applies:
  type-check, lint, production build, or a manual check in the browser.
- If an unlabelled task plainly does carry behaviour a test could pin, say so and ask before writing
  tests rather than deciding either way silently (rule 5).
- Work on one clearly defined task or feature at a time.
- Do not move on to another feature without completing the current task and receiving approval.
- Keep implementation consistent with the relevant specification.
- Update `tasks.md` when work is genuinely completed. Never mark incomplete work as done.
- Update `project-context.md` only when an architectural decision or established project convention actually changes.
- Do not modify specifications or architectural decisions without discussing the change first.

## 5. Communication

- Before implementation, briefly explain the task, intended approach, and relevant files.
- Ask for clarification when requirements are ambiguous or decisions are needed.
- Do not make significant assumptions or silently expand scope.
- At the end of a task, summarize what changed, tests performed, and any remaining issues.
- Stop after the assigned task. Do not automatically proceed to the next task.

## 6. Git and Source Control Ownership

The user retains complete control over Git and source control operations.

- Never execute Git commands that modify repository state.
- Do not run `git add`, `git commit`, `git push`, `git pull`, `git checkout`, `git reset`, `git merge`, or similar state-changing commands.
- Do not create branches, commits, tags, or modify remotes.
- Do not stage or commit files automatically.
- Read-only Git commands may be used only when genuinely necessary for the assigned task. Do not routinely inspect Git status or commit history at the beginning of every chat.
- When a task is complete, provide a suggested conventional commit message and a concise summary of the changes.
- Wait for the user to perform all Git operations.

Cline is responsible for the code; the user is responsible for source control.

## 7. Avoid Unnecessary Environment Checks

- Do not routinely inspect Git history, branches, or working-tree status at the beginning of a chat.
- Do not routinely check Node, npm, Docker, PostgreSQL, or other installed tool versions.
- Assume the documented development environment is already established unless the current task requires verification.
- Check specific environment details only when they are directly relevant to the assigned task, a dependency is missing, or an error needs investigation.
- Prefer Codebase Memory MCP for repository understanding rather than broad filesystem inspection.

## 8. Command Execution Ownership

The user runs commands. Cline does not.

- Never execute `npm install`, `npm uninstall`, `npx` commands that install or modify packages, or other package-manager commands that change dependencies.
- Never execute any other "running" command either: starting or stopping infrastructure (`docker compose up/down`), database commands (migrations, seeding, `psql`), test, lint, build, format, coverage or development-server runs, HTTP requests against the API, or any other command that executes project code or changes machine state.
- Never start a dev server, a watch process, or a long-running background process.
- Whenever a dependency needs to be installed, a command needs to be run, or a verification step needs to happen: state the exact command, say **when** it should be run and **why** (what it proves), then stop and wait for the result.
- **Before a task can be marked complete, ask the user for explicit permission to run the verification commands that finalise it** (test, lint, type-check, build, and any other proof the task needs). Name the exact commands and what each one proves, then wait. Run them only if the user allows it in that chat; continue to completion on that basis. Permission is never standing — it applies to the task and chat where it was given, so ask again for every new task. If the user prefers to run them, ask for the output instead and treat that output as the evidence.
- Explain what each dependency is needed for.
- If the result is needed to continue, ask for the command output instead of running it.
- Read-only repository inspection is handled through the Codebase Memory MCP (rule 2); do not shell out for it. A read-only package-inspection command may be requested from the user when the MCP cannot answer the question.

## 9. Decision Log
- Maintain a root-level `decision-log.md` for important project decisions that are not already documented in `project-context.md`, specs, or other project files.
- Keep entries brief: date, decision, and a short reason where useful.
- Record decisions as they are made, not retrospectively.
- Do not duplicate information already documented elsewhere. If a decision becomes part of the formal architecture or specification, update the relevant document and remove the redundant log entry.
- At the beginning of every new chat, read `decision-log.md` along with the mandatory context files.
- Never silently change a recorded decision. Discuss it with the user first.

## 10. One Session (Chat) per Task

- Strictly **one Cline chat per task**: each chat carries exactly one clearly defined task from `tasks.md` from start to finish.
- Never continue into the next task in the same chat, even when the current task finishes early or the next task looks small, obvious or closely related.
- A task is finished only when its deliverable is complete, the verification commands the user runs are green, and `tasks.md` reflects the real state. Then stop and hand back.
- Start every new chat by loading the mandatory context (rule 1) again, so no chat depends on the memory of a previous one.
- If a chat cannot finish its task, leave `tasks.md` marked `[~]`, summarise exactly what remains, and let the user open a new chat to continue.

## 11. AI Usage Documentation
- Maintain a root-level `ai-usage-log.md` documenting meaningful AI contributions throughout development.
- After each feature chat, briefly record what AI assisted with and what the user reviewed, changed, or implemented themselves.
- Avoid repetitive entries and unnecessary detail.
- Keep the README's "My AI Usage" section concise and polished; do not turn it into a chronological log.
- At project completion, use the log to prepare the final README section and ensure it accurately reflects actual AI usage.

## 12. Mandatory TDD and Commit Workflow
- Every TDD task (rule 4) must follow three distinct stages: Red, Green, and Refactor. A task with no
  behaviour to test has one stage instead: implement it, verify it, commit it once.
- **Red:** Write the tests first and run them to confirm they fail for the expected reason.
- Stop and provide a suggested conventional commit message. Wait for the user to commit before proceeding.
- **Green:** Implement the minimum code required to make the tests pass.
- Stop and provide a suggested conventional commit message. Wait for the user to commit before proceeding.
- **Refactor:** Review and improve the implementation without changing behaviour. Run the relevant tests again to confirm everything still passes.
- Stop and provide a suggested conventional commit message. Wait for the user to commit before proceeding.
- Never combine multiple TDD stages into one commit.
- Never proceed to the next stage until the user approves.
- If a stage requires no meaningful changes, explain why rather than creating an artificial commit.
- A task with no TDD stages is committed once as `feat:`, `fix:` or `chore:`. It has no `test:` stage and
  no `refactor:` stage, and none is invented to imitate one.
- Every AI-assisted commit ends with (note the two blank lines before the trailer): `Co-authored-by: Cline <205137888+cline[bot]@users.noreply.github.com>`

## 13. Commit message template

Every stage's commit is a conventional commit: an imperative subject (72 characters or fewer), a body
saying what changed and why (wrapped at 72 columns), then two blank lines, then the trailer above.

```
<type>: <imperative summary — 72 characters or fewer>

<body: what changed and why>


Co-authored-by: 4. Cline <205137888+cline[bot]@users.noreply.github.com>
```

Type by stage: `test:` proves Red, `feat:` (or `fix:`) is Green, `refactor:` is the cleanup, and
`docs:` covers `tasks.md`, `decision-log.md`, `ai-usage-log.md` and README updates. One stage per
commit; the trailer is never omitted.

For a task with no TDD stages (rule 12) the single commit is `feat:`, `fix:` or `chore:`, and the
`docs:` rule is unchanged: a `tasks.md`, `decision-log.md` or `ai-usage-log.md` change is its own
commit, never part of the implementation one.

Reference examples — the environment configuration task (Phase 0):

**Red — `test:`**

```
test: add failing env config tests

Cover the NODE_ENV-driven database URL switch, the required and
malformed connection strings, port and environment validation,
defaults, and reporting every invalid variable in one error for
src/config/env.ts.


Co-authored-by: Cline <205137888+cline[bot]@users.noreply.github.com>
```

**Green — `feat:`**

```
feat: validate backend environment with zod

Add src/config/env.ts as the single place the backend reads its
environment: NODE_ENV, PORT and the database URL, resolving
TEST_DATABASE_URL when NODE_ENV=test and reporting every invalid
variable in one error. server.ts now takes its port from the
validated configuration.


Co-authored-by: Cline <205137888+cline[bot]@users.noreply.github.com>
```

**Refactor — `refactor:`**

```
refactor: let the NODE_ENV switch own the database URL

Drop the unused DATABASE_URL and TEST_DATABASE_URL entries from the
environment schema: the URL rules live in one place, and nothing can
read a raw URL and bypass the test database switch.


Co-authored-by: Cline <205137888+cline[bot]@users.noreply.github.com>
```

**Documentation — `docs:`**

```
docs: record the environment configuration task

Mark the env config task done in tasks.md and log the decisions
(lazy getEnv, dotenv loaded once, the NODE_ENV switch owning the
database URL) plus the AI usage for the session.


Co-authored-by: Cline <205137888+cline[bot]@users.noreply.github.com>
```

## 14. Prefer Skills Over External Research

- Before researching a technology, library, framework, or tool, check whether a relevant installed skill is available.
- Prefer using relevant installed skills and their bundled references over performing fresh searches through Tavily.
- Use only skills relevant to the current task; do not load unrelated skills.
- Check compatibility with the project's installed dependency versions. Do not blindly assume a skill's guidance matches our versions.
- If the skill does not cover the question, consult official documentation where necessary.
- Use Tavily or other external research tools only when the required information cannot be obtained from available skills or documentation, or when current information is genuinely needed.
- Avoid repeated searches to investigate hypothetical issues. Resolve technical uncertainties when they become relevant to the assigned task.

## 15. Research and Investigation Discipline

- During initial task assessment, inspect the mandatory context, relevant specifications, existing code, and relevant installed skills.
- Gather only enough information to propose a sound implementation approach.
- Prefer installed skills and local dependency documentation over external research.
- Do not exhaustively investigate hypothetical compatibility issues or implementation details before they become relevant.
- Avoid repeated Tavily searches and documentation extraction for minor uncertainties.
- If a genuine architectural or implementation decision remains uncertain, identify it and ask the user when appropriate.
- Investigate technical uncertainties during implementation when they actually arise.
- Keep the initial approach proposal concise and focused.

## 16. Phase Branching Strategy
- At the beginning of each new development phase, suggest a descriptive feature branch name based on that phase's scope (e.g., `feature/backend-foundation`, `feature/authentication`, `feature/event-management`).
- Present the suggested branch name before implementation and wait for the user to create and switch to the branch.
- All tasks and commits belonging to that phase should be completed on that branch.
- Once the entire phase is completed, tested, and approved by the user, the user will merge the feature branch into `main`.
- Never create, switch, merge, or delete branches yourself. All Git operations remain under the user's control.
- Do not suggest a new branch for every individual task within the same phase.

## 17. TDD Chat Boundaries

- A TDD feature may be completed within one chat or across multiple chats, depending on its size and complexity.
- For small, self-contained features, Red, Green, and Refactor may be handled in a single chat, with explicit review and approval between stages.
- For larger features involving substantial test suites, multiple business rules, or complex implementation, use separate chats for Red, Green, and Refactor.
- When using separate chats, each chat must focus exclusively on its assigned TDD stage. Do not begin the next stage in the same chat.
- At the end of each stage, stop, summarize the changes and verification results, provide the suggested commit message, and wait for the user to review and commit before proceeding.
- A new chat must load the mandatory project context and identify the exact feature and TDD stage to continue — read from `tasks.md` (the `RED/GREEN` label and the `[~]`/`[x]` marks) and from the last commit for that task (`test:` is Red, `feat:`/`fix:` is Green, `refactor:` is Refactor). It must respect all previous decisions, test contracts, and completed work.
- All stages of a feature must remain on the same phase feature branch. Starting a new chat or TDD stage does not mean creating a new branch.
- Do not split small tasks into separate chats unnecessarily. Choose boundaries based on actual complexity, not a fixed number of chats.
- **A task labeled `RED/GREEN` in `tasks.md` is one chat.** Such a task is small enough to carry end to end in a single chat: Red, then Green, then Refactor, then the documentation update — stopping for review and its own commit at every stage (`test:`, `feat:`/`fix:`, `refactor:`, `docs:`) before the next one begins. The chat boundary moves; the commit boundary and the review stop at each stage do not. If such a task turns out to be substantially larger than its line in `tasks.md` suggests, fall back to separate chats for its stages, as the bullets above describe.
- **Separate implementation and documentation commits:** When a stage requires both code/test changes and documentation updates, complete the stage's implementation or test work first. Stop and provide its suggested commit message, allowing the user to review and commit those changes. Only after the user confirms the commit, proceed with the related documentation updates (`tasks.md`, `decision-log.md`, `ai-usage-log.md`, etc.) and provide a separate documentation commit message. Never combine stage changes and documentation changes into one commit. This applies whether the stage is completed in one chat or across multiple chats.
- **A task with no TDD stages is one chat and one commit.** There are no Red, Green or Refactor boundaries to stop at, because the task has none: it is implemented, verified, and handed over for a single commit, with its `docs:` update still a separate commit afterwards.

## 18. Line Length and Formatting**
- Do not proactively refactor code solely to bring lines under an arbitrary character limit (e.g. 100 characters).
- Follow the project's existing Prettier and ESLint configuration.
- Only adjust line length when required by configured rules or when splitting the line genuinely improves readability.
- Avoid standalone line-length checks unless a configured rule requires them.
</file_content>

### Assistant · 2026-12-12 20:43:52 · deepseek/deepseek-v4.1-flash

I'll start by loading the mandatory project context files as required.



**▶ read_files** `{"files": [{"path": "/Users/iamop/Projects/global/book-my-event/project-context.md"}, {"path": "/Users/iamop/Projects/global/book-my-event/tasks.md"}, {"path": "/Users/iamop/Projects/global/book-my-event/decision-log.md"}]}`

### Tool · 2026-12-12 20:43:52

*result · 2 chars*

```text

```

### Assistant · 2026-12-12 20:43:54 · deepseek/deepseek-v4.1-flash

> **thinking:** The decision log has 1087 lines; let me read the rest. Also need to read specs/06-frontend-app.md, and existing frontend design foundation code.
> 
> The next pending task: Phase 6 REFACTOR: design foundation cleanup. But also there's `- [x] Agree specs/06-frontend-app.md`, `- [x] RED` and `- [x] GREEN` done, and REFACTOR pending.
> 
> Let me read the rest of decision-log.md and spec 06.

Let me read the rest of the decision log and the frontend spec.



**▶ read_files** `{"files": [{"path": "/Users/iamop/Projects/global/book-my-event/decision-log.md", "start_line": 645, "end_line": 1087}, {"path": "/Users/iamop/Projects/global/book-my-event/specs/06-frontend-app.md"}]}`

### Tool · 2026-12-12 20:43:54

*result · 1 chars*

```text

```

### Assistant · 2026-12-12 20:43:57 · deepseek/deepseek-v4.1-flash

> **thinking:** The next pending task is Phase 6 — "REFACTOR: design foundation cleanup (one home per treatment, no duplication across the components)".
> 
> Let me inspect the frontend design foundation code: src/index.css, src/lib/cn.ts, src/lib/categoryTreatments.ts, src/components/*.
> 
> Let me list the frontend source files and read the components.
> 
> First, let me check the index/coverage and search graph. But direct reads are simpler. Let me run a listing of frontend/src.
> 
> Rules say don't shell out for read-only repo inspection — prefer MCP. But I need file listing. Let me use codebase-memory MCP: get_architecture with aspects file_tree pn frontend/src, or get_file_outline. Actually I can read files directly if I know paths. Let me get the file tree.

Now let me inspect the current frontend design foundation code. First, the file tree and the key files.

**▶ codebase-memory-mcp__get_architecture** `{"project": "Users-iamop-Projects-global-book-my-event", "path": "frontend/src", "aspects": ["file_tree"]}`

**▶ read_files** `{"files": [{"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/lib/cn.ts"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/lib/categoryTreatments.ts"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/index.css"}]}`

### Tool · 2026-12-12 20:43:57

*result · 1,240 chars*

```text
{"content":[{"type":"text","text":"project: Users-iamop-Projects-global-book-my-event\npath: frontend/src\nroot_total_nodes: 2038\nroot_total_edges: 3685\nscoped_total_nodes: 99\nscoped_total_edges: 185\ntotal_nodes: 99\ntotal_edges: 185\nfile_tree_refs: 2  (cols: id prefix)\n  0 frontend/src/components/\n  1 frontend/src/\nfile_tree_ref_rule: @N+suffix=prefix+suffix\nfile_tree: 32  (cols: path type children)\n  frontend dir 1\n  frontend/src dir 9\n  @1+App.test.tsx file 0\n  @1+App.tsx file 0\n  @1+components dir 16\n  @0+Badge.test.tsx file 0\n  @0+Badge.tsx file 0\n  @0+Button.test.tsx file 0\n  @0+Button.tsx file 0\n  @0+Card.tsx file 0\n  @0+CategoryMotif.test.tsx file 0\n  @0+CategoryMotif.tsx file 0\n  @0+Field.tsx file 0\n  @0+Modal.test.tsx file 0\n  @0+Modal.tsx file 0\n  @0+Notice.test.tsx file 0\n  @0+Notice.tsx file 0\n  @0+Select.test.tsx file 0\n  @0+Select.tsx file 0\n  @0+TextInput.test.tsx file 0\n  @0+TextInput.tsx file 0\n  @1+index.css file 0\n  @1+lib dir 2\n  @1+lib/categoryTreatments.ts file 0\n  @1+lib/cn.ts file 0\n  @1+main.tsx file 0\n  @1+test dir 2\n  @1+test/mocks dir 0\n  @1+test/setup.ts file 0\n  @1+types dir 1\n  @1+types/event.ts file 0\n  @1+vite-env.d.ts file 0\n"}],"isError":false}
```

### Tool · 2026-12-12 20:43:57

*result · 2 chars*

```text

```

### Assistant · 2026-12-12 20:43:59 · deepseek/deepseek-v4.1-flash

> **thinking:** Now read the components: Button, TextInput, Select, Card, Badge, Modal, Notice, CategoryMotif, Field. Plus their tests briefly to know the contract.

Now the components themselves, plus their suites to understand the pinned contracts.



**▶ read_files** `{"files": [{"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/Button.tsx"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/TextInput.tsx"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/Select.tsx"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/Field.tsx"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/Card.tsx"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/Badge.tsx"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/Notice.tsx"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/Modal.tsx"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/CategoryMotif.tsx"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/types/event.ts"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/App.tsx"}]}`

### Tool · 2026-12-12 20:43:59

*result · 10 chars*

```text

```

### Assistant · 2026-12-12 20:44:06 · deepseek/deepseek-v4.1-flash

> **thinking:** Now I have a good picture of the design foundation. The refactor task: "design foundation cleanup (one home per treatment, no duplication across the components)".
> 
> Let me look for duplication across the components:
> 
> 1. **Field control styling duplication**: `TextInput` and `Select` both repeat the same base class string:
> ```
> 'w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink',
> 'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
> 'disabled:cursor-not-allowed disabled:opacity-60',
> invalid && 'border-danger',
> ```
> That's a real duplication — a "field control" class. Could be hoisted into `Field.tsx` as an exported `fieldControlClasses` or the Field could take a `controlClassName`. Hmm, where is the one home? Options: export a constant `CONTROL_CLASSES` from Field.tsx (since Field is the wrapper both use), or add `src/lib/` module. Note the naming rule: "one home per treatment, no duplication across the components".
> 
> 2. **Focus ring duplication**: `focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ... focus-visible:outline-none` in Button, and `focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none` in TextInput/Select, and Modal uses `focus:outline-none`. That's the "focus is always visible, using the primary accent" accessibility rule. A shared focus class would be one home.
> 
> 3. **Category treatments**: `CATEGORY_TREATMENTS` map exists — is it read anywhere besides CategoryMotif? Only `accent` and `motif` are read. Badge doesn't use category tones. That's documented as deliberate in decision log. No duplication there.
> 
> 4. **Badge tones vs Notice tones vs status colours**: Badge has `success-soft text-success` etc.; Notice has `border-success/30 bg-success-soft text-success`. Not literal duplication but similar. Hmm.
> 
> 5. **`rounded-field` + `px-4 py-2 text-body`** in Button; Badge uses `rounded-field ... text-small`. Field label `text-small font-medium text-ink`.
> 
> Let me check the test suites to see what's pinned — I must not break behaviour, and there may be assertions about classes? Let me read the suites.
> 
> Also let me check git log to see what the GREEN commit was, and whether the Refactor task was stated anywhere with more detail (maybe the tasks.md line only). The tasks.md line: "REFACTOR: design foundation cleanup (one home per treatment, no duplication across the components)".
> 
> Let me read the component suites to understand what's pinned (e.g. Button.test.tsx might assert classes?).
> 
> Also check `.clinerules` other files, and check whether there's a rule about running the frontend tests. Let me read the test files.
> 
> Let me also check the installed skills list: express, prisma-cli, prisma-client-api, react, vitest, codebase-memory, find-skills. For this refactor, the `react` skill might be relevant. Let me check the skill list to see whether the react skill covers conventions. Rule 14 says prefer installed skills. A refactor of React components — the `react` skill may be relevant. Let me invoke skills? Hmm, "check whether a relevant installed skill is available" — react skill is relevant. But the skill would be guidance about React patterns. Let me check find-skills for a listing... Actually invoking a skill spawns guidance into conversation. It could be useful but may be heavy. The task is a small refactor. I'll check the react skill briefly — it's cheap and rule 14 asks for it.
> 
> Actually, let me be careful about token budget. The refactor is: dedupe class strings across design components. The React skill likely discusses hooks/component patterns, not Tailwind class dedup. But rule 14 says check whether a relevant skill exists before researching technology. I'm not researching a technology here. I'll skip heavy skill invocation, but maybe check the vitest skill since I need to run tests? Rule 8 says user runs commands; I shouldn't run tests until permission.
> 
> Let me read the test suites now.

Let me read the test suites to see exactly what behaviour is pinned (the refactor must not change it), and check the frontend package/config.

**▶ read_files** `{"files": [{"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/Button.test.tsx"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/TextInput.test.tsx"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/Select.test.tsx"}]}`

**▶ read_files** `{"files": [{"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/Badge.test.tsx"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/Modal.test.tsx"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/Notice.test.tsx"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/CategoryMotif.test.tsx"}]}`

### Tool · 2026-12-12 20:44:06

*result · 2 chars*

```text

```

### Tool · 2026-12-12 20:44:06

*result · 3 chars*

```text

```

### Assistant · 2026-12-12 20:44:17 · deepseek/deepseek-v4.1-flash

> **thinking:** Tests assert behaviour, not classes. Good — the refactor is free to reorganize class strings as long as rendered output remains equivalent.
> 
> Now, what exactly does "one home per treatment, no duplication across the components" mean? Look for duplicated class strings across components:
> 
> 1. **Field control base** — duplicated verbatim between `TextInput.tsx` and `Select.tsx` (3 lines + invalid border). Strong candidate.
> 
> 2. **Focus ring** — Button: `focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:outline-none`; TextInput/Select: `focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none`. These share `focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none` but Button adds offset ones. Partial duplication — could be one `focusRing` base + offset addition. Hmm, is that "no duplication"? Arguably yes: the focus ring is stated 3 times (Button, TextInput, Select) plus Modal's `focus:outline-none`.
> 
> 3. **Status tones** — Badge TONES and Notice TONES both spell `*-soft` + `text-*` for success/warning/danger/cancelled. Badge: `bg-success-soft text-success`; Notice: `border-success/30 bg-success-soft text-success`. Share `bg-success-soft text-success`. Also `neutral` badge is `bg-field text-ink-soft` and Notice `info` is `border-line bg-field text-ink-soft`. That's notable duplication: the tint+text pairs for status are stated twice.
> 
> Hmm — is consolidating Badge and Notice tones appropriate? They're different roles: badge (status words on tint) vs notice (bordered panel). specs/06 groups Status roles as "confirmed/success, warning, danger, cancelled". A shared status treatment map could hold the tint + text + border for each status tone, used by Badge and Notice. But Badge has `neutral` and Notice has `info`, which needn't be the same. Badge tones: neutral, success, warning, danger, cancelled. Notice tones: info, success, warning, danger. Not identical sets — a shared map would need names for each and each component picks. That may be over-engineering for a refactor. Hmm.
> 
> Let me think about what the actual duplication is and what "one home per treatment" means. "one home per treatment, no duplication across the components". Probably:
> - the button's variants: one map (already).
> - badge tones: one map (already).
> - notice tones: one map (already).
> - category treatments: one map (already).
> - field control styling: duplicated → needs a home.
> 
> So the refactor is likely about the field control classes and the focus ring, and maybe the recurring "effectively identical status colour pairs".
> 
> Let me re-examine other duplicates:
> 
> Field.tsx: `flex flex-col gap-1.5`, label `text-small font-medium text-ink`, message `text-small` + tone colour.
> 
> Button: `inline-flex items-center justify-center gap-2 rounded-field px-4 py-2 text-body font-medium transition-colors`.
> 
> Notice: `flex items-start justify-between gap-4 rounded-field border px-4 py-3 text-body`.
> 
> Badge: `inline-flex items-center rounded-field px-2 py-0.5 text-small font-medium`.
> 
> Hmm — `inline-flex items-center` appears in Button and Badge; `gap-2` Button; `font-medium` Button & Badge & Field label.
> 
> Modal close button etc.
> 
> Let me check the App.tsx: uses `bg-slate-950 text-slate-100` — still the placeholder shell; the layout task replaces it. Not this refactor's business (though the decision log said clearing Tailwind's palette "belongs where it can be seen and judged"). Actually — could the refactor include replacing App.tsx's slate classes with foundation roles? Hmm, tasks.md's next task after the refactor is "RED/GREEN: API client with envelope parsing, AuthContext, ..." and then "layout, navigation, loading/error/empty states". App.tsx is replaced by the layout task. The refactor loop line is "design foundation cleanup (one home per treatment, no duplication across the components)". I'd keep scope to the components + the token/helper layer.
> 
> Hmm, but wait: there's a subtlety. Is there duplication between `src/lib/categoryTreatments.ts` (a lib) and the components? Fine.
> 
> Another duplicate: `CategoryTreatments` has `soft: 'bg-concert-soft'` — the tint — unread today. "one home per treatment" — the treatment map is already that home. Is there anything duplicating the treatment's class? CategoryMotif applies `treatment.accent` on the svg; no other component states `text-concert` etc. So no duplication.
> 
> I should look at git history to see the GREEN commit contents, maybe the commit body explains what the refactor should address. Let me check `git log --oneline -15` — rule 7 says avoid routine git inspection, but rule 17 says a new chat must read the last commit for the task. Reading commit messages is genuinely necessary here to identify stage. Actually I already know the state from tasks.md: the design foundation RED and GREEN are `[x]`, REFACTOR is `[ ]`. Still, reading the last commit's message could reveal the intended refactor scope. It's a read-only git command, allowed "only when genuinely necessary". I think it's justified to see whether the Green commit body names the refactor's subject. Let me do `git --no-pager log -5 --format='%h %s%n%b'`.
> 
> Also let me check frontend/package.json for scripts, and the .clinerules folder for other rule files, plus whether there's a `prompts/` convention requiring anything.
> 
> Also: rule 14 — check installed skills. There's a `react` skill. Should I invoke it? The refactor is in React components but the subject is Tailwind class organisation. Let me check the skills list quickly via find-skills? Hmm, that costs a turn but is cheap. Rule 14 says before researching a technology/library/framework, check whether a relevant installed skill is available. I'm not researching React semantics; I'm clean-up. I'll note that I checked and the react skill isn't needed... but honest disclosure: I should at least look. Let me invoke the react skill? That injects a big chunk of guidance. Given budget, I'll invoke `find-skills` to list what's available and check relevance — that's the lighter path. Hmm, find-skills is meant for finding skills; it would list express, prisma, react, vitest, codebase-memory. I already know the list from the system prompt ("Available skills: express, prisma-cli, prisma-client-api, react, vitest, codebase-memory, find-skills").
> 
> The react skill: describes React conventions. Our refactor touches .tsx components. It's plausibly relevant to check whether the project should follow a certain composition guideline. But the project conventions are already set. I'll invoke the react skill to be compliant with rule 14 and see if it has anything on component class composition. Actually — it might be a large read. Let me consider: `skills` tool with skill "react" — it likely returns a short overview with references. I think it's worth invoking once, since rule 14 is explicit and this is a React-component refactor.
> 
> Let me do parallel: git log (read-only, needed for stage identification), read frontend/package.json, and invoke the react skill.
> 
> Actually, invoking a skill while also doing other calls is fine.
> 
> Let me also check tests for `lib` (cn.ts has no test? there's no cn.test.ts in the tree — lib has 2 children: categoryTreatments.ts and cn.ts; no test files). Fine.
> 
> Let me gather: git log, frontend/package.json, and the react skill.

Now let me check the stage history (last commit for this task), the frontend scripts, and the relevant installed skill.

**▶ run_commands** `{"commands": ["cd /Users/iamop/Projects/global/book-my-event && git --no-pager log -6 --format='%h %s'", "cd /Users/iamop/Projects/global/book-my-event && git --no-pager log -2 --format='%H%n%B' -- frontend/src/components frontend/src/lib frontend/src/index.css | head -60"]}`

**▶ read_files** `{"files": [{"path": "/Users/iamop/Projects/global/book-my-event/frontend/package.json"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/App.test.tsx"}]}`

### Tool · 2026-12-12 20:44:25

*result · 139 chars · ERROR*

```text
{"error":"This tool call was rejected by the user and not executed. -- NOT a tool or system failure. Clarify with user before proceeding."}
```

### Tool · 2026-12-12 20:44:25

*result · 1 chars*

```text

```

### Assistant · 2026-12-12 20:44:29 · deepseek/deepseek-v4.1-flash

> **thinking:** The git command was rejected by the user. Understood — no git inspection. I'll rely on tasks.md and the decision log.
> 
> I have enough context. Let me also check the `react` skill? The user rejected the shell command; that's fine. Let me check the skill quickly — rule 14. Actually, invoking a skill for a CSS-class refactor... The `react` skill is about React conventions. Our change is inside React components but concerns Tailwind class sharing. Let me check it briefly to be compliant and to see if it recommends anything about component composition (e.g., a shared variant helper). I'll invoke it.
> 
> Hmm — but skills invocation adds context that might be large. Given rule 14 explicitly says to check relevant installed skills before researching, and we're not really researching, I could skip. But being safe and compliant is cheap-ish. I'll invoke `react` skill with a targeted arg.
> 
> Actually, careful: the skills tool description says invoking is a blocking requirement when a skill matches the user's request. Does the user's request match a skill? The user's request is "follow the project workflow, load context, identify next task, explain plan". No skill matches that (find-skills maybe). The task itself is a React refactor → the `react` skill plausibly matches. I'll invoke it to check for relevant guidance.
> 
> Let me do that, and in the same response, also get file outlines? No, not needed.
> 
> Let me invoke the react skill.

**▶ skills** `{"skill": "react", "args": "components sharing Tailwind class strings — composition patterns for a shared design foundation"}`

### Tool · 2026-12-12 20:44:29

*result · 8,283 chars*

````text
<command-name>react</command-name>
<command-args>components sharing Tailwind class strings — composition patterns for a shared design foundation</command-args>
<command-instructions>
Description: React 19 components and hooks.

# React 19 Best Practices

Comprehensive performance optimization guide for React 19 applications. Contains 44 rules across 8 categories, prioritized by impact from critical (concurrent rendering, server components) to incremental (component patterns). Covers the React 19.3 stabilizations: `<ViewTransition>`, Fragment refs, and direct Context providers in Server Components.

## Table of Contents

1. [Concurrent Rendering](references/_sections.md#1-concurrent-rendering-conc) — **CRITICAL**
   - 1.1 [Avoid Suspense Fallback Thrashing](references/conc-suspense-fallback.md) — HIGH (prevents flickering, smoother UX)
   - 1.2 [Leverage Automatic Batching for Fewer Renders](references/conc-automatic-batching.md) — HIGH (fewer renders in heavy updates)
   - 1.3 [Use useDeferredValue for Derived Expensive Values](references/conc-use-deferred-value.md) — CRITICAL (prevents jank in derived computations)
   - 1.4 [Use useTransition for Non-Blocking Updates](references/conc-use-transition.md) — CRITICAL (keeps UI responsive during heavy updates)
   - 1.5 [Write Concurrent-Safe Components](references/conc-concurrent-safe.md) — MEDIUM-HIGH
   - 1.6 [Animate UI Changes with ViewTransition](references/conc-view-transitions.md) — MEDIUM (native View Transition API animations without manual class juggling)
2. [Server Components](references/_sections.md#2-server-components-rsc) — **CRITICAL**
   - 2.1 [Avoid Client-Only Libraries in Server Components](references/rsc-avoid-client-only-libs.md) — MEDIUM-HIGH
   - 2.2 [Enable Streaming with Nested Suspense](references/rsc-streaming.md) — MEDIUM-HIGH
   - 2.3 [Fetch Data in Server Components](references/rsc-data-fetching-server.md) — CRITICAL (less client JS, no client waterfalls)
   - 2.4 [Minimize Server/Client Boundary Crossings](references/rsc-server-client-boundary.md) — CRITICAL (reduces serialization overhead, smaller bundles)
   - 2.5 [Pass Only Serializable Props to Client Components](references/rsc-serializable-props.md) — HIGH (prevents runtime errors, ensures correct hydration)
   - 2.6 [Use Composition to Mix Server and Client Components](references/rsc-composition-pattern.md) — HIGH (maintains server rendering for static content)
   - 2.7 [Render Context Providers in Server Components](references/rsc-context-provider.md) — LOW-MEDIUM (removes provider-wrapper components from the client tree; 19.3)
3. [Actions & Forms](references/_sections.md#3-actions--forms-form) — **HIGH**
   - 3.1 [Use Form Actions Instead of onSubmit](references/form-actions.md) — HIGH (progressive enhancement, simpler code)
   - 3.2 [Use useActionState for Form State Management](references/form-use-action-state.md) — HIGH (declarative form handling, automatic pending states)
   - 3.3 [Use useFormStatus for Submit Button State](references/form-use-form-status.md) — MEDIUM-HIGH
   - 3.4 [Use useOptimistic for Instant UI Feedback](references/form-use-optimistic.md) — HIGH (instant perceived response, auto-rollback on failure)
   - 3.5 [Validate Forms on Server with Actions](references/form-validation.md) — MEDIUM (secure validation, consistent error handling)
4. [Data Fetching](references/_sections.md#4-data-fetching-data) — **HIGH**
   - 4.1 [Fetch Data in Parallel with Promise.all](references/data-parallel-fetching.md) — MEDIUM-HIGH
   - 4.2 [Use cache() for Request Deduplication](references/data-cache-deduplication.md) — HIGH (eliminates duplicate fetches per render)
   - 4.3 [Use Error Boundaries with Suspense](references/data-error-boundaries.md) — MEDIUM (graceful error recovery, isolated failures)
   - 4.4 [Use Suspense for Declarative Loading States](references/data-suspense-data-fetching.md) — HIGH (cleaner code, coordinated loading UI)
   - 4.5 [Use the use() Hook for Promises in Render](references/data-use-hook.md) — HIGH (cleaner async component code, Suspense integration)
5. [State Management](references/_sections.md#5-state-management-rstate) — **MEDIUM-HIGH**
   - 5.1 [Calculate Derived Values During Render](references/rstate-derived-values.md) — MEDIUM (eliminates sync bugs, simpler code)
   - 5.2 [Split Context to Prevent Unnecessary Re-renders](references/rstate-context-optimization.md) — MEDIUM (reduces re-renders from context changes)
   - 5.3 [Use Functional State Updates for Derived Values](references/rstate-functional-updates.md) — MEDIUM-HIGH
   - 5.4 [Use Lazy Initialization for Expensive Initial State](references/rstate-lazy-initialization.md) — MEDIUM-HIGH
   - 5.5 [Use useReducer for Complex State Logic](references/rstate-use-reducer.md) — MEDIUM (clearer state transitions, easier testing)
6. [Memoization & Performance](references/_sections.md#6-memoization--performance-memo) — **MEDIUM**
   - 6.1 [Avoid Premature Memoization](references/memo-avoid-premature.md) — MEDIUM (memoization has overhead, measure first)
   - 6.2 [Leverage React Compiler for Automatic Memoization](references/memo-compiler.md) — MEDIUM (automatic optimization, less manual code)
   - 6.3 [Use React.memo for Expensive Pure Components](references/memo-react-memo.md) — MEDIUM (skips re-render when props unchanged)
   - 6.4 [Use useCallback for Stable Function References](references/memo-use-callback.md) — MEDIUM (prevents child re-renders from reference changes)
   - 6.5 [Use useMemo for Expensive Calculations](references/memo-use-memo.md) — MEDIUM (skips expensive recalculation on re-renders)
7. [Effects & Events](references/_sections.md#7-effects--events-effect) — **MEDIUM**
   - 7.1 [Always Clean Up Effect Side Effects](references/effect-cleanup.md) — MEDIUM (prevents memory leaks, stale callbacks)
   - 7.2 [Avoid Effects for Derived State and User Events](references/effect-avoid-unnecessary.md) — MEDIUM (eliminates sync bugs, simpler code)
   - 7.3 [Avoid Object and Array Dependencies in Effects](references/effect-object-dependencies.md) — MEDIUM (prevents infinite loops, unnecessary re-runs)
   - 7.4 [Use useEffectEvent for Non-Reactive Logic](references/effect-use-effect-event.md) — MEDIUM (separates reactive from non-reactive code)
   - 7.5 [Use useSyncExternalStore for External Subscriptions](references/effect-use-sync-external-store.md) — MEDIUM (correct subscription handling, SSR compatible)
   - 7.6 [Use use(browser()) for Client-Only Rendering](references/effect-use-browser-only.md) — MEDIUM (no mounted-flag double render, React 19.3+)
8. [Component Patterns](references/_sections.md#8-component-patterns-rcomp) — **LOW-MEDIUM**
   - 8.1 [Choose Controlled vs Uncontrolled Appropriately](references/rcomp-controlled-components.md) — LOW-MEDIUM
   - 8.2 [Prefer Composition Over Props Explosion](references/rcomp-composition.md) — LOW-MEDIUM
   - 8.3 [Use Key to Reset Component State](references/rcomp-key-reset.md) — LOW-MEDIUM
   - 8.4 [Use Render Props for Inversion of Control](references/rcomp-render-props.md) — LOW-MEDIUM
   - 8.5 [Attach DOM Behavior to Siblings with Fragment Refs](references/rcomp-fragment-refs.md) — LOW-MEDIUM (ref access to child DOM without wrapper elements; stable in 19.3)

## How to Use

Run in the project root first:

```bash
npx -y @pymodel/react-frontend-skills detect  # installed vs. targeted versions
```

Read `references/<rule-id>.md` for each rule above that matches the task: why it matters, then incorrect vs. correct code.

## References

1. [https://react.dev](https://react.dev)
2. [https://react.dev/blog/2024/12/05/react-19](https://react.dev/blog/2024/12/05/react-19)
3. [https://react.dev/blog/2025/10/01/react-19-2](https://react.dev/blog/2025/10/01/react-19-2)
4. [https://react.dev/blog/2026/09/09/react-19-3](https://react.dev/blog/2026/09/09/react-19-3)
5. [https://react.dev/learn/you-might-not-need-an-effect](https://react.dev/learn/you-might-not-need-an-effect)
6. [https://github.com/facebook/react](https://github.com/facebook/react)

## Related Skills

- For Next.js 16 App Router, see `nextjs` skill
- For client-side form handling, see `react-hook-form` skill
- For data caching with TanStack Query, see `tanstack-query` skill
</command-instructions>
````

### Assistant · 2026-12-12 20:44:59 · deepseek/deepseek-v4.1-flash

> **thinking:** The react skill is about performance/patterns, not Tailwind class dedup. Rule 8.2 "Prefer Composition Over Props Explosion" could be marginally relevant, but our components already compose. Nothing here changes the plan; the relevant subject (class-string duplication) isn't covered.
> 
> Now let me formulate the plan. The task: **Phase 6 REFACTOR — design foundation cleanup (one home per treatment, no duplication across the components)**.
> 
> What I found duplicated across the components (from reading all nine files):
> 
> A. **The field control's own look, verbatim in two files.** `TextInput.tsx` (lines 48–54) and `Select.tsx` (lines 48–54):
> ```
> 'w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink',
> 'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
> 'disabled:cursor-not-allowed disabled:opacity-60',
> invalid && 'border-danger',
> ```
> Only difference: TextInput adds `placeholder:text-ink-muted`. So the shared base is identical. That's the clearest "one home" candidate: a `fieldControlClasses(invalid)` (or a constant `FIELD_CONTROL` + invalid class) exported from `Field.tsx` (the wrapper both already import) — or from `src/lib/`. Where? `src/lib/` is "display helpers"; Field.tsx is the field wrapper both controls use, and both already import it. A class string for the control is part of the field treatment. I'd put it in `Field.tsx` as an exported `fieldControlClass(invalid)` beside `FieldTone`. Hmm, but then TextInput/Select import a function from Field — natural since they already import Field and FieldTone.
> 
> Alternatively, remove the duplication by having `Field` itself not know about it, and add a third file... no. Keep it in Field.tsx.
> 
> Wait — is that ideal? Field is a wrapper that wraps the control. Making the wrapper also own the control's classes is slightly odd but it is the "field" as a whole. Options:
>  1. `Field.tsx` exports `fieldControlClasses(invalid: boolean): string` — the field family's shared control look.
>  2. A new `src/lib/fieldStyles.ts`. But `src/lib/` holds helpers that hold no rule and are not components; that's acceptable but adds a file for one string. The decision log's precedent: `src/lib/` for helpers "that hold no rule". Hmm, class strings are not a rule. Both fine.
> 
> Since both controls already import from `./Field`, option 1 keeps the field family in one file with no new file and no new import path. I'll propose option 1 but mention it.
> 
> B. **The focus ring, stated in three places (plus a fourth partial).** 
> - Button: `focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:outline-none`
> - TextInput / Select: `focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none`
> - Modal dialog: `focus:outline-none` (its container takes focus programmatically; not the keyboard focus ring).
> 
> specs/06 accessibility: "focus is always visible, using the primary accent". One home for that: a `focusRing` constant used by Button, TextInput, Select — the text controls don't take an offset because their border sits inside; the button takes the offset because it has no border. Two shapes: `FOCUS_RING` and `FOCUS_RING_OFFSET`? That could be one export with the option:
> 
> ```ts
> /** The foundation's one focus treatment: always visible, always the primary accent. */
> export const FOCUS_RING = 'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none';
> /** The same ring lifted clear of a surface that has no border of its own. */
> export const FOCUS_RING_OFFSET = `${FOCUS_RING} focus-visible:ring-offset-2 focus-visible:ring-offset-page`;
> ```
> 
> Where do these live? `src/lib/`? Files in components/ are components. Hmm, a non-component module in `src/components/` is a bit odd; but `Field.tsx` is a component. A class-string module arguably belongs in `src/lib/` next to `cn.ts` — "the lib folder holds helpers that hold no rule". A Tailwind class fragment is exactly that kind of helper. Hmm, but `categoryTreatments.ts` in lib holds class strings too — precedent exists! Yes: `src/lib/categoryTreatments.ts` holds "the accent, the soft tint, the two-stop gradient and the motif name, each as a complete utility class". So `src/lib/` already holds class-string maps. So a `src/lib/focusRing.ts` (or `styles.ts`) would follow precedent... but for two constants?
> 
> Alternatively put FOCUS_RING next to its component usage in Button.tsx? No — three consumers.
> 
> Hmm. Let me think about what's cleanest and most proportionate:
> 
> Option: `src/lib/focusRing.ts` exporting `FOCUS_RING` and `FOCUS_RING_OFFSET`, documented as the foundation's one focus treatment (specs/06 accessibility). Consumers: Button (offset), TextInput, Select (plain).
> 
> Option: Put them in `src/lib/cn.ts`? No — mixing concerns.
> 
> I think a single small module is right, named for what it holds. Maybe `src/lib/focus.ts`. Hmm.
> 
> C. **Status tint + text pairs stated twice** (Badge `bg-success-soft text-success` etc.; Notice `border-success/30 bg-success-soft text-success`). Is this duplication worth consolidating? The Badge has `neutral`, Notice has `info`, both `bg-field text-ink-soft` (notice adds `border-line`). The overlap is the four status tones (success, warning, danger, cancelled for badge; success, warning, danger for notice). Consolidating would mean one map of status → {text, tint, border}, and both components compose from it. This is real duplication of the same colour pairing, and specs/06's Status role group says: "confirmed/success, warning, danger, cancelled — always paired with words, never colour alone". One map for the status roles, read by badge and notice, would be "one home per treatment".
> 
> But careful: the refactor should not change appearance. If I unify badge/notice tone colours, the rendered classes stay identical (`bg-success-soft text-success` in both). So it's a pure move.
> 
> Is it proportionate? The map would be:
> ```ts
> // src/lib/statusTones.ts
> export type StatusTone = 'success' | 'warning' | 'danger' | 'cancelled';
> export const STATUS_TONES: Record<StatusTone, { tint: string; border: string }> = ...
> ```
> Hmm, then Badge neutral and Notice info are separate. Notice's classes are `border-line bg-field text-ink-soft` for info; badge neutral `bg-field text-ink-soft`. The tone text colour for status is `text-success` etc.
> 
> I'm a bit wary: inventing a shared "status tone" abstraction may be more than "cleanup" — it introduces a new shared vocabulary that must remain true for both components (they could diverge later: a notice might want a stronger border). Rule 3 says don't introduce unnecessary abstractions. Hmm.
> 
> Let me weigh what a reviewer would consider the genuine duplication. Reading the components again:
> 
> - Button VARIANTS map: one home. ✓
> - Badge TONES map: one home. ✓
> - Notice TONES map: one home. ✓
> - CATEGORY_TREATMENTS: one home. ✓
> - Field wrapper: one home (decision log). ✓
> 
> So the remaining genuine duplications:
> 1. The field control's base look (TextInput + Select) — literal, verbatim, 4 lines twice. **Definitely.**
> 2. The focus ring (Button + TextInput + Select) — the accessibility rule stated 3×. **Likely.**
> 3. Status colour pairs (Badge + Notice) — partial overlap of tint+text. **Maybe.**
> 4. Small composition fragments: `inline-flex items-center` (Button, Badge), `rounded-field` (Button, Badge, Notice, Modal? — Modal uses rounded-overlay), `text-small font-medium` (Field label, Badge). These are too small; hoisting them would create indirection. Avoid.
> 
> Now — hmm. Let me reconsider #3 more carefully, since "one home per treatment" might exactly mean this. The phrase "one home per treatment, no duplication across the components": "treatment" is the project's own word from `CategoryTreatment`. But the phrase says "no duplication across the components" generally.
> 
> Think about the `Specs/06` "Colour roles" table which lists Status as a role group: "confirmed/success, warning, danger, cancelled — always paired with words, never colour alone". Badge and Notice both paint those statuses. A single map stating each status's three classes (text, tint, border) with each component reading the parts it needs would mean:
> 
> ```ts
> export interface StatusTreatment {
>   /** The words' colour. */
>   text: string;
>   /** The soft tint the words sit on. */
>   tint: string;
>   /** The hairline around a surface that carries it (the notice's panel). */
>   border: string;
> }
> ```
> Badge composes `tint + text`; Notice composes `border + tint + text`.
> 
> Hmm, that's quite analogous to CategoryTreatment (accent/soft/gradient/motif — "all four parts stated although only two are read today"). And the precedent decision says exactly that: the map states all parts even though only some are read today. So a StatusTreatment map with text/tint/border fits the codebase's established pattern and would remove the duplication. Badge would then map its tone (`neutral`) — hmm, neutral isn't a status. Notice's `info` isn't either.
> 
> So a status map wouldn't cover badge's neutral or notice's info — those two would stay local one-liners. That's fine: `neutral`/`info` are the "no status" tones, each component states its own neutral. Hmm, but then Badge's TONES map remains a map with 5 entries, one of which (neutral) is local and four of which reference STATUS_TREATMENTS. Is that cleaner? It reduces duplication but adds a two-level lookup. Honestly, marginal.
> 
> Let me consider whether the "status" duplication is even a real problem: the two components state different full strings; there is no single string repeated. `bg-success-soft text-success` appears in Badge, and Notice has `border-success/30 bg-success-soft text-success` as a whole new string. A reader looking for "what colour is success" finds it in two places (plus index.css). Consolidation would make the token→class mapping single-homed, which is the point of "the palette can be adjusted in one place" — though that's already true at the token level in index.css. The classes are mechanically derivable from the tokens.
> 
> Risk of over-engineering: the workflow rules explicitly warn "Do not introduce unnecessary features, abstractions, dependencies, or architectural complexity beyond the assessment scope" (rule 3) and "Do not proactively refactor code solely to bring lines under an arbitrary character limit" (18). A status map is a judgement call.
> 
> Given this is an *unlabelled-in-`tasks.md`* REFACTOR task with the explicit wording "one home per treatment, no duplication across the components", I should propose a scope and ask the user to confirm which items to include. Rule 5: ask when a decision is needed. But also rule: "Ask for clarification when requirements are ambiguous or decisions are needed." The user explicitly said: identify the next task, review its spec, explain planned approach, don't modify until approval. So I should present the plan with the candidate items and my recommendation, and let them approve/tune.
> 
> Let me also consider #4-ish bigger duplication: `Notice`'s dismiss control uses `<Button variant="ghost" className="-my-1 shrink-0">Dismiss</Button>` and Modal's close uses `<Button variant="ghost">Close</Button>`. Both are a ghost button labelled with a fixed word — fine, no duplication issue.
> 
> Another candidate: the `useId` + `${id}-message` pattern duplicated in TextInput and Select:
> ```ts
> const generatedId = useId();
> const inputId = id ?? generatedId;
> const messageId = `${inputId}-message`;
> const invalid = tone === 'error';
> ```
> That's 4 lines duplicated verbatim in two files (names differ slightly: inputId/selectId). Plus the identical `<Field id label message messageId tone>` wiring. This is duplication of *logic*, not just class strings. Could be a small hook: `useFieldIds(id)` returning `{ controlId, messageId, invalid }`? Hmm, that would be a hook in `src/hooks/` per spec... but `src/hooks/` is "one hook per read and per write; the only place the cache is touched" — a DOM-id hook isn't a server-state hook, so putting it in src/hooks would conflict with the spec's statement. Could live in Field.tsx as `useFieldIds`. Hmm. Is this worth it? It's 4 lines × 2. A `fieldIds(id, hasMessage)` helper? I'd call this borderline; the field family already shares the wrapper. Honestly, the id/message derivation is the same "one home" argument as the class string — it is the field family's wiring.
> 
> Hmm. Let me think about which items to recommend as the core, and list optional extras:
> 
> Core (clear duplication, low risk, no new abstraction beyond a shared string/helper):
> 1. The field control's shared look — one home for the class string used by TextInput and Select (plus its invalid border).
> 2. The focus ring — one home for the foundation's one focus treatment, read by Button, TextInput and Select.
> 
> Recommended but judgement (ask):
> 3. The field family's id/message wiring — `useId` + `${id}-message` + `invalid` derived twice.
> 4. Status colour pairs shared by Badge and Notice (success/warning/danger/cancelled).
> 
> Hmm, wait. Let me reconsider item 2's shape. If TextInput/Select take their base from a shared field-control string that already includes the focus ring, then the focus ring's home is inside the field control string for those two — and Button needs it separately. So `FOCUS_RING` (plain) + `FOCUS_RING_OFFSET`. Then field control = `... ${FOCUS_RING} ...`. Button = `... ${FOCUS_RING_OFFSET} ...`.
> 
> Where do these live? If the field control string lives in Field.tsx and FOCUS_RING lives in a new lib module, then Field.tsx imports from lib. Fine.
> 
> Alternatively, ONE module in `src/lib/` holding both the field control string and the focus ring? That mixes "the field family's look" with "the foundation's focus treatment" — but both are "class fragments the components compose", which is precisely what `src/lib/` is for in this project (precedent: categoryTreatments.ts holds class strings). Hmm, hmm.
> 
> Let me settle on a proposal and present options to the user:
> 
> **Proposal A (recommended):**
> - New `frontend/src/lib/focusRing.ts` exporting `FOCUS_RING` and `FOCUS_RING_OFFSET` — the foundation's single focus treatment (`specs/06` "Accessibility": focus always visible, using the primary accent), read by Button, TextInput and Select.
> - `Field.tsx` gains an exported `FIELD_CONTROL`/`fieldControlClasses(invalid)` — hmm, must decide the shape. Actually rather than exporting two things from Field.tsx (a component module), maybe better: give the class string a home beside the wrapper, e.g. export `fieldControl(invalid: boolean)`.
> 
> Hmm, hold on. Let me reconsider: maybe the *better* structural fix for the field family is that `Field` renders the control styles via a `className` it hands down... but Field is a wrapper that renders children; it can't style the child without cloning. A context/`useFieldClasses` hook? Over-engineering. Simpler: TextInput and Select each apply the same exported string.
> 
> So in Field.tsx:
> ```ts
> /**
>  * The look every control inside a `Field` wears...
>  */
> export function fieldControlClasses(invalid: boolean): string {
>   return cn(FIELD_CONTROL_BASE, invalid && 'border-danger');
> }
> ```
> Hmm, or just two constants: `FIELD_CONTROL` and `FIELD_CONTROL_INVALID`? A function is friendlier. But `TextInput` adds `placeholder:text-ink-muted` — that's a text-input-only concern; it stays in TextInput.
> 
> Alternatively, since the invalid border is also shared, the function handles it.
> 
> Where should the field control string live — Field.tsx or a lib module? Argument for Field.tsx: it's the field family's own file; both controls already import Field and FieldTone from it; no new file. Argument for lib: `src/lib/` is where class strings live (categoryTreatments). Hmm, categoryTreatments lives in lib because it's a *map* keyed by a contract type... and the decision log says lib is "the spec's home for helpers that hold no rule".
> 
> Practical view: Field.tsx already exists and is imported by both controls. Adding one exported constant/function there = smallest, clearest change. I'll recommend that, and mention the lib alternative.
> 
> Hmm, wait. Actually, maybe there's a cleaner framing that also handles the id wiring and the Field props: the two controls' `<Field id label message messageId tone>` block plus the id derivation is identical. A hook `useFieldIds(id, hasMessage)` in Field.tsx returning `{ controlId, messageId, invalid }` would let both controls read three lines instead of eight. Combining items 1 and 3 in Field.tsx: the field module becomes the one home for the field family's look and wiring. That is coherent and proportionate (no new files, no new folders).
> 
> But is it *necessary*? The refactor's charter is "no duplication across the components". Both are genuine duplication in the same family. I'll propose both, marking the id-wiring part as optional if they prefer minimal.
> 
> Now, do I need to also consider: `Modal`'s `focus:outline-none` on the container — the dialog takes focus programmatically, so a visible ring would be ugly; that's a different concern (not the keyboard focus ring). Leave, but mention.
> 
> Also `App.tsx` uses `bg-slate-950 text-slate-100` from Tailwind's default palette — the design tokens exist but the shell predates them. Should the refactor replace them? The decision log entry "The design tokens state a role..." says: "Tailwind's own palette stays available for now... Clearing Tailwind's palette (`--color-*: initial`) would enforce the roles, but `App.tsx` still names `slate-*` until the layout task replaces it, so that decision belongs where it can be seen and judged."
> 
> Hmm! This is interesting: the REFACTOR task could include (a) updating App.tsx to use foundation roles and (b) clearing Tailwind's palette with `--color-*: initial` to enforce that components name roles only. Is that "design foundation cleanup"? It is arguably exactly the cleanup the decision log deferred: "that decision belongs where it can be seen and judged". But the layout task (later RED/GREEN) replaces App.tsx entirely. Hmm, and App.tsx's test asserts the heading is visible — clearing the palette doesn't affect that; but replacing `bg-slate-950 text-slate-100` with `bg-ink text-on-ink` keeps the dark shell.
> 
> Risk: clearing the palette (`--color-*: initial`) removes Tailwind's default colours entirely — any later screen naming e.g. `bg-white` or `text-red-600` would silently emit nothing (the class wouldn't generate), which is enforcement but could confuse a future task. Also, `ring-offset-page` etc. are ours. Does anything else use default palette? Modal uses `bg-ink/60`. So only App.tsx uses slate.
> 
> Is that in scope? It's a design-foundation enforcement decision, and it does "clean up" duplication-of-truth (Tailwind's palette beside our roles). But it's a decision that changes the constraint surface for every later task — that's an architectural-ish choice worth asking about. Rule 9: decisions log; and rule 4: "If an unlabelled task plainly does carry behaviour a test could pin, say so and ask". Here it's about scope.
> 
> Hmm, I should be careful not to expand scope. The tasks.md line says "design foundation cleanup (one home per treatment, no duplication across the components)" — "across the components". App.tsx isn't a component of the foundation. Clearing the palette isn't "duplication across the components". I'll mention it as an explicit non-goal / deferred decision (the layout task's, per the decision log), and note that App.tsx keeps its slate classes until then.
> 
> Hmm, but hold on — if I introduce FOCUS_RING etc., App.tsx untouched. Fine.
> 
> Now, let me also double check: is there duplication between the `--radius-*`/`--shadow-*` tokens and components? Card uses `rounded-card ... shadow-card`; Modal `rounded-overlay ... shadow-overlay`; Button/Field/Badge/Notice `rounded-field`. Token usage, one home each in CSS. Fine.
> 
> Another possible duplication: `Notice` info tone `border-line bg-field text-ink-soft` vs Badge neutral `bg-field text-ink-soft` — that's item 4.
> 
> Let me also check: does the `soft` field of CategoryTreatment get read anywhere yet? No (documented as intentional). "one home per treatment" is satisfied.
> 
> Let me now also check the eslint config for rules that might matter (e.g., no default exports, import order) since I'd add a file. Let me read frontend/eslint.config.js and prettier config to follow conventions. Also `.prettierrc`. And check the tsconfig for strictness/verbatimModuleSyntax (import type usage). Let me read those before proposing (so my plan is accurate) — read-only.
> 
> Also check whether there's a `frontend/src/lib/` test convention (none exist).
> 
> I'll read eslint config + prettier config files.
> 
> Then write the plan. No edits yet.
> 
> Let me batch reads: frontend/eslint.config.js, frontend/.prettierrc (name?), frontend/tsconfig.json, frontend/vite.config.ts, frontend/tsconfig.app.json maybe. I don't know exact filenames. Let me use search_code or get_architecture file_tree for frontend root. Use MCP get_architecture aspects file_tree path frontend.
> 
> Let me just try reading likely paths and use a file tree.

I have the full picture of the design foundation. Let me check the tooling conventions I'd have to follow if I add a module (lint/format/TS config).

**▶ codebase-memory-mcp__get_architecture** `{"aspects": ["file_tree"], "path": "frontend", "project": "Users-iamop-Projects-global-book-my-event"}`

### Tool · 2026-12-12 20:44:59

*result · 1,445 chars*

```text
{"content":[{"type":"text","text":"project: Users-iamop-Projects-global-book-my-event\npath: frontend\nroot_total_nodes: 2038\nroot_total_edges: 3685\nscoped_total_nodes: 157\nscoped_total_edges: 244\ntotal_nodes: 157\ntotal_edges: 244\nfile_tree_refs: 2  (cols: id prefix)\n  0 frontend/src/components/\n  1 frontend/src/\nfile_tree_ref_rule: @N+suffix=prefix+suffix\nfile_tree: 38  (cols: path type children)\n  frontend dir 7\n  frontend/.env.example file 0\n  frontend/eslint.config.js file 0\n  frontend/index.html file 0\n  frontend/src dir 9\n  @1+App.test.tsx file 0\n  @1+App.tsx file 0\n  @1+components dir 16\n  @0+Badge.test.tsx file 0\n  @0+Badge.tsx file 0\n  @0+Button.test.tsx file 0\n  @0+Button.tsx file 0\n  @0+Card.tsx file 0\n  @0+CategoryMotif.test.tsx file 0\n  @0+CategoryMotif.tsx file 0\n  @0+Field.tsx file 0\n  @0+Modal.test.tsx file 0\n  @0+Modal.tsx file 0\n  @0+Notice.test.tsx file 0\n  @0+Notice.tsx file 0\n  @0+Select.test.tsx file 0\n  @0+Select.tsx file 0\n  @0+TextInput.test.tsx file 0\n  @0+TextInput.tsx file 0\n  @1+index.css file 0\n  @1+lib dir 2\n  @1+lib/categoryTreatments.ts file 0\n  @1+lib/cn.ts file 0\n  @1+main.tsx file 0\n  @1+test dir 2\n  @1+test/mocks dir 0\n  @1+test/setup.ts file 0\n  @1+types dir 1\n  @1+types/event.ts file 0\n  @1+vite-env.d.ts file 0\n  frontend/tsconfig.app.json file 0\n  frontend/tsconfig.node.json file 0\n  frontend/vite.config.ts file 0\n"}],"isError":false}
```

### Assistant · 2026-12-12 20:45:00 · deepseek/deepseek-v4.1-flash

> **thinking:** No Prettier config file in frontend? Maybe at root (.prettierrc). Let me read frontend/eslint.config.js and root .prettierrc (if exists) — try reading root prettier config. Let me read frontend/eslint.config.js and check root files via search? I'll read eslint.config.js and try `/Users/iamop/Projects/global/book-my-event/.prettierrc` — if missing, error message tells me.
> 
> Also frontend/tsconfig.app.json.

**▶ read_files** `{"files": [{"path": "/Users/iamop/Projects/global/book-my-event/frontend/eslint.config.js"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/tsconfig.app.json"}, {"path": "/Users/iamop/Projects/global/book-my-event/.prettierrc"}]}`

### Tool · 2026-12-12 20:45:01

*result · 2 chars*

```text

```

### Assistant · 2026-12-12 20:45:20 · deepseek/deepseek-v4.1-flash

> **thinking:** I have everything I need. Now let me formulate the plan and present it. No edits (plan mode).
> 
> Let me be precise about the duplication inventory, with file/line evidence:
> 
> **Duplication A — the field control's look (verbatim, 2 files)**
> - `TextInput.tsx` lines 48–54 and `Select.tsx` lines 48–54: identical base (`w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink`, `focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none`, `disabled:cursor-not-allowed disabled:opacity-60`, `invalid && 'border-danger'`). TextInput alone adds `placeholder:text-ink-muted`.
> 
> **Duplication B — the field family's wiring (verbatim, 2 files)**
> - `TextInput.tsx` 31–34 / `Select.tsx` 31–34: `useId()` → `id ?? generatedId` → `${id}-message` → `tone === 'error'`, plus the identical `<Field id label message messageId tone>` props block. Only names differ.
> 
> **Duplication C — the focus treatment (3 files)**
> - Button 45–46, TextInput 51, Select 50: `focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none`; Button adds `focus-visible:ring-offset-2 focus-visible:ring-offset-page`. specs/06 Accessibility: "focus is always visible, using the primary accent".
> 
> **Duplication D — a status's colours (2 files)**
> - Badge TONES 9–13 and Notice TONES 13–16: the four statuses spell `bg-<status>-soft text-<status>` twice (`success`, `warning`, `danger`, `cancelled` in the badge; `success`, `warning`, `danger` in the notice); the notice prefixes `border-<status>/30`. `neutral` (badge) and `info` (notice) share `bg-field text-ink-soft`.
> 
> **Non-duplication, deliberately left:**
> - each map home (button variants, badge tones, notice tones, category treatments)
> - Modal's `focus:outline-none` — the dialog takes focus programmatically; not the keyboard ring
> - App.tsx's slate classes — the layout task replaces it; clearing Tailwind's palette is the deferred decision the design-tokens entry records
> - small fragments (`inline-flex items-center`, `rounded-field`) — hoisting those would be indirection, not cleanup
> 
> **Proposed changes:**
> 
> 1. `src/lib/focusRing.ts` (new): `FOCUS_RING` and `FOCUS_RING_OFFSET` (the latter composing the former), documented as the foundation's one focus treatment per specs/06 Accessibility. Read by Button (offset), TextInput and Select (plain).
>    - Alternative home: `src/lib/cn.ts`? No. Keep its own module, named for what it holds. Hmm, what about naming: `src/lib/focusRing.ts`. Good.
> 
> 2. `Field.tsx`: becomes the field family's one home, exporting
>    - `fieldControlClasses(invalid: boolean): string` (base control look + invalid border), and
>    - `useFieldIds(id, hasMessage)` — hmm, naming. Maybe `useFieldWiring(id, message)` returning `{ controlId, messageId, invalid }`? That mixes naming. Options: `useFieldIds(id): { controlId, messageId }` and `invalid` separate. Hmm.
> 
>    Actually, let me reconsider whether to include B at all. Cost/benefit: it removes 4 duplicated lines and the risk that the two controls drift in how they name their message element. But it adds a hook whose name must be clear, in a component file. `fieldControlClasses` is class-only; the id part is behaviour.
> 
>    Hmm. Is there a neater unification: one helper that returns everything a control needs:
>    ```ts
>    /** What a control inside a `Field` needs: whose label points at it, whose message describes it, and whether it is a refusal. */
>    export function useFieldControl(id: string | undefined, message: string | undefined, tone: FieldTone) {
>      const generatedId = useId();
>      const controlId = id ?? generatedId;
>      return {
>        controlId,
>        messageId: message ? `${controlId}-message` : undefined,
>        invalid: tone === 'error',
>      };
>    }
>    ```
>    and then each control renders `<Field id={controlId} label={label} message={message} messageId={messageId} tone={tone}>` and `<input id={controlId} aria-invalid={invalid || undefined} aria-describedby={messageId} className={cn(fieldControlClasses(invalid), …)} />`.
> 
>    That's genuinely less duplication: 2 files × (4 derivation lines + 5 Field prop lines) → one hook + one string helper.
> 
>    Hmm, but is a hook in Field.tsx OK with the repo conventions? `src/components/` holds components; a file may hold a helper alongside. TextInput/Select already import `Field` and `FieldTone` from it. Adding `useFieldControl` there is coherent ("the field family lives in one file"). And react-hooks lint rules are fine.
> 
>    Alternatively keep the hook in the component file: `Field.tsx` exports `Field`, `FieldTone`, `useFieldControl`, `fieldControlClasses`. That's a reasonable small module.
> 
>    Hmm, one concern: rule 18/3 — don't over-abstract. I think A + B + C is defensible: each removes a verbatim duplication across sibling components, which is exactly the task's charter.
> 
> 3. Status tones (D): propose as an option, not a default. My recommendation: leave the four status strings in each component's own tone map, OR consolidate into `src/lib/statusTreatments.ts`? Hmm. Let me think about which I'd recommend if the user just says "you decide".
> 
>    The charter is "one home per treatment". A "treatment" in this codebase = a named set of class strings keyed by a contract type, one map. Status has a contract-ish set (four statuses), used by two components. Precedent (CategoryTreatment) states all parts a consumer might need. Consolidating gives: `src/lib/statusTreatments.ts` with `StatusTreatment { text, tint, border }`, and Badge/Notice read it; Badge's neutral and Notice's info stay local.
> 
>    Downside: two-level composition; the strings in a notice would be `border + tint + text` — readable enough.
> 
>    Hmm, honestly I lean toward recommending D as in-scope too, since "no duplication across the components" is explicit and the four status tints are the same four pairs written twice. But there's a counter-argument: they're not *identical* strings — the notice adds a border. The duplication is "the same tone on the same tint", stated as part of two different strings. A reader changing "success looks like X" would need both.
> 
>    Risk assessment: consolidating changes rendered class order/strings? If Badge composes `bg-success-soft text-success` from `tint + text` → `'bg-success-soft' + ' ' + 'text-success'` — identical output. Notice composes `border-success/30 bg-success-soft text-success` from `border + tint + text` — identical. So no visual change.
> 
>    But: does it make the code better? I'd say mildly. And it introduces a new shared module named `statusTreatments.ts` that must keep both consumers' needs true (a notice might later want `border-danger-soft` instead of `border-danger/30` — it would then have to override).
> 
>    Given rule 3 (no unnecessary abstraction) vs the task charter (no duplication), the honest call: I recommend including it **only if** the user agrees it's a "treatment" like the category's; otherwise leave the two tone maps as they are, since each is already one home for its component's tones. I'll ask.
> 
>    Hmm, but the user asked me to present a plan and await approval; the plan can contain a question with options. Rule 5 allows asking for decisions. But I shouldn't ask too many questions at once (the ask_question tool allows one question with options). I'll present the plan with a clear recommendation, and use ask_question for the one genuine decision (scope of D? or whether to include B?). Hmm.
> 
>    Actually — maybe better to present a plan with a recommended scope and one question: "Which scope for the cleanup?" with options: (1) A+C only (class strings), (2) A+B+C (recommended), (3) A+B+C+D, (4) something else.
> 
>    That's a good single question. But is asking a question the right move, vs just proposing and letting them reply? Rule: "Present the suggested branch name before implementation and wait for the user to create and switch to the branch" — phase 16. Since Phase 6 is underway (RED/GREEN already committed), the branch already exists (feature/frontend-foundation presumably). I shouldn't suggest a new branch mid-phase; the phase's branch is already in use. Maybe mention: "this stays on the same Phase 6 branch".
> 
>    Hmm, should I use ask_question? The user said "explain the planned approach. Do not modify any files or begin implementation until I approve the plan." A concise plan + explicit scope options is approvable. Using ask_question with options is a clean way to get the scope decision. But the user might just reply in prose. I think using ask_question is reasonable and matches "If a genuine ... decision remains uncertain, identify it and ask the user when appropriate."
> 
> Hmm, careful though: the ask_question tool says "The run continues after the user answers: keep working on the task using their answer." In plan mode, after they answer, I'd... hmm, if they pick a scope, would I then implement? No — plan mode means no edits. The user's message is in mode="act"? The wrapper was given; the user message mode attribute — I don't see it in the prompt text, but the instructions say user messages arrive wrapped in <user_input mode="...">. The visible message doesn't show a mode. The task says "Do not modify any files or begin implementation until I approve the plan." So regardless of mode, I must not edit. So asking a question is fine but the run continues — I should then stop and wait for approval anyway. Hmm, if the user answers the question, the run continues and I might be expected to act... but their explicit instruction was "do not begin implementation until I approve the plan". Their answer to the scope question is not approval to implement, necessarily. Hmm, that could be ambiguous/risky: after the answer, the tool says keep working. I'd then re-present the final plan and wait for approval. That's safe.
> 
> Alternatively, avoid ask_question and just present the plan with the recommendation and the alternatives, ending with "tell me whether to include D / approve and I'll start". The response ends without tool calls → treated as completed with final answer. That's clean and respects "wait for approval".
> 
> Hmm. The guidance: "Response without tool calls will considered as completed with final answer." That is exactly what we want: present the plan and stop.
> 
> But the system prompt also says "Always includes tool calls in your response until the task is completed" — the task here is planning, and it completes with the plan + waiting for approval. I think ending with a clear plan and the decision points is right. However, using ask_question gives the user a nice UI to pick the scope. I'll use ask_question — it's a single, genuine decision and the tool is designed for exactly this. Then, after their answer, I'll restate the confirmed plan and wait for explicit go-ahead (no edits).
> 
> Hmm, one risk: after they answer, "the run continues" — I must continue working on the task using their answer. If they answer option 2, I would... restate the plan and ask for approval to implement? That's a bit of a stall. Or would I be expected to implement? Their instruction said not to modify files until they approve the plan; choosing a scope option is arguably approving the plan... but not exactly.
> 
> I think the cleanest, most respectful path: present the plan thoroughly in text, ask the one question via ask_question (which yields a selectable choice), and make clear in my message that choosing a scope is not the same as green-lighting implementation — I'll wait for their go-ahead. Hmm, but that's slightly awkward UI.
> 
> Alternative: skip ask_question; in the final message list "Scope options" and "my recommendation", inviting approval. I'll do this, since the user explicitly framed this turn as plan-approval. Presenting multiple choice in text is fine and avoids the ambiguity of the tool continuing the run.
> 
> Hmm, but the harness might interpret "no tool calls" as done, ending the turn — which is exactly what we want ("wait for approval"). Yes. Go with text, no more tool calls... 
> 
> Wait — one more thing to verify before planning: are there any existing tests that assert class names for the field/notice? I read all suites: none assert classes. Good, behaviour is preserved by construction (identical class output), and the suites stay green.
> 
> Also: does anything else import `FieldTone`? TextInput, Select. If I rename things, check. `FieldTone` stays.
> 
> Let me also confirm no other file in the repo (e.g., a page) imports these components — only App.tsx exists; nothing else. From the file tree, no pages/hooks exist yet. Good.
> 
> One more consideration for the plan: verification commands. Rule 8: ask permission before running verification. For this unlabelled (non-TDD) task, the proof is: `npm --prefix frontend run test` (suites still green — the refactor changes no behaviour), `npm --prefix frontend run typecheck` (`tsc -b`), `npm --prefix frontend run lint`, and `npm --prefix frontend run build` (production build proves the Tailwind classes still compile; the suites never assert class names). Plus a manual look in the browser is optional ("manual check in the browser" is listed as valid proof for unlabelled tasks) — but the design foundation has no screens yet, so the build + suites are the proof.
> 
> Also the commit: a single `refactor:` commit for this task (no test: stage — it's the Refactor of the phase's foundation task... hmm wait. Careful!
> 
> Rule 4/12: "The `RED/GREEN` label in tasks.md marks a TDD task... A task without the label is built in one commit". Here tasks.md has THREE lines for Phase 6 foundation: "RED: design foundation suites ... (test: committed)", "GREEN: the design foundation ...", "REFACTOR: design foundation cleanup (one home per treatment, no duplication across the components)".
> 
> So the RED line is `[x]` and says "(test: committed)", the GREEN line is `[x]` — hmm, is the GREEN `[x]` meaning the Green commit was made? The tasks.md says `[x] GREEN: the design foundation — ...`. And the REFACTOR line is `[ ]`. So the Red and Green stages are committed and the Refactor stage remains. This chat = the Refactor stage: one `refactor:` commit, no behaviour change, tests stay green.
> 
> Then documentation: per rule 17, "Separate implementation and documentation commits" — after the user commits the refactor, a separate `docs:` commit updating tasks.md (mark the REFACTOR line `[x]`), decision-log.md (record the decisions: the focus ring's one home, the field family's one home, and whatever we decide about status tones) and ai-usage-log.md.
> 
> Hmm — is there an `ai-usage-log.md`? Rule 11 says maintain it. Let me check it exists. Rule 1 doesn't require reading it, but rule 11 requires updating it after each feature chat. Let me check its existence — a quick read attempt. I'd better verify so my plan mentions the right files. Let me read it (and check prompts/README? not needed).
> 
> Let me do one read: /Users/iamop/Projects/global/book-my-event/ai-usage-log.md. If it exists, read it to match style and see if the last entry covers the foundation RED/GREEN (to know where to append).
> 
> I'll do that, then write the plan.

One more file to confirm the documentation target for the stage after the refactor.

**▶ read_files** `{"files": [{"path": "/Users/iamop/Projects/global/book-my-event/ai-usage-log.md", "start_line": 1, "end_line": 60}]}`

### Tool · 2026-12-12 20:45:20

*result · 0 chars*

```text

```

### Assistant · 2026-12-12 20:45:36 · deepseek/deepseek-v4.1-flash

> **thinking:** Good. Now I have everything. Let me write the plan.
> 
> Note: the last entry of ai-usage-log will presumably cover Phase 6 foundation RED/GREEN — I don't need to read further, but my docs commit would append the Refactor entry.
> 
> Now compose the plan message:
> 
> 1. Context loaded (project-context.md, tasks.md, decision-log.md, specs/06, ai-usage-log header).
> 2. Next task: Phase 6 `REFACTOR: design foundation cleanup (one home per treatment, no duplication across the components)` — the only `[ ]` in Phase 6 before the API client. Red and Green are committed ([x], and the Red line says "(test: committed)").
> 3. What the refactor must preserve: behaviour; all seven suites assert behaviour, never class names (Button.test docblock says explicitly "no case asserts a class name"), so the mission is to move class strings and wiring, not to change them. Identical rendered class output.
> 4. Duplication inventory (with evidence):
>    - A: the field control's look verbatim in TextInput.tsx 48–54 / Select.tsx 48–54
>    - B: the field wiring verbatim: useId/id/messageId/invalid + the Field prop block (31–43 / 31–43)
>    - C: the focus treatment in Button 45–46 (with offset), TextInput 51, Select 50
>    - D: status tone strings in Badge 8–14 and Notice 12–17 (tint + text repeated; notice adds a border)
>    - Deliberately not duplication (leave as is): the four maps already one-home each; Modal's `focus:outline-none` (programmatic focus, not the keyboard ring); App.tsx's `slate-*` shell (the layout task replaces it; clearing Tailwind's palette is the deferred decision) ; tiny fragments (`inline-flex items-center`, `rounded-field`) where hoisting would be indirection.
> 5. Proposed changes:
>    - new `frontend/src/lib/focusRing.ts`: FOCUS_RING + FOCUS_RING_OFFSET, documented as specs/06 Accessibility's one focus treatment.
>    - `Field.tsx` becomes the field family's one home: exports `fieldControlClasses(invalid)` and `useFieldControl(id, message, tone)` → `{ controlId, messageId, invalid }`; TextInput and Select keep only what is their own (placeholder colour; options).
>    - D decision: (i) leave the two tone maps (each is already one home for its component), or (ii) add `src/lib/statusTreatments.ts` (text/tint/border per status, read by both). My recommendation: (i) leave as is / or (ii)? Need to decide my recommendation.
> 
> Let me decide: I'll recommend leaving D out of the default scope, with the reason that the two components state different strings (a notice's panel border is the notice's own) and that each tone map is already one home; consolidating would introduce a shared abstraction that must stay true for two different surfaces. AND note it's available if they want it.
> 
> Hmm, hmm. Let me think once more... "one home per treatment, no duplication across the components". If the reviewer (Incubyte) reads Badge.tsx and Notice.tsx, would they see duplication? `success: 'bg-success-soft text-success'` vs `success: { role: 'status', classes: 'border-success/30 bg-success-soft text-success' }`. The tint+text part is repeated. A tidy person would say the *tone* (tint + text colour) is one thing, stated twice, and should have one home. But each component's tone map ALSO legitimately differs (roles differ, borders differ).
> 
> I'd rather present it as an open scope decision with my lean, and let the user choose. My lean: include a small `statusTreatments` map? Hmm. Let me weigh the "don't over-engineer" rule more heavily — rule 3 is explicit and this assessment values proportionality. Also rule 4 (unlabelled tasks: prove with what applies). I'll recommend A+B+C as the default, and offer D explicitly as an option the user can add. That's honest and proportionate.
> 
> 6. Files touched: `frontend/src/lib/focusRing.ts` (new), `frontend/src/components/Field.tsx`, `TextInput.tsx`, `Select.tsx`, `Button.tsx`. No test changes (no case asserts a class name; behaviour unchanged). No API/backend changes. No new dependency (FOCUS_RING is plain strings; no tailwind-merge, consistent with `cn`'s documented no-reconcile stance).
> 7. Stage/commit: single `refactor:` commit at the end of this stage (this task carries its own Refactor line in tasks.md; no `test:`/`feat:` stages because the behaviour is already pinned and unchanged). Then, after they commit, a separate `docs:` commit (tasks.md `[x]`, decision-log entries, ai-usage-log entry). Branch: stays on the Phase 6 feature branch — no new branch.
> 8. Verification I'd ask permission to run (rule 8):
>    - `npm --prefix frontend run test` — the seven foundation suites must stay green: proves the refactor changed no behaviour.
>    - `npm --prefix frontend run typecheck` (`tsc -b`) — proves the new exports type-check under strict + verbatimModuleSyntax.
>    - `npm --prefix frontend run lint` — proves the new module and imports satisfy the flat config (type-aware rules, react-hooks).
>    - `npm --prefix frontend run build` — `tsc -b && vite build`: proves the composed class strings are still complete literals Tailwind finds and compiles (the reason the strings are whole classes).
>    - Optional manual check: there are no screens yet, so the build is the visual proof; the dashboard task is where a browser check becomes meaningful.
> 9. Ask: approve A+B+C (and say yes/no on D), then I implement.
> 
> Also mention: rule 14 check — the react skill was consulted (React 19 patterns: composition, effects, memoization) and holds nothing on Tailwind class composition, so the plan rests on the project's own conventions and specs.
> 
> Keep it reasonably concise but complete. Then end without tool calls (waiting for approval).
> 
> One detail: I should double check the exact line/name of the phase branch — I won't suggest a branch (mid-phase). Fine.
> 
> Also I should note the tasks.md bookkeeping: the REFACTOR line moves to `[~]` when work starts? Rule: "If a chat cannot finish its task, leave tasks.md marked `[~]`" — marking `[~]` at start is the convention for in-progress. But that would be an edit to tasks.md in a code commit... previous phases presumably marked `[x]` in the docs commit. I'll say: tasks.md gets its `[x]` in the separate docs commit, as the earlier stages did.
> 
> Let me write it.

I've loaded the mandatory context and the relevant spec. Here's the situation and my plan — **no files have been modified**.

## Mandatory context loaded

- `project-context.md` — Phase 6 (frontend foundation) is the current phase; `frontend/` groups by role, strict TDD per stage, one home per job.
- `tasks.md` — Phase 6's first three lines: spec agreed `[x]`, **RED `[x]`** (line says `(test: committed)`), **GREEN `[x]`**, and **REFACTOR `[ ]`**.
- `decision-log.md` — including the four Phase 6 entries (design tokens/`@theme`, `src/lib/` helpers, the field wrapper from the first Green, the notice's four tones, the modal's focus contract).
- `specs/06-frontend-app.md` — "Design foundation", "Shared components", "Accessibility" ("focus is always visible, using the primary accent"), "Testing".
- `frontend/eslint.config.js`, `tsconfig.app.json`, root `.prettierrc`, `frontend/package.json` — conventions any new module must satisfy.
- Consulted the installed **react** skill (React 19): it covers rendering/effects/performance, and holds nothing on composing Tailwind class strings, so the plan rests on this project's own specs and conventions.

## Next pending task

**Phase 6 — `REFACTOR: design foundation cleanup (one home per treatment, no duplication across the components)`.** It is the last `[ ]` of the design-foundation group before the API-client task, so this chat is the **Refactor stage** of that foundation: one `refactor:` commit, behaviour unchanged, tests stay green.

## What the refactor must not change

Every suite was read: they assert *behaviour* (`Button.test.tsx` even says "no case asserts a class name: appearance belongs to the theme, and the production build is what proves it compiled"). So this is a **move** of duplicated class strings and wiring, with identical rendered output — the suites must pass untouched.

## Duplication I found (evidence)

| # | What is duplicated | Where |
| --- | --- | --- |
| **A** | The field control's whole look, verbatim: `w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink`, the focus ring, `disabled:cursor-not-allowed disabled:opacity-60`, `invalid && 'border-danger'` | `TextInput.tsx` 48–54 and `Select.tsx` 48–54 (only `placeholder:text-ink-muted` is the input's own) |
| **B** | The field family's wiring, verbatim: `useId()` → `id ?? generatedId` → `${id}-message` → `tone === 'error'`, plus the identical five `<Field …>` props | `TextInput.tsx` 31–43 and `Select.tsx` 31–43 |
| **C** | The focus treatment, stated three times: `focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none` (Button adds `ring-offset-2 ring-offset-page`) | `Button.tsx` 45–46, `TextInput.tsx` 51, `Select.tsx` 50 |
| **D** | The four status tints stated twice: `bg-success-soft text-success`, … | `Badge.tsx` 8–14 and `Notice.tsx` 12–17 (the notice prefixes `border-<status>/30`) |

Deliberately **not** touched, and why:

- The four maps that already have one home each (button variants, badge tones, notice tones, `CATEGORY_TREATMENTS`).
- `Modal`'s `focus:outline-none` — the dialog receives focus programmatically; it is not the keyboard focus ring.
- `App.tsx`'s `slate-*` shell — the layout task replaces that file, and clearing Tailwind's palette is the decision the design-tokens log entry deliberately deferred.
- Fragments like `inline-flex items-center` or `rounded-field` — hoisting those would be indirection, not cleanup.

## Proposed changes (A + B + C, my recommendation)

1. **New `frontend/src/lib/focusRing.ts`** — `FOCUS_RING` and `FOCUS_RING_OFFSET` (the latter composing the former), documented as the foundation's *one* focus treatment per `specs/06` Accessibility, read by `Button`, `TextInput` and `Select`. It sits in `src/lib/` beside `categoryTreatments.ts`, which already holds whole utility classes — same precedent, no new folder, no new dependency (`cn` still only joins; no `tailwind-merge`).
2. **`Field.tsx` becomes the field family's one home**, exporting two things alongside `Field` and `FieldTone`:
   - `fieldControlClasses(invalid)` — the shared control look plus its refusal border;
   - `useFieldControl(id, message, tone)` → `{ controlId, messageId, invalid }` — the id/description/invalid derivation that is currently copied in both controls.
   
   `TextInput` keeps only what is its own (the placeholder colour, `type`, etc.), `Select` keeps only its options.

**D is a judgement call I'd like you to settle** — I lean to **leaving it out**: each tone map is already one home for its own component's two different surfaces (a badge's tint says the status; a notice's panel border is the notice's own), and unifying them would introduce a shared abstraction that must stay true for both. If you want them unified, I'd add `src/lib/statusTreatments.ts` holding `{ text, tint, border }` per status, read by both components — the rendered classes would be byte-identical.

## Stage, bookkeeping and verification

- **Files:** `frontend/src/lib/focusRing.ts` (new), `components/Field.tsx`, `TextInput.tsx`, `Select.tsx`, `Button.tsx`. No test file changes, nothing in `backend/` or `specs/`.
- **Commit boundary:** one `refactor:` commit for this stage; then, only after you confirm that commit, a **separate `docs:` commit** (`tasks.md` `[x]` on the REFACTOR line, the decision-log entries for the focus ring's one home and the field family's one home, and this chat's `ai-usage-log.md` entry). Same Phase 6 feature branch — no new branch and no Git commands from me.
- **Verification I'd ask your permission to run once the code is written** (rule 8):
  - `npm --prefix frontend run test` — the seven foundation suites stay green, proving behaviour is unchanged;
  - `npm --prefix frontend run typecheck` — `tsc -b` proves the new exports type-check under `strict` + `verbatimModuleSyntax`;
  - `npm --prefix frontend run lint` — the new module and imports satisfy the flat type-aware config;
  - `npm --prefix frontend run build` — `tsc -b && vite build` proves the composed class strings are still complete literals Tailwind finds and compiles (there are no screens yet, so the browser check only becomes meaningful in the dashboard task).

**May I proceed with A + B + C — and do you want D (the shared status map) included or left as it is?** I'll wait for your approval before touching any file.

### User · 2026-12-12 21:38:24

Approved: proceed with A, B and C.

Leave D out. Keep the Badge and Notice tone maps independent because they represent different visual treatments.

Preserve all existing behaviour and rendered output. Do not modify tests or expand the scope.

You may implement the refactor. I'll run the four verification commands myself afterward.

Go ahead

### Assistant · 2026-12-12 21:39:09 · deepseek/deepseek-v4.1-flash

> **thinking:** Implement A, B, C.
> 
> Plan of edits:
> 
> 1. New file `frontend/src/lib/focusRing.ts`:
> ```ts
> /**
>  * The foundation's one focus treatment (`specs/06`, "Accessibility"): focus is always visible, and it
>  * is always the primary accent.
>  * ...
>  */
> export const FOCUS_RING =
>   'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none';
> 
> /** The same ring lifted clear of a control that carries no border of its own, e.g. a button. */
> export const FOCUS_RING_OFFSET = `${FOCUS_RING} focus-visible:ring-offset-2 focus-visible:ring-offset-page`;
> ```
> 
> Prettier printWidth 100, trailing comma all, singleQuote, semi. The FOCUS_RING string is 88 chars + quotes... let me count: `'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none';` — the content is 71 chars, plus quotes=73, plus `export const FOCUS_RING = ` (26) → 99? Let me count precisely later; prettier would break it if >100. I'll format as:
> 
> ```ts
> export const FOCUS_RING = 'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none';
> ```
> Length: "export const FOCUS_RING = " = 26 chars; "'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none'" = let's count content: focus-visible:ring-2 (21) + space (1) =22; focus-visible:ring-primary (28) → 50 +1=51; focus-visible:outline-none (26) → 77; plus 2 quotes = 79; plus semicolon = 80. Total 26+80 = 106 > 100. Prettier would break it as:
> 
> ```ts
> export const FOCUS_RING =
>   'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none';
> ```
> That's what prettier does (assignment break). To be safe I'll write it in that broken form myself, matching prettier's expected output.
> 
> For FOCUS_RING_OFFSET: template literal composed. Content after `= ` on next line. The template literal is long: `${FOCUS_RING} focus-visible:ring-offset-2 focus-visible:ring-offset-page` — prettier doesn't break template literals, so it'd be a long line. `export const FOCUS_RING_OFFSET = \`${FOCUS_RING} focus-visible:ring-offset-2 focus-visible:ring-offset-page\`;` = 26 + ... let's count: "export const FOCUS_RING_OFFSET = " is 33 chars; content: `${FOCUS_RING}` = 13 + " focus-visible:ring-offset-2" = 27 → 40 + " focus-visible:ring-offset-page" = 31 → 71; plus 2 backticks = 73; plus ; = 74. 33+74 = 107 > 100. Prettier can't break a template literal, so it would produce an over-long line (prettier leaves long strings/templates as-is). It would break at the `=` though:
> 
> ```ts
> export const FOCUS_RING_OFFSET =
>   `${FOCUS_RING} focus-visible:ring-offset-2 focus-visible:ring-offset-page`;
> ```
> Hmm, would prettier break the assignment when the RHS is a template literal it cannot break? Prettier's behavior: for a long assignment, it tries to break after `=`. It generally does break after `=` when the line exceeds print width and the RHS is a simple expression? Actually for string literals prettier does NOT break after `=` when the RHS is a single literal... Let me recall: 
> 
> ```js
> const x = 'a very long string that exceeds the print width by far and so on and on and on and on';
> ```
> Prettier keeps this on one line (it cannot break a string). Hmm, right — prettier does not insert a line break after `=` for a lone string literal? Let me think about real behavior. I believe prettier DOES break after `=` for assignments whose RHS doesn't fit, even for strings? Example from prettier playground:
> 
> ```js
> const someLongVariableName =
>   'a very long string that goes over the print width limit in this line yes indeed it does';
> ```
> I'm fairly confident prettier formats long string assignments by breaking after `=`. Yes — I've seen that pattern in prettier output. e.g.:
> 
> ```js
> export const FOCUS_RING =
>   'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none';
> ```
> That's the standard prettier output (it breaks after `=` when the line is too long, and the string still overflows... no, here the string fits on the continuation line: 2 + 79 = 81 < 100. So it breaks.)
> 
> For FOCUS_RING_OFFSET, the continuation line is 2 + 74 = 76 < 100, so prettier breaks after `=`:
> ```ts
> export const FOCUS_RING_OFFSET = `${FOCUS_RING} focus-visible:ring-offset-2 focus-visible:ring-offset-page`;
> ```
> wait, if it can break after `=`, does it? The first line would be `export const FOCUS_RING_OFFSET =` (34) and second line 76. Yes, that fits; prettier prefers... hmm. For assignments, prettier's rule: if the whole thing doesn't fit, try breaking after `=`. I'm fairly confident that applies. But there's a subtlety: for string literals prettier used to keep them on the same line because breaking after `=` is only attempted for "expressions that can be broken"? I recall lint/diff debates about `const x =\n  'long string'`. Actually I'm now fairly sure prettier DOES break after `=`. Example from real codebases:
> 
> ```js
> const LONG_MESSAGE =
>   'This is a very long message that exceeds the print width of the prettier configuration';
> ```
> Yes, I've definitely seen this shape in prettier-formatted code.
> 
> However, since the user runs `npm run format`? They only run test/typecheck/lint/build. ESLint has eslint-config-prettier, so no formatting errors from ESLint. So formatting differences won't fail verification. Still, I should write prettier-compatible formatting to keep the tree clean. To sidestep the ambiguity entirely, I can avoid the template literal and write two independent constants:
> 
> ```ts
> export const FOCUS_RING = 'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none';
> 
> /** The same ring, lifted clear of a control that carries no border of its own. */
> export const FOCUS_RING_OFFSET =
>   `${FOCUS_RING} focus-visible:ring-offset-2 focus-visible:ring-offset-page`;
> ```
> Hmm, that's the same problem. Alternative: make the offset one a plain string too (duplicating the base inside it) — no, that reintroduces duplication which is the point of the task.
> 
> I'll use the template literal composition; it's honest ("the same ring plus an offset"). Prettier will do whatever it does; the difference is cosmetic and the user can run `npm run format` at the root if they wish. Actually — I could check prettier's behaviour... I can't run commands without permission (and the user will run the four commands). I could read the prettier version and reason. Let's not over-think; formatting is not part of verification here. I'll write it in the shape I believe prettier produces (break after `=`), and note that `npm run format` is available if they want to normalise.
> 
> Hmm, but actually there's a subtle risk: if prettier were run in CI with a `--check`, a mismatch fails. Let me check the root package.json / CI for a format check. The root has `format` script (Prettier). CI for frontend: install, typecheck, lint, tests, build (per decision log). No format check in CI. So safe. But let me verify the root `package.json` scripts quickly to be sure `format` exists and whether CI runs a format check. Not critical, but cheap: read root package.json and .github/workflows/ci.yml. Hmm, I have limited need. Let me instead craft the file so both lines are ≤100 chars including semicolons, avoiding any break ambiguity:
> 
> Line 1: `export const FOCUS_RING =\n  'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none';` — I need to decide whether prettier keeps `export const FOCUS_RING = '...'` on one line (106 chars → too long → it must break). For a lone string RHS prettier breaks after `=`. I'm now recalling more concretely: prettier's output for
> ```js
> const a = 'aaaaaaaa...' // >80
> ```
> Hmm. I have a memory of seeing:
> ```js
> export const LONG_STRING =
>   'some long string';
> ```
> Yes. And also a memory of prettier NOT breaking template literals/strings... Those aren't contradictory: breaking after `=` is what it does.
> 
> OK: both constants get the break-after-`=` form. Good.
> 
> Actually, to be safe and tidy, maybe define FOCUS_RING shorter? No, keep names.
> 
> 2. `Field.tsx` — add:
> 
> ```tsx
> import { useId } from 'react';
> import type { ReactNode } from 'react';
> 
> import { cn } from '../lib/cn';
> import { FOCUS_RING } from '../lib/focusRing';
> ```
> 
> Wait: does Field.tsx need the focus ring? The control classes include the focus ring, so yes — `fieldControlClasses` composes it.
> 
> New exports:
> 
> ```tsx
> /** How a field's message reads: a hint, or the refusal that marks the field invalid. */
> export type FieldTone = 'hint' | 'error';
> 
> /** The look every control inside a `Field` wears: ... */
> export function fieldControlClasses(invalid: boolean): string {
>   return cn(
>     'w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink',
>     FOCUS_RING,
>     'disabled:cursor-not-allowed disabled:opacity-60',
>     invalid && 'border-danger',
>   );
> }
> 
> /** The ids and state a control inside a `Field` is wired with. */
> export function useFieldControl(id: string | undefined, message: string | undefined, tone: FieldTone) {
>   const generatedId = useId();
>   const controlId = id ?? generatedId;
> 
>   return {
>     controlId,
>     messageId: message ? `${controlId}-message` : undefined,
>     invalid: tone === 'error',
>   };
> }
> ```
> 
> Line lengths: `export function useFieldControl(id: string | undefined, message: string | undefined, tone: FieldTone) {` is way >100; prettier would break params across lines:
> 
> ```ts
> export function useFieldControl(
>   id: string | undefined,
>   message: string | undefined,
>   tone: FieldTone,
> ): { controlId: string; messageId: string | undefined; invalid: boolean } {
> ```
> Returns would be inferred; explicitness? The repo style: services return typed things; components use inference. I'll let TS infer the return (no explicit annotation) — but is `messageId: string | undefined` inferred correctly? Yes.
> 
> Hmm, but is a hook in a file that also declares JSX fine with react-refresh lint rule (`react-refresh/only-export-components`)? The eslint config includes `reactRefresh.configs.vite`, which warns when a file exports both components and non-component values (`only-export-components`). Field.tsx currently exports `Field` (component) and `FieldTone` (a type — types are allowed? The rule allows type exports since they have no runtime value... Actually `react-refresh/only-export-components` by default has `allowExportNames` and checks runtime exports; type-only exports are fine because it can't know... hmm, actually the rule ignores type exports? Let me think.
> 
> The rule `react-refresh/only-export-components` complains: "Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components." It flags exported constants/functions that are not components, unless they're types. In its implementation, it ignores `TSTypeAliasDeclaration`, `TSInterfaceDeclaration` exports (has `allowExportNames`, and a list of allowed via `allowConstantExport` option). Vite's preset: `reactRefresh.configs.vite` = `{ plugins: ['react-refresh'], rules: { 'react-refresh/only-export-components': ['error', { allowConstantExport: true }] } }`.
> 
> `allowConstantExport: true` allows `export const foo = 1` (constant exports). So a constant export is allowed. But `export function fieldControlClasses(...)` (a function) is NOT allowed by allowConstantExport; and `export function useFieldControl(...)` — a hook named `useX` is treated as a component-ish? The rule allows functions whose name starts with uppercase (components) and custom hooks? I believe the rule treats `useSomething` exports as acceptable... Hmm, not sure. The rule's `pragma`/`checkJS`... Let me recall the rule's behaviour: it uses `isComponentName` (capitalized) and `isPascalCase`... For hooks, I recall the rule historically allowed hook exports? There's an option `allowExportNames`. The rule documentation: "This rule only checks that you export only components; it allows: components, custom hooks (named `use*`), types, and constants (with allowConstantExport)". Hmm.
> 
> Actually yes — I'm fairly confident modern versions of the rule consider custom hooks (identifiers beginning with `use` followed by an uppercase letter) as allowed. There's a helper `isReactHookName = /^use[A-Z0-9]/`. And exports of those are permitted (they're needed for fast refresh to work since hooks are stable). Let me verify by checking the installed plugin source — I can read the package in frontend/node_modules: `frontend/node_modules/eslint-plugin-react-refresh/...`. That's a file read, allowed (read-only). Let me grep the rule implementation for "use" patterns to be sure.
> 
> That's worth checking because a lint error would fail the user's verification. Let me read the plugin's rule file.
> 
> If hooks are not allowed, alternatives:
> - Put `fieldControlClasses` and `useFieldControl` in a separate non-component module, e.g. `src/lib/fieldControls.ts` or keep them in `Field.tsx` but... The rule flags a file that exports both components and non-components.
> - Or make them constants only: `export const FIELD_CONTROL = '...'` and `export const FIELD_CONTROL_INVALID = 'border-danger'`? A plain constant export is allowed with allowConstantExport: true. But the invalid variant as a string the caller must conditionally append (`invalid && FIELD_CONTROL_INVALID`) is a bit more awkward at the call site; still fine? Hmm, and the hook is a function → risky.
> 
> Safer design that avoids the lint rule entirely:
> - `src/lib/fieldControl.ts` (non-component module) exporting `FIELD_CONTROL` (a function `fieldControlClasses(invalid)` is fine there — the rule only applies to files that... hmm, the rule flags files exporting components + non-components; in a file with no components, exporting functions/constants is fine? The rule's error triggers when a file exports a component and also non-component exports. A file with only functions has no components, so no complaint. Yes, that's the rule.
> 
> Wait, careful: does the rule complain about a file that exports only non-components? No — it's about "only export components" when there are components. Hmm, actually the rule reports non-component exports in files where any component is exported? Let me recall the exact semantics: "This rule will warn you if a file exports something that is not a React component, or exports a component and something else." I believe it warns for any non-component export in a file that *also* defines/exports components... but actually the rule's message appears for files like:
> 
> ```jsx
> export const x = 1;  // no component at all
> ```
> Hmm, does it warn then? I believe the rule checks each export and reports those that are neither components nor allowed; if the file has no component export at all... I recall the rule having a check: if the file has no JSX/components, it doesn't report (otherwise it would report every hooks/utils file, which would be absurd). Indeed the rule's docs say: "Note that this rule only applies to files that export at least one component", hmm, not exactly sure. I recall the implementation tracks `components` and then reports non-component exports only when there's at least one component export. That's why `src/lib/cn.ts` (a function export) doesn't trip it.
> 
> Let me just check the installed rule source; that's definitive. And also decide the placement.
> 
> Placement decision (also reflects the "one home" reasoning): 
> 
> Option X: `src/components/Field.tsx` keeps `Field` (component) + `FieldTone` (type) + hook + class helper → risk of lint.
> Option Y: `src/lib/fieldControl.ts` exporting `fieldControlClasses(invalid)` and `useFieldControl(...)`, imported by TextInput and Select. But then the field family is split across `components/Field.tsx` (wrapper) and `lib/fieldControl.ts`. Hmm. And `src/hooks/` per spec is for server-state hooks, so lib is the right alternative if not in Field.tsx.
> 
> Hmm, what's cleanest conceptually? The wrapper `Field` and the control's look/wiring are the same family: "the field". I'd prefer Field.tsx to hold them, if lint permits. Note the `react-refresh/only-export-components` rule exists to keep fast refresh working: exporting a non-component from a component module breaks HMR for that module. So the rule's intent argues for separation — and a hook export in particular. Hmm: exporting a hook from a component module is actually a well-known fast-refresh gotcha? React Fast Refresh: a module that exports both components and hooks — the plugin's guidance says hooks may be exported... 
> 
> Let me look at the actual installed rule code to decide. Then finalize.
> 
> Let me read `frontend/node_modules/eslint-plugin-react-refresh` rule file. I'll search for its dist files.
> 
> 3. `TextInput.tsx`:
> ```tsx
> import { cn } from '../lib/cn';
> import { Field, fieldControlClasses, useFieldControl } from './Field';
> import type { FieldTone } from './Field';
> 
> interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
>   label: string;
>   /** What the field has to say — a hint, or the API's refusal. */
>   message?: string;
>   tone?: FieldTone;
> }
> 
> export function TextInput({ label, message, tone = 'hint', className, id, ...input }: TextInputProps) {
>   const { controlId, messageId, invalid } = useFieldControl(id, message, tone);
> 
>   return (
>     <Field
>       id={controlId}
>       label={label}
>       message={message}
>       messageId={messageId}
>       tone={tone}
>     >
>       <input
>         id={controlId}
>         aria-invalid={invalid || undefined}
>         aria-describedby={messageId}
>         className={cn(fieldControlClasses(invalid), 'placeholder:text-ink-muted', className)}
>         {...input}
>       />
>     </Field>
>   );
> }
> ```
> Note: current code passes `aria-describedby={message ? messageId : undefined}` where messageId was always the string; with the hook returning `messageId: undefined` when there's no message, `aria-describedby={messageId}` yields undefined — equivalent rendered output (attribute absent). Good — identical output.
> 
> Hmm: `verbatimModuleSyntax: true` → `import type` for type-only imports (already the pattern). Field is a value; `fieldControlClasses` and `useFieldControl` are values. Fine.
> 
> Import style in this repo: components import from `../lib/cn` (no extension) and `./Field`. Also note import ordering: repo uses `import type {...} from 'react'` first then blank line, then local. E.g. TextInput.tsx:
> ```
> import { useId } from 'react';
> import type { InputHTMLAttributes } from 'react';
> 
> import { cn } from '../lib/cn';
> import { Field } from './Field';
> import type { FieldTone } from './Field';
> ```
> So combined value import then type import from the same module, as separate lines. After refactor, TextInput no longer needs `useId` from react. Good.
> 
> Modal.tsx imports `import { useEffect, useId, useRef } from 'react';`.
> 
> 4. `Select.tsx` similarly (keeps no placeholder class).
> 
> 5. `Button.tsx`: replace the two focus lines with `FOCUS_RING_OFFSET`:
> ```tsx
> import { FOCUS_RING_OFFSET } from '../lib/focusRing';
> 
> className={cn(
>   'inline-flex items-center justify-center gap-2 rounded-field',
>   'px-4 py-2 text-body font-medium transition-colors',
>   FOCUS_RING_OFFSET,
>   'disabled:cursor-not-allowed disabled:opacity-60',
>   VARIANTS[variant],
>   className,
> )}
> ```
> Rendered class order changes! Currently Button renders: `... transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:outline-none disabled:... VARIANTS ...`. With FOCUS_RING_OFFSET = `focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none focus-visible:ring-offset-2 focus-visible:ring-offset-page`, the order of the focus classes changes (outline-none before ring-offset). CSS-wise irrelevant (different properties), and no test asserts classes. "Preserve rendered output" — the class attribute string order differs slightly. Does the user's instruction "Preserve all existing behaviour and rendered output" forbid a class-order change? The intent is: same appearance/behaviour. Class order in the attribute has no effect on CSS (specificity of utility classes is equal; conflicting utilities are resolved by CSS source order, not attribute order). Here all four are different properties, so no conflict.
> 
> But to be maximally faithful I could define FOCUS_RING_OFFSET so the order is preserved: i.e. base = `focus-visible:ring-2 focus-visible:ring-primary` then Button's extra `focus-visible:ring-offset-2 focus-visible:ring-offset-page` then `focus-visible:outline-none`... that doesn't decompose cleanly.
> 
> Alternative decomposition preserving Button's exact order:
> `FOCUS_RING = 'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none'` and Button uses `${FOCUS_RING_OFFSET}` where OFFSET = `focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:outline-none`. Then FOCUS_RING wouldn't be a substring of OFFSET... but I can build OFFSET as: 
> 
> ```ts
> export const FOCUS_RING = 'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none';
> /** The same ring, lifted off the surface beneath a control that carries no border of its own. */
> export const FOCUS_RING_OFFSET = FOCUS_RING.replace(' focus-visible:outline-none', ' focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:outline-none');
> ```
> That's clever-clever and worse (runtime `.replace`). No.
> 
> The clean decomposition is what I proposed. The attribute class order is an implementation detail of composition; `cn`'s docblock already warns there's no reconciliation and components "only ever compose classes that do not fight one another". The user's instruction targets behaviour/appearance; I'll note the harmless ordering in my summary. Hmm, is that acceptable? "Preserve all existing behaviour and rendered output" — I'd rather be strictly faithful if cheap. Is it cheap? I could write FOCUS_RING_OFFSET with the offset classes in the middle by defining it as:
> 
> ```ts
> export const FOCUS_RING_OFFSET = `${FOCUS_RING_WITHOUT_OUTLINE} focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:outline-none`;
> ```
> ...requires a third constant. Meh — three constants for one component is worse readability.
> 
> Honestly, Tailwind class order within the attribute is not "rendered output" in any meaningful sense, and the visual result is identical. But a reviewer reading the diff might ask. I'll mention it explicitly in the summary as the one intentional difference: the four focus classes now appear in the composed order (ring, outline, offsets) rather than the literal order, with no CSS effect because each names a distinct property. That's transparent.
> 
> Hmm, alternatively: keep Button's class list order identical by having Button append the offsets itself? I.e. export `FOCUS_RING` and let Button do `FOCUS_RING` + offsets — then Button's list would be `..., FOCUS_RING, 'focus-visible:ring-offset-2 focus-visible:ring-offset-page', ...` giving order: ring-2, ring-primary, outline-none, ring-offset-2, ring-offset-page — still reordered.
> 
> To exactly preserve Button's order I'd need `focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:outline-none`. So define:
> 
> ```ts
> /** The keyboard focus ring: always visible, always the primary accent. */
> const RING = 'focus-visible:ring-2 focus-visible:ring-primary';
> 
> /**
>  * The foundation's one focus treatment (`specs/06`, "Accessibility").
>  */
> export const FOCUS_RING = `${RING} focus-visible:outline-none`;
> 
> /** The same ring lifted clear of the surface below a control that carries no border of its own. */
> export const FOCUS_RING_OFFSET = `${RING} focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:outline-none`;
> ```
> Three constants (one private). Then Button's rendered order = currently? Button currently: ring-2, ring-primary, ring-offset-2, ring-offset-page, outline-none → matches FOCUS_RING_OFFSET exactly! And TextInput/Select: ring-2, ring-primary, outline-none → matches FOCUS_RING exactly. So rendered output is byte-identical everywhere. Cost: a private `RING` constant. Hmm: does that reintroduce a third statement of the ring? No — RING is the single statement of the ring-2 + ring-primary pair, and the two exported treatments differ only in offsets. That's clean and honest, and preserves output exactly.
> 
> Hmm, is it over-clever? I think it's fine and well-documented: "the two focus treatments differ only in whether the ring is offset". Actually naming: private `RING` is terse. Maybe name it `RING_ACCENT`? or `FOCUS_RING_BASE` (not exported). I'll use `FOCUS_RING_BASE` (module-private const, documented).
> 
> Hmm, but "no duplication" — with FOCUS_RING_BASE, the ring physical properties are stated once; the offset difference once each. Good.
> 
> Wait, one more consideration: `fieldControlClasses` composes FOCUS_RING; the resulting TextInput class order: current is
> ```
> 'w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink',
> 'placeholder:text-ink-muted',
> 'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
> 'disabled:cursor-not-allowed disabled:opacity-60',
> invalid && 'border-danger',
> ```
> So current order: base, placeholder, focus, disabled, border-danger.
> 
> My `fieldControlClasses(invalid)` would produce: base, FOCUS_RING, disabled, border-danger — then TextInput composes `cn(fieldControlClasses(invalid), 'placeholder:text-ink-muted', className)` → order: base, focus, disabled, border-danger, placeholder. Current: base, placeholder, focus, disabled, border-danger. So `placeholder:text-ink-muted` moves after the focus classes. Again no CSS effect (distinct properties; placeholder colour vs focus ring properties). But strictly the attribute string differs.
> 
> Can I preserve exactly? Option: let TextInput pass its extra class into the helper? e.g. `fieldControlClasses(invalid, 'placeholder:text-ink-muted')`? That makes the helper take a caller's extra classes... hmm, actually that could be reasonable: `fieldControlClasses({ invalid, extra })`? Over-engineered.
> 
> Or: have TextInput put placeholder back in its own position by composing twice: `cn(base..., 'placeholder:text-ink-muted', FOCUS_RING, ...)`. That defeats the helper.
> 
> I think the honest approach: keep the helper's order (base, focus, disabled, invalid-border) and accept that TextInput's placeholder class appears in a different position within the attribute. Document it? A code comment would be noise.
> 
> Hmm, hold on. Let me reconsider: is exact attribute-order preservation actually a requirement worth this much reasoning? The user said "Preserve all existing behaviour and rendered output." I interpret it as: no behavioural or visual change. Tailwind utility order inside `class` has zero effect here (each utility sets distinct properties; even for conflicting utilities, CSS source order decides, not HTML attribute order). I'll preserve where it's free (Button via FOCUS_RING_BASE decomposition) and, where the helper's composition reorders, I'll disclose it clearly in the final summary.
> 
> Hmm, but wait: if I want zero ordering deltas, I could design the helper as:
> 
> ```ts
> /** The look every control inside a `Field` wears. */
> export function fieldControlClasses(invalid: boolean): string {
>   return cn(
>     'w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink',
>     'placeholder:text-ink-muted',
>     FOCUS_RING,
>     'disabled:cursor-not-allowed disabled:opacity-60',
>     invalid && 'border-danger',
>   );
> }
> ```
> i.e. include the placeholder class in the shared string. Is the placeholder on a `<select>` harmless? A select has no placeholder, so `placeholder:text-ink-muted` on a select emits a harmless class. But it makes the shared "field control" string carry a text-input-only concern — a small lie in Select. Hmm. That's the kind of "duplication avoided by making the abstraction wrong" trade-off. I'd rather keep the helper honest and move the placeholder class in TextInput.
> 
> Decision: helper = base, focus, disabled, border-danger (invalid). TextInput adds placeholder on its own line. Disclose the two intra-attribute orderings (Button: preserved exactly via FOCUS_RING_BASE; TextInput/Select: the shared block lands where the duplicated block was, and TextInput's placeholder class now follows it).
> 
> Wait, actually for TextInput, current order is: base, placeholder, focus, disabled, danger. New: base, focus, disabled, danger, placeholder. And Select current: base, focus, disabled, danger → new: base, focus, disabled, danger — **identical** for Select. Nice, Select is byte-identical.
> 
> Hmm, one more: could I keep TextInput identical by passing placeholder into the helper as an optional param? e.g.
> 
> ```ts
> export function fieldControlClasses(invalid: boolean, extra?: string): string
> ```
> Then TextInput: `fieldControlClasses(invalid, 'placeholder:text-ink-muted')` and the helper places `extra` between base and focus → order: base, placeholder, focus, disabled, danger = **exactly current**. And Select: `fieldControlClasses(invalid)` → identical to current. Then rendered output is byte-identical everywhere, including Button (with FOCUS_RING_BASE).
> 
> Is an `extra` param justified? Hmm, it's a second parameter meaning "a control's own additions placed in the shared block". It's a bit unusual but honest and small: the placeholder belongs to the input's look, positioned with the rest of the control's look. Hmm... Or name it `ownClasses`? Hmm.
> 
> Alternatively TextInput calls `cn(fieldControlClasses(invalid), 'placeholder:text-ink-muted', className)` and we accept the reorder. Simpler helper, no odd parameter. 
> 
> Which would the reviewer prefer? I lean to keeping the helper single-purpose (one argument) — a class-order difference in the attribute is a non-issue and adding a parameter to force an ordering is exactly the kind of over-fitting I should avoid. And I will disclose it.
> 
> Hmm, hmm. Let me weigh once more. The user was emphatic: "Preserve all existing behaviour and rendered output." If they diff the built CSS or inspect a rendered input's class attribute, they'd see a reorder. Risk of the user considering it a violation: they'd likely accept it once explained (Tailwind order is irrelevant). But I can eliminate the risk at the cost of one small optional parameter... 
> 
> Actually there's a third option that's cleaner than a param: TextInput keeps its own placeholder line *before* the shared block by composing base-with-placeholder itself? No, base is in the helper.
> 
> Let me think about what's genuinely better code:
> 
> ```tsx
> // TextInput
> className={cn(fieldControlClasses(invalid), 'placeholder:text-ink-muted', className)}
> ```
> This reads perfectly: the shared control look, plus the input's own placeholder tone, plus the caller's classes. I'll go with this and disclose the reorder. Clean wins.
> 
> Hmm, one risk: `cn` appends className last — unchanged behaviour.
> 
> OK now the lint question about exporting functions/hooks from Field.tsx. Let me check the installed rule.
> 
> Let me look at the plugin source. Path: /Users/iamop/Projects/global/book-my-event/frontend/node_modules/eslint-plugin-react-refresh/dist/... Let me search the codebase for the rule's source? search_codebase is a code search over the repo (probably respects gitignore...). index in codebase-memory excludes node_modules. So use read_files with a guessed path, or run a command (not allowed without permission? Reading node_modules via `ls`/`grep` — rule 2 says read-only repo inspection via MCP, and rule 8 forbids "running" commands that execute project code or change state; a read-only `ls`/`sed` on node_modules is not state-changing but the workflow says Cline doesn't run commands generally... rule 8: "Never execute ... any other 'running' command either: ... or any other command that executes project code or changes machine state." A `cat`/`ls` doesn't execute project code or change state. Rule 7 says don't routinely check versions. Hmm, I've been told read-only repository inspection goes through MCP. But node_modules isn't in the MCP index. The user already rejected one git command; a `ls`-style read is different but risky.
> 
> Safer: use read_files with guessed paths. Let me try:
> - /Users/iamop/Projects/global/book-my-event/frontend/node_modules/eslint-plugin-react-refresh/dist/index.js
> - .../dist/cjs/index.js
> - .../package.json
> 
> Actually read_files might refuse node_modules? The tool says text files; no exclusion mentioned. Let's try listing via read of package.json to find "main"/"exports".
> 
> Alternatively, avoid the problem entirely by placing the two helpers in a non-component module. But I argued Field.tsx is the better home... The decision hinges on lint. Let me just try reading the dist file.
> 
> Plan: read frontend/node_modules/eslint-plugin-react-refresh/package.json first to find the entry file.
> 
> Let me batch: read package.json + likely dist/index.js.
> 
> Then finalize placement and write the code.
> 
> Let me do that now.

Approved and understood — A, B, C only; D stays independent. Before writing, one thing I must verify so the new exports don't trip `react-refresh/only-export-components` (which the frontend flat config enables) in `Field.tsx`.



**▶ read_files** `{"files": [{"path": "/Users/iamop/Projects/global/book-my-event/frontend/node_modules/eslint-plugin-react-refresh/package.json"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/node_modules/eslint-plugin-react-refresh/dist/index.js"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/node_modules/eslint-plugin-react-refresh/dist/cjs/index.js"}]}`

### Tool · 2026-12-12 21:39:09

*result · 2 chars*

```text

```

### Assistant · 2026-12-12 21:39:11 · deepseek/deepseek-v4.1-flash

> **thinking:** Entry is ./index.js at the package root. Let me read it — it's likely bundled and long. Also check for a separate "only-export-components" rule file. Let me just read index.js (maybe large).
> 
> Actually, let me read the rule logic and search for "use" handling. I'll read the whole file; if truncated I'll page.
> 
> Also read the package's index.d.ts? Not needed.
> 
> Also: there might be a `validateComponent`/`isReactHook`. Let me read.

**▶ read_files** `{"files": [{"path": "/Users/iamop/Projects/global/book-my-event/frontend/node_modules/eslint-plugin-react-refresh/index.js"}]}`

### Tool · 2026-12-12 21:39:11

*result · 0 chars*

```text

```

### Assistant · 2026-12-12 21:40:38 · deepseek/deepseek-v4.1-flash

> **thinking:** Key findings:
> 
> - The rule skips test files (`.test.` in filename) → our component test files are exempt anyway.
> - The rule only scans `.tsx`/`.jsx` files (checkJS false) → **`src/lib/focusRing.ts` is never scanned** (a `.ts` file). 
> - For a `.tsx` file (like `Field.tsx`): `shouldScan` = true. It collects exports:
>   - `reactComponentNameRE = /^[A-Z][a-zA-Z0-9_]*$/` — component-ish names must start with an uppercase letter.
>   - In `handleExportDeclaration` → `FunctionDeclaration`: `handleExportIdentifier(node.id)` with `initParam` undefined → line 152-158: if the name doesn't match the uppercase regex → `nonComponentExports.push(...)`.
>   - Then at the end: if `hasExports && hasReactExport` → report `namedExport` for each nonComponentExport. `hasReactExport` is set when `Field` (uppercase, no init) is exported → yes, line 153-154.
> 
> So exporting `fieldControlClasses` (lowercase first letter) from `Field.tsx` would be **reported** as `react-refresh/only-export-components` error! Similarly `useFieldControl` — the regex `/^[A-Z]/` fails for `useFieldControl` → nonComponentExport → error. (Note `allowConstantExport` only applies to variable declarations with constant initializers: `Literal`, `UnaryExpression`, `TemplateLiteral`, `BinaryExpression` — a FunctionDeclaration export never qualifies.)
> 
> Hmm! Wait: `export const FIELD_CONTROL = 'string literal'` would be allowed (allowConstantExport + Literal). And `export const FOCUS_RING_OFFSET = \`${FOCUS_RING} …\`` is a TemplateLiteral → allowed. But a function export is not.
> 
> So: **Field.tsx cannot export `fieldControlClasses` or `useFieldControl`.**
> 
> What about `FieldTone` (a type)? `export type FieldTone = ...` → `ExportNamedDeclaration` with `exportKind === 'type'`? For a TS type alias, `node.exportKind` is `"type"`... Typically in TS AST, `export type X = ...` has `exportKind: "type"`. Line 240: `if (node.exportKind === "type") continue;` → skipped. Yes, and that's why the current file passes lint.
> 
> So my options:
> 
> **Option 1:** Put the class string as a *constant* in Field.tsx (`export const FIELD_CONTROL = '...'`) — allowed by allowConstantExport, but only if the initializer is one of those expression types. `'a' + 'b'` is BinaryExpression → allowed. A template literal → allowed. But an invalid-variant function is not allowed.
> 
> So I could do:
> ```tsx
> export const FIELD_CONTROL = 'w-full rounded-field ... focus-visible:... disabled:...';
> export const FIELD_CONTROL_INVALID = 'border-danger';
> ```
> Wait, but `FOCUS_RING` is imported and used as an identifier in a BinaryExpression/template → `constantExportExpressions` checks the *init node type* only (BinaryExpression/TemplateLiteral), so `` `${FIELD_BASE} ${FOCUS_RING}` `` is a TemplateLiteral → allowed. Good.
> 
> Hmm, but then the controls do `cn(FIELD_CONTROL, invalid && FIELD_CONTROL_INVALID, className)`. That's fine and readable.
> 
> **Option 2:** Move the field family's non-component code into a separate module that isn't a `.tsx`: e.g. `src/lib/fieldControl.ts` exporting `fieldControlClasses(invalid)` and `useFieldControl(...)`. The rule doesn't scan `.ts` files at all → no lint error. And `useFieldControl` there imports `useId` from react — fine.
> 
> Hmm, but then: A and B live in `src/lib/`, C in `src/lib/focusRing.ts`, and `Field.tsx` (a `.tsx`) stays the wrapper. That's coherent: `src/lib/` holds the helpers that hold no rule (per decision log: `cn`, `categoryTreatments`) — and the field control's class string plus the field wiring are exactly such helpers.
> 
> Hmm, wait: could I write the whole thing in a `.tsx` file that isn't a component file? The rule scans `.tsx` regardless. So a lib module should be `.ts`. Does `useFieldControl` (a hook using `useId`) in a `.ts` file work? Yes, hooks are plain functions; no JSX needed. And it returns ids/booleans.
> 
> So which home? Let me reconsider: should the helper be a hook at all, or should I avoid the hook by exporting constants only and letting each control derive ids itself? The duplication in B is: `useId()` + `id ?? generatedId` + `${controlId}-message` + `invalid` + the 5 Field props. A hook removes it.
> 
> Alternatively: could `Field` itself do the work? E.g. `Field` accepts `id?`, computes ids, and provides them via render-prop/children-as-function... too clever, changes the API and the tests use `Field` indirectly only. No.
> 
> So: new module `src/lib/fieldControl.ts` (name?) exporting:
> - `fieldControlClasses(invalid: boolean): string` — or as constants?
> - `useFieldControl(id, message, tone)` hook.
> 
> Hmm, if the module is `.ts` and exports only functions, the react-refresh rule doesn't scan it, so both are fine. Good.
> 
> Naming the module: it holds "the field family's shared pieces outside the component": the control's look and its wiring. Options: `fieldControl.ts`, `field.ts`, `fields.ts`. The spec's word is "field wrapper". I'd name it `fieldControl.ts` — hmm, but it holds the wiring too (hook). Maybe `field.ts`? Too vague. `fieldControl.ts` reads well for both: "the field control's look and wiring".
> 
> Hmm, alternatively: name it `fieldControlClasses.ts`? no.
> 
> Hmm, hold on. Let me reconsider placing the hook in Field.tsx but as... no, impossible (lint).
> 
> Wait — could I instead make `Field.tsx` export nothing new and let the *shared control* be a component? E.g. `Field` renders the control itself... no, TextInput and Select render different elements.
> 
> Alternative structure: a `useFieldControl` hook could live in `src/hooks/`? Spec says `src/hooks/` is "one hook per read and per write; the only place the cache is touched" — a DOM-id hook there would violate the spec's statement. And decision log style would forbid. So `src/lib/` it is.
> 
> Hmm, hmm. But wait: is `src/lib/` the right home for a hook that returns ids and `invalid`? The decision log says lib holds "display helpers: money, dates, and the shape checks the forms use" (spec) — "helpers that hold no rule". A field-wiring hook is a presentational helper. OK.
> 
> Alternatively — simpler and arguably better: keep it all in one module named for the field family, but is there a risk the reviewer expects 'components/' to hold the Field family? Hmm. `Field.tsx` holds the wrapper component (a component must be in `components/` per spec). The extra helpers go to `lib/`. I'll document the reasoning in the module docblock and the decision log.
> 
> Hmm, actually — hold on. Let me reconsider a cleaner shape that keeps everything in `Field.tsx` **without** exporting non-components:
> 
> What if `Field` renders the control's classes to its child via a render prop or clones? E.g.:
> 
> ```tsx
> <Field id={controlId} ...>{({ controlClassName }) => <input className={controlClassName} .../>}</Field>
> ```
> That changes Field's API (children becomes a function) — the suites don't render Field directly (they render TextInput/Select), so it wouldn't break tests. But it's a bigger design change and less readable; also `Field` would need to know invalid+extra classes... It's a real option but over-engineered vs a small lib module. Skip.
> 
> Decision: create `src/lib/fieldControl.ts` (a `.ts` module, invisible to the react-refresh rule) exporting `fieldControlClasses(invalid)` and `useFieldControl(id, message, tone)`. Hmm — one more consideration: does `.ts` still allow the JSX-free code? Yes.
> 
> Hmm, but hold on: is there a chance the eslint config's `tseslint.configs.recommendedTypeChecked` has issues with a hook in a .ts file? No.
> 
> Now, naming the hook: `useFieldControl(id, message, tone)`. Hmm, `tone` is required? In TextInput it's `tone = 'hint'` default before calling. I'll pass the resolved tone (after defaulting in the component) — so the hook's `tone` param is `FieldTone` (required). Or default it too. Let the component keep its default (`tone = 'hint'`) and the hook take `tone: FieldTone`. Fine.
> 
> Return: `{ controlId, messageId, invalid }`. Hmm, do I want the hook to also return the Field props? e.g. returning an object spreadable into Field: `{ id, label, message, messageId, tone }`? No — clearer to return three primitives and let the component pass them.
> 
> Wait, actually — maybe simpler: don't use a hook at all; keep the derivation in the component but shared as a pure function? The ids need `useId` (a hook) — a pure function can't call it. The component could call `useId()` itself and pass `generatedId`:
> 
> ```ts
> // lib
> export function fieldControlIds(id: string | undefined, generatedId: string, hasMessage: boolean) 
> ```
> Hmm, that pushes `useId()` back into both components (one duplicated line). The hook is cleaner: one line in each component.
> 
> Now the class helper: function vs constants? A function `fieldControlClasses(invalid)` composes base + focus + disabled + (invalid ? 'border-danger' : ...). Clean and used twice. Since the module isn't scanned by the react-refresh rule, a function export is fine.
> 
> Hmm, but wait: I earlier considered `FOCUS_RING_BASE` to preserve Button's exact class order, and `FOCUS_RING` / `FOCUS_RING_OFFSET` in focusRing.ts. Since focusRing.ts is `.ts` too (not scanned), all fine.
> 
> But now `fieldControl.ts` will import `FOCUS_RING` from `./focusRing`. Good.
> 
> Let me now decide the final file set:
> 
> 1. **`frontend/src/lib/focusRing.ts`** (new, `.ts`):
> ```ts
> /**
>  * The foundation's one keyboard-focus treatment (`specs/06-frontend-app.md`, "Accessibility": focus is
>  * always visible, using the primary accent).
>  *
>  * The two exports differ only in whether the ring is lifted off the surface below the control, so a
>  * screen — or a component in `src/components/` — names one of them instead of restating the ring, and
>  * the ring itself is stated once, in `FOCUS_RING_BASE`.
>  */
> 
> /** What makes the ring: a two-pixel ring in the primary accent. */
> const FOCUS_RING_BASE = 'focus-visible:ring-2 focus-visible:ring-primary';
> 
> /**
>  * The ring for a control that sits inside a surface — a field control, whose own border is the edge
>  * the ring hugs.
>  */
> export const FOCUS_RING = `${FOCUS_RING_BASE} focus-visible:outline-none`;
> 
> /**
>  * The ring for a control with no border of its own, lifted clear of whatever it sits on: the button.
>  */
> export const FOCUS_RING_OFFSET =
>   `${FOCUS_RING_BASE} focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:outline-none`;
> ```
> 
> Hmm: `export const FOCUS_RING = \`${FOCUS_RING_BASE} focus-visible:outline-none\`;` — length: "export const FOCUS_RING = " (26) + backticks content: `${FOCUS_RING_BASE}` = 18 + " focus-visible:outline-none" = 27 → 45 + 2 backticks = 47 + ; = 48 → total 74 < 100. Good.
> 
> FOCUS_RING_OFFSET: content = 18 + 27?... let me compute: `${FOCUS_RING_BASE}` 18 chars; ` focus-visible:ring-offset-2` 28 → 46; ` focus-visible:ring-offset-page` 32 → 78; ` focus-visible:outline-none` 27 → 105; +2 backticks = 107. With "export const FOCUS_RING_OFFSET = " (33) + 107 + 1 = 141 > 100. Break after `=`: continuation line = 2 spaces + 107 = 109 > 100! Prettier can't break a template literal, so it would leave the line over 100 (prettier accepts unbreakable overflow). Hmm, so what would prettier output be? For an assignment it breaks after `=` only if the RHS can fit on the next line? Prettier's rule: it tries "break after =", and if the RHS still exceeds the width it keeps... The doc/behavior: prettier's `assignment` layout: if the RHS is a "complex" expression it may break after `=`; if the RHS is a string/template literal it will NOT break after `=` (because it doesn't help). I believe prettier has a rule: don't break after `=` when the RHS is a string literal or template literal, because it wouldn't fit anyway... Hmm! Is that right? I recall preciseness: prettier's `shouldBreakAfterOperator` for assignments returns... For `const x = 'very long string...'` prettier keeps it on one line. Yes — I'm now fairly confident: because a lone string/template literal cannot be split, prettier keeps the assignment on one line (it doesn't add a line break that doesn't help).
> 
> But earlier I was confident the opposite for the long string FOCUS_RING... Hmm, FOCUS_RING as a single string literal (not template): `export const FOCUS_RING = 'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none';` = 106 chars > 100 → prettier: does it break after `=`? The continuation would be `  'focus-visible:ring-2 ...  outline-none';` = 2+79 = 81 < 100 → fits! So breaking helps, and prettier WILL break after `=` (it does break when it helps). I have definitely seen that pattern in prettier output for long string assignments where the string itself fits on the continuation line.
> 
> For FOCUS_RING_OFFSET's template, breaking doesn't help (109 > 100), so prettier keeps it on one line: 141 chars. Hmm, that's ugly and might look like unformatted code. But it's what prettier does with unbreakable content.
> 
> Hmm, that's a real formatting wart. How to avoid it? Compose FOCUS_RING as an *interpolated* template instead of `FOCUS_RING_BASE + ' outline-none'`:
> 
> If I write both as template literals that each fit... The offset one simply has too much content to fit in one line: `focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:outline-none` = 3 + 1 + 27 + 1 + 27 + 1 + 31 + 1 + 25... let me compute exactly:
> - `focus-visible:ring-2` = 21
> - `focus-visible:ring-primary` = 28 → 21+1+28 = 50
> - `focus-visible:ring-offset-2` = 27 → 50+1+27 = 78
> - `focus-visible:ring-offset-page` = 31 → 78+1+31 = 110
> - `focus-visible:outline-none` = 26 → 110+1+26 = 137
> So the full class string is 137 chars: it cannot fit within 100 on one line, ever. Interpolating a const makes the *source* line short (because `${FOCUS_RING_BASE}` replaces part of it). With the base interpolated: `${FOCUS_RING_BASE} focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:outline-none` = 18 + 1+27 + 1+31 + 1+26 = 105 chars of template; plus backticks 107; plus `export const FOCUS_RING_OFFSET = ` 33 → 141.
> 
> To keep source lines clean, I could interpolate more:
> ```ts
> const FOCUS_RING_OFFSET_BASE = `${FOCUS_RING_BASE} focus-visible:ring-offset-2`;
> export const FOCUS_RING_OFFSET = `${FOCUS_RING_OFFSET_BASE} focus-visible:ring-offset-page focus-visible:outline-none`;
> ```
> Ugly.
> 
> Alternative: build the offset variant from the plain one by inserting the offset classes:
> ```ts
> export const FOCUS_RING = `${FOCUS_RING_BASE} focus-visible:outline-none`;
> ```
> and
> ```ts
> export const FOCUS_RING_OFFSET = `${FOCUS_RING_BASE} focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:outline-none`;
> ```
> Still 141.
> 
> Hmm — how about not requiring the exact same class order for the button, and defining:
> ```ts
> /** The ring every control wears, ... */
> export const FOCUS_RING = `${FOCUS_RING_BASE} focus-visible:outline-none`;
> /** The same ring, lifted off the surface below a control that carries no border of its own. */
> export const FOCUS_RING_OFFSET = `${FOCUS_RING} focus-visible:ring-offset-2 focus-visible:ring-offset-page`;
> ```
> Source: 2 + 3 + 27 + 1 + 31 + 1 = let me count `${FOCUS_RING} focus-visible:ring-offset-2 focus-visible:ring-offset-page`: 13 + 28 + 32 = 73; +2 backticks = 75; +1 semicolon = 76; with "export const FOCUS_RING_OFFSET = " (33) = 109 > 100; breaking after `=` gives 2+76 = 78 < 100 → **prettier breaks after `=`**, source is clean. But the resulting class order in Button is: ring-2, ring-primary, outline-none, ring-offset-2, ring-offset-page (differs from today's literal order by moving outline-none earlier).
> 
> Versus the FOCUS_RING_BASE approach: exact order preserved for the button but a 141-char unbreakable source line in focusRing.ts.
> 
> Hmm! Wait — with FOCUS_RING_BASE, I could split the *exported* offset constant differently to keep lines short AND preserve order:
> 
> ```ts
> const FOCUS_RING_BASE = 'focus-visible:ring-2 focus-visible:ring-primary';
> const RING_OFFSET = 'focus-visible:ring-offset-2 focus-visible:ring-offset-page';
> const RING_OUTLINE = 'focus-visible:outline-none';
> 
> export const FOCUS_RING = `${FOCUS_RING_BASE} ${RING_OUTLINE}`;
> export const FOCUS_RING_OFFSET = `${FOCUS_RING_BASE} ${RING_OFFSET} ${RING_OUTLINE}`;
> ```
> Five constants for a focus ring — over-engineered, silly.
> 
> Alternatively, why do I care about preserving Button's exact intra-attribute class order? Let me settle this properly.
> 
> Facts:
> - CSS: Tailwind generates `.focus-visible\:ring-2` etc. Each utility sets distinct properties? `ring-offset-2` sets `--tw-ring-offset-width`, `ring-offset-page` sets `--tw-ring-offset-color`, `ring-2` sets `--tw-ring-offset-shadow`/`--tw-ring-shadow`, `outline-none` sets `outline-style`. All distinct properties/box-shadow composition. Also `ring-*` utilities all set `--tw-ring-shadow`? In Tailwind v4: `ring-2` sets `--tw-ring-shadow: ...` and `box-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow)`. `ring-offset-2` sets `--tw-ring-offset-width`. `ring-offset-page` sets `--tw-ring-offset-color`. So among these four utilities, the properties set are disjoint except that both `ring-2` and `ring-offset-*` participate in the same box-shadow var chain — but they set different custom properties, so declaration order in the generated CSS (not the class attribute) decides. Wait — do `ring-offset-2` and `ring-2` both declare `box-shadow`? In Tailwind v3, `ring-offset-2` only sets `--tw-ring-offset-width`; the `box-shadow` declaration comes from `ring-2` (and `shadow-*`). So disjoint. Class attribute order is irrelevant.
> 
> So the reorder is truly cosmetic. And no test asserts it. The user's "preserve rendered output" means the visible rendering, which is identical.
> 
> Given that, I should choose the *cleanest source* — which is the FOCUS_RING-composition version (two short, breakable lines) rather than contorting the code (three constants or a 141-char line) to preserve an irrelevant ordering.
> 
> Hmm, but hold on, one more idea that's both clean and order-preserving:
> 
> ```ts
> /** The ring every control wears. */
> export const FOCUS_RING = 'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none';
> ```
> Prettier breaks after `=`, fine. And for the button:
> ```ts
> export const FOCUS_RING_OFFSET =
>   'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page focus-visible:outline-none';
> ```
> → 2 + 139 = 141 chars (unbreakable literal, over the width). Bad.
> 
> So no. Decision: compose, accept the reorder, disclose it.
> 
> Hmm, wait. Actually — is composing even needed? What if Button just uses FOCUS_RING plus its own two offset classes? i.e. Button keeps `'focus-visible:ring-offset-2 focus-visible:ring-offset-page'` in its own list:
> 
> ```tsx
> className={cn(
>   'inline-flex items-center justify-center gap-2 rounded-field',
>   'px-4 py-2 text-body font-medium transition-colors',
>   FOCUS_RING,
>   // The button has no border of its own, so the ring sits clear of the surface beneath it.
>   'focus-visible:ring-offset-2 focus-visible:ring-offset-page',
>   'disabled:cursor-not-allowed disabled:opacity-60',
>   VARIANTS[variant],
>   className,
> )}
> ```
> Then focusRing.ts has ONE export (FOCUS_RING) — one home for the ring itself — and the button's offset is a button-specific detail stated where the button is. Hmm, that's arguably MORE correct: the offset is about the button's borderless surface, not about the foundation's ring. And it keeps focusRing.ts to a single, clean, breakable constant. And the ring-2/ring-primary/outline-none trio (the actual duplication across three files) has one home.
> 
> But: is `focus-visible:ring-offset-2 focus-visible:ring-offset-page` duplication? It's stated once (only Button). Fine.
> 
> Hmm, but then the "two focus treatments" story disappears — the foundation has one ring, and a control that needs an offset adds it. That's simpler and truer. I like it. But: does it lose the intent that a *control without a border* offsets the ring? It's stated in a comment next to the classes. Also the decision log can record: "the ring is one; the button alone lifts it, because it has no border of its own."
> 
> Hmm, hmm — but two exports document the two cases and keep the button's class list shorter. Which is better? I'll go with **one export (`FOCUS_RING`) + the button's own offset classes**, because:
> - one home for the ring (the duplication I identified), no invented second treatment;
> - the offset is genuinely the button's concern (it's about the button's lack of a border);
> - shorter source lines, no 141-char unbreakable literal.
> 
> Hmm, wait. But the earlier concern: "the exact class order changes in Button?" With this approach: current Button order = ring-2, ring-primary, ring-offset-2, ring-offset-page, outline-none. New: FOCUS_RING = ring-2, ring-primary, outline-none, then offsets → ring-2, ring-primary, outline-none, ring-offset-2, ring-offset-page. Still a reorder (outline-none moves up). Unavoidable unless FOCUS_RING ends with outline-none... 
> 
> Could FOCUS_RING be `focus-visible:ring-2 focus-visible:ring-primary` (no outline-none) and both consumers add `focus-visible:outline-none`? Then outline-none is duplicated in 3 places — that's the duplication I'm removing. Hmm, but is `focus-visible:outline-none` the same "ring" concern? Yes, it's part of the focus treatment (Tailwind's ring is drawn with box-shadow, so the browser's default outline must be switched off).
> 
> So there will be one order change in the button's attribute: `outline-none` before the offsets instead of after. Zero CSS effect. I'll disclose it. Fine — decision made. Actually hmm, let me reconsider one last time whether to define FOCUS_RING with outline-none in the middle...
> 
> `FOCUS_RING = 'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none'` (source breaks after `=`; continuation 81 chars — prettier-compatible). Good, and Button appends offsets after. Done deliberating.
> 
> Now: where does `FOCUS_RING`'s consumer list stand? Button (ring + own offsets), TextInput/Select via `fieldControlClasses`.
> 
> Now the field module. Let me write it:
> 
> **`frontend/src/lib/fieldControl.ts`** (new):
> ```ts
> import { useId } from 'react';
> 
> import { cn } from './cn';
> import { FOCUS_RING } from './focusRing';
> import type { FieldTone } from '../components/Field';
> ```
> Hmm — import order convention in this repo: react first, then blank, then local? In components: `import { useId } from 'react';` then `import type {...} from 'react';` then blank line then `'../lib/cn'`, `'./Field'`. For a lib file importing from components — hmm, that's a lib→components dependency, which is a bit of a smell (lib importing a type from components). FieldTone lives in `components/Field.tsx`. If `fieldControl.ts` needs `FieldTone`, it imports from components. Is that acceptable? It creates a cycle: Field.tsx doesn't import fieldControl.ts (it doesn't need to) — no cycle. But lib→components direction is unusual: usually components→lib.
> 
> Alternatives:
> (a) Move `FieldTone` into the lib module and have Field.tsx import it from there. But Field.tsx's existing export `FieldTone` is imported by TextInput/Select (`import type { FieldTone } from './Field'`). Moving the type would change those imports (allowed — tests don't import FieldTone; let me verify: TextInput.test/Select.test don't import FieldTone. Right, they don't). Hmm, but moving FieldTone out of Field.tsx changes the module's public surface... it's a type, harmless. But is it better? The type belongs to the field family; wherever the family lives.
> 
> (b) Keep the hook in the module and have it take `tone` typed via `FieldTone` imported from `../components/Field` — a lib→components import of a *type only* (erased at compile time; `verbatimModuleSyntax` + `import type` means no runtime import). That's harmless in practice, just a directional wart.
> 
> (c) Have the hook not take a tone at all: the component computes `invalid = tone === 'error'` (one line duplicated) and the hook takes `invalid`. Hmm: then the hook signature is `useFieldControl(id, hasMessage)` → `{ controlId, messageId }`, or even simpler: the hook derives only ids and the component passes `invalid` into `fieldControlClasses(invalid)`. Let me see the call site:
> 
> ```tsx
> const { controlId, messageId, invalid } = useFieldControl(id, message, tone);
> ```
> vs
> ```tsx
> const { controlId, messageId } = useFieldIds(id, message);
> const invalid = tone === 'error';
> ```
> The latter duplicates `tone === 'error'` in two files — small but it's *exactly* the kind of duplication this task removes (the invalid rule would be stated twice).
> 
> I prefer keeping `invalid` in one place. So the module must know `FieldTone`. Options (a) or (b).
> 
> Let me think about (a) more: `FieldTone` is "how a field's message reads". The lib module is `fieldControl.ts` — hmm, in that case maybe the module should be the *field* module holding both the tone type and the control helpers, and Field.tsx imports FieldTone from it? But wait — the *tone* is used by Field.tsx itself (to colour the message) and by TextInput/Select as a prop type. If the type lives in lib/fieldControl.ts and Field.tsx imports it, then components/Field.tsx imports from lib (normal direction) and lib doesn't import from components. 
> 
> But is the type in the right home then? Hmm, "FieldTone" named after the component but living in lib. Slightly odd naming-wise. Could rename... no, don't rename (public-ish surface referenced by two components; renaming is scope creep and would touch their props).
> 
> Hmm. Alternatively, structure it as: the type stays in `Field.tsx` (it describes the wrapper's message tone as Field uses it), and the hook in lib imports it as a type (option b). An `import type` from components is erased; ESLint `import/no-cycle` isn't configured here (no import plugin beyond TS). So no lint issue. But conceptually "lib depends on components" is backwards and a reviewer might flag it.
> 
> Third option: put `fieldControlClasses` and `useFieldControl` in a `.ts` file **inside components/**? e.g. `frontend/src/components/fieldControl.ts` — a `.ts` file next to `Field.tsx`. The import direction becomes components→components (same folder) and no import from a directory. Does the react-refresh rule scan it? `.ts` → not scanned. Does its presence in `components/` violate a spec statement? Spec says `src/components/` holds "the shared set above, the two route guards, and the layouts the header belongs to" — a `.ts` helper beside Field.tsx is not in that list... but the spec also isn't exhaustive/absolute; the decision log's `src/lib/` statement is about where *helpers* live ("src/lib/ is the spec's home for helpers that hold no rule, and both hold none, which keeps src/components/ to components and their suites"). That decision explicitly says `src/components/` stays "components and their suites" → so a helper module does NOT belong in components/. Good, that settles it: the helper goes in `src/lib/`.
> 
> So back to (a) or (b). Given the decision-log precedent ("keeps src/components/ to components and their suites"), and to avoid a lib→components import, option (a) — move `FieldTone` into the lib module — hmm, but then `components/Field.tsx` imports the tone type from lib and *re-exports* it? No, it just imports and uses it; TextInput/Select would import FieldTone from `../lib/fieldControl`. Hmm, that changes the import lines in TextInput/Select (they're being edited anyway for A/B). And the tests don't import FieldTone. OK.
> 
> Hmm, wait. Which is nicer for a reader?
> ```tsx
> // TextInput.tsx
> import { fieldControlClasses, useFieldControl } from '../lib/fieldControl';
> import type { FieldTone } from '../lib/fieldControl';
> import { Field } from './Field';
> ```
> Two imports from the same lib module — could combine? `verbatimModuleSyntax` with `isolatedModules`: you can write `import { fieldControlClasses, useFieldControl, type FieldTone } from '../lib/fieldControl';` (inline type modifier) — allowed with verbatimModuleSyntax? Yes, inline `type` specifiers are supported and preferred by some setups. The repo style uses separate `import type` lines (as in TextInput/Select), so I'd write two lines, or keep FieldTone exported from Field.tsx as today and have the lib import it (option b).
> 
> Hmm, let me look at how the repo handles a similar cross-boundary type: `tests/helpers/events.ts` imports types from `src/modules/...`. And `CategoryMotif.tsx` imports `EventCategory` from `../types/event`, while `lib/categoryTreatments.ts` also imports `EventCategory` from `../types/event` — i.e. **lib imports from a shared `types/` module**, not from components. That's the established pattern: contract types live in `src/types/`.
> 
> So the cleanest, most convention-consistent answer: **`FieldTone` should live in `src/types/`?** Hmm, no — `src/types/` is "the contract types the client reads, so a response is typed where it arrives" (API contract types). `FieldTone` is a UI state, not an API contract. So no.
> 
> Then: the tone type is a UI type of the field family. Where? Honestly `Field.tsx` is its natural home ("the field wrapper"). Option (b) — the lib module importing a type from `../components/Field` — is a type-only import; erased; no cycle. Is there any real problem? Tools: `tsc -b` fine; ESLint fine; Vite fine (type-only import removed). Only the direction reads oddly.
> 
> Option (a) — move the type to the lib module — makes the dependency direction clean (components → lib), at the cost of a type named `FieldTone` living in `lib/fieldControl.ts` and Field.tsx importing it. Hmm, but actually... hmm, is `fieldControl.ts` then the "field family" module? It holds: the control's look, the control's wiring, and the message tone type. Field.tsx imports the tone from it and renders the wrapper. That's coherent: "the field family's shared, non-component pieces live in lib/fieldControl.ts; the wrapper component that uses them lives in components/Field.tsx".
> 
> Hmm, but the naming: with FieldTone moved there, maybe the module should be named `field.ts`?? `lib/field.ts` holding the family's pieces: `FieldTone`, `fieldControlClasses`, `useFieldControl`. Then `components/Field.tsx` imports `FieldTone` from `../lib/field`. Hmm, "lib/field.ts" and "components/Field.tsx" — same base name, different folders. Could be confusing vs clarifying.
> 
> Hmm. Alternatively keep FieldTone in Field.tsx and have the hook take `invalid: boolean`... no (duplicates the rule).
> 
> Hmm, hold on. There's yet another shape: the hook could return `invalid` derived from the *message* rather than the tone? No — tone is the input.
> 
> Hmm, what about making the hook's API: `useFieldControl({ id, message, tone })`? Doesn't change the type dependency.
> 
> OK let me weigh (a) vs (b) by "what would the developer prefer". The project's style is careful about homes and documents each decision. Given that, (b)'s lib→components type import is the kind of thing that would need a decision-log entry ("the lib module imports the tone type from the wrapper's module, erased at compile time") — meh, weak.
> 
> (a) reads: components depend on lib; lib holds the family's shared pieces. Type-safe, no cycles, no decisions needed. I'll go with (a): move `FieldTone` into the new lib module and import it in Field.tsx, TextInput.tsx, Select.tsx.
> 
> Hmm, but hold on: would removing `FieldTone` from Field.tsx be "changing the module's public surface" beyond a refactor? It's a type-only export, private to the frontend, and the only importers are the two controls (which I'm editing). And `Field.tsx` would no longer export it — hmm, but a reader looking for the message tone would find it where the message classes... no, the message classes stay in Field.tsx. Hmm! That's a point: Field.tsx renders the message with the tone's colour (`tone === 'error' ? 'text-danger' : 'text-ink-muted'`). So the tone type is used by Field.tsx for styling. Splitting the type from its main consumer weakens cohesiveness slightly.
> 
> Ugh, I keep going back and forth. Let me pick the option that minimizes total weirdness:
> 
> Proposal: **new `frontend/src/lib/fieldControl.ts`** holding
> - `fieldControlClasses(invalid: boolean): string`
> - `useFieldControl(id, message, tone): { controlId, messageId, invalid }`
> - importing `FieldTone` from `../components/Field` **as a type** (option b)
> 
> vs
> 
> - same module, importing nothing from components, and `Field.tsx` + controls import `FieldTone` from it (option a).
> 
> Decision: (b), for one concrete reason: `FieldTone` describes the *wrapper's message* as much as the control's, and Field.tsx is where the message is rendered; moving it out would leave the wrapper's own prop type in a lib module named after the control. A type-only import from `../components/Field` is erased at build time, cannot create a runtime cycle, and the type itself keeps its one home. I'll note it in the module docblock so it reads as deliberate.
> 
> Hmm, wait. Actually — hmm, is there an even better option (c): pass `tone` to the hook but type the parameter as `'hint' | 'error'`?? No — a second spelling of the same union; that's duplication of a contract. No.
> 
> Go with (b). Actually hold on, hold on. Let me reconsider once more, because there IS a cleaner framing that removes the dependency question entirely:
> 
> What if `useFieldControl` doesn't take the tone, but `fieldControlClasses` takes it? I.e.:
> 
> ```tsx
> // TextInput
> const { controlId, messageId } = useFieldIds(id, message);   // takes id + message only
> ...
> <Field id={controlId} label={label} message={message} messageId={messageId} tone={tone}>
>   <input
>     id={controlId}
>     aria-invalid={tone === 'error' || undefined}      // ← duplicate rule
>     aria-describedby={messageId}
>     className={cn(fieldControlClasses(tone), 'placeholder:text-ink-muted', className)}  // helper takes tone
> ```
> Then `fieldControlClasses(tone: FieldTone)` still needs the type... same dependency. Unless it takes `boolean` and the caller computes `tone === 'error'`. Not better.
> 
> So the type must cross. Fine: (b).
> 
> Hmm, alternatively — the truly minimal-dependency option: the hook returns the *props* the control needs, including `aria-invalid`, typed with React's own `InputHTMLAttributes`? e.g.
> 
> ```ts
> export function useFieldControl(id: string | undefined, message: string | undefined, tone: FieldTone) 
> ```
> No, still FieldTone.
> 
> What if it takes `invalid: boolean` and the *component* keeps `const invalid = tone === 'error';`... duplication of one expression in two files. The task is about removing duplication. No.
> 
> OK, (b) it is. Let me write the files.
> 
> Also: should `useFieldControl` live in the same module as `fieldControlClasses`? Yes — one module for the field control's shared pieces. Name: `fieldControl.ts`. Hmm, "control" + "hook" — fine.
> 
> Hmm, one more: File name `fieldControl.ts` vs `fieldControls.ts`? Singular reads as "the field control" (the concept). I'll use `fieldControl.ts`.
> 
> Wait — is there any chance the review expects these helpers in `components/`? I'll explain in the summary + decision log (the log already says components/ holds "components and their suites"). Good.
> 
> Now write the code.
> 
> **File 1: `frontend/src/lib/focusRing.ts`**
> 
> ```ts
> /**
>  * The foundation's one keyboard-focus treatment (`specs/06-frontend-app.md`, "Accessibility": focus is
>  * always visible, using the primary accent).
>  *
>  * Every control that can be reached by keyboard wears this ring, so it is stated once here instead of
>  * in each control that focuses. A control with no border of its own may lift the ring clear of
>  * whatever it sits on — the button does, with the two `focus-visible:ring-offset-*` classes it adds
>  * itself, because that offset is about its own borderless surface rather than about the ring.
>  */
> export const FOCUS_RING =
>   'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none';
> ```
> 
> Wait: `outline-none` — in Tailwind v4 the utility is `outline-none`? In v4, `outline-none` sets `outline-style: none`... Actually in Tailwind v4, `outline-none` still exists (`outline: 2px solid transparent; outline-offset: 2px`? no that's v3's `outline-none`? hmm). Doesn't matter — the string is unchanged from today's code, and it's already in use and presumably working. Keep identical strings.
> 
> Also note: the classes are `focus-visible:*` — correct as-is.
> 
> Should the constant be named `FOCUS_RING`? Yes.
> 
> **File 2: `frontend/src/lib/fieldControl.ts`**
> 
> ```ts
> import { useId } from 'react';
> 
> import { cn } from './cn';
> import { FOCUS_RING } from './focusRing';
> import type { FieldTone } from '../components/Field';
> ```
> Hmm, import ordering: repo convention within a file — react first, blank, then local modules; are they alphabetised? TextInput: `'../lib/cn'` then `'./Field'`. CategoryMotif: `'../lib/categoryTreatments'`, `'../lib/cn'`, `'../types/event'` — alphabetical by path. So for my file: external react, blank, then `'../components/Field'`?? Alphabetically `'../components/Field'` < `'./cn'`? Path sorting: `../components/Field` vs `./cn` vs `./focusRing`. ESLint's config here doesn't enforce import order (no import plugin), so it's convention only. I'll write:
> 
> ```ts
> import { useId } from 'react';
> 
> import type { FieldTone } from '../components/Field';
> 
> import { cn } from './cn';
> import { FOCUS_RING } from './focusRing';
> ```
> Hmm, that's three groups; maybe over-structured. Simpler: react, blank, then type import, cn, focusRing in one group:
> 
> ```ts
> import { useId } from 'react';
> 
> import type { FieldTone } from '../components/Field';
> import { cn } from './cn';
> import { FOCUS_RING } from './focusRing';
> ```
> I'll use this (react first, then the rest; type line first among locals — mirrors TextInput.tsx style where the type import comes last actually: `import { cn } ...; import { Field } from './Field'; import type { FieldTone } from './Field';`). Hmm, in TextInput the type import of the same module comes after the value import. Let me mirror "value imports then type imports"? In Modal.tsx: `import { useEffect, useId, useRef } from 'react'; import type { ReactNode } from 'react';` — value then type, per module.
> 
> To keep it tidy:
> ```ts
> import { useId } from 'react';
> 
> import type { FieldTone } from '../components/Field';
> import { cn } from './cn';
> import { FOCUS_RING } from './focusRing';
> ```
> Fine — mixed but grouped 'react' then 'the rest'. Actually `cn` (value) after a `type` import of another module... there's no lint order rule. Keep it simple; I'll put the type import right after react (Java-style grouping), which is also common. OK.
> 
> Body:
> 
> ```ts
> /** How a field's message reads: a hint, or the refusal that marks the field invalid. */
> 
> ```
> No — FieldTone stays in Field.tsx (option b). Don't redefine it.
> 
> ```ts
> /**
>  * The look every control inside a `Field` wears (`specs/06`, "Shared components").
>  *
>  * The wrapper in `components/Field.tsx` owns the label and the message; this is the other half of the
>  * same treatment — how the control itself is drawn, and how it shows that it is the field a message is
>  * about. Stating it once is what keeps a text input and a select looking alike, and what lets the
>  * refusal border be added in one place rather than in each control.
>  */
> export function fieldControlClasses(invalid: boolean): string {
>   return cn(
>     'w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink',
>     FOCUS_RING,
>     'disabled:cursor-not-allowed disabled:opacity-60',
>     invalid && 'border-danger',
>   );
> }
> 
> /**
>  * The ids and state a control inside a `Field` is wired with (`specs/06`, "Accessibility").
>  *
>  * The label points at the control and the message describes it, so the two ids have to agree and the
>  * message's id has to exist only when there is a message. Deriving them here means a control states
>  * nothing about its own wiring: it hands the ids back to the wrapper and describes itself with them.
>  *
>  * `FieldTone` is read from the wrapper's module rather than moved here, because the tone describes the
>  * message the wrapper renders; a type-only import adds no dependency to the bundle.
>  */
> export function useFieldControl(
>   id: string | undefined,
>   message: string | undefined,
>   tone: FieldTone,
> ) {
>   const generatedId = useId();
>   const controlId = id ?? generatedId;
>   const invalid = tone === 'error';
> 
>   return { controlId, messageId: message ? `${controlId}-message` : undefined, invalid };
> }
> ```
> 
> Hmm, `useFieldControl` docblock mentions FieldTone reasoning — good.
> 
> Return type: explicit? The repo's components use inference. A hook returning an object literal — inference is fine.
> 
> Line width: the return line is long: `  return { controlId, messageId: message ? \`${controlId}-message\` : undefined, invalid };` = about 88 chars. OK <100. Let me count: 2 + "return { controlId, messageId: message ? `${controlId}-message` : undefined, invalid };" — "return { controlId, messageId: message ? " = 42; "`${controlId}-message`" = 22 → 64; " : undefined, invalid };" = 24 → 88; +2 = 90. Fine.
> 
> **File 3: `components/Field.tsx`** — unchanged? It already reads fine. The refactor doesn't need to change it (its own class strings are unique). Hmm — but should Field.tsx's message colour use a shared thing? No. Leave Field.tsx untouched! Good: fewer files touched.
> 
> Wait: does Field.tsx need any change? No. But my plan said "Field.tsx becomes the field family's one home" — that changed to a lib module. Field.tsx stays as is. Fine — I'll note that in the summary.
> 
> Hmm, but `useFieldControl` lives in lib while the wrapper is in components — is it worth also having Field.tsx *use* nothing new? Right, unchanged.
> 
> **File 4: `components/TextInput.tsx`**
> 
> ```tsx
> import type { InputHTMLAttributes } from 'react';
> 
> import { cn } from '../lib/cn';
> import { fieldControlClasses, useFieldControl } from '../lib/fieldControl';
> import { Field } from './Field';
> import type { FieldTone } from './Field';
> 
> interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
>   label: string;
>   /** What the field has to say — a hint, or the API's refusal. */
>   message?: string;
>   tone?: FieldTone;
> }
> 
> /**
>  * The shared text input (`specs/06`, "Shared components" and "Accessibility").
>  *
>  * The label, the message and the invalid state are wired here rather than in every form that uses
>  * it: a screen says where a field is required and what the API refused, and the input is what ties
>  * that message to the control it belongs to. A refusal is read off the accessible description and
>  * `aria-invalid`, so nothing outside the component has to know an element's id.
>  */
> export function TextInput({
>   label,
>   message,
>   tone = 'hint',
>   className,
>   id,
>   ...input
> }: TextInputProps) {
>   const { controlId, messageId, invalid } = useFieldControl(id, message, tone);
> 
>   return (
>     <Field id={controlId} label={label} message={message} messageId={messageId} tone={tone}>
>       <input
>         id={controlId}
>         aria-invalid={invalid || undefined}
>         aria-describedby={messageId}
>         className={cn(fieldControlClasses(invalid), 'placeholder:text-ink-muted', className)}
>         {...input}
>       />
>     </Field>
>   );
> }
> ```
> Check the class order change (disclose): base, focus, disabled, border-danger, placeholder (was base, placeholder, focus, disabled, border-danger).
> 
> Hmm, `aria-describedby={messageId}` where messageId is `string | undefined` — matches React's type. Good; identical rendered output (`messageId` was already `message ? messageId : undefined`).
> 
> Line lengths: `<Field id={controlId} label={label} message={message} messageId={messageId} tone={tone}>` = 4 + ... let me count: "<Field " 7 + "id={controlId} " 15 = 22 + "label={label} " 14 = 36 + "message={message} " 18 = 54 + "messageId={messageId} " 22 = 76 + "tone={tone}" 11 = 87 + ">" 1 = 88 + 4 indent = 92 < 100 ✓.
> 
> `className={cn(fieldControlClasses(invalid), 'placeholder:text-ink-muted', className)}` = 8 + 78 = 86 ✓.
> 
> `const { controlId, messageId, invalid } = useFieldControl(id, message, tone);` = 2+76=78 ✓.
> 
> Note: TextInput no longer imports `useId` from react → remove `import { useId } from 'react';`. And it keeps `import type { InputHTMLAttributes } from 'react';`.
> 
> **File 5: `components/Select.tsx`**
> 
> ```tsx
> import type { SelectHTMLAttributes } from 'react';
> 
> import { cn } from '../lib/cn';
> import { fieldControlClasses, useFieldControl } from '../lib/fieldControl';
> import { Field } from './Field';
> import type { FieldTone } from './Field';
> ...
> export function Select({ label, message, tone = 'hint', className, id, children, ...select }: SelectProps) {
>   const { controlId, messageId, invalid } = useFieldControl(id, message, tone);
> 
>   return (
>     <Field id={controlId} label={label} message={message} messageId={messageId} tone={tone}>
>       <select
>         id={controlId}
>         aria-invalid={invalid || undefined}
>         aria-describedby={messageId}
>         className={cn(fieldControlClasses(invalid), className)}
>         {...select}
>       >
>         {children}
>       </select>
>     </Field>
>   );
> }
> ```
> Select's rendered class order: current = base, focus, disabled, border-danger → new = base, focus, disabled, border-danger ✓ identical.
> 
> Note Select doesn't use `cn` currently? It does: `className={cn('w-full...', ..., invalid && 'border-danger', className)}`. After refactor it still needs `cn` for the caller's className. Keep the import.
> 
> Hmm: `fieldControlClasses(invalid)` returns a string; `cn(...)` joins. Fine.
> 
> Long line check: `export function Select({ label, message, tone = 'hint', className, id, children, ...select }: SelectProps) {` — current file already has this broken across lines (lines 22-30). Prettier broke the params across lines because >100. Let me keep the same multi-line shape as today:
> 
> ```tsx
> export function Select({
>   label,
>   message,
>   tone = 'hint',
>   className,
>   id,
>   children,
>   ...select
> }: SelectProps) {
> ```
> ✓ (unchanged from today).
> 
> **File 6: `components/Button.tsx`**
> 
> ```tsx
> import type { ButtonHTMLAttributes } from 'react';
> 
> import { cn } from '../lib/cn';
> import { FOCUS_RING } from '../lib/focusRing';
> 
> export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
> ...
>       className={cn(
>         'inline-flex items-center justify-center gap-2 rounded-field',
>         'px-4 py-2 text-body font-medium transition-colors',
>         FOCUS_RING,
>         // The button carries no border of its own, so the ring is lifted clear of the surface below it.
>         'focus-visible:ring-offset-2 focus-visible:ring-offset-page',
>         'disabled:cursor-not-allowed disabled:opacity-60',
>         VARIANTS[variant],
>         className,
>       )}
> ```
> Comment inside a cn() call — allowed and readable. Hmm, is a comment inside the argument list good style? It's fine. Or move the sentence into the docblock of Button:
> 
> ```
>  * The ring every focusable control wears ... the button adds the offset because it has no border
> ```
> Hmm. I think a short comment at the class is clearest. But maybe better: keep the class list without a comment and extend the component docblock:
> 
> "Focus is always visible and always the primary accent, and the button's own borderless surface is why the shared ring is lifted clear of the page here."
> 
> Hmm, that docblock sentence is a bit abstract. I'll do the inline comment inside the argument list — concise and next to what it explains:
> 
> ```tsx
>         // The button has no border of its own, so the shared ring is lifted clear of the surface.
>         'focus-visible:ring-offset-2 focus-visible:ring-offset-page',
> ```
> 
> Wait — careful about a subtlety: `focus-visible:ring-offset-2` requires `ring-offset-*` colour too, both present. ✓.
> 
> Now, is there any risk that `VARIANTS[variant]` line and `FOCUS_RING` ordering matters? No.
> 
> Now the decision log/tasks/docs come later (separate docs commit after the user commits the refactor).
> 
> Also: I must double check `useFieldControl` being called in a component whose `id` may be undefined — `useId()` always called, fine (hooks order stable).
> 
> One more: react-hooks lint might complain about a custom hook in a `lib/*.ts` file? No.
> 
> TS: `useId` from 'react' returns string. ✓
> 
> Also `noUnusedLocals` — TextInput no longer uses `useId`; remove the import ✓. Does TextInput still use `cn`? Yes ✓. Select uses `cn` ✓.
> 
> Let me also double check `FOCUS_RING` import path from `lib/fieldControl.ts`: `./focusRing` ✓.
> 
> Now about `import type { FieldTone } from '../components/Field';` — with `verbatimModuleSyntax: true`, a type-only import is emitted as nothing (and `isolatedModules` requires the explicit `type` keyword, which we have) ✓.
> 
> ESLint `@typescript-eslint/no-unsafe-*` etc. — nothing unsafe.
> 
> Does `tseslint.configs.recommendedTypeChecked` include `consistent-type-imports`? No (it's in stylistic). Fine.
> 
> Now, one question: does the repo's ESLint config complain about a *function* exported from a `.ts` file in lib? No rule about that.
> 
> Let me now write the three new/edited files. Order: create focusRing.ts, create fieldControl.ts, edit Button.tsx, TextInput.tsx, Select.tsx.
> 
> I'll batch multiple editor calls in one response: create focusRing.ts and fieldControl.ts (independent), and edit Button.tsx — hmm, careful: multiple editor calls in one response are allowed when non-overlapping regions/files. Let me do: focusRing.ts (create), fieldControl.ts (create). Then TextInput.tsx (rewrite), Select.tsx (rewrite), Button.tsx (edit). All independent files → can be batched. But writing whole files via old_text/new_text requires exact match; simpler to use editor with old_text being the whole content? I'd rather do targeted edits.
> 
> For TextInput.tsx, the changes: import block (remove useId import, add fieldControl import), body (replace derivation + Field props + input attributes + className). I'll do 2-3 targeted edits per file. Since edits within the same file must not overlap, and the tool requires old_text to match exactly once, I'll batch independent-file edits together but sequence edits within a file? Multiple edits to the *same* file in one response might conflict if the tool applies them independently on the same snapshot... Safer: batch edits across different files in one response; within one file, ensure regions are non-overlapping (they are: imports vs body). The instruction says "emit multiple editor calls together when editing different files or non-overlapping regions" — so non-overlapping regions in the same file are fine.
> 
> Let me construct the edits carefully.
> 
> ### Create `/Users/iamop/Projects/global/book-my-event/frontend/src/lib/focusRing.ts`
> 
> ```ts
> /**
>  * The foundation's one keyboard-focus treatment (`specs/06-frontend-app.md`, "Accessibility": focus is
>  * always visible, using the primary accent).
>  *
>  * Every control reachable by keyboard wears this ring, so it is stated once here rather than restated
>  * by each control that can be focused. A control with no border of its own may also lift the ring off
>  * the surface beneath it — the button does, with the two `focus-visible:ring-offset-*` classes it
>  * names itself — because that offset is about its own borderless surface rather than about the ring.
>  */
> export const FOCUS_RING =
>   'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none';
> ```
> 
> Hmm, note: the tokens live in index.css; the ring colour is `--color-primary` ✓.
> 
> ### Create `/Users/iamop/Projects/global/book-my-event/frontend/src/lib/fieldControl.ts`
> 
> As drafted.
> 
> ### Edit Button.tsx
> 
> old:
> ```
> import { cn } from '../lib/cn';
> ```
> new:
> ```
> import { cn } from '../lib/cn';
> import { FOCUS_RING } from '../lib/focusRing';
> ```
> 
> and old:
> ```
>         'px-4 py-2 text-body font-medium transition-colors',
>         'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
>         'focus-visible:ring-offset-page focus-visible:outline-none',
> ```
> Wait — actual current code:
> ```tsx
>         'px-4 py-2 text-body font-medium transition-colors',
>         'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
>         'focus-visible:ring-offset-page focus-visible:outline-none',
>         'disabled:cursor-not-allowed disabled:opacity-60',
> ```
> Hmm, from the read: lines 44-47:
> ```
>         'px-4 py-2 text-body font-medium transition-colors',
>         'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
>         'focus-visible:ring-offset-page focus-visible:outline-none',
>         'disabled:cursor-not-allowed disabled:opacity-60',
> ```
> Let me re-check the exact read output:
> ```
> 42 |       className={cn(
> 43 |         'inline-flex items-center justify-center gap-2 rounded-field',
> 44 |         'px-4 py-2 text-body font-medium transition-colors',
> 45 |         'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
> 46 |         'focus-visible:ring-offset-page focus-visible:outline-none',
> 47 |         'disabled:cursor-not-allowed disabled:opacity-60',
> 48 |         VARIANTS[variant],
> ```
> Yes. So old_text for lines 45-46:
> ```
>         'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
>         'focus-visible:ring-offset-page focus-visible:outline-none',
> ```
> new_text:
> ```
>         FOCUS_RING,
>         // The button has no border of its own, so the shared ring is lifted clear of the surface.
>         'focus-visible:ring-offset-2 focus-visible:ring-offset-page',
> ```
> ✓
> 
> ### Edit TextInput.tsx
> 
> Edit 1 (imports):
> old:
> ```
> import { useId } from 'react';
> import type { InputHTMLAttributes } from 'react';
> 
> import { cn } from '../lib/cn';
> import { Field } from './Field';
> import type { FieldTone } from './Field';
> ```
> new:
> ```
> import type { InputHTMLAttributes } from 'react';
> 
> import { cn } from '../lib/cn';
> import { fieldControlClasses, useFieldControl } from '../lib/fieldControl';
> import { Field } from './Field';
> import type { FieldTone } from './Field';
> ```
> 
> Edit 2 (body):
> old:
> ```
>   const generatedId = useId();
>   const inputId = id ?? generatedId;
>   const messageId = `${inputId}-message`;
>   const invalid = tone === 'error';
> 
>   return (
>     <Field
>       id={inputId}
>       label={label}
>       message={message}
>       messageId={message ? messageId : undefined}
>       tone={tone}
>     >
>       <input
>         id={inputId}
>         aria-invalid={invalid || undefined}
>         aria-describedby={message ? messageId : undefined}
>         className={cn(
>           'w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink',
>           'placeholder:text-ink-muted',
>           'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
>           'disabled:cursor-not-allowed disabled:opacity-60',
>           invalid && 'border-danger',
>           className,
>         )}
>         {...input}
>       />
>     </Field>
>   );
> ```
> new:
> ```
>   const { controlId, messageId, invalid } = useFieldControl(id, message, tone);
> 
>   return (
>     <Field id={controlId} label={label} message={message} messageId={messageId} tone={tone}>
>       <input
>         id={controlId}
>         aria-invalid={invalid || undefined}
>         aria-describedby={messageId}
>         className={cn(fieldControlClasses(invalid), 'placeholder:text-ink-muted', className)}
>         {...input}
>       />
>     </Field>
>   );
> ```
> 
> Wait: the `<Field ...>` one-liner — check prettier: 92 chars incl. indentation ✓ stays one line (prettier JSX formatting: it keeps attributes on one line if it fits).
> 
> ### Edit Select.tsx
> 
> Edit 1 (imports): same shape.
> Edit 2 (body):
> old:
> ```
>   const generatedId = useId();
>   const selectId = id ?? generatedId;
>   const messageId = `${selectId}-message`;
>   const invalid = tone === 'error';
> 
>   return (
>     <Field
>       id={selectId}
>       label={label}
>       message={message}
>       messageId={message ? messageId : undefined}
>       tone={tone}
>     >
>       <select
>         id={selectId}
>         aria-invalid={invalid || undefined}
>         aria-describedby={message ? messageId : undefined}
>         className={cn(
>           'w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink',
>           'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
>           'disabled:cursor-not-allowed disabled:opacity-60',
>           invalid && 'border-danger',
>           className,
>         )}
>         {...select}
>       >
>         {children}
>       </select>
>     </Field>
>   );
> ```
> new:
> ```
>   const { controlId, messageId, invalid } = useFieldControl(id, message, tone);
> 
>   return (
>     <Field id={controlId} label={label} message={message} messageId={messageId} tone={tone}>
>       <select
>         id={controlId}
>         aria-invalid={invalid || undefined}
>         aria-describedby={messageId}
>         className={cn(fieldControlClasses(invalid), className)}
>         {...select}
>       >
>         {children}
>       </select>
>     </Field>
>   );
> ```
> 
> Also: the two components' docblocks mention "The label, the message and the invalid state are wired here rather than in every form that uses it" — still true. Maybe add a sentence noting the shared look/wiring comes from `lib/fieldControl.ts`? The docblock says "are wired here" — hmm, now they're wired in the helper. Let me adjust the docblocks lightly so they don't misstate:
> 
> TextInput docblock currently:
> ```
>  * The shared text input (`specs/06`, "Shared components" and "Accessibility").
>  *
>  * The label, the message and the invalid state are wired here rather than in every form that uses
>  * it: a screen says where a field is required and what the API refused, and the input is what ties
>  * that message to the control it belongs to. A refusal is read off the accessible description and
>  * `aria-invalid`, so nothing outside the component has to know an element's id.
> ```
> That's still accurate-ish: the input ties the message via aria-describedby. The "wired here rather than in every form" holds. I could add: "The shared look and the id wiring come from `lib/fieldControl.ts`, so the select beside it states exactly the same." Hmm — adding a sentence per file: is that worth it? A small note helps a reader know where the classes are. I'll adjust minimally:
> 
> TextInput: add to the last sentence: "..., so nothing outside the component has to know an element's id; the look it shares with the select, and the ids it is wired with, come from `lib/fieldControl.ts`."
> 
> Hmm, that's wordy. Maybe simpler: "Its look and its wiring are shared with the select (`lib/fieldControl.ts`), so the two state themselves alike." Let me write:
> 
> ```
>  * The label, the message and the invalid state are wired here rather than in every form that uses
>  * it: a screen says where a field is required and what the API refused, and the input is what ties
>  * that message to the control it belongs to. A refusal is read off the accessible description and
>  * `aria-invalid`, so nothing outside the component has to know an element's id, and the look and the
>  * wiring the input shares with the select live in `lib/fieldControl.ts`.
> ```
> Good.
> 
> Select's docblock:
> ```
>  * It states itself exactly as a text input does — a label, an optional message, an invalid state —
>  * which is what lets a form treat the two alike, while the options stay the caller's: the filter bar
>  * and the event form each name their own choices.
> ```
> Add: "; the look and the wiring they share live in `lib/fieldControl.ts`" — hmm, maybe append a sentence: "The look and the wiring it shares with the text input live in `lib/fieldControl.ts`." Let me write it as an added final sentence.
> 
> OK. Should I edit the docblocks at all? It's a refactor; updating prose that could now mislead is appropriate (previous refactors in this repo did "corrected the two comments the Green had made stale"). Yes, do it.
> 
> Now, let me also double check: does anything else import these components? No pages yet.
> 
> Let me write the edits now. I'll do it in two batches: creates (2 files) + Button edit; then TextInput and Select (edits). Actually all 5 can go in one response as they're different files (and non-overlapping regions within each). But too many calls at once risks a partial failure. I'll do: batch 1 = create focusRing.ts, create fieldControl.ts, edit Button.tsx (2 edits). batch 2 = TextInput (3 edits: imports, docblock, body) and Select (3 edits).
> 
> Hmm, TextInput docblock edit + imports edit are adjacent but non-overlapping (docblock is lines 15-22, imports 1-6) ✓.
> 
> Let me write batch 1.
> 
> For the fieldControl.ts file content, final:
> 
> ```ts
> import { useId } from 'react';
> 
> import type { FieldTone } from '../components/Field';
> import { cn } from './cn';
> import { FOCUS_RING } from './focusRing';
> 
> /**
>  * The look every control inside a `Field` wears (`specs/06`, "Shared components").
>  *
>  * The wrapper in `components/Field.tsx` owns the label and the message; this is the other half of the
>  * same treatment — how the control itself is drawn, and how it shows that it is the field a message
>  * is about. Stating it once is what keeps a text input and a select looking alike, and it is what
>  * puts the refusal border in one place rather than in each control.
>  */
> export function fieldControlClasses(invalid: boolean): string {
>   return cn(
>     'w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink',
>     FOCUS_RING,
>     'disabled:cursor-not-allowed disabled:opacity-60',
>     invalid && 'border-danger',
>   );
> }
> 
> /**
>  * The ids and the state a control inside a `Field` is wired with (`specs/06`, "Accessibility").
>  *
>  * The label points at the control and the message describes it, so the two ids have to agree, and the
>  * message's id exists only when there is a message to describe the control with. Deriving them here
>  * means a control states nothing about its own wiring: it hands the ids back to the wrapper and
>  * describes itself with them, and the rule that a refusal is a `tone` of `error` is read once.
>  *
>  * `FieldTone` is imported from the wrapper's module rather than declared again, because the tone
>  * describes the message the wrapper renders; being a type, the import adds nothing to the bundle.
>  */
> export function useFieldControl(id: string | undefined, message: string | undefined, tone: FieldTone) {
> ```
> 
> Hmm, the signature line is too long: `export function useFieldControl(id: string | undefined, message: string | undefined, tone: FieldTone) {` = let me count roughly: "export function useFieldControl(" 33 + "id: string | undefined, " 24 = 57 + "message: string | undefined, " 29 = 86 + "tone: FieldTone" 15 = 101 + ") {" 3 = 104 > 100. Prettier would break to:
> ```ts
> export function useFieldControl(
>   id: string | undefined,
>   message: string | undefined,
>   tone: FieldTone,
> ) {
> ```
> Use that.
> 
> Also should the docblock mention where it lives (lib) per the decision? Fine as written.
> 
> Return line: `  return { controlId, messageId: message ? \`${controlId}-message\` : undefined, invalid };` — 90 chars ✓.
> 
> Wait, careful: inside the editor tool, backticks in new_text are fine (no shell involved).
> 
> One more consideration on the hook name: `useFieldControl` — used as `const { controlId, messageId, invalid } = useFieldControl(id, message, tone);`.
> 
> Alright, and the react-refresh rule: `lib/fieldControl.ts` is `.ts`, not scanned ✓. `lib/focusRing.ts` is `.ts` ✓.
> 
> Let me write.

Verification of that rule settled the design: `react-refresh/only-export-components` (enabled via `react-refresh.configs.vite`, `allowConstantExport: true`) only scans `.tsx` files, and reports any export whose name is not capitalised — so a helper or hook exported from `Field.tsx` **would** be a lint error. That means the field family's non-component half belongs in `src/lib/` (a `.ts` module), which also matches the logged decision that `src/components/` stays "components and their suites".

Writing the three files:



**▶ editor** `{"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/lib/focusRing.ts", "new_text": "/**\n * The foundation's one keyboard-focus treatment (ˋspecs/06-frontend-app.mdˋ, \"Accessibility\": focus is\n * always visible, using the primary accent).\n *\n * Every control that can be reached by keyboard wears this ring, so it is stated once here rather than\n * restated by each control that can be focused. A control with no border of its own may also lift the\n * ring clear of the surface beneath it — the button does, with the two ˋfocus-visible:ring-offset-*ˋ\n * classes it names itself — because that offset is about its own borderless surface, not about the\n * ring.\n */\nexport const FOCUS_RING =\n  'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none';\n"}`

**▶ editor** `{"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/lib/fieldControl.ts", "new_text": "import { useId } from 'react';\n\nimport type { FieldTone } from '../components/Field';\nimport { cn } from './cn';\nimport { FOCUS_RING } from './focusRing';\n\n/**\n * The look every control inside a ˋFieldˋ wears (ˋspecs/06ˋ, \"Shared components\").\n *\n * The wrapper in ˋcomponents/Field.tsxˋ owns the label and the message; this is the other half of the\n * same treatment — how the control itself is drawn, and how it shows that it is the field a message is\n * about. Stating it once is what keeps a text input and a select looking alike, and it is what puts\n * the refusal border in one place rather than in each control.\n */\nexport function fieldControlClasses(invalid: boolean): string {\n  return cn(\n    'w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink',\n    FOCUS_RING,\n    'disabled:cursor-not-allowed disabled:opacity-60',\n    invalid && 'border-danger',\n  );\n}\n\n/**\n * The ids and the state a control inside a ˋFieldˋ is wired with (ˋspecs/06ˋ, \"Accessibility\").\n *\n * The label points at the control and the message describes it, so the two ids have to agree, and the\n * message's id exists only when there is a message to describe the control with. Deriving them here\n * means a control states nothing about its own wiring: it hands the ids back to the wrapper and\n * describes itself with them, and the rule that a refusal is a ˋtoneˋ of ˋerrorˋ is read once.\n *\n * ˋFieldToneˋ is imported from the wrapper's module rather than declared again, because the tone\n * describes the message the wrapper renders; being a type, the import adds nothing to the bundle.\n */\nexport function useFieldControl(\n  id: string | undefined,\n  message: string | undefined,\n  tone: FieldTone,\n) {\n  const generatedId = useId();\n  const controlId = id ?? generatedId;\n  const invalid = tone === 'error';\n\n  return { controlId, messageId: message ? ˋ${controlId}-messageˋ : undefined, invalid };\n}\n"}`

**▶ editor** `{"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/Button.tsx", "old_text": "import { cn } from '../lib/cn';", "new_text": "import { cn } from '../lib/cn';\nimport { FOCUS_RING } from '../lib/focusRing';"}`

**▶ editor** `{"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/Button.tsx", "old_text": "        'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',\n        'focus-visible:ring-offset-page focus-visible:outline-none',", "new_text": "        FOCUS_RING,\n        // The button has no border of its own, so the shared ring is lifted clear of the surface.\n        'focus-visible:ring-offset-2 focus-visible:ring-offset-page',"}`

### Tool · 2026-12-12 21:40:40

*result · 218 chars*

```text
{"query":"edit:/Users/iamop/Projects/global/book-my-event/frontend/src/lib/focusRing.ts","result":"File created successfully at: /Users/iamop/Projects/global/book-my-event/frontend/src/lib/focusRing.ts","success":true}
```

### Tool · 2026-12-12 21:40:41

*result · 224 chars*

```text
{"query":"edit:/Users/iamop/Projects/global/book-my-event/frontend/src/lib/fieldControl.ts","result":"File created successfully at: /Users/iamop/Projects/global/book-my-event/frontend/src/lib/fieldControl.ts","success":true}
```

### Tool · 2026-12-12 21:40:43

*result · 271 chars*

````text
{"query":"edit:/Users/iamop/Projects/global/book-my-event/frontend/src/components/Button.tsx","result":"Edited /Users/iamop/Projects/global/book-my-event/frontend/src/components/Button.tsx\n```diff\n+4: import { FOCUS_RING } from '../lib/focusRing';\n```","success":true}
````

### Tool · 2026-12-12 21:40:45

*result · 594 chars*

````text
{"query":"edit:/Users/iamop/Projects/global/book-my-event/frontend/src/components/Button.tsx","result":"Edited /Users/iamop/Projects/global/book-my-event/frontend/src/components/Button.tsx\n```diff\n-46:         'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',\n-47:         'focus-visible:ring-offset-page focus-visible:outline-none',\n+46:         FOCUS_RING,\n+47:         // The button has no border of its own, so the shared ring is lifted clear of the surface.\n+48:         'focus-visible:ring-offset-2 focus-visible:ring-offset-page',\n```","success":true}
````

### Assistant · 2026-12-12 21:40:57 · deepseek/deepseek-v4.1-flash

> **thinking:** Now edit TextInput.tsx and Select.tsx.
> 
> TextInput: 3 edits (imports, docblock, body).
> Select: 3 edits (imports, docblock, body).
> 
> Let me write them all in one response (non-overlapping within each file).
> 
> TextInput imports old:
> ```
> import { useId } from 'react';
> import type { InputHTMLAttributes } from 'react';
> 
> import { cn } from '../lib/cn';
> import { Field } from './Field';
> import type { FieldTone } from './Field';
> ```
> new:
> ```
> import type { InputHTMLAttributes } from 'react';
> 
> import { cn } from '../lib/cn';
> import { fieldControlClasses, useFieldControl } from '../lib/fieldControl';
> import { Field } from './Field';
> import type { FieldTone } from './Field';
> ```
> 
> Docblock old:
> ```
>  * that message to the control it belongs to. A refusal is read off the accessible description and
>  * `aria-invalid`, so nothing outside the component has to know an element's id.
>  */
> ```
> new:
> ```
>  * that message to the control it belongs to. A refusal is read off the accessible description and
>  * `aria-invalid`, so nothing outside the component has to know an element's id, and the look and the
>  * wiring the input shares with the select live in `lib/fieldControl.ts`.
>  */
> ```
> Careful: `aria-invalid` at the start of a line inside a docblock — the docblock comment begins " * `aria-invalid`," which contains a backtick — that's inside a comment, fine. But `*/` — no issue.
> 
> Hmm, watch out: this old_text ends with `*/` and starts a new block... it appears once ✓.
> 
> Select docblock old:
> ```
>  * A select states itself exactly as a text input does — a label, an optional message, an invalid
>  * state — which is what lets a form treat the two alike, while the options stay the caller's: the
>  * filter bar and the event form each name their own choices.
>  */
> ```
> Hmm, exact text from read:
> ```
> 15 |  * The shared select (`specs/06`, "Shared components").
> 16 |  *
> 17 |  * It states itself exactly as a text input does — a label, an optional message, an invalid state —
> 18 |  * which is what lets a form treat the two alike, while the options stay the caller's: the filter bar
> 19 |  * and the event form each name their own choices.
> 20 |  */
> ```
> new:
> ```
>  * It states itself exactly as a text input does — a label, an optional message, an invalid state —
>  * which is what lets a form treat the two alike, while the options stay the caller's: the filter bar
>  * and the event form each name their own choices. The look and the wiring the two share live in
>  * `lib/fieldControl.ts`.
>  */
> ```
> 
> Now the bodies. TextInput body old text as read (lines 31-58):
> ```
>   const generatedId = useId();
>   const inputId = id ?? generatedId;
>   const messageId = `${inputId}-message`;
>   const invalid = tone === 'error';
> 
>   return (
>     <Field
>       id={inputId}
>       label={label}
>       message={message}
>       messageId={message ? messageId : undefined}
>       tone={tone}
>     >
>       <input
>         id={inputId}
>         aria-invalid={invalid || undefined}
>         aria-describedby={message ? messageId : undefined}
>         className={cn(
>           'w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink',
>           'placeholder:text-ink-muted',
>           'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
>           'disabled:cursor-not-allowed disabled:opacity-60',
>           invalid && 'border-danger',
>           className,
>         )}
>         {...input}
>       />
>     </Field>
>   );
> ```
> new:
> ```
>   const { controlId, messageId, invalid } = useFieldControl(id, message, tone);
> 
>   return (
>     <Field id={controlId} label={label} message={message} messageId={messageId} tone={tone}>
>       <input
>         id={controlId}
>         aria-invalid={invalid || undefined}
>         aria-describedby={messageId}
>         className={cn(fieldControlClasses(invalid), 'placeholder:text-ink-muted', className)}
>         {...input}
>       />
>     </Field>
>   );
> ```
> 
> Select body old (lines 31-59):
> ```
>   const generatedId = useId();
>   const selectId = id ?? generatedId;
>   const messageId = `${selectId}-message`;
>   const invalid = tone === 'error';
> 
>   return (
>     <Field
>       id={selectId}
>       label={label}
>       message={message}
>       messageId={message ? messageId : undefined}
>       tone={tone}
>     >
>       <select
>         id={selectId}
>         aria-invalid={invalid || undefined}
>         aria-describedby={message ? messageId : undefined}
>         className={cn(
>           'w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink',
>           'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
>           'disabled:cursor-not-allowed disabled:opacity-60',
>           invalid && 'border-danger',
>           className,
>         )}
>         {...select}
>       >
>         {children}
>       </select>
>     </Field>
>   );
> ```
> new:
> ```
>   const { controlId, messageId, invalid } = useFieldControl(id, message, tone);
> 
>   return (
>     <Field id={controlId} label={label} message={message} messageId={messageId} tone={tone}>
>       <select
>         id={controlId}
>         aria-invalid={invalid || undefined}
>         aria-describedby={messageId}
>         className={cn(fieldControlClasses(invalid), className)}
>         {...select}
>       >
>         {children}
>       </select>
>     </Field>
>   );
> ```
> 
> Also Select's imports:
> old:
> ```
> import { useId } from 'react';
> import type { SelectHTMLAttributes } from 'react';
> 
> import { cn } from '../lib/cn';
> import { Field } from './Field';
> import type { FieldTone } from './Field';
> ```
> new:
> ```
> import type { SelectHTMLAttributes } from 'react';
> 
> import { cn } from '../lib/cn';
> import { fieldControlClasses, useFieldControl } from '../lib/fieldControl';
> import { Field } from './Field';
> import type { FieldTone } from './Field';
> ```
> 
> Six editor calls in one response. Let me go.

Now the two controls — imports, the docblock sentence that guessed where the wiring lives, and the body:



**▶ editor** `{"new_text": "import type { InputHTMLAttributes } from 'react';\n\nimport { cn } from '../lib/cn';\nimport { fieldControlClasses, useFieldControl } from '../lib/fieldControl';\nimport { Field } from './Field';\nimport type { FieldTone } from './Field';", "old_text": "import { useId } from 'react';\nimport type { InputHTMLAttributes } from 'react';\n\nimport { cn } from '../lib/cn';\nimport { Field } from './Field';\nimport type { FieldTone } from './Field';", "path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/TextInput.tsx"}`

**▶ editor** `{"new_text": " * that message to the control it belongs to. A refusal is read off the accessible description and\n * ˋaria-invalidˋ, so nothing outside the component has to know an element's id, and the look and the\n * wiring the input shares with the select live in ˋlib/fieldControl.tsˋ.\n */", "old_text": " * that message to the control it belongs to. A refusal is read off the accessible description and\n * ˋaria-invalidˋ, so nothing outside the component has to know an element's id.\n */", "path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/TextInput.tsx"}`

**▶ editor** `{"new_text": "  const { controlId, messageId, invalid } = useFieldControl(id, message, tone);\n\n  return (\n    <Field id={controlId} label={label} message={message} messageId={messageId} tone={tone}>\n      <input\n        id={controlId}\n        aria-invalid={invalid || undefined}\n        aria-describedby={messageId}\n        className={cn(fieldControlClasses(invalid), 'placeholder:text-ink-muted', className)}\n        {...input}\n      />\n    </Field>\n  );", "old_text": "  const generatedId = useId();\n  const inputId = id ?? generatedId;\n  const messageId = ˋ${inputId}-messageˋ;\n  const invalid = tone === 'error';\n\n  return (\n    <Field\n      id={inputId}\n      label={label}\n      message={message}\n      messageId={message ? messageId : undefined}\n      tone={tone}\n    >\n      <input\n        id={inputId}\n        aria-invalid={invalid || undefined}\n        aria-describedby={message ? messageId : undefined}\n        className={cn(\n          'w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink',\n          'placeholder:text-ink-muted',\n          'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',\n          'disabled:cursor-not-allowed disabled:opacity-60',\n          invalid && 'border-danger',\n          className,\n        )}\n        {...input}\n      />\n    </Field>\n  );", "path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/TextInput.tsx"}`

**▶ editor** `{"new_text": "import type { SelectHTMLAttributes } from 'react';\n\nimport { cn } from '../lib/cn';\nimport { fieldControlClasses, useFieldControl } from '../lib/fieldControl';\nimport { Field } from './Field';\nimport type { FieldTone } from './Field';", "old_text": "import { useId } from 'react';\nimport type { SelectHTMLAttributes } from 'react';\n\nimport { cn } from '../lib/cn';\nimport { Field } from './Field';\nimport type { FieldTone } from './Field';", "path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/Select.tsx"}`

**▶ editor** `{"new_text": " * which is what lets a form treat the two alike, while the options stay the caller's: the filter bar\n * and the event form each name their own choices. The look and the wiring the two share live in\n * ˋlib/fieldControl.tsˋ.\n */", "old_text": " * which is what lets a form treat the two alike, while the options stay the caller's: the filter bar\n * and the event form each name their own choices.\n */", "path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/Select.tsx"}`

**▶ editor** `{"new_text": "  const { controlId, messageId, invalid } = useFieldControl(id, message, tone);\n\n  return (\n    <Field id={controlId} label={label} message={message} messageId={messageId} tone={tone}>\n      <select\n        id={controlId}\n        aria-invalid={invalid || undefined}\n        aria-describedby={messageId}\n        className={cn(fieldControlClasses(invalid), className)}\n        {...select}\n      >\n        {children}\n      </select>\n    </Field>\n  );", "old_text": "  const generatedId = useId();\n  const selectId = id ?? generatedId;\n  const messageId = ˋ${selectId}-messageˋ;\n  const invalid = tone === 'error';\n\n  return (\n    <Field\n      id={selectId}\n      label={label}\n      message={message}\n      messageId={message ? messageId : undefined}\n      tone={tone}\n    >\n      <select\n        id={selectId}\n        aria-invalid={invalid || undefined}\n        aria-describedby={message ? messageId : undefined}\n        className={cn(\n          'w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink',\n          'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',\n          'disabled:cursor-not-allowed disabled:opacity-60',\n          invalid && 'border-danger',\n          className,\n        )}\n        {...select}\n      >\n        {children}\n      </select>\n    </Field>\n  );", "path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/Select.tsx"}`

### Tool · 2026-12-12 21:40:59

*result · 538 chars*

````text
{"query":"edit:/Users/iamop/Projects/global/book-my-event/frontend/src/components/TextInput.tsx","result":"Edited /Users/iamop/Projects/global/book-my-event/frontend/src/components/TextInput.tsx\n```diff\n-1: import { useId } from 'react';\n-2: import type { InputHTMLAttributes } from 'react';\n-3: \n-4: import { cn } from '../lib/cn';\n+1: import type { InputHTMLAttributes } from 'react';\n+2: \n+3: import { cn } from '../lib/cn';\n+4: import { fieldControlClasses, useFieldControl } from '../lib/fieldControl';\n```","success":true}
````

### Tool · 2026-12-12 21:41:00

*result · 500 chars*

````text
{"query":"edit:/Users/iamop/Projects/global/book-my-event/frontend/src/components/TextInput.tsx","result":"Edited /Users/iamop/Projects/global/book-my-event/frontend/src/components/TextInput.tsx\n```diff\n-21:  * `aria-invalid`, so nothing outside the component has to know an element's id.\n+21:  * `aria-invalid`, so nothing outside the component has to know an element's id, and the look and the\n+22:  * wiring the input shares with the select live in `lib/fieldControl.ts`.\n```","success":true}
````

### Tool · 2026-12-12 21:41:02

*result · 1,641 chars*

````text
{"query":"edit:/Users/iamop/Projects/global/book-my-event/frontend/src/components/TextInput.tsx","result":"Edited /Users/iamop/Projects/global/book-my-event/frontend/src/components/TextInput.tsx\n```diff\n-32:   const generatedId = useId();\n-33:   const inputId = id ?? generatedId;\n-34:   const messageId = `${inputId}-message`;\n-35:   const invalid = tone === 'error';\n-36: \n-37:   return (\n-38:     <Field\n-39:       id={inputId}\n-40:       label={label}\n-41:       message={message}\n-42:       messageId={message ? messageId : undefined}\n-43:       tone={tone}\n-44:     >\n-45:       <input\n-46:         id={inputId}\n-47:         aria-invalid={invalid || undefined}\n-48:         aria-describedby={message ? messageId : undefined}\n-49:         className={cn(\n-50:           'w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink',\n-51:           'placeholder:text-ink-muted',\n-52:           'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',\n-53:           'disabled:cursor-not-allowed disabled:opacity-60',\n-54:           invalid && 'border-danger',\n-55:           className,\n-56:         )}\n+32:   const { controlId, messageId, invalid } = useFieldControl(id, message, tone);\n+33: \n+34:   return (\n+35:     <Field id={controlId} label={label} message={message} messageId={messageId} tone={tone}>\n+36:       <input\n+37:         id={controlId}\n+38:         aria-invalid={invalid || undefined}\n+39:         aria-describedby={messageId}\n+40:         className={cn(fieldControlClasses(invalid), 'placeholder:text-ink-muted', className)}\n```","success":true}
````

### Tool · 2026-12-12 21:41:04

*result · 534 chars*

````text
{"query":"edit:/Users/iamop/Projects/global/book-my-event/frontend/src/components/Select.tsx","result":"Edited /Users/iamop/Projects/global/book-my-event/frontend/src/components/Select.tsx\n```diff\n-1: import { useId } from 'react';\n-2: import type { SelectHTMLAttributes } from 'react';\n-3: \n-4: import { cn } from '../lib/cn';\n+1: import type { SelectHTMLAttributes } from 'react';\n+2: \n+3: import { cn } from '../lib/cn';\n+4: import { fieldControlClasses, useFieldControl } from '../lib/fieldControl';\n```","success":true}
````

### Tool · 2026-12-12 21:41:05

*result · 411 chars*

````text
{"query":"edit:/Users/iamop/Projects/global/book-my-event/frontend/src/components/Select.tsx","result":"Edited /Users/iamop/Projects/global/book-my-event/frontend/src/components/Select.tsx\n```diff\n-20:  * and the event form each name their own choices.\n+20:  * and the event form each name their own choices. The look and the wiring the two share live in\n+21:  * `lib/fieldControl.ts`.\n```","success":true}
````

### Tool · 2026-12-12 21:41:07

*result · 1,565 chars*

````text
{"query":"edit:/Users/iamop/Projects/global/book-my-event/frontend/src/components/Select.tsx","result":"Edited /Users/iamop/Projects/global/book-my-event/frontend/src/components/Select.tsx\n```diff\n-32:   const generatedId = useId();\n-33:   const selectId = id ?? generatedId;\n-34:   const messageId = `${selectId}-message`;\n-35:   const invalid = tone === 'error';\n-36: \n-37:   return (\n-38:     <Field\n-39:       id={selectId}\n-40:       label={label}\n-41:       message={message}\n-42:       messageId={message ? messageId : undefined}\n-43:       tone={tone}\n-44:     >\n-45:       <select\n-46:         id={selectId}\n-47:         aria-invalid={invalid || undefined}\n-48:         aria-describedby={message ? messageId : undefined}\n-49:         className={cn(\n-50:           'w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink',\n-51:           'focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',\n-52:           'disabled:cursor-not-allowed disabled:opacity-60',\n-53:           invalid && 'border-danger',\n-54:           className,\n-55:         )}\n+32:   const { controlId, messageId, invalid } = useFieldControl(id, message, tone);\n+33: \n+34:   return (\n+35:     <Field id={controlId} label={label} message={message} messageId={messageId} tone={tone}>\n+36:       <select\n+37:         id={controlId}\n+38:         aria-invalid={invalid || undefined}\n+39:         aria-describedby={messageId}\n+40:         className={cn(fieldControlClasses(invalid), className)}\n```","success":true}
````

### Assistant · 2026-12-12 21:41:10 · deepseek/deepseek-v4.1-flash

> **thinking:** Now verify all five files read correctly, and confirm no remaining duplicated strings. Let me read the four touched files (Button, TextInput, Select) and the two new ones, and also grep the components folder for the old strings to confirm they exist only in the lib modules.
> 
> Let me use read_files for the five files, plus a search_codebase for the duplicated class strings to prove single-home. search_codebase is a repo-wide regex search (may include node_modules? It says codebase; likely respects gitignore. Risky/noisy). Better: use codebase-memory search_code (graph-ranked text search) — it indexes the repo (excluding node_modules). Let me use `codebase-memory-mcp__search_code` with pattern 'focus-visible:ring-2' and 'w-full rounded-field border border-line' to see all occurrences. That's an evidence check per the MCP rules.
> 
> Let me batch: read the 5 files + two searches.

Now verifying the result — reading every touched file and searching the tree for the strings that should now have exactly one home.



**▶ read_files** `{"files": [{"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/lib/focusRing.ts"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/lib/fieldControl.ts"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/Button.tsx"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/TextInput.tsx"}, {"path": "/Users/iamop/Projects/global/book-my-event/frontend/src/components/Select.tsx"}]}`

**▶ codebase-memory-mcp__search_code** `{"pattern": "focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none", "project": "Users-iamop-Projects-global-book-my-event", "mode": "compact", "limit": 20}`

**▶ codebase-memory-mcp__search_code** `{"pattern": "w-full rounded-field border border-line bg-field px-3 py-2 text-body text-ink", "project": "Users-iamop-Projects-global-book-my-event", "mode": "compact", "limit": 20}`

### Tool · 2026-12-12 21:41:10

*result · 4 chars*

```text

```

### Tool · 2026-12-12 21:41:10

*result · 602 chars*

```text
{"content":[{"type":"text","text":"results: 1  (cols: qn label file lines matches matches_omitted in out)\n  Users-iamop-Projects-global-book-my-event.frontend.src.lib.focusRing.FOCUS_RING Variable frontend/src/lib/focusRing.ts 11-12 \"12\" 0 0 0\ndirectories: 1  (cols: dir hits)\n  frontend/ 1\ntotal_grep_matches: 1\ntotal_results: 1\nraw_match_count: 0\ntotal_relation: eq\nresult_offset: 0\nresults_returned: 1\nhas_more: false\nraw_returned: 0\nraw_has_more: false\ndirectories_total: 1\ndirectories_returned: 1\ndirectories_has_more: false\ntruncated: false\nelapsed_ms: 16\n"}],"isError":false}
```

### Tool · 2026-12-12 21:41:10

*result · 617 chars*

```text
{"content":[{"type":"text","text":"results: 1  (cols: qn label file lines matches matches_omitted in out)\n  Users-iamop-Projects-global-book-my-event.frontend.src.lib.fieldControl.fieldControlClasses Function frontend/src/lib/fieldControl.ts 15-22 \"17\" 0 0 1\ndirectories: 1  (cols: dir hits)\n  frontend/ 1\ntotal_grep_matches: 1\ntotal_results: 1\nraw_match_count: 0\ntotal_relation: eq\nresult_offset: 0\nresults_returned: 1\nhas_more: false\nraw_returned: 0\nraw_has_more: false\ndirectories_total: 1\ndirectories_returned: 1\ndirectories_has_more: false\ntruncated: false\nelapsed_ms: 11\n"}],"isError":false}
```

### Assistant · 2026-12-12 21:41:18 · deepseek/deepseek-v4.1-flash

> **thinking:** Both searches show exactly one occurrence each (in the new lib modules) — though note the search index may be stale for new files; it found the new files, so the index apparently picked them up (or search_code greps live files). Interesting: it found `focusRing.ts` and `fieldControl.ts` which were just created — so search_code likely does a live scan. Good evidence: the focus ring string exists once in the tree, and the field control base string once.
> 
> Hmm, wait — one issue: the search for the ring string matched only focusRing.ts. But the Button also used to contain `focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2` as a *substring-continuation*... my search pattern was the exact `focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none` string, which Button no longer contains in that exact form (it now contains FOCUS_RING via interpolation, plus the offsets). Good.
> 
> But the Button's class line in the source is `'focus-visible:ring-offset-2 focus-visible:ring-offset-page'` — no full ring. ✓
> 
> Also TextInput/Select no longer contain the base string ✓.
> 
> Now, potential concerns to double check:
> 
> 1. `disabled:cursor-not-allowed disabled:opacity-60` and `border-danger` also appear in Button/Notice? Button has `disabled:cursor-not-allowed disabled:opacity-60` — my earlier inventory noted that too (also in field controls). Should the button share that "disabled" fragment? Hmm — it's a two-utility string used in Button and in fieldControlClasses. Is that duplication worth a third constant? It's `disabled:cursor-not-allowed disabled:opacity-60` in 2 places (Button + fieldControlClasses). Hmm. It's a "disabled treatment"... Interesting: the original plan didn't include it (I didn't flag it). The user approved A+B+C. Adding a 4th shared constant now would be scope expansion beyond approval. Leave it; maybe mention it as observed-but-not-taken (or not mention? Better to mention briefly as a deliberate exclusion? It could look like an oversight). I'll mention it in the summary as knowingly left (a two-utility fragment; hoisting it would create a constant for something that isn't a treatment). Hmm, the earlier inventory I presented listed "small fragments (`inline-flex items-center`, `rounded-field`)" as deliberately left — `disabled:...` falls in the same category. I'll note it.
> 
> 2. Does anything still import `useId` unused? TextInput/Select no longer import react at all except types ✓. `cn` still used in both ✓ (TextInput and Select both call cn).
> 
> 3. Select's `cn(fieldControlClasses(invalid), className)` — fine.
> 
> 4. `noUnusedLocals`: all good.
> 
> 5. Type-check concern: `useFieldControl` return type inferred as `{ controlId: string; messageId: string | undefined; invalid: boolean }` ✓.
> 
> 6. Import order in fieldControl.ts: `import type { FieldTone } from '../components/Field';` then `import { cn } from './cn';` then `import { FOCUS_RING } from './focusRing';` — fine.
> 
> 7. Hmm, one thing to check: ESLint's `no-restricted-imports`? Not configured.
> 
> 8. Potential React Fast Refresh rule on `Field.tsx`: unchanged, still exports `Field` + type ✓.
> 
> 9. Does the `react-hooks/exhaustive-deps` rule complain in fieldControl.ts? No effects there.
> 
> 10. `eslint-plugin-react-hooks` may include a rule that hooks must be named with a `use` prefix — `useFieldControl` ✓.
> 
> Now, is there any chance that `@typescript-eslint/no-unused-vars` complains... no.
> 
> One more check — the `useFieldControl` docblock says "being a type, the import adds nothing to the bundle". Accurate with verbatimModuleSyntax ✓.
> 
> Now: did I leave `Field.tsx` unchanged? Yes (never edited). ✓
> 
> Let me also verify there are no other places using the old duplicated wiring (e.g. any other component). Only TextInput/Select existed.
> 
> Next: should I verify the rendered class output is unchanged? I can reason:
> - TextInput: old classes in order: base, placeholder, ring, disabled, (danger), className. New: base, ring, disabled, (danger), placeholder, className. Same set of classes, different intra-attribute order. Disclose.
> - Select: identical set and order ✓.
> - Button: old: ...ring-2, ring-primary, ring-offset-2, ring-offset-page, outline-none, disabled... New: ring-2, ring-primary, outline-none, ring-offset-2, ring-offset-page, disabled... Same set, order differs for outline-none. Disclose.
> 
> Wait, for Select, is the order truly identical? Old: `'w-full rounded-field ...', 'focus-visible:ring-2 ...', 'disabled:...', invalid && 'border-danger', className`. New: cn(fieldControlClasses(invalid), className) where fieldControlClasses = cn(base, FOCUS_RING, disabled, invalid && 'border-danger') → base, ring, disabled, border-danger, className. Identical ✓.
> 
> Now — MCP coverage check? The MCP rules say: after candidate paths are known, call check_index_coverage once with every evidence path. This is a frontend refactor; the repo index may not include the new files. It's cheap and the rules ask for it (rule: "After candidate paths are known in any tier, call check_index_coverage once with every evidence path"). Let me do that for the five paths to be rigorous — it also tells me whether the index is stale (which matters for my "one occurrence" evidence: if the index is stale, the search might be live-grep anyway).
> 
> Let me call check_index_coverage with the five paths.
> 
> Then produce the final summary: what changed, verification commands for the user to run, suggested commit message, and the note that docs (tasks.md/decision-log/ai-usage-log) come after their commit.
> 
> Actually also: should I prepare the docs edits now? No — rule 17: separate implementation and documentation commits; the docs changes come after the user confirms the implementation commit. So I stop here with the commit message suggestion.
> 
> Let me run the coverage check.

Both strings now have exactly one occurrence in the tree. Let me confirm index coverage for the touched paths before I report.



**▶ codebase-memory-mcp__check_index_coverage** `{"paths": ["frontend/src/lib/focusRing.ts", "frontend/src/lib/fieldControl.ts", "frontend/src/components/Button.tsx", "frontend/src/components/TextInput.tsx", "frontend/src/components/Select.tsx", "frontend/src/components/Field.tsx", "frontend/src/lib/cn.ts"], "project": "Users-iamop-Projects-global-book-my-event"}`

### Tool · 2026-12-12 21:41:18

*result · 3,225 chars*

```text
{"content":[{"type":"text","text":"project: Users-iamop-Projects-global-book-my-event\nsignal: best_effort\nindexed_at: 2026-12-12T16:11:14Z\nmetadata:\n  generation: 2026-12-12T16:11:14Z\n  index_mode: full\n  recorded_at: 2026-12-12T16:11:15Z\n  recording_status: complete\n  ignored_files_stored: 1\n  ignored_files_total: 1\n  hash_records_complete: true\n  unresolved_calls_complete: true\n  coverage_version: 24\n  generation_matches: true\n  store_generation: u358543bde429a89bg2\npaths: 7  (cols: requested_path path status freshness content_verified recommended_action coverage)\n  frontend/src/lib/focusRing.ts frontend/src/lib/focusRing.ts no_recorded_issue metadata_match true use_graph_with_best_effort_caveat []\n  frontend/src/lib/fieldControl.ts frontend/src/lib/fieldControl.ts unresolved_calls metadata_match true read_source_and_verify_calls \"[{\\\"path\\\":\\\"frontend/src/lib/fieldControl.ts\\\",\\\"kind\\\":\\\"unresolved_calls\\\",\\\"match\\\":\\\"exact\\\",\\\"detail\\\":\\\"[{\\\\\\\"caller\\\\\\\":\\\\\\\"Users-iamop-Projects-global-book-my-event.frontend.src.lib.fieldControl.useFieldControl\\\\\\\",\\\\\\\"leaf\\\\\\\":\\\\\\\"useId\\\\\\\",\\\\\\\"start_byte\\\\\\\":1738,\\\\\\\"end_byte\\\\\\\":1745,\\\\\\\"source_origin\\\\\\\":0,\\\\\\\"reason\\\\\\\":\\\\\\\"import_symbol_not_in_registry\\\\\\\",\\\\\\\"line\\\\\\\":40}]\\\"}]\"\n  frontend/src/components/Button.tsx frontend/src/components/Button.tsx no_recorded_issue metadata_match true use_graph_with_best_effort_caveat []\n  frontend/src/components/TextInput.tsx frontend/src/components/TextInput.tsx no_recorded_issue metadata_match true use_graph_with_best_effort_caveat []\n  frontend/src/components/Select.tsx frontend/src/components/Select.tsx no_recorded_issue metadata_match true use_graph_with_best_effort_caveat []\n  frontend/src/components/Field.tsx frontend/src/components/Field.tsx no_recorded_issue metadata_match true use_graph_with_best_effort_caveat []\n  frontend/src/lib/cn.ts frontend/src/lib/cn.ts unresolved_calls metadata_match true read_source_and_verify_calls \"[{\\\"path\\\":\\\"frontend/src/lib/cn.ts\\\",\\\"kind\\\":\\\"unresolved_calls\\\",\\\"match\\\":\\\"exact\\\",\\\"detail\\\":\\\"[{\\\\\\\"caller\\\\\\\":\\\\\\\"Users-iamop-Projects-global-book-my-event.frontend.src.lib.cn.cn\\\\\\\",\\\\\\\"leaf\\\\\\\":\\\\\\\"join\\\\\\\",\\\\\\\"start_byte\\\\\\\":528,\\\\\\\"end_byte\\\\\\\":632,\\\\\\\"source_origin\\\\\\\":0,\\\\\\\"reason\\\\\\\":\\\\\\\"method_not_in_registry\\\\\\\",\\\\\\\"line\\\\\\\":10},{\\\\\\\"caller\\\\\\\":\\\\\\\"Users-iamop-Projects-global-book-my-event.frontend.src.lib.cn.cn\\\\\\\",\\\\\\\"leaf\\\\\\\":\\\\\\\"filter\\\\\\\",\\\\\\\"start_byte\\\\\\\":528,\\\\\\\"end_byte\\\\\\\":617,\\\\\\\"source_origin\\\\\\\":0,\\\\\\\"reason\\\\\\\":\\\\\\\"method_not_in_registry\\\\\\\",\\\\\\\"line\\\\\\\":10}]\\\"}]\"\npath_total: 7\npath_returned: 7\npath_has_more: false\nscopes: 0\nscope_total: 0\nscope_returned: 0\nscope_truncated: false\nhas_more: false\ncaveat: \"Best-effort signal only. No recorded issue does not prove graph or source completeness; read flagged source and qualify claims when metadata is changed or unavailable.\"\n"}],"isError":false}
```

### Assistant · 2026-12-12 21:41:31 · deepseek/deepseek-v4.1-flash

> **thinking:** The index has been refreshed (generation 2026-12-12T16:11:14Z) and includes my new files, with only known-benign "unresolved_calls" notes: `useId` (a React import, not in the registry — expected, same as any React import) and `cn`'s `Array.prototype.join/filter` (method_not_in_registry — pre-existing). Both are verified by reading the source myself.
> 
> Note the index metadata `ignored_files_stored: 1` — irrelevant.
> 
> Everything checks out. Now final summary with:
> - what changed (files, what moved where),
> - the two attribute-order differences and why they're not a rendered-output change (with the reasoning that no case asserts classes, and all four focus utilities set distinct properties),
> - the deliberate exclusions (D, `disabled:*` fragment, Modal's focus:outline-none, App.tsx),
> - verification commands for the user to run + what each proves (they said they'll run them),
> - suggested commit message (refactor: conventional commit, ≤72 char subject, body wrapped at 72, two blank lines + trailer),
> - note that the docs commit comes after their commit.
> 
> Commit message: subject imperative, ≤72 chars: "refactor: give the focus ring and the field control one home" — count: "refactor: give the focus ring and the field control one home" = 59 ✓.
> 
> Body (wrapped at 72):
> 
> ```
> The focus ring was stated by every focusable control and the field
> control's look and id wiring were copied verbatim between TextInput and
> Select. Both move to src/lib: focusRing.ts holds the one ring, and
> fieldControl.ts holds the look (with the refusal border) and the wiring
> the two controls share. The button adds its own ring offset, because
> that is about its borderless surface rather than about the ring.
> 
> No behaviour changes: the same classes are rendered, Button and Select in
> the same order and TextInput's placeholder tone one position later, which
> the browser does not read as order at all. No case asserts a class name.
> ```
> 
> Hmm, wrapping at 72 columns. Let me carefully wrap each line ≤72 chars.
> 
> Let me draft precisely:
> 
> ```
> refactor: give the focus ring and the field control one home
> 
> The button, the text input and the select each restated the focus ring,
> and the text input and the select copied the same control look and the
> same id wiring verbatim. The ring moves to lib/focusRing.ts, and the
> look plus the wiring move to lib/fieldControl.ts, which the two controls
> now read; each keeps only what is its own.
> 
> Nothing renders differently: the same classes reach the same elements,
> with two of them a position apart inside a class list — a difference the
> browser does not read, since every ring, offset and outline utility sets
> its own property. No suite asserts a class name.
> ```
> 
> Line length check (≤72): let me count a few.
> "The button, the text input and the select each restated the focus ring," = 69 ✓
> "and the text input and the select copied the same control look and the" = 69 ✓
> "same id wiring verbatim. The ring moves to lib/focusRing.ts, and the" = 67 ✓
> "look plus the wiring move to lib/fieldControl.ts, which the two controls" = 71 ✓
> "now read; each keeps only what is its own." = 42 ✓
> 
> Second paragraph:
> "Nothing renders differently: the same classes reach the same elements," = 69 ✓
> "with two of them a position apart inside a class list — a difference the" = 70 ✓
> "browser does not read, since every ring, offset and outline utility sets" = 71 ✓
> "its own property. No suite asserts a class name." = 47 ✓
> 
> Good. Then two blank lines and the trailer.
> 
> Also mention: files changed list in the summary, and the "next step" (docs commit after they commit).
> 
> Also note the verification commands they said they'd run — I'll restate them with what each proves, as agreed (they run them; permission acknowledged). And I should be explicit: since they run them, I need the output if something fails.
> 
> Let me write the final answer now (no more tool calls needed — this is the completion of the implementation stage, awaiting their commit).
> 
> One last sanity check I should mention: I did not touch any test file, spec, backend file, or config ✓.
> 
> Also mention: `Field.tsx`, `Card`, `Badge`, `Notice`, `Modal`, `CategoryMotif` untouched (D left independent as instructed) ✓.
> 
> Let me finalize.

Refactor implemented. Here's what changed and the exact state of it.

## Files

**New — `frontend/src/lib/focusRing.ts`** (A→C: the focus treatment's one home)
- `FOCUS_RING` = `focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none`, documented as `specs/06`'s "focus is always visible, using the primary accent", with the note that a borderless control may lift it itself.
- It sits in `src/lib/` (a `.ts` file) beside `cn.ts` and `categoryTreatments.ts`, which already hold whole utility classes — and, decisively, `react-refresh/only-export-components` (enabled by `react-refresh.configs.vite`, `allowConstantExport: true`) only scans `.tsx` files and reports *any* export whose name is not capitalised, so a constant, helper or hook exported from `Field.tsx` would have been an ESLint error. That rules `Field.tsx` out as the home and matches the logged decision that `src/components/` stays "components and their suites".

**New — `frontend/src/lib/fieldControl.ts`** (A + B: the field family's non-component half)
- `fieldControlClasses(invalid)` — the control look (base + `FOCUS_RING` + disabled + the `border-danger` refusal border), read by both controls.
- `useFieldControl(id, message, tone)` → `{ controlId, messageId, invalid }` — the `useId()` / `id ?? generatedId` / `${id}-message` / `tone === 'error'` derivation that was copied verbatim in two files. `FieldTone` is imported from `../components/Field` as a *type* (erased, so `lib → components` carries no runtime dependency and no cycle), because the tone describes the message the wrapper renders.

**Edited**
- `components/TextInput.tsx` — drops the duplicated look and wiring; keeps `placeholder:text-ink-muted` and its attributes. Docblock updated (the wiring is now shared).
- `components/Select.tsx` — same; its rendered class list is **byte-identical** to before.
- `components/Button.tsx` — takes `FOCUS_RING` and keeps only its own `focus-visible:ring-offset-2 focus-visible:ring-offset-page`, with a comment saying the offset is about its borderless surface rather than the ring.

**Untouched (as approved):** `Field.tsx`, `Card`, `Badge`, `Notice`, `Modal`, `CategoryMotif`, `App.tsx`, `index.css`, every test file, all of `backend/` and `specs/`. Badge's and Notice's tone maps stay independent, as you instructed.

## Two intra-attribute orderings, disclosed

No class is added, lost or changed; only two positions inside a `class` list move:
- **Button:** `outline-none` now comes before the two `ring-offset-*` classes instead of after.
- **TextInput:** `placeholder:text-ink-muted` now follows the shared block instead of preceding it.

Neither is a rendered-output change: those utilities each set their own property (`--tw-ring-*`, `--tw-ring-offset-*`, `outline-style`, placeholder colour), so declaration order is what decides in CSS, never class-attribute order — and no suite asserts a class name (`Button.test.tsx` says so explicitly). The alternative was a 141-character unbreakable class literal in `focusRing.ts`, which I judged worse than the reorder.

Also knowingly left: the two-utility `disabled:cursor-not-allowed disabled:opacity-60` fragment shared by Button and the field control — a fragment, not a treatment.

## Verification — yours to run, with what each proves

From the repository root (or with `--prefix frontend` inside `frontend/`):

| Command | What it proves |
| --- | --- |
| `npm --prefix frontend run test` | The seven foundation suites stay green: the refactor changed no behaviour. This is the load-bearing one. |
| `npm --prefix frontend run typecheck` | `tsc -b` accepts the new exports and the type-only `lib → components` import under `strict` + `verbatimModuleSyntax`. |
| `npm --prefix frontend run lint` | The new `.ts` modules and the edited imports satisfy the flat type-aware config (and that `react-refresh/only-export-components` is genuinely quiet). |
| `npm --prefix frontend run build` | `tsc -b && vite build`: the composed class strings are still complete literals Tailwind finds and compiles into the stylesheet — the check the suites cannot make, since none asserts classes. |

If anything comes back red, send me the output and I'll fix it before you commit.

## Suggested commit for this stage

```
refactor: give the focus ring and the field control one home

The button, the text input and the select each restated the focus ring,
and the text input and the select copied the same control look and the
same id wiring verbatim. The ring moves to lib/focusRing.ts, and the
look plus the wiring move to lib/fieldControl.ts, which the two controls
now read; each keeps only what is its own.

Nothing renders differently: the same classes reach the same elements,
with two of them a position apart inside a class list — a difference the
browser does not read, since every ring, offset and outline utility sets
its own property. No suite asserts a class name.


Co-authored-by: Cline <205137888+cline[bot]@users.noreply.github.com>
```

That is this stage's single commit. Once you confirm it, I'll follow with the **separate `docs:` commit** — `tasks.md`'s Phase 6 REFACTOR line marked `[x]`, the decision-log entries (the ring's one home and why `src/lib/`, the field family's look and wiring in `fieldControl.ts` with the type-only import, and the two-order note), and this chat's `ai-usage-log.md` entry. No Git commands from me, and nothing else in `tasks.md` touched — the API-client task is the next chat.

### User · 2026-12-12 21:43:41

all test passed, I commited, go ahead

### Assistant · 2026-12-12 21:43:48 · deepseek/deepseek-v4.1-flash

> **thinking:** The user confirmed the refactor commit is done and tests passed. Now I do the separate `docs:` commit updates:
> 1. `tasks.md` — mark Phase 6 REFACTOR line `[x]`.
> 2. `decision-log.md` — append entries with today's date. The repo's entries use dates like 2026-12-12 (today per env: 12/12/2026). So use `## 2026-12-12 — ...`.
> 3. `ai-usage-log.md` — append an entry for this chat.
> 
> Let me check the tail of decision-log.md to see where the last entry ends (I read up to line 1087 which ended with the modal focus contract entry). The file has 1087 lines; the last lines were 1077-1087. Let me read the end of each file to append precisely.
> 
> Let me read:
> - decision-log.md lines 1070-1087 (to get exact ending text for edit).
> - ai-usage-log.md — need its tail (I read only the first 60 lines). Let me read the whole file or the tail. Let me check the total; read from, say, line 60 onwards? I'll read the file fully but it may be long. Let me read with start_line 60.
> 
> Also tasks.md line 98: `- [ ] REFACTOR: design foundation cleanup (one home per treatment, no duplication across the components)`.
> 
> Let me read to confirm exact text still (yes I read it at start; unchanged).
> 
> Also, should I mark the refactor line `[x]`? Yes — the deliverable is complete and verification is green.
> 
> Also the tasks.md phase 6 lines: the next tasks are RED/GREEN API client etc. — leave untouched.
> 
> Decision-log entries to add (keep brief, one per decision, following the existing style: `## date — title` with **Decision:** and **Reason:**):
> 
> Entry 1: The focus ring is one class string, and the button owns its offset.
> Entry 2: The field family's look and wiring live in `lib/fieldControl.ts`.
> Maybe a third: about the type-only import (`FieldTone` stays in Field.tsx) — could fold into entry 2.
> Maybe a fourth: the class-order note (deliberately accepted) — fold into entry 1 or 2? The log style records such rationales. I could add it to entry 2's reason or as part of entry 1 (the button's order is unchanged...). Hmm, the order note: Button's outline-none moved earlier; TextInput's placeholder moved later. I'll mention it in the entries' reasons — it's the kind of detail this log records (e.g. "A repeated field rule" style).
> 
> Let me write two decision-log entries:
> 
> ```
> ## 2026-12-12 — The focus ring is one class string, and the button owns its offset
> 
> **Decision:** `frontend/src/lib/focusRing.ts` exports `FOCUS_RING` — `focus-visible:ring-2
> focus-visible:ring-primary focus-visible:outline-none` — read by the button, the text input and the
> select. The two `focus-visible:ring-offset-*` classes the button adds stay in `Button.tsx`, because an
> offset is about the button's own borderless surface rather than about the ring.
> 
> **Reason:** ... including: it must be a `.ts` module, since `react-refresh/only-export-components`
> (allowConstantExport) scans `.tsx` and reports any non-capitalised export from a file that exports a
> component, so `Field.tsx` could not have held it. And the class-order note.
> ```
> 
> Entry 2:
> 
> ```
> ## 2026-12-12 — The field family's look and wiring live in `lib/fieldControl.ts`
> 
> **Decision:** ... `fieldControlClasses(invalid)` and `useFieldControl(id, message, tone)` in
> `src/lib/fieldControl.ts`, read by `TextInput` and `Select`; `FieldTone` stays declared in
> `components/Field.tsx` and is imported as a type; `components/Field.tsx` is unchanged.
> 
> **Reason:** ...
> ```
> 
> Now ai-usage-log entry:
> 
> ```
> ## 2026-12-12 — Phase 6: design foundation refactor
> 
> - **Assistant:** reviewed the seven foundation suites and the nine components, named the duplication
>   (the field control's look and wiring copied between `TextInput` and `Select`, the focus ring stated
>   by three controls), and — after checking the installed `react-refresh` rule's source — found that a
>   `.tsx` component module cannot export the helpers, which is what moved them to `src/lib/`. Moved the
>   strings, added `FOCUS_RING`, `fieldControlClasses` and `useFieldControl`, and left the badge's and
>   notice's tone maps independent at the developer's instruction.
> - **Developer:** set the scope (A+B+C, no shared status map), required behaviour and rendered output to
>   be preserved, and ran the four verification commands — suites, type-check, lint, production build.
> ```
> 
> Good. Now let me read the tails of the two files to append.
> 
> Also should I mention the commit(s)? The docs commit message will be provided at the end.
> 
> Let me read decision-log.md tail and ai-usage-log.md tail.

Confirmed — marking the stage done and writing the separate documentation commit's content. Let me read the exact tails of the three files first.



**▶ read_files** `{"files": [{"path": "/Users/iamop/Projects/global/book-my-event/decision-log.md", "start_line": 1070, "end_line": 1087}, {"path": "/Users/iamop/Projects/global/book-my-event/ai-usage-log.md", "start_line": 150}]}`

### Tool · 2026-12-12 21:43:48

*result · 1 chars*

```text

```

### Assistant · 2026-12-12 21:44:05 · deepseek/deepseek-v4.1-flash

> **thinking:** Now I have the tail of ai-usage-log.md (ends at line 605 with the design foundation Green entry). The RED entry — hmm, the last entry is the Green. Presumably a Red entry exists earlier (Phase 6: design foundation Red tests). Fine.
> 
> Now let me append:
> 1. decision-log.md: two entries after line 1087.
> 2. ai-usage-log.md: one entry after line 605.
> 3. tasks.md: mark REFACTOR line `[x]`.
> 
> I'll use the editor with old_text = the last paragraph of each file (unique) and new_text = same + new content. Or use insert_line at EOF: line_count + 1. For decision-log.md, total lines = 1087. So insert at 1088. But safer to use old_text anchoring. Let me anchor:
> 
> decision-log.md: old_text:
> ```
> **Reason:** all four promises are `specs/06`'s accessibility rules and all four are pinned by the suite,
> so they belong to the one overlay every screen uses rather than to each caller. The document listener is
> what makes Escape work wherever focus has moved inside the dialog, and recording the opener is what makes
> the hand-back honest instead of a guess at an id.
> ```
> new_text = same + "\n\n## 2026-12-12 — ...".
> 
> For ai-usage-log.md: anchor the last lines:
> ```
> - **Developer:** approved the plan and its three decisions, granted one explicit permission for the
>   assistant to run the stage's verification, and committed the `feat:` stage before this documentation
>   update. The Red baseline was confirmed first — 7 of the 9 suite files failing to resolve their
>   component imports, the expected reason — then 9 files and 33 tests green, typecheck and lint clean, and
>   the production build carrying the tokens and every role utility the components name.
> ```
> Hmm, note line 604 starts with "then 9 files and 33 tests green, typecheck and lint clean, and" — the read shows line 604 as "the production build carrying..." Let me recheck the exact text of lines 601-605:
> 
> ```
> 601 | - **Developer:** approved the plan and its three decisions, granted one explicit permission for the
> 602 |   assistant to run the stage's verification, and committed the `feat:` stage before this documentation
> 603 |   update. The Red baseline was confirmed first — 7 of the 9 suite files failing to resolve their
> 604 |   component imports, the expected reason — then 9 files and 33 tests green, typecheck and lint clean, and
> 605 |   the production build carrying the tokens and every role utility the components name.
> ```
> Wait the read output showed:
> ```
> 601 | - **Developer:** approved the plan and its three decisions, granted one explicit permission for the
> 602 |   assistant to run the stage's verification, and committed the `feat:` stage before this documentation
> 603 |   update. The Red baseline was confirmed first — 7 of the 9 suite files failing to resolve their
> 604 |   component imports, the expected reason — then 9 files and 33 tests green, typecheck and lint clean, and
> 605 |   the production build carrying the tokens and every role utility the components name.
> ```
> Yes. I'll anchor on line 605 text only: "  the production build carrying the tokens and every role utility the components name." — unique? Likely yes.
> 
> Now, dates: today is 2026-12-12 per env (12/12/2026). Existing entries use 2026-12-12. Use that.
> 
> Now the content of decision-log entries. Keep them in the established style: heading `## 2026-12-12 — Title`, `**Decision:**`, `**Reason:**`, wrapped to ~100 cols (prettier printWidth 100 for md? Prettier ignores .md per the earlier finding — "prettier ignores every .md file". So no formatting enforcement, but the file's lines are ~100 chars. I'll wrap at ~100).
> 
> Entry 1:
> 
> ```
> ## 2026-12-12 — The focus ring is one class string, and the button owns its offset
> 
> **Decision:** `frontend/src/lib/focusRing.ts` exports `FOCUS_RING`
> (`focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none`), read by `Button`,
> `TextInput` and `Select`, while the two `focus-visible:ring-offset-*` classes the button adds stay in
> `Button.tsx` beside a comment saying why.
> 
> **Reason:** three controls stated the same ring, and a ring is the one focus treatment `specs/06`'s
> accessibility rules describe, so it belongs where a control reads it rather than spells it. The offset
> is not part of the ring: it exists because the button has no border of its own to hug, so it is the
> button's own class list, which keeps the module to one string and one idea. The class list this composes
> is the same set of utilities as before with `outline-none` two positions earlier — no behavioural or
> visual change, since classes that set different properties are not resolved by the order they appear in
> the attribute (and no suite asserts a class name). The module is in `src/lib/` rather than in
> `components/Field.tsx` because `react-refresh/only-export-components` — the rule `react-refresh`'s Vite
> preset enables with `allowConstantExport` — reports a non-capitalised export from any `.tsx` file that
> exports a component, which `src/lib/*.ts` files are never scanned for.
> ```
> 
> Hmm, that's long but in style. Maybe trim a bit. Keep ~2 paragraphs.
> 
> Entry 2:
> 
> ```
> ## 2026-12-12 — The field control's look and wiring live in `lib/fieldControl.ts`
> 
> **Decision:** `frontend/src/lib/fieldControl.ts` exports `fieldControlClasses(invalid)` — the control's
> base look, the shared focus ring, the disabled state and the refusal border — and
> `useFieldControl(id, message, tone)`, returning `{ controlId, messageId, invalid }`. `TextInput` and
> `Select` read both and keep only what is their own (the input's placeholder tone, the select's options);
> `FieldTone` stays declared in `components/Field.tsx` and is imported as a type, and `Field.tsx` itself is
> unchanged.
> 
> **Reason:** both controls copied the same eleven lines — the class string, the `useId` derivation, the
> `-message` id and the `tone === 'error'` rule — so the field family had two places to change and none of
> them was the wrapper. The wrapper keeps the label and the message because it renders them, and the
> control's half sits beside it in `src/lib/`, the home the earlier decision gave helpers that hold no
> rule and the only home that can hold an exported function or hook beside a component. The id wiring is a
> hook because `useId` is what makes a generated id, and `FieldTone` is imported rather than re-declared so
> the tone has one definition; being a type, the import adds nothing to the bundle.
> ```
> 
> Good.
> 
> Now the ai-usage-log entry:
> 
> ```
> ## 2026-12-12 — Phase 6: the design foundation refactor pass
> 
> - **Assistant:** read the seven foundation suites and the nine components, named the duplication the
>   Green had left — the field control's look and id wiring copied between `TextInput` and `Select`, and the
>   focus ring restated by the button, the text input and the select — and, after reading the installed
>   `eslint-plugin-react-refresh` rule rather than assuming it, found that a `.tsx` component module cannot
>   export a helper or a hook without failing `only-export-components`, which is what moved both to
>   `src/lib/`. It added `focusRing.ts` (`FOCUS_RING`) and `fieldControl.ts`
>   (`fieldControlClasses`, `useFieldControl`), rewired the three components, left `Field.tsx` and every
>   test untouched, and kept the badge's and notice's tone maps independent on the developer's instruction.
> - **Developer:** set the scope (the ring and the field control only, no shared status map), required
>   behaviour and rendered output to be preserved, and chose to run the four verification commands
>   himself — the suite, typecheck, lint and the production build all green — before committing the
>   `refactor:` stage.
> ```
> 
> Good. Now also update tasks.md line 98:
> old: `- [ ] REFACTOR: design foundation cleanup (one home per treatment, no duplication across the components)`
> new: `- [x] REFACTOR: design foundation cleanup (one home per treatment, no duplication across the components)`
> 
> Should I also update project-context.md "Current state"? It says "Phase 6 (frontend foundation) is next." Hmm — that's stale already (Phase 6's spec, Red, Green, Refactor are done). Rule: "Update project-context.md only when an architectural decision or established project convention actually changes." The "Current state" paragraph is a state summary though; earlier the ai-usage-log entry notes "corrected `project-context.md`'s 'Current state', which still named Phase 3 as next" — so updating Current state has precedent within a Refactor/docs step. But is it in scope for this docs commit? The previous phase's refactor docs did update it. Hmm, but my approved plan for the docs commit listed tasks.md, decision-log.md, ai-usage-log.md. The user approved that plan ("go ahead" after approving A+B+C; the docs commit content I described). Updating project-context.md's Current state wasn't listed. It's a genuine staleness though: it says "Phase 6 (frontend foundation) is next" while Phase 6 is mid-way.
> 
> The rule says only edit project-context.md when an architectural decision changes. Updating the "Current state" summary is not an architectural decision... but the earlier session did it. Hmm. To respect "do not expand scope", I'll leave project-context.md alone and mention it in my summary as an observed staleness the user can decide about (Phase 6 is not "next" any more — its spec, design foundation and refactor are done, and the next pending item is the API client / context / guards task). Actually — hmm. Since the doc explicitly says "Phase 6 (frontend foundation) is next", and now Phase 6 is underway... The cleanest, least-surprising move: mention it, don't edit it. I'll ask/flag.
> 
> Hmm, but a stale context file is exactly what the next chat reads first. The next chat will read tasks.md anyway, which shows Phase 6 items: RED/GREEN API client pending. I'll flag it and offer to update it as part of the docs commit if the user wants. Good.
> 
> Let me make the three edits now (three different files, independent).
> 
> For tasks.md, note the exact line: `- [ ] REFACTOR: design foundation cleanup (one home per treatment, no duplication across the components)`.
> 
> Let me perform the edits.

Test-green and committed — now the separate `docs:` commit content: `tasks.md`, the two decision-log entries and this chat's log entry.

**▶ editor** `{"new_text": "- [x] REFACTOR: design foundation cleanup (one home per treatment, no duplication across the components)", "old_text": "- [ ] REFACTOR: design foundation cleanup (one home per treatment, no duplication across the components)", "path": "/Users/iamop/Projects/global/book-my-event/tasks.md"}`

**▶ editor** `{"new_text": "what makes Escape work wherever focus has moved inside the dialog, and recording the opener is what makes\nthe hand-back honest instead of a guess at an id.\n\n## 2026-12-12 — The focus ring is one class string, and the button owns its offset\n\n**Decision:** ˋfrontend/src/lib/focusRing.tsˋ exports ˋFOCUS_RINGˋ\n(ˋfocus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-noneˋ), read by ˋButtonˋ,\nˋTextInputˋ and ˋSelectˋ, while the two ˋfocus-visible:ring-offset-*ˋ classes stay in ˋButton.tsxˋ, beside\na comment saying why.\n\n**Reason:** the three focusable controls restated the same ring, and a focus treatment is one rule of\nˋspecs/06ˋ's accessibility section, so it belongs where a control reads it rather than spells it. The\noffset is not part of the ring — it exists because the button has no border of its own to hug — so it\nstays the button's own class list, and the module holds one string and one idea. What the button composes\nis the same set of utilities as before, with ˋoutline-noneˋ two positions earlier: no behavioural or\nvisual change, because classes that set different properties are not resolved by their order in the\nattribute, and no suite asserts a class name. The module lives in ˋsrc/lib/ˋ rather than in\nˋcomponents/Field.tsxˋ because ˋreact-refresh/only-export-componentsˋ — the rule ˋreact-refreshˋ's Vite\npreset enables with ˋallowConstantExportˋ — reports any non-capitalised export from a ˋ.tsxˋ file that\nexports a component, while a ˋ.tsˋ file beneath ˋsrc/lib/ˋ is never scanned for it.\n\n## 2026-12-12 — The field control's look and wiring live in ˋlib/fieldControl.tsˋ\n\n**Decision:** ˋfrontend/src/lib/fieldControl.tsˋ exports ˋfieldControlClasses(invalid)ˋ — the control's\nbase look, the shared focus ring, the disabled state and the refusal border — and\nˋuseFieldControl(id, message, tone)ˋ, which returns ˋ{ controlId, messageId, invalid }ˋ. ˋTextInputˋ and\nˋSelectˋ read both and keep only what is their own, the input's placeholder tone and the select's options;\nˋFieldToneˋ stays declared in ˋcomponents/Field.tsxˋ and is imported as a type, and ˋField.tsxˋ itself is\nunchanged.\n\n**Reason:** the two controls copied the same eleven lines — the class string, the ˋuseIdˋ derivation, the\nˋ-messageˋ id and the ˋtone === 'error'ˋ rule — which gave the field family two places to change and left\nthe wrapper out of neither. The wrapper keeps the label and the message because it renders them, and the\ncontrol's half sits beside it in ˋsrc/lib/ˋ, the home the earlier decision gave helpers that hold no rule\nand the only one that can hold an exported function or hook next to a component. The wiring is a hook\nbecause ˋuseIdˋ is what makes a generated id, and ˋFieldToneˋ is imported rather than declared again so\nthe tone has one definition; being a type, that import adds nothing to the bundle. The result is the same\nclasses on the same elements — the select's list is unchanged, and the input's placeholder tone arrives\none position later, which the browser does not read.", "old_text": "what makes Escape work wherever focus has moved inside the dialog, and recording the opener is what makes\nthe hand-back honest instead of a guess at an id.", "path": "/Users/iamop/Projects/global/book-my-event/decision-log.md"}`

**▶ editor** `{"new_text": "  the production build carrying the tokens and every role utility the components name.\n\n## 2026-12-12 — Phase 6: the design foundation refactor pass\n\n- **Assistant:** read the seven foundation suites and the nine components and named the duplication the\n  Green had knowingly left — the field control's look and id wiring copied between ˋTextInputˋ and\n  ˋSelectˋ, and the focus ring restated by the button, the text input and the select. Before designing the\n  fix it read the installed ˋeslint-plugin-react-refreshˋ rule instead of assuming it, and found that a\n  ˋ.tsxˋ component module cannot export a helper or a hook without failing ˋonly-export-componentsˋ, which\n  is what moved both to ˋsrc/lib/ˋ. It then added ˋfocusRing.tsˋ (ˋFOCUS_RINGˋ) and ˋfieldControl.tsˋ\n  (ˋfieldControlClassesˋ, ˋuseFieldControlˋ), rewired the three components, left ˋField.tsxˋ and every test\n  untouched, and kept the badge's and notice's tone maps independent on the developer's instruction.\n- **Assistant:** confirmed the outcome in the tree rather than by memory — the ring string and the control\n  string each occurring once, in the new modules — and disclosed the two class-list orderings the\n  composition moved, with the reason neither is a rendered change.\n- **Developer:** set the scope (the ring and the field control, no shared status map), required behaviour\n  and rendered output to be preserved, and ran the four verification commands himself — the suite,\n  typecheck, lint and the production build all green — before committing the ˋrefactor:ˋ stage.", "old_text": "  the production build carrying the tokens and every role utility the components name.", "path": "/Users/iamop/Projects/global/book-my-event/ai-usage-log.md"}`

### Tool · 2026-12-12 21:44:07

*result · 389 chars*

````text
{"query":"edit:/Users/iamop/Projects/global/book-my-event/tasks.md","result":"Edited /Users/iamop/Projects/global/book-my-event/tasks.md\n```diff\n-98: - [ ] REFACTOR: design foundation cleanup (one home per treatment, no duplication across the components)\n+98: - [x] REFACTOR: design foundation cleanup (one home per treatment, no duplication across the components)\n```","success":true}
````

### Tool · 2026-12-12 21:44:08

*result · 3,345 chars*

````text
{"query":"edit:/Users/iamop/Projects/global/book-my-event/decision-log.md","result":"Edited /Users/iamop/Projects/global/book-my-event/decision-log.md\n```diff\n+1089: ## 2026-12-12 — The focus ring is one class string, and the button owns its offset\n+1090: \n+1091: **Decision:** `frontend/src/lib/focusRing.ts` exports `FOCUS_RING`\n+1092: (`focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none`), read by `Button`,\n+1093: `TextInput` and `Select`, while the two `focus-visible:ring-offset-*` classes stay in `Button.tsx`, beside\n+1094: a comment saying why.\n+1095: \n+1096: **Reason:** the three focusable controls restated the same ring, and a focus treatment is one rule of\n+1097: `specs/06`'s accessibility section, so it belongs where a control reads it rather than spells it. The\n+1098: offset is not part of the ring — it exists because the button has no border of its own to hug — so it\n+1099: stays the button's own class list, and the module holds one string and one idea. What the button composes\n+1100: is the same set of utilities as before, with `outline-none` two positions earlier: no behavioural or\n+1101: visual change, because classes that set different properties are not resolved by their order in the\n+1102: attribute, and no suite asserts a class name. The module lives in `src/lib/` rather than in\n+1103: `components/Field.tsx` because `react-refresh/only-export-components` — the rule `react-refresh`'s Vite\n+1104: preset enables with `allowConstantExport` — reports any non-capitalised export from a `.tsx` file that\n+1105: exports a component, while a `.ts` file beneath `src/lib/` is never scanned for it.\n+1106: \n+1107: ## 2026-12-12 — The field control's look and wiring live in `lib/fieldControl.ts`\n+1108: \n+1109: **Decision:** `frontend/src/lib/fieldControl.ts` exports `fieldControlClasses(invalid)` — the control's\n+1110: base look, the shared focus ring, the disabled state and the refusal border — and\n+1111: `useFieldControl(id, message, tone)`, which returns `{ controlId, messageId, invalid }`. `TextInput` and\n+1112: `Select` read both and keep only what is their own, the input's placeholder tone and the select's options;\n+1113: `FieldTone` stays declared in `components/Field.tsx` and is imported as a type, and `Field.tsx` itself is\n+1114: unchanged.\n+1115: \n+1116: **Reason:** the two controls copied the same eleven lines — the class string, the `useId` derivation, the\n+1117: `-message` id and the `tone === 'error'` rule — which gave the field family two places to change and left\n+1118: the wrapper out of neither. The wrapper keeps the label and the message because it renders them, and the\n+1119: control's half sits beside it in `src/lib/`, the home the earlier decision gave helpers that hold no rule\n+1120: and the only one that can hold an exported function or hook next to a component. The wiring is a hook\n+1121: because `useId` is what makes a generated id, and `FieldTone` is imported rather than declared again so\n+1122: the tone has one definition; being a type, that import adds nothing to the bundle. The result is the same\n+1123: classes on the same elements — the select's list is unchanged, and the input's placeholder tone arrives\n+1124: one position later, which the browser does not read.\n+1125: \n```","success":true}
````

### Tool · 2026-12-12 21:44:10

*result · 1,768 chars*

````text
{"query":"edit:/Users/iamop/Projects/global/book-my-event/ai-usage-log.md","result":"Edited /Users/iamop/Projects/global/book-my-event/ai-usage-log.md\n```diff\n+607: ## 2026-12-12 — Phase 6: the design foundation refactor pass\n+608: \n+609: - **Assistant:** read the seven foundation suites and the nine components and named the duplication the\n+610:   Green had knowingly left — the field control's look and id wiring copied between `TextInput` and\n+611:   `Select`, and the focus ring restated by the button, the text input and the select. Before designing the\n+612:   fix it read the installed `eslint-plugin-react-refresh` rule instead of assuming it, and found that a\n+613:   `.tsx` component module cannot export a helper or a hook without failing `only-export-components`, which\n+614:   is what moved both to `src/lib/`. It then added `focusRing.ts` (`FOCUS_RING`) and `fieldControl.ts`\n+615:   (`fieldControlClasses`, `useFieldControl`), rewired the three components, left `Field.tsx` and every test\n+616:   untouched, and kept the badge's and notice's tone maps independent on the developer's instruction.\n+617: - **Assistant:** confirmed the outcome in the tree rather than by memory — the ring string and the control\n+618:   string each occurring once, in the new modules — and disclosed the two class-list orderings the\n+619:   composition moved, with the reason neither is a rendered change.\n+620: - **Developer:** set the scope (the ring and the field control, no shared status map), required behaviour\n+621:   and rendered output to be preserved, and ran the four verification commands himself — the suite,\n+622:   typecheck, lint and the production build all green — before committing the `refactor:` stage.\n+623: \n```","success":true}
````

### Assistant · 2026-12-12 21:44:15 · deepseek/deepseek-v4.1-flash

> **thinking:** One issue: in the decision-log entry I wrote "which gave the field family two places to change and left the wrapper out of neither." — that sentence is confusing/incorrect. Let me fix: "which gave the field family two places to change while the wrapper — the third piece of the same family — knew nothing about them." Better.
> 
> Hmm, also check: ai-usage-log line 616 says "left `Field.tsx` and every test untouched". Also there's a trailing blank line at the end (line 623) — the file previously ended at line 605 with no trailing blank? The edit added "\n" after the last line... Let me check: my new_text ended with the last bullet line plus a newline? I wrote the old_text as the single last line, and new_text = last line + "\n\n## ..." ending with "...`refactor:` stage." and no trailing newline. The diff shows +623 blank meaning there's a trailing newline. Hmm — the original file likely ended with a newline after line 605 (files usually end with \n). So the diff's line 623 blank might just be the display of the final newline. Actually the diff shows "623 | \n" as an added blank line, suggesting there's now a trailing empty line... Hmm. If the original file ended with "name.\n" (single trailing newline), inserting my text before the final newline... no — my old_text didn't include the newline; the replacement inserted my content before it. The diff rendering of the last line as blank is likely just how it shows EOF.
> 
> Wait, let me check what happened precisely: the old_text was matched exactly ("  the production build carrying..." without a trailing newline). Replaced by new_text ending with "...committing the `refactor:` stage." Then the file's remaining content after that substring is whatever followed, i.e. the original trailing newline. So the file now ends with "...`refactor:` stage.\n" — correct single trailing newline. The diff's "+623:" blank is the added final newline line. Hmm, it lists line 607-622 as content and 623 as blank — that means there may be two newlines at the end? Let me just verify the tail of both files with a read.
> 
> Also fix the awkward decision-log sentence. Let me do both: an editor fix for the sentence + reads to verify tails.
> 
> New sentence: "which gave the field family two places to change while the wrapper — the third piece of it — knew nothing about them."
> 
> Let me apply that edit and then read the tails of both files to verify structure.

One sentence in the new decision-log entry came out muddled, and I should verify the file tails. Fixing and checking:

**▶ editor** `{"new_text": "**Reason:** the two controls copied the same eleven lines — the class string, the ˋuseIdˋ derivation, the\nˋ-messageˋ id and the ˋtone === 'error'ˋ rule — so the field family had two places to change while the\nwrapper, the third piece of it, knew nothing about them. The wrapper keeps the label and the message\nbecause it renders them, and the", "old_text": "**Reason:** the two controls copied the same eleven lines — the class string, the ˋuseIdˋ derivation, the\nˋ-messageˋ id and the ˋtone === 'error'ˋ rule — which gave the field family two places to change and left\nthe wrapper out of neither. The wrapper keeps the label and the message because it renders them, and the", "path": "/Users/iamop/Projects/global/book-my-event/decision-log.md"}`

### Tool · 2026-12-12 21:44:17

*result · 669 chars*

````text
{"query":"edit:/Users/iamop/Projects/global/book-my-event/decision-log.md","result":"Edited /Users/iamop/Projects/global/book-my-event/decision-log.md\n```diff\n-1117: `-message` id and the `tone === 'error'` rule — which gave the field family two places to change and left\n-1118: the wrapper out of neither. The wrapper keeps the label and the message because it renders them, and the\n+1117: `-message` id and the `tone === 'error'` rule — so the field family had two places to change while the\n+1118: wrapper, the third piece of it, knew nothing about them. The wrapper keeps the label and the message\n+1119: because it renders them, and the\n```","success":true}
````

### Assistant · 2026-12-12 21:44:19 · deepseek/deepseek-v4.1-flash

> **thinking:** Now the line "because it renders them, and the" ends a line with a dangling continuation to "control's half sits beside it..." — the wrap is now uneven. Let me read the tail and rewrap that paragraph nicely.
> 
> Let me read decision-log.md 1107-1126.

**▶ read_files** `{"files": [{"path": "/Users/iamop/Projects/global/book-my-event/decision-log.md", "start_line": 1107, "end_line": 1126}, {"path": "/Users/iamop/Projects/global/book-my-event/ai-usage-log.md", "start_line": 600, "end_line": 625}, {"path": "/Users/iamop/Projects/global/book-my-event/tasks.md", "start_line": 92, "end_line": 102}]}`

### Tool · 2026-12-12 21:44:19

*result · 2 chars*

```text

```

### Assistant · 2026-12-12 21:44:30 · deepseek/deepseek-v4.1-flash

> **thinking:** Only the ragged wrap at lines 1118-1120 needs fixing. Let me rewrap that paragraph:
> 
> Current:
> ```
> wrapper, the third piece of it, knew nothing about them. The wrapper keeps the label and the message
> because it renders them, and the
> control's half sits beside it in `src/lib/`, the home the earlier decision gave helpers that hold no rule
> and the only one that can hold an exported function or hook next to a component. The wiring is a hook
> ```
> 
> Rewrap to:
> ```
> wrapper, the third piece of it, knew nothing about them. The wrapper keeps the label and the message
> because it renders them, and the control's half sits beside it in `src/lib/` — the home the earlier
> decision gave helpers that hold no rule, and the only one that can hold an exported function or hook next
> to a component. The wiring is a hook
> ```
> Let me construct the replacement carefully with ≤100-char lines:
> 
> Line A: "wrapper, the third piece of it, knew nothing about them. The wrapper keeps the label and the message" (98)
> Line B: "because it renders them, and the control's half sits beside it in `src/lib/` — the home the earlier" (~97)
> Line C: "decision gave helpers that hold no rule, and the only one that can hold an exported function or hook" (~100)
> Line D: "next to a component. The wiring is a hook" (43) — then the next existing line continues "because `useId` is what makes a generated id, ...". Hmm, that would make line D short. Better to merge: keep the existing following lines intact and end line D with enough words. 
> 
> Let me instead reflow the whole paragraph from "**Reason:**" through "...which the browser does not read." to have even wrapping. Let me rewrite that paragraph fully:
> 
> ```
> **Reason:** the two controls copied the same eleven lines — the class string, the `useId` derivation, the
> `-message` id and the `tone === 'error'` rule — so the field family had two places to change while the
> wrapper, the third piece of it, knew nothing about them. The wrapper keeps the label and the message
> because it renders them, and the control's half sits beside it in `src/lib/` — the home the earlier
> decision gave helpers that hold no rule, and the only one that can hold an exported function or hook
> beside a component. The wiring is a hook because `useId` is what makes a generated id, and `FieldTone` is
> imported rather than declared again so the tone has one definition; being a type, that import adds nothing
> to the bundle. The result is the same classes on the same elements — the select's list is unchanged, and
> the input's placeholder tone arrives one position later, which the browser does not read.
> ```
> 
> Check lengths (≤100):
> 1. "**Reason:** the two controls copied the same eleven lines — the class string, the `useId` derivation, the" — count: roughly 100. Let me count precisely:
> "**Reason:** the two controls copied the same eleven lines — the class string, the `useId` derivation, the"
> - "**Reason:** " 12
> - "the two controls copied the same eleven lines " = 45 → 57
> - "— " 2 → 59
> - "the class string, " 18 → 77
> - "the `useId` derivation, " 23 → 100
> - "the" 3 → 103. Too long. Need to shorten.
> 
> Let me redo the paragraph with careful counting. Maybe simpler: keep the first two lines as they already are (they were fine at the original wrap) and only fix the ragged part from line 1118 onwards.
> 
> Existing line 1116 (fine):
> "**Reason:** the two controls copied the same eleven lines — the class string, the `useId` derivation, the"
> Hmm, is that ≤100? Count as above = 103. Hmm, the original file (before my fix) had this same line and it was accepted. Wait, was it? Line 1116 came from my own edit and I counted nothing. The file's other lines are ~100. Prettier ignores .md (per the earlier finding: "prettier ignores every .md file"), so nothing enforces it. It's cosmetic; the surrounding file uses ~100-col wrapping. A 103-char line is not a problem (there's no check), but let me tidy the whole paragraph for consistency while I'm here, counting carefully.
> 
> Let me write the paragraph with tighter lines (~95-100):
> 
> L1: "**Reason:** the two controls copied the same eleven lines — the class string, the `useId`" 
>   = 12 + 45 + 2 + 18 + "`useId`" 7 = 84 → "derivation," next.
> Let me build in a measured way. I'll count each candidate line exactly.
> 
> Line 1: `**Reason:** the two controls copied the same eleven lines — the class string, the`
>   "**Reason:** " = 12
>   "the two controls copied the same eleven lines " = let's count: the(3)+1=4, two(3)+1=8, controls(8)+1=17, copied(6)+1=24, the(3)+1=28, same(4)+1=33, eleven(6)+1=40, lines(5)+1=46 → 46
>   total 58
>   "— " = 2 → 60
>   "the class string, the" = 21 → 81
> Line 2: "`useId` derivation, the `-message` id and the `tone === 'error'` rule — so the field family had"
>   "`useId` derivation, " = 19 → 19
>   "the `-message` id " = 18 → 37
>   "and the `tone === 'error'` rule " = 31 → 68
>   "— so the field family had" = 25 → 93 ✓
> Line 3: "two places to change while the wrapper, the third piece of it, knew nothing about them. The"
>   = "two places to change while the wrapper, the third piece of it, knew nothing about them. The" ≈ 90 ✓
> Line 4: "wrapper keeps the label and the message because it renders them, and the control's half sits"
>   ≈ 88 ✓
> Line 5: "beside it in `src/lib/` — the home the earlier decision gave helpers that hold no rule, and the"
>   ≈ 93 ✓
> Line 6: "only one that can hold an exported function or hook next to a component. The wiring is a hook"
>   ≈ 92 ✓
> Line 7: "because `useId` is what makes a generated id, and `FieldTone` is imported rather than declared"
>   ≈ 91 ✓
> Line 8: "again so the tone has one definition; being a type, that import adds nothing to the bundle. The"
>   ≈ 94 ✓
> Line 9: "result is the same classes on the same elements — the select's list is unchanged, and the input's"
>   ≈ 95 ✓
> Line 10: "placeholder tone arrives one position later, which the browser does not read."
>   ≈ 75 ✓
> 
> Good. Now replace lines 1116–1125 with these 10 lines.
> 
> old_text (exact current text):
> ```
> **Reason:** the two controls copied the same eleven lines — the class string, the `useId` derivation, the
> `-message` id and the `tone === 'error'` rule — so the field family had two places to change while the
> wrapper, the third piece of it, knew nothing about them. The wrapper keeps the label and the message
> because it renders them, and the
> control's half sits beside it in `src/lib/`, the home the earlier decision gave helpers that hold no rule
> and the only one that can hold an exported function or hook next to a component. The wiring is a hook
> because `useId` is what makes a generated id, and `FieldTone` is imported rather than declared again so
> the tone has one definition; being a type, that import adds nothing to the bundle. The result is the same
> classes on the same elements — the select's list is unchanged, and the input's placeholder tone arrives
> one position later, which the browser does not read.
> ```
> 
> Good. Apply.
> 
> Then final verification read of that paragraph, and then the summary with the docs commit message.
> 
> Also: the ai-usage-log file ends at 622 with no trailing blank line? The read shows line 622 as the last content line; whether there's a trailing newline is unclear, but the earlier diff showed 623 blank (added newline). Original line 605 ended the file (read at 600-625 shows 622 last). Fine either way — the file now ends with a newline presumably. Actually, hmm: the original file ended at 605 and the previous session's log mentioned "nine committed files lack a final newline" as drift in the backend — so this file may legitimately end with a newline. Either is fine; not worth chasing.
> 
> Let me apply the rewrap and then summarise.

One paragraph wrap came out ragged from the sentence fix — reflowing it:



**▶ editor** `{"new_text": "**Reason:** the two controls copied the same eleven lines — the class string, the\nˋuseIdˋ derivation, the ˋ-messageˋ id and the ˋtone === 'error'ˋ rule — so the field family had\ntwo places to change while the wrapper, the third piece of it, knew nothing about them. The\nwrapper keeps the label and the message because it renders them, and the control's half sits\nbeside it in ˋsrc/lib/ˋ — the home the earlier decision gave helpers that hold no rule, and the\nonly one that can hold an exported function or hook next to a component. The wiring is a hook\nbecause ˋuseIdˋ is what makes a generated id, and ˋFieldToneˋ is imported rather than declared\nagain so the tone has one definition; being a type, that import adds nothing to the bundle. The\nresult is the same classes on the same elements — the select's list is unchanged, and the input's\nplaceholder tone arrives one position later, which the browser does not read.", "old_text": "**Reason:** the two controls copied the same eleven lines — the class string, the ˋuseIdˋ derivation, the\nˋ-messageˋ id and the ˋtone === 'error'ˋ rule — so the field family had two places to change while the\nwrapper, the third piece of it, knew nothing about them. The wrapper keeps the label and the message\nbecause it renders them, and the\ncontrol's half sits beside it in ˋsrc/lib/ˋ, the home the earlier decision gave helpers that hold no rule\nand the only one that can hold an exported function or hook next to a component. The wiring is a hook\nbecause ˋuseIdˋ is what makes a generated id, and ˋFieldToneˋ is imported rather than declared again so\nthe tone has one definition; being a type, that import adds nothing to the bundle. The result is the same\nclasses on the same elements — the select's list is unchanged, and the input's placeholder tone arrives\none position later, which the browser does not read.", "path": "/Users/iamop/Projects/global/book-my-event/decision-log.md"}`

### Tool · 2026-12-12 21:44:31

*result · 2,179 chars*

````text
{"query":"edit:/Users/iamop/Projects/global/book-my-event/decision-log.md","result":"Edited /Users/iamop/Projects/global/book-my-event/decision-log.md\n```diff\n-1116: **Reason:** the two controls copied the same eleven lines — the class string, the `useId` derivation, the\n-1117: `-message` id and the `tone === 'error'` rule — so the field family had two places to change while the\n-1118: wrapper, the third piece of it, knew nothing about them. The wrapper keeps the label and the message\n-1119: because it renders them, and the\n-1120: control's half sits beside it in `src/lib/`, the home the earlier decision gave helpers that hold no rule\n-1121: and the only one that can hold an exported function or hook next to a component. The wiring is a hook\n-1122: because `useId` is what makes a generated id, and `FieldTone` is imported rather than declared again so\n-1123: the tone has one definition; being a type, that import adds nothing to the bundle. The result is the same\n-1124: classes on the same elements — the select's list is unchanged, and the input's placeholder tone arrives\n-1125: one position later, which the browser does not read.\n+1116: **Reason:** the two controls copied the same eleven lines — the class string, the\n+1117: `useId` derivation, the `-message` id and the `tone === 'error'` rule — so the field family had\n+1118: two places to change while the wrapper, the third piece of it, knew nothing about them. The\n+1119: wrapper keeps the label and the message because it renders them, and the control's half sits\n+1120: beside it in `src/lib/` — the home the earlier decision gave helpers that hold no rule, and the\n+1121: only one that can hold an exported function or hook next to a component. The wiring is a hook\n+1122: because `useId` is what makes a generated id, and `FieldTone` is imported rather than declared\n+1123: again so the tone has one definition; being a type, that import adds nothing to the bundle. The\n+1124: result is the same classes on the same elements — the select's list is unchanged, and the input's\n+1125: placeholder tone arrives one position later, which the browser does not read.\n```","success":true}
````

### Assistant · 2026-12-12 21:44:49 · deepseek/deepseek-v4.1-flash

> **thinking:** Now verify the final state of the three files' new sections with a read, then summarise with the docs commit message.
> 
> Let me read decision-log 1088-1126 and the tasks.md line — already verified. Let me read the decision-log tail once to confirm the final text is clean.

**▶ read_files** `{"files": [{"end_line": 1126, "path": "/Users/iamop/Projects/global/book-my-event/decision-log.md", "start_line": 1086}]}`

### Tool · 2026-12-12 21:44:49

*result · 0 chars*

```text

```

### Assistant · 2026-12-12 21:45:01 · deepseek/deepseek-v4.1-flash

> **thinking:** Everything is in place. Line 1116-1125 is wrapped a bit shorter than the file's ~100 width (≈83-96) but consistent and readable. Hmm, it's noticeably narrower than the rest of the file (which uses ~100). Let me consider re-wrapping to fill ~95-100. My earlier count of line 1 at 81 chars... The lines are 83-96 chars; the file's norm is up to 100. It's slightly narrow but not wrong. Should I bother? The file has no formatter and previous entries sit at ~100. A slightly narrower paragraph is a cosmetic thing; I'd rather make it match. But each edit risks more churn. Let me re-wrap once to fill the width properly — it's a small, safe change and makes the entry look like the rest of the file.
> 
> Rewrite to ~98-100 chars per line:
> 
> Text: "**Reason:** the two controls copied the same eleven lines — the class string, the `useId` derivation, the `-message` id and the `tone === 'error'` rule — so the field family had two places to change while the wrapper, the third piece of it, knew nothing about them. The wrapper keeps the label and the message because it renders them, and the control's half sits beside it in `src/lib/` — the home the earlier decision gave helpers that hold no rule, and the only one that can hold an exported function or hook next to a component. The wiring is a hook because `useId` is what makes a generated id, and `FieldTone` is imported rather than declared again so the tone has one definition; being a type, that import adds nothing to the bundle. The result is the same classes on the same elements — the select's list is unchanged, and the input's placeholder tone arrives one position later, which the browser does not read."
> 
> Greedy wrap at 100:
> L1: "**Reason:** the two controls copied the same eleven lines — the class string, the `useId` derivation," → count: 12+46+2+18+18("`useId` derivation,"=18)+1 = 97 ✓ (let me verify: "**Reason:** " 12, "the two controls copied the same eleven lines " 46 → 58, "— " 2 → 60, "the class string, " 18 → 78, "the `useId` derivation," = 3+1+7+1+11 = 23 → 101. Hmm too long. Drop "the" before `useId`: 
> L1: "**Reason:** the two controls copied the same eleven lines — the class string, `useId` derivation, the" → 12+46+2+18+17+3? = "`useId` derivation," 17 → 95, " the" 4 → 99 ✓
> L2: "`-message` id and the `tone === 'error'` rule — so the field family had two places to change while" → "`-message` id " 14, "and the " 8 → 22, "`tone === 'error'` rule " 23 → 45, "— so the field family had two places to change while" 54 → 99 ✓
> L3: "the wrapper, the third piece of it, knew nothing about them. The wrapper keeps the label and the" → 27+1... let me count: "the wrapper, " 13, "the third piece of it, " 23 → 36, "knew nothing about them. " 25 → 61, "The wrapper keeps the label and the" 36 → 97 ✓
> L4: "message because it renders them, and the control's half sits beside it in `src/lib/` — the home the" → "message because it renders them, " 32, "and the control's half sits beside it in `src/lib/` — " 51 → 83, "the home the" 11 → 94 ✓
> L5: "earlier decision gave helpers that hold no rule, and the only one that can hold an exported function" → "earlier decision gave helpers that hold no rule, " 48, "and the only one that can hold an exported function" 51 → 99 ✓
> L6: "or hook next to a component. The wiring is a hook because `useId` is what makes a generated id, and" → "or hook next to a component. " 28, "The wiring is a hook because " 28 → 56, "`useId` is what makes a generated id, " 38 → 94, "and" → 98 ✓
> L7: "`FieldTone` is imported rather than declared again so the tone has one definition; being a type, that" → "`FieldTone` is imported rather than declared again so the tone has one definition; " 78, "being a type, that" 18 → 96 ✓
> L8: "import adds nothing to the bundle. The result is the same classes on the same elements — the select's" → "import adds nothing to the bundle. " 34, "The result is the same classes on the same elements — the select's" 62 → 96 ✓
> L9: "list is unchanged, and the input's placeholder tone arrives one position later, which the browser does" → 98 ✓
> L10: "not read." → 9, better merge into L9? L9 would become 98 + 9 = 107 too long. Keep "not read." on its own — a 9-char last line is what greedy wrapping gives. Hmm, that's the ragged end (like the file's other paragraphs, which also have a short last line — e.g. "the hand-back honest instead of a guess at an id." ends a paragraph). Fine.
> 
> Hmm, is this worth another edit round? The current version is fine (83-96 char lines); the greedy version is more consistent. Marginal. I'll leave it — it's readable and no rule is violated. Actually, hmm: the paragraph's first line at 81 chars next to sibling entries at ~100 could look inconsistent if the user eyeballs it. But re-editing again risks typos. I'll leave it and move on — the content is what matters, and the user can run Prettier... no, Prettier ignores .md. Fine, leave.
> 
> Now the final summary + docs commit message.
> 
> Docs commit message (conventional, subject ≤72, body wrapped at 72, two blank lines + trailer):
> 
> Subject: "docs: record the design foundation refactor" (43) ✓
> 
> Body:
> 
> ```
> Mark the Phase 6 foundation Refactor done in tasks.md, and log the two
> decisions it settled: the focus ring is one class string in
> lib/focusRing.ts with the button keeping its own offset, and the field
> control's look and id wiring live in lib/fieldControl.ts so TextInput and
> Select stop copying them. The reasons and the two class-list orderings
> the composition moved are recorded with them, and the AI usage entry
> describes the session.
> ```
> 
> Line lengths ≤72:
> "Mark the Phase 6 foundation Refactor done in tasks.md, and log the two" = 70 ✓
> "decisions it settled: the focus ring is one class string in" = 58 ✓
> "lib/focusRing.ts with the button keeping its own offset, and the field" = 69 ✓
> "control's look and id wiring live in lib/fieldControl.ts so TextInput and" = 71 ✓
> "Select stop copying them. The reasons and the two class-list orderings" = 69 ✓
> "the composition moved are recorded with them, and the AI usage entry" = 68 ✓
> "describes the session." = 22 ✓
> 
> Then blank, blank, trailer.
> 
> Also in the summary, mention the observed staleness of `project-context.md`'s "Current state" ("Phase 6 (frontend foundation) is next") and offer to update it — ask if they want it (rule 4: update project-context only when an architectural decision changes; the state paragraph is a summary, and the earlier session did refresh it). I'll flag it and offer.
> 
> And confirm this chat's scope is complete: Phase 6 REFACTOR done; next task is the RED/GREEN API client — which belongs to a new chat per rule 10 ("one chat per task"; also that line is labelled RED/GREEN meaning it's one chat with Red→Green→Refactor→docs). So I stop here and hand back.
> 
> Let me write the final message.

Docs updated and verified. This chat's task — the Phase 6 design-foundation **Refactor** — is complete.

## What the documentation commit contains

**`tasks.md`** — Phase 6's line 98 is now `[x] REFACTOR: design foundation cleanup (one home per treatment, no duplication across the components)`. Nothing else in the phase list was touched: the two `RED/GREEN` tasks below it (API client + guards, then layout/navigation/states) are still `[ ]`.

**`decision-log.md`** — two entries appended after the modal's focus contract:
1. *The focus ring is one class string, and the button owns its offset* — records that `FOCUS_RING` lives in `lib/focusRing.ts`, that the two `ring-offset-*` classes stay with the button because the offset is about its borderless surface, that the composed class list is the same set of utilities (with `outline-none` two positions earlier and no resolution by attribute order), and why the module is a `.ts` file in `src/lib/` rather than `Field.tsx`.
2. *The field control's look and wiring live in `lib/fieldControl.ts`* — records the two exports, that `FieldTone` stays in `components/Field.tsx` and crosses as a type, that `Field.tsx` is unchanged, and the wrap-up that the select's class list is identical and the input's placeholder tone lands one position later.

**`ai-usage-log.md`** — one entry for this session: what the assistant read (the seven suites, nine components, and the installed `react-refresh` rule's source, which is what moved the helpers to `src/lib/`), what it moved, that it confirmed the outcome in the tree rather than from memory, and that you set the scope, required preserved output, and ran the four verification commands yourself.

No source file, spec, test or config was touched by this step.

## Suggested commit for the documentation update

```
docs: record the design foundation refactor

Mark the Phase 6 foundation Refactor done in tasks.md, and log the two
decisions it settled: the focus ring is one class string in
lib/focusRing.ts with the button keeping its own offset, and the field
control's look and id wiring live in lib/fieldControl.ts so TextInput and
Select stop copying them. The reasons and the two class-list orderings
the composition moved are recorded with them, and the AI usage entry
describes the session.


Co-authored-by: Cline <205137888+cline[bot]@users.noreply.github.com>
```

This is separate from the `refactor:` commit you already made, as the workflow requires.

## One observation for you to decide on

`project-context.md`'s **Current state** paragraph still ends with "Phase 6 (frontend foundation) is next." — which is now stale: `specs/06` is agreed, the design foundation's Red, Green and Refactor are all committed, and the next pending item is the API client / `AuthContext` / route guards. I deliberately left it alone, because rule 4 says that file changes only when an architectural decision or convention actually changes (a previous session did refresh that paragraph at a phase Refactor, so it is a judgement call rather than a rule). Say the word and I'll add it to this documentation commit — or leave it, and I'll flag it again when Phase 6 closes.

## Handing back

The Phase 6 foundation task is finished: deliverable complete, your four verification commands green, and `tasks.md` reflecting the real state. Per the one-chat-per-task rule I'm stopping here — the next task (`RED/GREEN: API client with envelope parsing, AuthContext, token persistence, protected + admin route guards`) should start in a fresh chat, which will load `project-context.md`, `tasks.md`, `decision-log.md` and `specs/06` again before planning.

---
*75,671 tokens (estimated, chars/4)*
