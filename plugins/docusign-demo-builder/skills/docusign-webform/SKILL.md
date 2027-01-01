---
name: docusign-webform
description: Builds a Docusign Web Form as an importable configuration .json (Start ▸ Web Forms ▸ Upload Configuration) - intake, registration, survey, application, onboarding or claims forms with pages, fields, uploads, validation and show/hide rules, with optional upload and activation in the user's signed-in browser. Use it when someone wants only a data-collection form, asked in any language (formulario web, Webformular, formulário, formulaire) - create, convert or fix a web form, a web form JSON or form config, or clean an exported form for re-upload. Not when anyone signs on or after the form, or the submission must generate a document, send an email or route approvals - that needs a template or workflow as well, so use docusign-solution.
metadata:
  version: "v2027.01.01.2"
---

# Docusign Web Form builder

This skill turns a plain-language use case into a Docusign **web form configuration file**, the
`.json` that **Start ▸ Web Forms ▸ Upload Configuration** imports. Every rule the compiler applies
was measured against the live product. No public schema exists, and the upload endpoint accepts
almost anything, broken forms included. So **never write the configuration JSON by hand.** Write a
short **spec**, then let `scripts/compile.mjs` turn it into the config and validate it.

## What this can and cannot build

Upload accepts **standalone** web forms only. A standalone form collects data, shows a review page
and a thank-you page, and creates **no envelope, no template tabs and no Docusign signature**. A
template-linked form, the "fill it in, then sign it" kind, is refused on upload. That kind can only
be built in the Web Forms builder from an eSignature template.

Tell the user this early if their request needs signing. Then offer one of:
- a standalone form with a **typed-name attestation** (`references/blocks.md`), which is fine for
  acknowledgements, consents and internal attestations;
- the standalone form, plus a note that they can build the signing version in the builder (Start ▸
  Web Forms ▸ Create ▸ from a template). The docusign-solution skill (`webformTemplates`) builds that
  eSignature template and a field-by-field sheet for the builder. Its template may have only remote
  signers, copies and viewers: an in-person, witness or notary role cannot be on a web form.

Field types that do not exist, and what to use instead:

| Asked for | Use |
|---|---|
| Signature / initials | typed-name attestation block |
| Address component | street / city / state / ZIP fields (US address block) |
| URL, time, VIN, EIN, IBAN, ID numbers | `text` with an anchored `pattern` (see the table in `blocks.md`) |
| Country picker | `dropdown` with a list of countries |
| Repeating rows ("add another") | a fixed number of slots, each section shown by a rule ("How many dependents?" → show dependent 1..N) |
| Cross-field checks (end after start, two values match) | not possible; say so in help text |
| Yes/No toggle | `radio` with Yes / No |
| Rating / NPS / Likert | `radio` with the scale as options |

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

- **Right skill.** This skill builds one web form. Stop when the answers must also make a document, start approvals or be signed. Say so, and build it all with docusign-solution.
- **Customer and country.** Ask once for both when you do not have them.
- **Names.** Every name you create starts with the customer's name, once. Request statuses keep plain shared names. Ask for the names before you build, each with a default. A rebuild keeps the names and replaces the earlier load.
- **People.** No real customer address and no real person's name, in recipients or sample data. Use roles, `presenter`, groups and the demo people. A signer is never a group.
- **Custom fields.** Reuse before create: look up each account-wide object and field in `references/vocabulary.md` and keep its name. Before more than 3 new ones, list them and ask.
- **Language.** Forms and request types are in the documents' language.
- **Run record.** Start it with `node scripts/run-record.mjs start <project>`. Add each later request with `node scripts/run-record.mjs ask <project> "<their words>"`. Pass `--run <project>/run.json` to the hand-off.

## Workflow

### 1. Understand the form
Find out the purpose, who fills it in, the pages, the fields (and which are required), any
conditional logic ("only ask X if Y"), the language (`locale`: `en`, `ja`, `es`, `pt_BR`, `de`, `fr`, `it` or `nl`; every label, help text and option is then written in it), and the welcome and thank-you
wording. **Infer sensible defaults rather than asking about everything.** A good form for the stated
purpose is better than a questionnaire about the questionnaire. Ask only what changes the form a
lot, such as who the audience is, or whether payment or bank details are in scope.

### 2. Write the spec
Read `references/spec-format.md` for the full key reference. Look at one or two of the files in
`references/examples/` that are closest to the use case:
- `contact-inquiry`: one page;
- `customer-feedback`: hidden prefill and NPS;
- `it-access-request`: heavy rules;
- `data-subject-request`: file uploads;
- `kitchen-sink`: every field type.

Reuse blocks from `references/blocks.md` (address, bank account, privacy notice, attestation,
validated patterns) rather than reinventing them.

Conventions that keep a form working:
- **Keys** are the API reference names that responses are stored under. Use `snake_case`, make them
  unique across the form, and never use a shape like `Email_ab12cd34`, which collides with the
  builder's auto-names.
- **One rule per target.** A target with both a show rule and a hide rule stays visible until the
  trigger is answered.
- **Put a rule's target after its trigger.** A target on an earlier page or position is not hidden.
- **Conditionally required** means `required: true` plus a `show` rule. Hidden fields are not
  validated, so this is safe.
- **Hidden pages and hidden sections differ.** A page shown by a rule (through its `key`) is
  skipped while hidden, and its required fields with it; this was measured, so targeting the page
  alone is enough. A section hidden by a rule was never measured. When you show a section, also
  list each input inside it in the same rule's `then`.
- **Patterns** must be anchored `^…$` and carry an `example` that matches.
- **Dates:** a field `default` uses the field's display format (`11/02/2026`). A date in a rule
  condition is ISO (`2026-11-02`).
- **Options** are labels. The compiler makes each value an identifier (`Prefer_not_to_say`). Rules
  may name an option by its label.
- **Co-visible fields need distinct labels.** Two "Email" fields on one page confuse respondents and
  the review page.
- Use at most 15 file fields, and put none on the hidden page.
- Field `description` (help text) is plain text. Markdown only renders in `description`-type blocks
  and in the welcome text.

Save the spec as `<slug>.spec.json` in the user's working folder, or in the outputs folder on
claude.ai.

### 3. Compile and validate
```bash
node <skill-dir>/scripts/compile.mjs <slug>.spec.json
```
This writes `<slug>.webform.json` next to the spec.
- **ERROR** lines mean nothing was written. Fix the spec and run again. Each message says what is
  wrong and why.
- **WARNING** lines mean the file uploads but something may surprise the user. Fix it, or explain it
  to them.

To check a config the user already has (hand-edited, or from someone else):
`node <skill-dir>/scripts/compile.mjs --validate <file>.json`.

To copy a form between accounts, or re-upload one, start from the builder's **Download
Configuration** export and run `node <skill-dir>/scripts/portable.mjs <export>.json`. This strips
ids, the brand and account-bound verification apps.

The scripts need only Node 18+. If `node` is unavailable, say so. Do not fall back to hand-writing
the config.

### 4. Deliver
Put the `.webform.json` and its spec in the hand-off .zip (below). Summarise the form in a few lines:
the pages, the field count, what each rule does, and anything you approximated. Then give these
upload steps:

1. In Docusign: **Start ▸ Web Forms**, then **Upload Configuration** (on the Web Forms list), and
   pick the file.
2. The form arrives as a **Draft** with new ids. Open it and check it in the builder and in
   **Preview**.
3. Click **Activate**. To make the form **private** (API only, no public link), choose that in the
   Activate dialog. The upload ignores the privacy flag.
4. Optional: brand it, or attach Data Verification apps to email and phone fields, in the builder.
   These settings are tied to an account, so they are not in the file.

Read `references/gotchas.md` when the user asks about prefill, private access, data access after
submission, or why something behaves unexpectedly.

### 5. Optional: upload it for them
Do this only if the user asks, and only with their explicit OK for this specific form, because it
creates a form in their real Docusign account. Follow `references/live-upload.md`. It uses the
user's own signed-in browser session. **Never type their credentials.** Do not activate the form
without a second explicit OK.

## Hand-off (always the last step)

Do this every time you finish, without being asked: the user must never have to ask where the file is.
Word each line the user reads (this block, a question, an error) as `references/writing.md` says.

1. **Name it** `<customer>-<form>-webform.zip` (lowercase words and hyphens, for example `acme-vendor-intake-webform.zip`). Never a bare name such as `bundle.zip`.
2. **Make the .zip.** Run `node <skill-dir>/scripts/handoff.mjs --name <customer>-<form>-webform.zip --customer '{"name":"Acme"}' --run <project>/run.json --country <ISO> [--language <name>] <files>` with the .webform.json and its spec. In Cowork,
   add `--to <folder>` for the folder the user selected.
   `--customer` is the customer answer as JSON: `{ "name", "legalName"?, "shortNames"?: [], "domain"? }`. Only name is required.
   `--run` is the run record (Rules for every build). `--country` is the customer's country as an ISO code. `--language` is the documents' language when it is not English ("German"). The hand-off checks the specs' formats and language against them. Fix each ERROR, compile again, and run it again. Fix each WARNING it prints, then run it again.
3. **Share only this .zip**, never the files in it one by one:
   - the Claude app, claude.ai: share it with your file-sharing (present files) tool, so the chat shows a file card. A
     file only in your workspace (`/home/claude/…`) cannot be downloaded;
   - Cowork: it is in the folder the user selected. Claude Code: print its absolute path.
   Never say a file is shared or saved where you did not put it.
4. **End your reply with this block**, filled in, in the user's language. Keep the file name and the link. Keep all three places unless you are sure which surface you are on:

   **Your web form:** `<customer>-<form>-webform.zip` — download it from the file card above (Claude app/chat) · it's in `<folder>` (Cowork) · `<absolute path>` (Claude Code).
   **Next:** [Open Load what Claude made in Demo Hydrator](https://agreements-webapp.onrender.com/#/claude-skills?tab=load) and drop the .zip there (or in Docusign: Start ▸ Web Forms ▸ Upload Configuration, select the .webform.json in it).

## Files
- `scripts/compile.mjs`: spec to config, with validation. `--validate` checks an existing config.
- `scripts/portable.mjs`: cleans an exported config for re-upload.
- `scripts/webform-spec.mjs`: the compiler itself (generated, do not edit).
- `references/spec-format.md`: every spec key, field type and rule operator.
- `references/blocks.md`: reusable field groups and anchored regex patterns.
- `references/examples/*.spec.json`: complete real specs.
- `references/gotchas.md`: behaviour the compiler cannot enforce.
- `references/live-upload.md`: the browser upload and activation procedure.
