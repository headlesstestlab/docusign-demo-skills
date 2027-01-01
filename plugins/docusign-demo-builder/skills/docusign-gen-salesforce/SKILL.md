---
name: docusign-gen-salesforce
description: Builds Docusign Gen for Salesforce templates (Docusign Apps Launcher, namespace dfsle) as files - the Word document with every Gen merge tag (Content, TableRow, Repeat, Conditional, Signature anchors), the Object Mappings JSON (fields, lookups, related lists with SOQL filters) and the dfsle__GenTemplate__c record - and lints a Gen Word file against its mapping. Use it when someone wants to create, fix or check a Gen template, or a quote, order form, SOW or contract generated from a Salesforce record with Gen. Not for IAM document templates fed by Salesforce (docusign-document-template), CLM Doc Gen (docusign-clm), or a Salesforce process with a workflow (docusign-solution).
metadata:
  version: "v2027.01.01.2"
---

# Docusign Gen for Salesforce builder

Gen for Salesforce generates a Word or PDF file from a Salesforce record, inside Salesforce. A Gen template is a
`dfsle__GenTemplate__c` record whose **Object Mappings** list the fields it reads, plus Word files whose
`<# … #>` tags Gen merges with XPath 1.0 against the record's XML. This skill writes all of it from a **spec**:

| File | What it is | How it gets in |
|---|---|---|
| `<id>/<file>.docx` | the Word file with its tags | a `ContentVersion` on the template (`references/deploy.md`), or the wizard's Upload Documents |
| `<id>/gen-template.json` | the template record's fields | insert as `dfsle__GenTemplate__c` (REST, `sf data create record`, Data Loader) |
| `<id>/content-versions.json` | each file's generated name, suffix, Word/PDF, document rule | fields of that file's `ContentVersion` |
| `<id>/mappings.json` | the Object Mappings, readable | already inside `gen-template.json` |

The mapping is **derived from the paths the document uses**, so a document can never print a field the mapping
lacks (Gen would print a red `XPathException` and still report success). Every rule here was measured in a live
org; **never hand-write tags or mapping JSON.** The wizard reopens a template built this way and saves the
same JSON byte for byte.

A Gen template that is one part of a larger process (a workflow that sends it, an approval before it, an eSignature for
Salesforce envelope template) belongs to a solution: plan the rest with docusign-solution, and hand this skill's
files over beside its bundle.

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

- **Right skill.** This skill builds Gen for Salesforce templates. Stop when the request needs a workflow or an IAM document template. Say so, and use docusign-solution.
- **Customer and country.** Ask once for both when you do not have them.
- **Names.** Every name you create starts with the customer's name, once. Request statuses keep plain shared names. Ask for the names before you build, each with a default. A rebuild keeps the names and replaces the earlier load.
- **People.** No real customer address and no real person's name, in recipients or sample data. Use roles, `presenter`, groups and the demo people. A signer is never a group.
- **Custom fields.** Reuse before create: look up each account-wide object and field in `references/vocabulary.md` and keep its name. Before more than 3 new ones, list them and ask.
- **Language.** Forms and request types are in the documents' language.
- **Run record.** Start it with `node scripts/run-record.mjs start <project>`. Add each later request with `node scripts/run-record.mjs ask <project> "<their words>"`. Pass `--run <project>/run.json` to the hand-off.

## Workflow

### 1. Understand the document
Pin down: the **source object** (the record the button or Flow runs on), the fields and parties it prints, the
tables (which related list, filter, order, how many rows), the clauses that switch on data, and who signs.
Infer the obvious; ask only what changes a file. Gen names are **case-sensitive API names**, never labels, and one
missing field fails the whole generation, so **before writing the spec** get the org's real names: ask for
`sf sobject describe` output (one per object the document reads), or list every custom field you would use (object,
proposed API name, type, formula if any) and ask the user to confirm or correct them. Build on proposed names only
when the user says so; then the compile's "not checked against the customer's org" warning goes in your reply.

### 2. Write the spec
Start from the closest example in `references/examples/` (a fictional company, "Fontara": use their shape,
never their names or values):

| Example | Shows |
|---|---|
| `order-form-opportunity` | line-item table, a cell shown only on discounted lines, Match/Test conditionals, signature blocks |
| `order-form-discount-term` | a computed column (`{{= round(…)}}`), "any line more than 15% below list" approval clause, a multi-year clause from the CPQ primary quote (lookup), `in` on a picklist |
| `msa-opportunity` | two Word files, a document rule (generate the DPA only when a field says so) |
| `nda-account`, `nda-account-counterparty` | Account source, mutual/one-way switch, `repeat` over Contacts (LIMIT 1) for the signatory, a parent-account clause, law by entity |
| `sow-quote-opportunity` | **two levels of related lists**: Opportunity → Quotes (WHERE primary) → Quote Lines in a nested table, a lookup from each line (Product), a per-quote clause |

The full format, every block and condition, and the measured facts behind them: `references/format.md`.

The essentials:
- `sourceObject`, `fields` (formats: dates `MMMM D, YYYY`; currency `symbol`; a DATETIME prints as a date, or with
  `h:mm tt` also the time **in GMT**, not the user's time zone; AM/PM is `tt`),
  `lists` (`orderBy`, `max` 1–2000, `filter`, `fields`, and `lists` for the 2nd level), `documents[]` (`file`,
  `output` name/suffix/Word|PDF, optional `rule`, `header`, `footer`, `body`).
- Text: `{{Path}}` (`Amount`, `Account.Name`, `Account.Owner.Name`; in a row `Quantity`, `Product2.Name`),
  `{{Path?}}` (nothing when empty), `{{= <XPath>}}`, `**bold**`.
- Blocks: `title`, `h`, `p`, `bullets`, `fields` (key-terms table), `table` (`rows`, `columns`, `showIf`,
  `hideRowIf`, `footer`), `repeat` (`rows`, `body`), `if`/`then`/`else`, `pageBreak`, `image`, `signature`.
- Conditions: `equals`/`notEquals` (compiles to the wizard's Match), `in`, `isTrue`, `gt`/`gte`/`lt`/`lte`,
  `empty`, `count`, `all`/`any`/`not`, `test` (raw XPath 1.0).

**What Gen's data looks like** (why the compiler writes what it writes):
- Values arrive **as formatted text**: currency `$1,720.00`, dates in the mapping's format, checkboxes
  `True`/`False`, numbers `4,000.00`. Number tests strip formatting (`number(translate(x,'$,',''))`);
  `format-number()` fails.
- Lookups are flat elements named by path (`/Opportunity/Account.Owner.Name`); a related list is
  `<Rel>_Container/<Rel>` rows (`/Opportunity//OpportunityLineItems`); a list of each row is read `.//<Rel>`.
- Gen allows lookups four levels deep and two levels of related lists; one lookup from a row is proven. A `max` on
  the inner list is one limit for all outer rows together (the compiler warns), so set it for the total.
- A tag is parsed as XML: `&` must be `&amp;` (the compiler does it). Tag names are case-sensitive (`Html`).
- Signature fields are anchor text in white (`\s1\`, `\n1\`, `\d1\` …). They place tabs only for envelope
  template roles named **`Signer 1`**, **`Signer 2`** … (AutoPlace).

### 3. Compile
```bash
node <skill-dir>/scripts/compile.mjs <spec.json> [more …] [--out-dir <dir>] [--describe <describe.json | folder of sObject describes>]
```
- Without `--describe` the bundled describe is used (standard Sales Cloud objects and Salesforce CPQ). For the
  customer's org, pass their describes (`sf sobject describe --sobject Opportunity --json > describes/Opportunity.json`,
  one per object the spec reads): a field, picklist value or related list the org lacks is then an ERROR here,
  not a failed generation there.
- **ERROR** means nothing was written for that spec. Pass every **WARNING** to the user.
- A field the bundled describe lacks (any `__c` field, or a standard one not every org has, such as
  `OpportunityLineItem.Discount`): compile against the org's describe. If you have none and add the field to a describe
  yourself, tell the user it is a guess, its type, and that a missing field fails the whole generation.

### 4. Lint a Word file made or edited by hand
```bash
node <skill-dir>/scripts/compile.mjs --lint <file.docx> --spec <spec.json>
node <skill-dir>/scripts/compile.mjs --lint <file.docx> --mappings <ObjectMappings.json>   # copied from the template record
```
It checks every tag: names and case, Conditional/Repeat/Group pairs, every field or list a Select or Test reads is
in the mapping (root, lookup, row, nested list), bare `&`, checkbox `'true'`, currency compared without
`translate()`, `format-number()`, signature anchors beyond the template's signers; and the mapping's block keys
(a lookup block is keyed by its dotted path, a 2nd-level list by `<list>.<list>`).

### 5. Put it in the org and generate
`references/deploy.md`: insert the record and the files, generate on a real record (button, Flow action
*Generate agreement with Docusign*, or Apex), and read the output for red error text before calling it done.
Put the files in the hand-off .zip (below) and give the steps; don't claim a generation you did not see.

## Hand-off (always the last step)

Do this every time you finish, without being asked: the user must never have to ask where the file is.
Word each line the user reads (this block, a question, an error) as `references/writing.md` says.

1. **Name it** `<customer>-<document>-gen.zip` (lowercase words and hyphens, for example `acme-quote-gen.zip`). Never a bare name such as `bundle.zip`.
2. **Make the .zip.** Run `node <skill-dir>/scripts/handoff.mjs --name <customer>-<document>-gen.zip --customer '{"name":"Acme"}' --run <project>/run.json <files>` with the folder the compile wrote (--out-dir). In Cowork,
   add `--to <folder>` for the folder the user selected.
   `--customer` is the customer answer as JSON: `{ "name", "legalName"?, "shortNames"?: [], "domain"? }`. Only name is required.
   `--run` is the run record (Rules for every build). Fix each WARNING it prints, then run it again.
3. **Share only this .zip**, never the files in it one by one:
   - the Claude app, claude.ai: share it with your file-sharing (present files) tool, so the chat shows a file card. A
     file only in your workspace (`/home/claude/…`) cannot be downloaded;
   - Cowork: it is in the folder the user selected. Claude Code: print its absolute path.
   Never say a file is shared or saved where you did not put it.
4. **End your reply with this block**, filled in, in the user's language. Keep the file name and the link. Keep all three places unless you are sure which surface you are on:

   **Your Gen template:** `<customer>-<document>-gen.zip` — download it from the file card above (Claude app/chat) · it's in `<folder>` (Cowork) · `<absolute path>` (Claude Code).
   **Next:** Salesforce, as `references/deploy.md` says.

## Limits to tell the user
- Agreement Cloud Editor (in-browser) templates are not built here; this is the Microsoft Word kind.
- `Group`, `TableColumn` and `RichText` have no spec block yet (the tags work; a hand-written file lints).
- Gen for Salesforce is a paid add-on (or Salesforce CPQ Plus); the user needs the Document Generator permission.
- Gen & Send (a linked envelope template that sends after generating) is sent by a scheduled job, minutes later.
- The spec has no "today's date": print a Date formula field (`TODAY()`) on the object, which the user creates first.
- Dates, numbers and currency follow the generating user's Salesforce locale (an `en_US` user gets English month names
  whatever the format). For another language, spell months and separators out in `{{= …}}` XPath and say that a
  user locale other than `en_US` is untested.
