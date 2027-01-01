---
name: docusign-solution
description: Plans and builds a complete Docusign solution from a short business-process description - the uploadable files (Workflow Builder workflows, web forms, Agreement Desk request types, document templates, eSignature templates, AI agents, CLM workflows, CLM doc-gen forms and eForms) with the upload order, the upload path per file, the account prerequisites and an honest list of what cannot be built. Use it when the request needs more than one asset (two workflows count), which is most business processes - a document filled with per-deal data (names, amounts, terms) and sent for signature, anything started from Salesforce, HubSpot, an ERP, a form, a request, a schedule or an event that also needs its document or form built, approvals plus an agreement, an AI step - a demo build, or whether Docusign can do a process at all. When unsure whether one asset is enough, use this skill; it hands single assets to the per-asset skills. Not for a request that clearly asks for one asset only - use that docusign-* skill.
metadata:
  version: "v2027.01.01.2"
---

# Docusign solution builder

This skill turns a customer prompt into a **solution manifest** and compiles it into a **bundle**: a `.zip` of
every uploadable file, plus a `README.md` with the upload order, the upload path per file, the prerequisites
with how to check each, and what was not built. Every compiler here was proven against the live product, so
**never write a Docusign file by hand**: write specs and a manifest, and let `scripts/compile.mjs` build and
check them.

**Per-asset skills** go deeper on one asset: docusign-workflow, docusign-webform, docusign-request-type,
docusign-document-template, docusign-esignature-template, docusign-ai-agent and docusign-clm (CLM workflows, Doc
Gen forms, eForms). A Gen for Salesforce template (a Word file with `<# … #>` tags) is not a bundle asset: build it
with docusign-gen-salesforce.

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

- **Right skill.** One process is one bundle, never several single-asset hand-offs.
- **Customer and country.** Ask once for both when you do not have them. The manifest always has `customer`, `tailoring` and `region`.
- **Names.** Every name you create starts with the customer's name, once. Request statuses keep plain shared names. Ask for the names before you build, each with a default. A rebuild keeps the names and replaces the earlier load.
- **People.** No real customer address and no real person's name, in recipients or sample data. Use roles, `presenter`, groups and the demo people. A signer is never a group.
- **Custom fields.** Reuse before create: look up each account-wide object and field in `references/vocabulary.md` and keep its name. Before more than 3 new ones, list them and ask. Write the yes in `approvedNewObjects`.
- **Language.** Forms and request types are in the documents' language.
- **Run record.** Start it with `node scripts/run-record.mjs start <project>`. Add each later request with `node scripts/run-record.mjs ask <project> "<their words>"`.

## Workflow

**Run record.** Start it first: `node scripts/run-record.mjs start <project> --surface desktop|web|code|cowork|unknown`.
It writes `<project>/run.json`. Write the first request into `prompt`, verbatim. As you go, add each question and answer
to `questions`, fill `assumptions` (`customer`, `industry`, `region`, `baseStory`, `notes`) and each workaround.

### 1. Read the prompt
Pin down: how it starts, who fills in what, which documents, who approves and in what order, who signs, where AI
is wanted, who is told at the end, the platform (IAM or CLM).

**The tailoring answers**: always write the manifest's `customer` (`references/solution-spec.md`), `tailoring` and
`region` (`node scripts/tailoring.mjs --country <ISO>` prints both), and for a language other than English, `language`
(`references/planning.md` §8). The compile refuses a manifest without them, and what disagrees.

### 2. Plan the asset set
Follow `references/planning.md` table by table: platform → start → data source → documents → approvals → AI →
notifications. Each row names the spec shape that builds it. Look every need up in
`references/capabilities.md`:
- **proven**: build it;
- **compiled-unproven**: build it, and tell the user it is not yet proven live;
- **not-modelled / refused**: it is a **gap**. Do NOT invent a step for it. Add a `gaps` entry (the need in the
  customer's words, the capability id, and `instead`: the nearest supported pattern, or "none").

### 3. Ask first, then apply defaults
**Ask with the tailoring questions** (same message) when the prompt leaves out the people (who approves, who
countersigns: names and emails), the account (CLM users, folders, attributes) or the wording of a document the
customer owns. Give each a default and **wait for the answer**. Build with placeholders only when the user says so, or
does not know yet. A new request field is a permanent account field: reuse a library one (`references/library.md`), or
list it here (over 3 new ones: Rules). Ask only what changes a file (`references/questions.md`); the defaults in `references/planning.md` §8
settle the rest.

### 4. Write the specs and the manifest
Make a project folder:
```
<project>/
  manifest.json                        the solution (references/solution-spec.md)
  account.json                         optional: account values READ from the account, never written to pass a compile
  workflows/specs/<id>.json            references/specs/workflow.md
  webforms/specs/<id>.json             references/specs/webform.md
  request-types/specs/<id>.json        references/specs/request-type.md
  request-types/samples/<id>.json      5 sample requests
  document-templates/specs/<id>.json   references/specs/document-template.md
  agents/specs/<id>.json               references/specs/agent.md
  clm-workflows/specs/<id>.json        references/specs/clm-workflow.md
  clm-eforms/specs/<id>.json           references/specs/clm-eform.md
  esign-templates/specs/<id>.json      references/specs/esign-template.md (its PDFs: esign-templates/documents/)
```
**Write each spec from its reference** (`references/specs/<kind>.md`), following the planning rules. A library spec
(`references/library.md`) can be named by its id when it fits as is; copy it into the project under a NEW id when it
needs changes. A NEW eSignature template (`esignTemplates`, a fixed document sent as
is) goes in `esign-templates/specs/<id>.json` (`from` an inline document; `references/specs/esign-template.md`, and the
docusign-esignature-template skill goes deeper); `compile.mjs` prints its PDF into `esign-templates/documents/` with
headless Chrome or Chromium. A document filled from answers stays a document template + `sign`.

**Worked examples** (`references/examples/<prompt-id>/`, listed in `references/library.md`): twelve real answers,
each showing an asset kind or pattern once. Read one only for the pattern it shows; never
copy one.

**Demo papers** (what a demo files for the triage to score): write each in full as a `.docx` in `<project>/papers/`
and list it in the manifest's `papers` (`references/solution-spec.md`). Story files carry the story's papers: tailor
those, keep their full structure. The compile warns on a thin paper and still builds: fix it, then compile again.
**The bundle .zip carries the papers** (`papers/`). Tell the user: Load what Claude made checks them, and
the user files each one.

Other manifest keys: `webformTemplates` (a web form from a library eSignature template, signed on its last page),
`clmDocgenForms`, `clmEforms` (HTML to paste; planning.md §3b says when, and which answers are attributes),
`integration` (API payloads, CSV headers: in the README), `notBuildable` (required when nothing can be built; say why).

The rules that break solutions most often (the compiler refuses most of them):
- An agent never travels in a package: list it in `agents`, and every agent a workflow runs must be there.
- Two workflows that both open the same request type: list it in `sharedRequestTypes`; the first one with a
  Create a Request carries it.
- A request FORM cannot show or hide by amount: give the intake a band dropdown. A workflow under a request-submitted
  start can branch on a request's Number or Currency field (`if: { field, gt }`).
- Approval steps exist only under a request start; elsewhere use a decision web form for the approver. Every approval
  needs an `if: { approved }` after it: the compile refuses one without (a rejection would stop the run).
- Signing the reviewed paper: one pattern, `references/build-rules.md` §8. Never a signature page in its place.
- **An approver is never a placeholder** (`@example.com`; the compiler refuses it: Load what Claude made cannot match it, and the
  approval waited on nobody). Ask for the real person; when the user says to build anyway, an approver is
  `{ "user": "presenter" }` (whoever loads the bundle approves live: the demo default) or a `{ "group": "<role>" }`. Mode
  `all` takes users only: with unknown people, one approval per group in a `parallel`, joined by `if` `all` `approved`.
- Named users and groups are `{ "user": "<email>" }` / `{ "group": "<name>" }`. Without `account.json` they compile to
  placeholders and the README tells the customer to pick each one; only the account's own directory goes in `account.json`.
  The README says where a group is made; do not add your own "the group exists" prerequisite.
- A request **message** goes to a person, never a `{ "group" }`: Send Message from a Request takes users and email
  addresses only (a product limit; the compiler refuses a group). Message one person of the team (`{ "user": "<team>@example.com" }`),
  `owner`, `submitter` or a team mailbox (`{ "email": "…" }`); an approval may still go to the group.
- An agent's instructions name only tools its capabilities hold (the check refuses others, and names the
  capability to add: reading a document with `system_dms_get_documents` needs Find Agreements).
- Unknown people (after you asked, and only when the user agrees): `<role>@example.com` placeholders for owners,
  followers and messages; approvers as above.
- **Never invent account values** (user GUIDs, ids, keys) to pass a compile. If the compiler wants one, stop and
  ask for it, or leave it out of `account.json`: without it a user or group stays a placeholder, a CLM assignee or a
  CLM folder (`{ "name" }`) compiles empty and the README says where to pick it, and an eForm attribute id stays
  `REPLACE:`. Say so to the user. The compiler refuses made-up ids (`00000000-…`, a repeated digit, `placeholder…`,
  a directory user at `@example.com`); no worked example ships an `account.json`.
- **A library spec must travel to any account.** No account's ids: an eSignature brand is named (or the
  account's sending default), a signing group by its name (it must exist there, or the role is a plain recipient), a
  Make a Web Request step gets the account's own connection, and a workflow's `esign` step names a library eSignature template,
  which its package carries (a step on the account's own template, `fromAccount`, names a `library` fallback too). Library people are
  placeholder personas: on the account they become the account's users (the README lists each to pick).
- Every document template needs at least one `examples` entry: a value for each sender field from the prompt's own
  data (placeholder people), a listed option for each dropdown, rows for each line-item table, and 2–3 `expect`
  strings. The check refuses a template without one; only Demo Hydrator's live check reads the `expect` strings.

### 5. Compile and check until clean
```bash
node <skill-dir>/scripts/compile.mjs <project>/manifest.json [--account <project>/account.json] --out <customer>-<process>-bundle.zip
```
It compiles every asset, checks every file against the product's schemas, each workflow's required drawer
fields and export-key parity, and every gap (a gap on a proven capability is refused: build it). **ERROR**
lines mean nothing was written: fix the specs and run again. Pass every **WARNING** to the user (the README lists the
not-yet-proven capabilities too). Also pass on:
- the **FOOTPRINT** lines: the new permanent custom fields, the statuses against the cap of 30, each workflow's size;
- the **CONFIRM** lines: the account prerequisites (connected apps the workflows use, Docusign Connect for event and
  schedule starts, CLM account settings for the CLM step kinds, notary, tab order, …);
- the **ACCOUNT SETTING** lines: each eSignature setting a template needs and who can turn it on (an account admin,
  or only Docusign: an Account Plan Editor item or an add-on). One marked BLOCKS breaks that template while off.

Refused by the compiler, so plan around them: a markdown table in agent instructions; over 5 SMS / WhatsApp
recipients, or text to an in-person signer or witness; a template-linked web form on a template with an in-person,
witness or notary role; CLM names with `/ \ : * ? " < > |` or over the limits, attribute values over 400 characters,
a CLM loop past 10,000 activities, a CLM workflow name the account already has. Not built by these skills: Agreement
Manager worksheets (made in the product), notary tabs, conditional routing, a template password and signer markup;
seed agreements in Agreement Manager, reports and dashboards, escalation, delegation, currency conversion and
visibility by team (`references/build-rules.md` §11 says what to do for each).

**Never delete or edit a gap, a prerequisite or a warning to change what the README says.** A gap you built
anyway (a compiled-unproven setting) keeps its entry with `instead` starting "built: …": the README lists it as
built, not yet proven live. If a README line looks wrong, tell the user; do not hide it.

**Never ship text you know is false.** No email, invite, screen, form or document may say a gap happened ("The
signed copy is on the opportunity" when storing it is Not built): word it for what is built ("The signed NDA is in
Docusign"), or leave it out, or ask. The check warns when a step's wording reads like a not-built gap; fix the text
and compile again. An `instead` that points outside the bundle (a Salesforce setting, another product) says whether
it is proven; an unproven one is never written as a prerequisite.

**A lab or test copy:** `--lab-prefix "ZZ Lab "` renames the objects only (agents drop any character but letters,
digits and spaces from it: Agent Studio refuses "·"). Never write a second manifest that swaps
addresses or renames people: the placeholders stay, and are replaced in the account as the README lists.

### 6. Deliver
**Every way the build differs from what the user asked for is a `gaps` entry in the manifest** (`need` in their
words, `instead`: what the bundle does), compiled before you deliver, so the README's "Not built" lists it: a
Yes/No per option instead of a multi-select, an invite with a link instead of a plain email, a person who writes
what the prompt said an approver's comment would carry. The customer reads the README, not the chat. Never write
a "how it differs" section in the chat that the README does not have.

Hand over the bundle `.zip` as **Hand-off** below says, name the project folder, and summarise in a few lines: what starts it, the steps,
what each upload creates, and the **Not built** list with its alternatives. **Copy the "Not built" and "not yet
proven" lists from this compile's README** (its "Not built" and "Built, not yet proven live" sections) and its
WARNING lines, never from memory or the references: a capability proven since is not listed there, and saying it
is unproven misleads the customer. For a region, also pass on the README's
"Region: what Docusign keeps as it is" list. Point them at the bundle's
`README.md` for the upload order, the upload path of each file and the prerequisites to confirm first.
Never upload, publish or run anything for them unless they ask and confirm, file by file.

## Hand-off (always the last step)

Do this every time you finish, without being asked: the user must never have to ask where the file is.
Word each line the user reads (this block, a question, an error) as `references/writing.md` says.

1. **Say the story.** If the user gave you a demo story's files (a `<id>-story-files` folder or .zip from Demo Hydrator), set `"basedOnStory": "<id>"` in the manifest before you compile. The id is the `id` in its `story.json`. solution.json and the README then carry it, and Load what Claude made shows the story. Set it also when a library story was only your pattern. The ids are in `references/stories.md`. Give every item a name for the customer, for example "Cascadia Third Party Paper Triage" (not "Third Party Paper Triage"). An account with the story set up already has the story's names, and a second item of one arrives as "<name> (2)". The customer must not read the story's company (Fontara) anywhere. A question whose options name it is a shared account field with a fixed list: leave it out.
2. **Name it** `<customer>-<process>-bundle.zip` (lowercase words and hyphens, for example `john-deere-vendor-onboarding-bundle.zip`). Never a bare name such as `bundle.zip`.
3. **Make the .zip.** Run `node <skill-dir>/scripts/handoff.mjs --name <customer>-<process>-bundle.zip <files>` with the bundle .zip the compile wrote. It only copies the bundle, under this name, to where the user gets files. In Cowork,
   add `--to <folder>` for the folder the user selected.
4. **Share only this .zip**, never the files in it one by one:
   - the Claude app, claude.ai: share it with your file-sharing (present files) tool, so the chat shows a file card. A
     file only in your workspace (`/home/claude/…`) cannot be downloaded;
   - Cowork: it is in the folder the user selected. Claude Code: print its absolute path.
   Never say a file is shared or saved where you did not put it.
5. **Say the run record.** Tell the user that the bundle includes its run record: their prompt and what you did. Tell them that Demo Hydrator's owner can see it.
6. **End your reply with this block**, filled in, in the user's language. Keep the file name and the link. Keep all three places unless you are sure which surface you are on:

   **Your bundle:** `<customer>-<process>-bundle.zip` — download it from the file card above (Claude app/chat) · it's in `<folder>` (Cowork) · `<absolute path>` (Claude Code).
   **Next:** [Open Load what Claude made in Demo Hydrator](https://agreements-webapp.onrender.com/#/claude-skills?tab=load) and drop the .zip there.

## Files
- `scripts/compile.mjs`: manifest + project folder → bundle `.zip`, with every check. Don't edit `scripts/lib/`.
- `references/planning.md`: the decision table, defaults and the gap rule. `references/build-rules.md`: the rules from
  real builds, with an example each, and what cannot be built.
- `references/solution-spec.md`: every manifest key. `references/capabilities.md` (`.json`): every capability and its status.
- `references/account-binding.md`: your account's id and connections.
- `references/questions.md`, `references/specs/`, `references/library.md` (the worked examples and library specs).
