# prompts/ — raw AI conversation history

This folder holds the AI conversations used to build Book My Event, as required by the assessment's AI usage policy.

## Rules

1. One file per conversation.
2. Each file is the raw export exactly as the tool saved it (`.md`, `.json`, `.jsonl` or `.txt`). Files are **never** summarised, edited or converted.
3. If a tool cannot export or store its history, a complete verbatim copy of that conversation is pasted into a file, and the tool is named.
4. Only credentials, personal information and local file paths may be redacted. Nothing else is removed — including dead ends, mistakes and corrections.
5. A conversation is added before its follow-up session starts, so nothing is lost.
6. Public share links are acceptable in place of a file, and are listed below when used.

## Source identification

The filename identifies which AI tool the conversation came from:

- `Plan Event Ticket System (number).md` — ChatGPT conversations.
- `cline-chat-number.md` — Cline conversations.

## Naming

Each tool's original export naming convention is retained. The number distinguishes individual conversations.

## What belongs here

Every session used on this assessment:

- project planning and specification writing
- each feature's Red → Green → Refactor cycle
- debugging and refactoring sessions
- documentation and README writing

## Sessions

| File | Conversation |
| --- | --- |
| _(pending)_ | Project planning: assessment review, architecture decisions, specs, tasks and context — exported by the developer |

## Note on ownership

The developer exports each Cline session into this folder. ChatGPT conversations are exported separately. These files are original conversation exports.
