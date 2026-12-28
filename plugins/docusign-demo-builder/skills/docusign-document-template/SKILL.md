---
name: docusign-document-template
description: Builds a Docusign document template, the generated-agreement kind (Templates ▸ Document Templates, Agreement Template Builder), as an importable .zip - NDAs, MSAs, SOWs, offers, leases, order forms and proposals with merge fields, conditional clauses, line-item tables, formulas and signer fields, with optional upload in the user's signed-in browser. Use it when someone asks only for the template - create, draft or convert a doc-gen template, a table of pasted rows, or rework one downloaded with Download ▸ Zip. Not when the request also says who signs in what order, who sends it, or what starts it - a generated document is sent by a workflow, so use docusign-solution. For Gen for Salesforce use docusign-gen-salesforce; for CLM Doc Gen use docusign-clm.
metadata:
  version: "v2026.12.28.2"
---

# Docusign document template builder

This skill turns a plain-language request into a Docusign **document template** file. That is the
`.zip` that Templates ▸ Document Templates ▸ Create New imports. A sender then opens the template's
**Use Template** screen, fills its fields, and Docusign generates the finished agreement with
signature fields already placed.

The body format (ADF) is a reverse-engineered binary, and every rule in the compiler was measured
against the live product. So **never write the template JSON by hand.** Write a short **spec**, and
let `scripts/compile.mjs` build and validate the file.

## Is a document template the right thing?

| The user wants | Build |
|---|---|
| A contract whose text changes with answers: names, dates, amounts, optional clauses, line items | **This skill** |
| Totals or other calculated values (`price × qty`) | This skill, with `"format": "word"`: only the Word format has formulas |
| An existing PDF, signed as is, with fields dropped on it | A plain **eSignature template** (Templates ▸ Upload). This skill doesn't make those; say so |
| Data collection with no document | A web form: the `docusign-webform` skill |
| The template generated automatically inside a process (form, then generate, then sign) | This skill for the template, then the `docusign-workflow` skill to wire it in |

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

- **Right skill.** This skill builds one document template. Stop when the request also says who sends it, who approves or what starts it. Say so, and build it all with docusign-solution.
- **Customer and country.** Ask once for both when you do not have them.
- **Names.** Every name you create starts with the customer's name, once. Request statuses keep plain shared names. Ask for the names before you build, each with a default. A rebuild keeps the names and replaces the earlier load.
- **People.** No real customer address and no real person's name, in recipients or sample data. Use roles, `presenter`, groups and the demo people. A signer is never a group.
- **Custom fields.** Reuse before create: look up each account-wide object and field in `references/vocabulary.md` and keep its name. Before more than 3 new ones, list them and ask.
- **Language.** Forms and request types are in the documents' language.
- **Run record.** Start it with `node scripts/run-record.mjs start <project>`. Add each later request with `node scripts/run-record.mjs ask <project> "<their words>"`. Pass `--run <project>/run.json` to the hand-off.

## Workflow

### 1. Understand the agreement
Find out:
- what it is and who the parties are;
- the **signer roles**: one role per party who signs, in signing order;
- the **sender fields**: what the person preparing it types in, such as names, dates, amounts,
  choices;
- any clauses that appear only under some condition;
- any repeating rows (line items);
- whether anything must be calculated.

Draft real clause text for the use case, in plain and professional wording. Don't leave lorem
ipsum or `[insert clause]` stubs. A template is only as useful as its words. Ask only about what
changes the document materially, such as governing law or the parties involved. Infer the rest.

### 2. Write the spec
`references/spec-format.md` is the full grammar. Use the example in `references/examples/` closest to
the request:

| Example | Shows |
|---|---|
| `mutual-nda` | the canonical small builder spec |
| `liability-waiver` | inline signer fields and a radio |
| `offer-letter` | many rules, checkbox and radio |
| `change-order` | a line-item table |
| `order-form` | Word format with formulas summing a table |

Conventions that keep a template working:
- **Every declared field must be printed** with `{{key}}`, or drive a rule. The compiler refuses
  unused fields.
- **Signer fields** go inline as tokens:
  - `[[initials:Role]]`, `[[text:Role:Label]]`, `[[date:Role:Label]]`, `[[check:Role:Label]]`;
  - `[[radio:Role:Group:A|B|C]]`, `[[email:Role:Label]]`, `[[company:Role]]`,
    `[[attach:Role:Label]]`.
  - A `sign` block places the standard signature, name, title, company and date for a role.
  - Every role must be in `signers`.
- **Rules** (`if`) take exactly one operator (`is`, `isNot`, `gt`, `lt`, `gte`, `lte`).
  Number-only comparisons apply to number fields. Word format can't nest rules; the compiler
  flattens them.
- **Table cells hold short values.** A long value wraps, and the generated PDF interleaves it with
  the next column.
- **Numbers** carry at most two decimals. Use `money: true` for amounts. Don't use a Currency type,
  which would create an account-wide custom field.
- Give the spec an `id` (kebab-case) and a `name` of 100 characters or fewer.
- Add at least one entry to `examples` with realistic `values` (every sender field except Salesforce and
  calculated ones; rows for each line-item table). It documents the template, the user can type it straight
  into Use Template to test, and the docusign-solution check refuses a template without one.

### 3. Compile
```bash
node <skill-dir>/scripts/compile.mjs <slug>.spec.json
```
This writes `<slug>.zip` (the file to upload) and `<slug>.json` (the same template, readable). It
prints the sender fields and each signer's field counts.
- An **ERROR** means nothing was written. Fix the spec and run again.
- A **note** that a field is never printed is fine when the field only drives rules.

To read a template someone downloaded (Download ▸ Zip), run
`node <skill-dir>/scripts/compile.mjs --inspect <file.zip>`. It lists the fields and signers and
writes the decoded body beside the file. That output is for understanding the template, not a
spec, so rebuild the template as a spec.

### 4. Deliver
Hand over the `.zip` as the hand-off (below) says, and summarise the template in a few lines: signers, sender
fields, each rule, any line items or formulas. Then give these upload steps:
1. In Docusign: **Templates ▸ Document Templates ▸ Create New**, then choose the `.zip`. It arrives
   as a **Draft** with a new id; import never overwrites an existing template.
2. **Publish** it from the template's row menu. Use Template is available only on a published
   template.
3. **Use Template**: fill the fields (the spec's `examples` give test values) and press **Next**.
   Only Next merges the values. The preview and Download before it show the unmerged template.
   Next creates a **draft envelope** holding the generated document; discard it if it was a test.
4. Assign real people to the signer roles when sending.

Read `references/gotchas.md` before answering "why does it look like…" questions.

### 5. Optional: upload it for them
Do this only if the user asks, and only with their explicit OK for this specific template. It
creates a template in their real account. Follow `references/live-upload.md`: their own signed-in
browser, never their credentials, and no publishing or sending without a second OK.

## Hand-off (always the last step)

Do this every time you finish, without being asked: the user must never have to ask where the file is.
Word each line the user reads (this block, a question, an error) as `references/writing.md` says.

1. **Name it** `<customer>-<document>-template.zip` (lowercase words and hyphens, for example `acme-mutual-nda-template.zip`). Never a bare name such as `bundle.zip`.
2. **Make the .zip.** Run `node <skill-dir>/scripts/handoff.mjs --name <customer>-<document>-template.zip --customer '{"name":"Acme"}' --run <project>/run.json --country <ISO> [--language <name>] <files>` with the template .zip the compile wrote and its spec. In Cowork,
   add `--to <folder>` for the folder the user selected.
   `--customer` is the customer answer as JSON: `{ "name", "legalName"?, "shortNames"?: [], "domain"? }`. Only name is required.
   `--run` is the run record (Rules for every build). `--country` is the customer's country as an ISO code. `--language` is the documents' language when it is not English ("German"). The hand-off checks the specs' formats and language against them. Fix each ERROR, compile again, and run it again. Fix each WARNING it prints, then run it again.
3. **Share only this .zip**, never the files in it one by one:
   - the Claude app, claude.ai: share it with your file-sharing (present files) tool, so the chat shows a file card. A
     file only in your workspace (`/home/claude/…`) cannot be downloaded;
   - Cowork: it is in the folder the user selected. Claude Code: print its absolute path.
   Never say a file is shared or saved where you did not put it.
4. **End your reply with this block**, filled in, in the user's language. Keep the file name and the link. Keep all three places unless you are sure which surface you are on:

   **Your template:** `<customer>-<document>-template.zip` — download it from the file card above (Claude app/chat) · it's in `<folder>` (Cowork) · `<absolute path>` (Claude Code).
   **Next:** [Open Load what Claude made in Demo Hydrator](https://agreements-webapp.onrender.com/#/claude-skills?tab=load) and drop the .zip there (or in Docusign: Templates ▸ Document Templates ▸ Create New, select the 01-….zip in it).

## Files
- `scripts/compile.mjs`: spec to `.zip`, or `--inspect` an export.
- `scripts/lib/*.mjs`: the compiler. It is generated from the gallery repo; don't edit it.
- `references/spec-format.md`: the full grammar (fields, blocks, rules, signer fields, limits).
- `references/account-binding.md`: your account's id and Salesforce / CLM connections for connected-app steps (without them a package carries placeholders: set your Salesforce connection first).
- `references/examples/*.spec.json`: five complete real specs.
- `references/gotchas.md`: behaviour the compiler can't check.
- `references/live-upload.md`: the browser upload procedure.
