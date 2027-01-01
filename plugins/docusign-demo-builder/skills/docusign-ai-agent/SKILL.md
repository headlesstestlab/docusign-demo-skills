---
name: docusign-ai-agent
description: Designs a Docusign AI agent (Agent Studio, Automations ▸ Agents) and produces a validated build sheet for Agent Studio's editor - capabilities, instructions, chat starter prompts, workflow outputs and knowledge files - with optional entry in the user's signed-in browser. Use it when someone wants just the agent - a chat assistant that answers from signed agreements, or the agent of an Execute AI Agent step (triage, NDA check, obligation extraction, summaries, risk scoring) - even if they only describe what it should do. Not when the agent is one step of a process that also needs a workflow, request type or documents built - use docusign-solution.
metadata:
  version: "v2027.01.01.2"
---

# Docusign AI agent builder

This skill designs an **Agent Studio agent**: its name, description, instructions, the capabilities
(tools) it may use, its chat starter prompts, and the outputs it hands a Workflow Builder workflow.

**Agent Studio has no import or export.** Agents are made in its editor, so the deliverable is a
**build sheet**: a step-by-step, copy-paste page for **Automations ▸ Agents ▸ Create New**. Before
writing it, `scripts/compile.mjs` checks the spec against the editor's own limits and the measured
capability table.

## Tailor it (before you build)

Do this before you plan or write a file. Details: `references/tailoring.md`.

1. **Story files with `tailoring.json`.** Run `node scripts/tailoring.mjs <their folder>`. Use what it prints:
   ask no customer or country question, guess no format. The account, concept check, scope and summary questions stay.
2. **Answers in the prompt.** Confirm a "Tailoring (from Demo Hydrator):" block in one line and go on:
   "Building for Nordbank (Financial services ▸ Bank) in Germany. Language: English with local formats and concepts. Reply with a change, or I go on."
3. **Else ask.** Ask the rest in one numbered message, each with its default.
   Add: "Reply 'use my defaults' to take every default." From scratch, ask the use case and name the closest story in `references/stories.md`.
   Default country: the one the prompt implies, else the United States. Never invent a real company's name.
   Chat in the user's language. Documents, forms and emails are in the customer's.
4. **Warnings.** Say each warning that applies.
5. **Feasibility.** Per product: go, fallback or skip with the reason (`references/feasibility.md`). It only warns.
6. **Concept check: stop and wait.** Only when the bundle writes the customer's OWN paper with law or entity terms. Outside the United States, start from the concept map in
   `references/location-packs/<pack>.md`. Add the legal warning.
   Then stop. Build nothing until the user approves or edits the rows. "Use my defaults" never approves them.
7. **Blockers.** A concept with no local equivalent, or a story "not for" that country: explain it and offer another story (`references/tailoring.md`).
8. **Summary.** Show the choices on one screen. Then build, and hand over the one named .zip (Hand-off).

## Rules for every build

These come from real builds. Examples: `references/build-rules.md`.

- **Right skill.** This skill builds one agent. Stop when the agent is a step of a process that needs a workflow or a request type. Say so, and build it all with docusign-solution.
- **Customer and country.** Ask once for both when you do not have them.
- **Names.** Every name you create starts with the customer's name, once. Request statuses keep plain shared names. Ask for the names before you build, each with a default. A rebuild keeps the names and replaces the earlier load.
- **People.** No real customer address and no real person's name, in recipients or sample data. Use roles, `presenter`, groups and the demo people. A signer is never a group.
- **Custom fields.** Reuse before create: look up each account-wide object and field in `references/vocabulary.md` and keep its name. Before more than 3 new ones, list them and ask.
- **Language.** Forms and request types are in the documents' language.
- **Run record.** Start it with `node scripts/run-record.mjs start <project>`. Add each later request with `node scripts/run-record.mjs ask <project> "<their words>"`. Pass `--run <project>/run.json` to the hand-off.

## Workflow

### 1. Understand the job
Find out:
- what the agent should decide, extract or answer, and from what data (agreements, requests,
  documents, a connected CRM);
- whether people will **chat** with it, a **workflow** will run it, or both;
- for a workflow, which values later steps need, such as a risk level, a route or a date;
- whether it must **change** anything. Most agents only read; say so.
- the rules it applies (a playbook, a checklist, thresholds). When the user has none, ask once: "Shall I write a sample
  playbook for the demo, marked SAMPLE, with a preferred, a fallback and an unacceptable position per topic? (default:
  yes)". Write real positions, not blanks: an agent with an empty playbook answers nothing in the demo.

### 2. Pick capabilities, the fewest that do the job
The editor grants whole capabilities, never single tools:

| Capability | Kind | Use for |
|---|---|---|
| Find Agreements | reads | searching and reading completed agreements, their fields and hierarchy |
| Party Insights | reads | statistics and reporting on counterparties |
| Review Documents | reads | AI review of a document, Word redlines and comments |
| Search Salesforce / HubSpot / Microsoft Dynamics 365 | reads | records in a connected CRM; that account must be connected |
| Manage Requests | **writes** | reading **and** creating or changing Agreement Desk requests, notes, messages, approvals |
| Send Envelopes | **writes** | sending, updating or voiding envelopes |
| Generate Documents | **writes** | creating documents from templates |
| Ask the User | **pauses** | asking a person a question. In chat only: a workflow run would wait forever |

- **No capability** is valid: the agent works from its prompt alone, like an address splitter or a
  classifier.
- **Any writing capability needs `"acts": true`** in the spec. It is the only way to read a request's
  attachments, too. The instructions should then say what the agent must *not* change.
- **Knowledge files** (PDF, TXT, DOC, DOCX, CSV) are searched only when the agent has at least one
  capability.

### 3. Write the spec
`references/spec-format.md` is the full reference: every field, the capabilities, how instructions
render, workflow outputs, and what the editor can't express. Start from the closest example in
`references/examples/`:

| Example | Shows |
|---|---|
| `address-splitter` | no capabilities, workflow outputs |
| `nda-quick-check` | reads and reviews |
| `renewal-notice-watcher` | six outputs |
| `third-party-paper-triage` | writing capability, request routing |

The examples belong to a fictional company, "Fontara", so write for the user's organisation instead.

**A prompt that names an agent** ("adapt the agent "Account Brief" from the Docusign demo story …", as
Demo Hydrator's Customize with Claude writes it) means an agent of that app's library: find it by name
in `references/library.md` and start from its spec, under a new `id`, with `"basedOnStory"`: the `id` in the
story files' `story.json`, and a name for the customer ("Northwind Account Brief"): an account where the story is set up
has the library's agent already, and the compile refuses its name on a spec based on a story.

Conventions:
- **Name:** letters, numbers and spaces only, 50 characters at most; no `·`, `-` or `&`.
  **Description:** 1000 characters at most.
- **Instructions** are markdown in this shape (the shape Agent Studio's own builder uses, plus
  Rules):
  - "You are …" and the job, in one or two sentences, plus when to use the tools;
  - `## Core workflow`: numbered steps, including what to do when something isn't found;
  - `## Rules`: output rules, "Never invent …", "Always set every output" for workflow agents, and for an agent that
    searches: "Never conclude from a clause you could not find in the search results: answer 'cannot confirm from the
    documents found'" (`references/spec-format.md`, *Writing instructions*);
  - `## Voice and tone`.
  - Write `instructions` as an array, one item per line. The compiler joins items so headings and
    lists render. There are no tables in the editor, so use lists: the compiler refuses a markdown
    table in the instructions.
- **Starter prompts:** at most 3, each 200 characters at most, naming the kind of data the account
  holds.
- **Workflow outputs:** `{name, format, description}`. `format` is `string`, `number` or `boolean`.
  The name is a variable name. The description tells the agent what to put there, so write it as an
  instruction ("Exactly one of GREEN, YELLOW or RED").
- **Knowledge:** `[{ "file": "playbook.pdf" }]`, with the file next to the spec.
- Add `testPrompt` and `testExpect`, a question about real data and the words a good answer
  contains. They become the sheet's test step. `testAgreements` (exact agreement titles on the
  account) adds those agreements to the test, as the editor's Test panel does.
- **Chat, workflow or both:** an agent with no `outputs` is a chat agent (starter prompts); one with
  outputs and no capabilities only reads what its workflow step hands it, so give it no starter
  prompts.
- Don't use `extraTools`; the editor can't add single tools.

### 4. Compile
```bash
node <skill-dir>/scripts/compile.mjs <agent>.spec.json
```
This writes `<id>.build-sheet.md`.
- **ERROR** means nothing was written; fix the spec.
- **WARNING** (writes data, pauses for a person, needs a connected CRM) must be passed on to the
  user.

### 5. Deliver
Put the build sheet and the spec in the hand-off .zip (below), and summarise the agent: its job, capabilities, outputs
and starter prompts. The sheet walks through:
- name and description;
- In chat (starter prompts) and In a workflow (outputs);
- instructions;
- capabilities;
- knowledge files;
- **Save draft ▸ Test ▸ Publish**.

Only a published agent can be picked in a workflow's **Execute AI Agent** step. The
`docusign-workflow` skill can't carry agents in its packages, so add that step in the workflow
builder after import, then point it at this agent.

### 6. Optional: fill in the editor for them
Do this only if the user asks, and only with their explicit OK for this agent; it creates an agent
in their real account. Follow `references/live-upload.md`. It uses their own signed-in browser,
never their credentials, saves a draft only, and never publishes or runs an acting test without a
second OK.

## Hand-off (always the last step)

Do this every time you finish, without being asked: the user must never have to ask where the file is.
Word each line the user reads (this block, a question, an error) as `references/writing.md` says.

1. **Name it** `<customer>-<agent>-agent.zip` (lowercase words and hyphens, for example `acme-nda-checker-agent.zip`). Never a bare name such as `bundle.zip`.
2. **Make the .zip.** Run `node <skill-dir>/scripts/handoff.mjs --name <customer>-<agent>-agent.zip --customer '{"name":"Acme"}' --run <project>/run.json <files>` with the agent’s spec and its build sheet. In Cowork,
   add `--to <folder>` for the folder the user selected.
   `--customer` is the customer answer as JSON: `{ "name", "legalName"?, "shortNames"?: [], "domain"? }`. Only name is required.
   `--run` is the run record (Rules for every build). Fix each WARNING it prints, then run it again.
3. **Share only this .zip**, never the files in it one by one:
   - the Claude app, claude.ai: share it with your file-sharing (present files) tool, so the chat shows a file card. A
     file only in your workspace (`/home/claude/…`) cannot be downloaded;
   - Cowork: it is in the folder the user selected. Claude Code: print its absolute path.
   Never say a file is shared or saved where you did not put it.
4. **End your reply with this block**, filled in, in the user's language. Keep the file name and the link. Keep all three places unless you are sure which surface you are on:

   **Your agent:** `<customer>-<agent>-agent.zip` — download it from the file card above (Claude app/chat) · it's in `<folder>` (Cowork) · `<absolute path>` (Claude Code).
   **Next:** [Open Load what Claude made in Demo Hydrator](https://agreements-webapp.onrender.com/#/claude-skills?tab=load) and drop the .zip there (or build it in Docusign: Automations ▸ Agents ▸ Create New, from the build sheet in it).

## Files
- `scripts/compile.mjs`: spec to a validated build sheet.
- `scripts/lib/agent-spec.mjs`: the editor's rules and capability table, generated from the gallery
  repo. Don't edit it.
- `references/spec-format.md`: fields, capabilities, instructions, outputs and limits.
- `references/examples/*.spec.json`: four complete real specs.
- `references/library.md` and `references/library/*.spec.json`: the Demo Hydrator library's agents, by name.
- `references/live-upload.md`: filling the editor in a browser.
