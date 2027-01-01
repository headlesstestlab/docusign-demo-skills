---
name: docusign-request-type
description: Builds Docusign Agreement Desk request types - the entries in Create Request's picker with the intake form a requester fills in - as an importable .zip, with fields stored to agreement fields or the account's custom fields and show/hide rules, with optional import in the user's signed-in browser. Use it when someone wants only the intake side of Agreement Desk - a request type, intake form, legal front door, request catalogue, or requests that arrive by email - for NDAs, contracts, legal questions, purchases or policy exceptions. Not when the request must also be handled automatically (route, approve, generate, send) or needs a workflow - use docusign-solution; for CLM eForms use docusign-clm.
metadata:
  version: "v2027.01.01.2"
---

# Docusign request type builder

This skill turns an intake process into Agreement Desk **request types**: the `.zip` that
**Requests ▸ Settings ▸ Request types ▸ Import** takes. Each type is a tile in Create Request's
picker plus the form a requester fills in. Each answer is stored on the request, either in one of
Docusign's own agreement fields (a *provision*) or in one of the account's *custom fields*.

There is no public schema for the package, and every rule in the compiler was measured against the
live product. So **never write the package JSON by hand.** Write a **spec**, and let
`scripts/compile.mjs` build and check it.

## Before anything else: custom fields are permanent
A field bound with `{"custom": "<Name>"}` writes the account-wide custom field `C_<Name>`.
- Import **creates it, or updates it if it already exists**. A different label or option list
  rewrites that field in every form in the account.
- Deleting the request type later leaves the field behind.

So:
- **Prefer a provision** whenever one fits: Party, Effective Date, Expiration Date, Total Contract
  Value, Payment Terms, Governing Law, and the rest listed in `references/spec-format.md`.
- **Name custom fields for the organisation**, specific enough not to collide with fields the
  account may already have. Ask the user whether their account already has intake fields to reuse.
- **Bind dropdowns, radios and checkboxes as `Text`** (the options stay in the form), never as an
  account-wide `Dropdown`, unless the user explicitly wants that.
- **Tell the user** which custom fields a package creates. `compile.mjs` lists them.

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

- **Right skill.** This skill builds request types only. Stop when a request must also be routed, approved, generated or sent. Say so, and build it all with docusign-solution.
- **Customer and country.** Ask once for both when you do not have them.
- **Names.** Every name you create starts with the customer's name, once. Request statuses keep plain shared names. Ask for the names before you build, each with a default. A rebuild keeps the names and replaces the earlier load.
- **People.** No real customer address and no real person's name, in recipients or sample data. Use roles, `presenter`, groups and the demo people. A signer is never a group.
- **Custom fields.** Reuse before create: look up each account-wide object and field in `references/vocabulary.md` and keep its name. Before more than 3 new ones, list them and ask.
- **Language.** Forms and request types are in the documents' language.
- **Run record.** Start it with `node scripts/run-record.mjs start <project>`. Add each later request with `node scripts/run-record.mjs ask <project> "<their words>"`. Pass `--run <project>/run.json` to the hand-off.

## Workflow

### 1. Understand the intake
Find out:
- which request types the team needs, and one sentence each on what it's for;
- what a requester must tell legal (or the receiving team) for each;
- which answers decide routing or urgency;
- which questions appear only sometimes.

Infer a sensible form from the purpose rather than interviewing at length.

### 2. Write one spec per type
`references/spec-format.md` is the full reference: every key, field type, provision, custom-field
rule, rule operator and limit. The form's fields follow the web-form spec. Pick the closest example
in `references/examples/`:

| Example | Shows |
|---|---|
| `general-legal-request` | short |
| `nda-request` | Party, provisions, urgency rule |
| `msa-request` | many rules |
| `new-software-request` | uploads and data questions |

The examples belong to a fictional company, "Fontara". Use their *shape*, never their company names. Reuse
their library fields (`references/library-fields.md`: a bound library field adds nothing new to the account). Never copy
a Dropdown with `accountWideOptions` (Fontara's own shared lists): bind yours as Text.

Conventions:
- `name` is the picker tile, and **workflow triggers match it by name**, so make it distinct.
  `description` is 400 characters at most.
- **Bind every data field**, to a provision or a custom field; an unbound field's answer may not be
  stored. A file field stays unbound, and its files become the request's documents.
- **Show/hide rules only.** A field that is required only sometimes is `required: true` plus a `show`
  rule; a hidden required field doesn't block Submit.
- **Keep option labels ASCII**, because values are derived from labels.
- **Single page** is the proven shape.
- **At most 15 file fields** per form.

### 3. Compile
```bash
node <skill-dir>/scripts/compile.mjs <type>.spec.json
node <skill-dir>/scripts/compile.mjs a.spec.json b.spec.json c.spec.json --name "Legal intake"
```
- One spec writes `<id>.request-type.zip`.
- Several specs write one shared package. The compiler splits it into `part-N.zip` files when
  import would otherwise refuse it (more than about 50 types, forms and custom fields in one import
  creates *nothing*).
- **ERROR** means nothing was written; fix the spec.
- Pass the **WARNING** about custom fields on to the user, with the list.

### 4. Make sample requests
Make 5 sample requests for each type (up to 10 when the user asks for more), with a mix of statuses: 2 early
(Draft or In Progress), 1 Pending Approval, 1 Approved / Ready to finalize, 1 Completed or Cancelled. Write them in
`samples/<type-id>.json` beside the specs: `{ "type": "<the spec's name>", "requests": [{ "title", "values": {
"<the form's label>": value }, "walk": ["Draft", …], "dueInDays"?, "notes"? }] }`. Give the values of the customer's
story: an option from the list, dates as YYYY-MM-DD, numbers as numbers, every required field, a title of its own each
(`references/spec-format.md`, Sample requests). Compile again: it checks each request against the form. Pass the
`samples` folder to the hand-off too, and Demo Hydrator's Load what Claude made creates them on the account.

### 5. Deliver
Hand over the `.zip` files as the hand-off (below) says. Summarise each type: its fields, what each is stored
as, its rules, and the custom fields the package creates. Then give these upload steps:
1. In Docusign: **Requests ▸ Settings ▸ Request types ▸ Import**, then choose the `.zip`. Import one
   part at a time, waiting for each to finish.
2. Import creates **new** types (a name already taken becomes "… (1)") and they arrive **active**:
   immediately offered in Create Request. Deactivate a type in Settings if it isn't ready.
3. **If Import reports "Failed", don't retry straight away.** Check the request-type list first; a
   "Failed" import has been seen to create the type anyway.
4. Open Create Request and pick the new type to see its form.

Read `references/gotchas.md` for the rest.

### 6. Optional: import it for them
Do this only if the user asks, and only with their explicit OK for this specific package, after
repeating the custom-field warning. Follow `references/live-upload.md`. It uses their own signed-in
browser, never their credentials, and never submits a request.

## Hand-off (always the last step)

Do this every time you finish, without being asked: the user must never have to ask where the file is.
Word each line the user reads (this block, a question, an error) as `references/writing.md` says.

1. **Name it** `<customer>-<intake>-request-type.zip` (lowercase words and hyphens, for example `acme-nda-request-request-type.zip`). Never a bare name such as `bundle.zip`.
2. **Make the .zip.** Run `node <skill-dir>/scripts/handoff.mjs --name <customer>-<intake>-request-type.zip --customer '{"name":"Acme"}' --run <project>/run.json --country <ISO> [--language <name>] [--approved-fields C_A,C_B] <files>` with each request type .zip the compile wrote, its spec and the `samples` folder. In Cowork,
   add `--to <folder>` for the folder the user selected.
   `--customer` is the customer answer as JSON: `{ "name", "legalName"?, "shortNames"?: [], "domain"? }`. Only name is required.
   `--run` is the run record (Rules for every build). `--country` is the customer's country as an ISO code. `--language` is the documents' language when it is not English ("German"). The hand-off checks the specs' formats and language against them. Fix each ERROR, compile again, and run it again. More than 3 new custom fields need the user's yes first: list them, ask, and pass the approved ones as `--approved-fields`. Fix each WARNING it prints, then run it again.
3. **Share only this .zip**, never the files in it one by one:
   - the Claude app, claude.ai: share it with your file-sharing (present files) tool, so the chat shows a file card. A
     file only in your workspace (`/home/claude/…`) cannot be downloaded;
   - Cowork: it is in the folder the user selected. Claude Code: print its absolute path.
   Never say a file is shared or saved where you did not put it.
4. **End your reply with this block**, filled in, in the user's language. Keep the file name and the link. Keep all three places unless you are sure which surface you are on:

   **Your request type:** `<customer>-<intake>-request-type.zip` — download it from the file card above (Claude app/chat) · it's in `<folder>` (Cowork) · `<absolute path>` (Claude Code).
   **Next:** [Open Load what Claude made in Demo Hydrator](https://agreements-webapp.onrender.com/#/claude-skills?tab=load) and drop the .zip there (or in Docusign: Requests ▸ Settings ▸ Request types ▸ Import, select the numbered .zip in it).

## Files
- `scripts/compile.mjs`: specs to import `.zip`(s), with checks.
- `scripts/lib/`: the compiler, generated from the gallery repo. Don't edit it.
- `references/spec-format.md`: every key, binding, provision and limit.
- `references/examples/*.spec.json`: four complete real specs.
- `references/gotchas.md`: behaviour after import.
- `references/live-upload.md`: the browser import procedure.
