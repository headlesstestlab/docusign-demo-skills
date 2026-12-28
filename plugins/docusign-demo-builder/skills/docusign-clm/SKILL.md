---
name: docusign-clm
description: Builds Docusign CLM (Contract Lifecycle Management, formerly SpringCM) assets as files - Advanced Workflows as the designer's Import JSON (approvals, decisions, external review, signature, doc generation, child workflows, XPath on Params, attribute updates, folder moves), Doc Gen forms with their Word template, and classic eForms as HTML with attributes, show-if rules and the workflow each submit starts. Use it for anything that runs inside CLM - a CLM workflow, CLM intake or eForm, Doc Launcher or doc-gen form, a contract request, filing or metadata update in CLM - even if they only describe the process. Not for Workflow Builder (IAM) or Agreement Desk - use docusign-solution, docusign-workflow or docusign-request-type.
metadata:
  version: "v2026.12.28.3"
---

# Docusign CLM builder

This skill turns a CLM process into files:

| Asset | What you get | How it gets in |
|---|---|---|
| **CLM workflow** | `<id>.clm-workflow.json` and its setup sheet `<id>.setup.md` | the Workflow Designer's **Import**, then Save and publish |
| **CLM Doc Gen form** | `<id>.clm-form.json`, a build sheet `<id>.clm-form.md`, the Word template `<id>.docx` | no import: build the form from the sheet, then a configuration |
| **CLM eForm** | `<id>.html` and its steps `<id>.md` | no import: paste the HTML into the eForm designer |

Every rule in the compilers was measured against a live CLM account, so **never write these files by
hand.** Write a **spec**, and let `scripts/compile.mjs` build and check it.

## Before you build (always the first step)

Before you plan, read references or write a file, send the user this message, word for word, unless they already
said the customer runs CLM:

> "Demo Hydrator can't load CLM workflows. What I make here you'd import and set up by hand in CLM (Advanced Workflow import, re-pick assignees, publish). Continue, or switch to the IAM version (docusign-solution) that Demo Hydrator loads?"

Then stop and wait for the answer. Ask nothing else in it.

- **Continue:** do the steps below.
- **Switch:** build nothing here. Use the docusign-solution skill. Give it the same customer details: the company, the
  process, the people and the documents the user named. The user must not have to type them again.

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

- **Right skill.** This skill builds CLM assets. Stop when the process runs in Workflow Builder or Agreement Desk. Say so, and build it with docusign-solution.
- **Customer and country.** Ask once for both when you do not have them.
- **Names.** Every name you create starts with the customer's name, once. Request statuses keep plain shared names. Ask for the names before you build, each with a default. A rebuild keeps the names and replaces the earlier load.
- **People.** No real customer address and no real person's name, in recipients or sample data. Use roles, `presenter`, groups and the demo people. A signer is never a group.
- **Custom fields.** Reuse before create: look up each account-wide object and field in `references/vocabulary.md` and keep its name. Before more than 3 new ones, list them and ask.
- **Language.** Forms and request types are in the documents' language.
- **Run record.** Start it with `node scripts/run-record.mjs start <project>`. Add each later request with `node scripts/run-record.mjs ask <project> "<their words>"`. Pass `--run <project>/run.json` to the hand-off.

## Workflow

### 1. Understand the process
Pin down:
- what starts it: a person by hand, an eForm submit, a Doc Gen configuration, an API call, a parent workflow;
- who approves, reviews or signs, in what order, and what happens on each outcome (approved, rejected,
  timed out, failed);
- which answers a form collects, and what each one is for.

Infer the obvious. Ask only what changes a file. Before building any CLM workflow, ask in the same message:
- **Does the account have a CLM site?** Without one nothing here can be loaded: offer the docusign-solution skill to
  build it on IAM instead (Workflow Builder, Agreement Desk, document templates).
- **Which task groups does it have, by name?** (CLM ▸ Admin ▸ Task Groups.) Assign tasks to those names; the import
  leaves each group empty to pick, and each workflow's `<id>.setup.md` lists the task groups and folders it needs.

### 2. Pick the asset
`references/choosing.md` is the decision table. In short:
- a repeatable intake or task **inside CLM** whose answers classify the record or route a workflow:
  a **CLM eForm**, its submit folder, and the CLM workflow each submit starts;
- a **contract from a template** whose fields fill merge tags: a **CLM Doc Gen form** and a configuration;
- an intake that is a conversation (statuses, approvals, collaboration) on IAM: not CLM. Use the
  docusign-request-type skill. A form for people outside the company: the docusign-webform skill;
- a CLM intake that then drafts the contract: an eForm for the request, and its workflow opens the Doc
  Gen form prefilled (`prefillXml` → `createOrUploadDoc` `inputXml`). The Doc Gen configuration must
  launch a published workflow, or its form is an error page.

### 3. Write the specs
Start from the closest example in `references/examples/` (they belong to a fictional company,
"Fontara": use their shape, never their names):

| Example | Shows |
|---|---|
| `clm-workflows/internal-approval-and-signature` | Approve, a Decision on the deal tier, Send and Wait for Signature |
| `clm-workflows/msa-negotiation-external-review` | review and send, wait for the counterparty, each outcome recorded |
| `clm-workflows/external-review-with-comment-check` | a Rule on a variable |
| `clm-workflows/named-approver-with-system-variables` | a named user approves; `System.Link`, `System.Uid` in notices |
| `clm-workflows/docgen-intake-and-child` | Create or Upload Doc, XPath, Document Generation, a child workflow |
| `clm-workflows/nda-request-launched` | the workflow a Doc Gen configuration launches: reads `TemplateFieldData` |
| `clm-workflows/eform-request-prefills-draft` | `prefillXml`: an eForm's answers become the Doc Gen form's input XML, so the task's form opens filled in |
| `clm-workflows/archive-copy-and-status` | `updateMetadata` (an attribute), `copyOrMoveDocument` (copy with attributes, then move) |
| `clm-docgen-forms/msa-intake-form` | every field kind, a custom merge tag, a section, a table |
| `clm-docgen-forms/nda-request-conditional` | `mergeIf` conditions and a Word `template` |
| `clm-eforms/nda-request`, `contract-request` | intake eForms that start a workflow |
| `clm-eforms/third-party-paper` | show-if rules and a required attachment |
| `clm-eforms/vendor-onboarding` | a repeating attribute set |
| `clm-eforms/metadata-update` | a task form with `allowUpdates` |

The full references: `references/workflow-format.md` (CLM workflow), `references/docgen-format.md`
(Doc Gen form), `references/eform-format.md` and `references/eforms-guide.md` (eForm). For renewals, vendor paper and
external review, a CLM site integrated with Agreement Manager (CLM with IAM), or renaming workflows that smart rules
start, read `references/workflow-format.md` §7b first.

**CLM workflow rules** (the compiler refuses most violations):
- Names: letters, digits, spaces, `- _ '` only, at most 100 characters (no `·`), and unique in the account: an
  import under a name the account already has is refused, so check the Workflows list first.
- Folder names ≤100 characters (description ≤255), document names ≤255; none of `/ \ : * ? " < > |`, no leading or
  trailing space, no trailing period. An attribute value ≤400 characters; attribute and group names ≤50.
- A loop of `times` passes runs at least two activities a pass, and an instance stops at 10,000: split bigger work
  over several runs.
- Review and Send for Signature goes to one person (the submitter or a named user), never a task group: a
  group shows as a deleted user and no task appears.
- Every step is reachable, every step but Finish has a way out, and the workflow ends at a **Finish**.
- Declare every variable a step sets or reads. Never change `Params`; copy it first.
- A participant is `"submitter"` or `{ "user": "<email>" }`; a task's `assignee` can also be a task group,
  `{ "taskGroup": "<name>", "member"?: <participant> }`, which must exist on the account. A named user takes the account's CLM user GUID
  (`--users`), read from the account; without it the step's assignee is left empty, to pick after import. Never
  invent a GUID (the compiler refuses made-up ones such as `00000000-…`).
- An account folder is `{ "name": "<folder>" }`: its uid comes from `--folders`, read from the account; without it the
  target folder is left empty, to pick after import. Never write a made-up `{ "uid" }` (it is refused).
- Read an answer as text with `setVariable` `{ "var": "<path>" }`; an Evaluate an XPath must write an XML variable
  (into a Text variable it fails at run time). Give Document Generation with `outputDocuments` an
  `outputDocumentName`, and each Send for Signature recipient a `name`. A Doc Gen field a workflow fills is a text
  field, not a Text Box (it prints raw HTML).
- An eForm-started workflow reads an attribute at `Params ▸ Document ▸ <Group> ▸ <Field>` and a custom
  answer at `Document/CustomFormFields/<id>`. A Doc Gen-launched one reads `TemplateFieldData ▸ <tag>`.

**eForm rules: attribute or custom field?** For each answer ask: must it be **searched, reported on, or
route the workflow by attribute**? Then it is an attribute (`"kind": "attribute"`, `"Group.Field"`),
which must already exist in an attribute group of the account: this skill never creates attributes, so
list each missing one for the user. Every other answer is a custom field (`id` in camelCase letters and
digits), saved with the form only. Default: party, entity, business unit, owner, dates and
classification are attributes; free text, notes and one-off questions are custom. Also:
- use `select`, never radio buttons; give every option a value;
- keep the first form short (sections of 3–6 fields), with `showIf` for an optional part;
- `allowUpdates` only for a form a task edits again;
- never rename a custom id that submitted forms already hold (`keepIds`).

**Doc Gen form rules:** merge tags have no spaces or special characters; a dropdown tag does not end in
`Dropdown`; at most 50 options and 16 table columns; a condition's source is a dropdown, radio or checkbox.
**Parties on Doc Gen forms come from a CSV, never typed fields:** the counterparty's legal name, address and signer
are a radio *Counterparty Source* (`From the party list` / `New party`) + a `csvDropdown` on `Parties.csv` shown for the
first + a section of typed fields shown for the second, both filling the same merge tags; our company's entity, address
and signer a `csvDropdown` on `Legal Entities.csv`. The CSV column ids are the merge tags (`Counterparty_Legal_Name`,
`Counterparty_Address`, `Counterparty_Signer_Name`, `Counterparty_Signer_Email`, `Legal_Entity`, `Company_Address`,
`Company_Signer_Name`, `Company_Signer_Email`), so one file in `/_Custom_/System Files` feeds every form, sell- and
buy-side (`Counterparty_Type`). A new party's Type/Industry/Region/Country/State are dropdowns linked to the
Counterparty Profile attributes (Dynamic Drop Downs on one CSV list each), never per-form option lists. Contracts on our
paper: ONE configuration with several templates (`templates`), each with its own form: `typeField` names the
Agreement Type dropdown and each template its `type`, so the picked template sets the type (hidden) and its form asks
only that kind's fields, the shared parts written once; their paper: an upload configuration (`upload: true`).
Every section needs a merge tag (the compiler gives one). Examples: `clm-docgen-forms/starter-internal-paper`,
`starter-external-paper`, `clm-data-files/parties`.

**Site setup: menu entries, CSV lists and row choosers** (`references/workflow-format.md`, *Data files* and *Custom
actions*; examples in `clm-custom-actions/`, `clm-data-files/`, `clm-attribute-groups/`,
`clm-docgen-forms/order-form-from-party-list`):
- A **custom action** (`does`: `docGen`, `workflow` or `url`) is a menu entry. Put a "create agreement" button in
  the header's Actions menu (`where: "actionsMenu"`, `docGen`): it shows on every page. A document entry
  (`documentActions`, "My Links") starts a workflow on the selected document, but Document Review, the default viewer,
  does not show My Links: don't promise a presenter that click. No API: the steps file says what to set in Admin ▸
  Navigation & Actions; switch the entry on after saving it (a saved entry starts off).
- A **data file** is a CSV in a folder such as `/_Custom_/System Files`: a list (`values`, one a line, no comma or
  quote) feeds a **Dynamic Drop Down** attribute (`type: "Dynamic Drop Down"`, `source: <list id>`, compiled to
  `file|<path>`; upload the file first, or the field shows `Unable to load`); a table (`columns`, `rows`) feeds a Doc
  Gen **CSV row chooser** (`csvDropdown`, `csv: <file name>`): one pick fills every linked field. Compile an attribute
  group together with its lists on one run.

### 4. Check what is supported
Look each need up in `references/capabilities.md`:
- **proven**: build it;
- **compiled-unproven**: build it, and tell the user it is not yet proven live (for example the Extract
  PDF Fields step);
- **refused** or **not-modelled**: don't fake it. Tell the user, with the nearest supported pattern
  (public eForms, creating attributes, and most of the 109 designer steps are not built here).

### 5. Compile
```bash
node <skill-dir>/scripts/compile.mjs <spec.json> [more …] [--out-dir <dir>] [--users users.json] [--ids ids.json]
```
- The kind comes from the spec's shape. `--users` maps emails to CLM user GUIDs; `--ids` maps
  `"Group.Field"` to the account's attribute field ids (otherwise the HTML holds `REPLACE:` placeholders,
  and the steps file says how to fill them).
- **ERROR** means nothing was written for that spec. Pass every **WARNING** to the user.

### 6. Deliver
Put the files and the specs in the hand-off .zip (below). Summarise what starts it, each step and outcome, the attributes
and folders it needs, and anything not built. Each workflow's `<id>.setup.md` is the user's checklist: copy from it. Then
the upload steps, in this order (`references/upload.md` has the screens and the common errors):
1. **CLM workflow:** Automation Tools ▸ Workflows ▸ New Workflow ▸ Advanced Workflow ▸ "start without
   content" ▸ Create ▸ **Import** the `.json` ▸ **Save**. Re-pick every assignee, then publish from the
   Versions panel. A form or configuration that starts it needs it published.
2. **Doc Gen form:** Document Generation ▸ Forms ▸ Create Form, field by field from the build sheet. Then
   upload the `.docx` into the destination folder, and Document Generation ▸ Configurations ▸ Add
   Configuration: the form, the `.docx`, the folder, and the workflow to launch.
3. **eForm:** Admin ▸ eForms ▸ Form ▸ Create ▸ paste the `.html` ▸ Save; then Routing ▸ Set Submit
   Folder, Routing ▸ Set Workflow, Access ▸ Allow Submission, as the `<id>.md` steps say. **Every Save
   turns Allow Submission off again.**

**CLM account settings to confirm** (CLM ▸ Admin; tell the user for each step kind the workflow uses):
- signature steps: Electronic Signature Settings has the e-signature service user (Account-Wide access, Send on
  Behalf; under SSO its login policy must let it sign in) and the signing order;
- task steps (approve, choice, edit, review data, fill or edit a form, choose documents or users): unified task
  management and the updated task page are on;
- external review: completion by email is on;
- Use Docusign AI: the AI Data Insights step and Agreement Summarization (ask Docusign if not offered);
  Use AI Data Insights needs Account Settings ▸ AI Settings ▸ Enable "Use AI Data Insights" Workflow Step. To fill
  attributes from an uploaded counterparty paper, copy `starter-generated-draft` (the form's Read With AI = Yes; the
  form's values win, the AI fills only the empty ones). A doc-gen field's `ai` (AI Detection) stays off: Docusign has
  not turned Intelligent Doc Launcher Forms on for our sites;
- party steps: party management is on;
- a child workflow: Next Workflow Step Wait Time ≤ 90 s, and Delay purge for workflows with sub-workflows on.

Never import, publish, start a workflow or submit a form for the user unless they ask and confirm each
item; a run can send email and envelopes.

## Hand-off (always the last step)

Do this every time you finish, without being asked: the user must never have to ask where the file is.
Word each line the user reads (this block, a question, an error) as `references/writing.md` says.

1. **Name it** `<customer>-<process>-clm.zip` (lowercase words and hyphens, for example `acme-contract-intake-clm.zip`). Never a bare name such as `bundle.zip`.
2. **Make the .zip.** Run `node <skill-dir>/scripts/handoff.mjs --name <customer>-<process>-clm.zip --customer '{"name":"Acme"}' --run <project>/run.json <files>` with the folder the compile wrote (--out-dir). In Cowork,
   add `--to <folder>` for the folder the user selected.
   `--customer` is the customer answer as JSON: `{ "name", "legalName"?, "shortNames"?: [], "domain"? }`. Only name is required.
   `--run` is the run record (Rules for every build). Fix each WARNING it prints, then run it again.
3. **Share only this .zip**, never the files in it one by one:
   - the Claude app, claude.ai: share it with your file-sharing (present files) tool, so the chat shows a file card. A
     file only in your workspace (`/home/claude/…`) cannot be downloaded;
   - Cowork: it is in the folder the user selected. Claude Code: print its absolute path.
   Never say a file is shared or saved where you did not put it.
4. **End your reply with this block**, filled in, in the user's language. Keep the file name and the link. Keep all three places unless you are sure which surface you are on:

   **Your CLM files:** `<customer>-<process>-clm.zip` — download it from the file card above (Claude app/chat) · it's in `<folder>` (Cowork) · `<absolute path>` (Claude Code).
   **Next:** CLM, in the order of the Deliver steps above (each workflow's `<id>.setup.md` is the checklist).

## Files
- `scripts/compile.mjs`: specs → workflow JSON, Doc Gen form files, eForm HTML, or site setup (custom action steps, CSV files, attribute group sheets), with checks.
- `references/choosing.md`: which form for which need.
- `references/*-format.md`, `references/eforms-guide.md`: the spec references and the product facts.
- `references/capabilities.md`: what is proven, compiled-unproven, refused or not modelled.
- `references/examples/`: every library spec, by kind.
- `references/upload.md`: the upload screens, the checks after and the common errors.
