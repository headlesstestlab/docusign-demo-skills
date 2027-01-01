# Rules for every build

These rules come from a review of what people built with these skills and loaded into Demo Hydrator
(15 builds, 43 loads, December 2026). The compile checks most of them.

## Contents
- [1. The right skill](#1-the-right-skill)
- [2. Customer and country](#2-customer-and-country)
- [3. Names](#3-names)
- [4. People and addresses](#4-people-and-addresses)
- [5. Custom fields and what stays on the account](#5-custom-fields-and-what-stays-on-the-account)
- [6. Approvals](#6-approvals)
- [7. Language](#7-language)
- [8. Signing the reviewed paper](#8-signing-the-reviewed-paper)
- [9. The base story](#9-the-base-story)
- [10. The run record](#10-the-run-record)
- [11. What cannot be built](#11-what-cannot-be-built)

## 1. The right skill

A process with more than one workflow, or a workflow plus a new document, form, request type or agent, is a
**solution**. Build it with docusign-solution: its bundle has the README, the upload order, the prerequisites,
the gaps list and the run record. A single-asset skill gives none of these.

Example: "Legal reviews the MSA, then vendor management, then the vendor negotiates" is three workflows
chained by request status. That is one docusign-solution bundle, not three workflow files.

When a single-asset skill sees such a request, it stops and says:
"This needs more than one asset, so I will build it as one bundle with the docusign-solution skill."
Then it passes on the customer, the process, the people and the documents. The user does not type them again.

## 2. Customer and country

Every build is for one customer in one country. When the prompt and the story files give neither, ask once:

> 1. Which customer is this for? (default: the demo company, Fontara)
> 2. Which country is the customer in? (default: United States)

A solution manifest always carries all three keys:

```json
"customer": { "name": "Alderbrook", "legalName": "Alderbrook, Inc.", "domain": "alderbrook.com" },
"tailoring": { "country": "US", "locale": "en-US", "pack": "us", "source": "skill" },
"region": { "country": "United States", "currency": "USD", "dateFormat": "MM/dd/yyyy" }
```

`node scripts/tailoring.mjs --country US` prints the `tailoring` and `region` values for a country.
The region is the customer's country, also when one deal is in another currency. For that deal, use a Number
field with the currency in its label ("Contract value (USD)").
Without these keys, Demo Hydrator cannot check the documents for the wrong company or the wrong formats.

## 3. Names

- Every name you create starts with the customer's name: workflows, request types, web forms, templates, agents.
  "Alderbrook Vendor MSA Review", not "Vendor MSA Review". In a manifest, `"namePrefix": "Alderbrook "` does it for all:
  then write each name without it ("Vendor MSA Review"), or the item arrives as "Alderbrook Alderbrook …".
- Request statuses are the exception. They are shared by the whole account (at most 30) and reused by name: use plain
  names ("Legal Review", "Approved", "Not Approved"), never the customer's name. A status the account has is reused.
- Before you build, show the names and ask: "I will name the workflow 'Alderbrook Vendor MSA Review' and the request
  type 'Alderbrook MSA Request'. Reply with other names, or I go on."
- A rebuild in the same chat keeps every name and the same file name. Docusign adds "(2)" to a second item of
  the same name. So tell the user: "This replaces the earlier build. In Demo Hydrator, press Undo on the earlier
  load first."
- Never end a name with "(2)", "v2" or "- copy".

## 4. People and addresses

- Never write a real customer person's name or work address in a workflow, a lookup table, an example or a paper.
  The file stays in the demo account and in backups.
- An approver is `{ "user": "presenter" }` (the person who loads the bundle), or a `{ "group": "Legal" }`.
- Other people are role placeholders: `legal@example.com`, `vendor.manager@example.com`.
- Sample data uses made-up people ("Jordan Example") or the demo people of the story files.
- When the user pastes real names and addresses, keep the roles and leave the people out. Tell the user why.

## 5. Custom fields and what stays on the account

A custom field stays on the account for good. Only an admin can delete one, by hand.

1. Bind a library field when one fits (`references/library.md`; the compile names the ones that fit).
2. Bind a field the account already has, when the user names it.
3. Only then make a new field, with the customer's name in it (`C_AlderbrookVendorTier`).

Before a build adds **more than 3 new fields**, stop and ask, with the list:

> This build adds 5 new custom fields to the account for good: Vendor Tier, Study Number, Site Count,
> Budget Holder, Payment Run. Reply "yes", or name the ones to drop.

Write the fields the user approved in the manifest: `"approvedNewFields": ["C_AlderbrookVendorTier", …]`.
The compile refuses more than 3 new fields that are not listed there.
When the compile names a library field that may hold a new one, bind that field. If yours means something else, tell
the user why and list yours in `approvedNewFields` too: the warning then stops.

The compile prints FOOTPRINT lines, and the README has "What stays on your account". Give the user these
numbers: the new custom fields, the request statuses against the limit of 30, and each workflow's size as a
percent of the step limit. An account holds 30 statuses: reuse one status for similar steps.

## 6. Approvals

Every approval has a branch on its outcome. Without one, a rejection stops the run. The compile refuses it.

```json
{ "approval": { "title": "Legal approval", "approvers": [{ "group": "Legal" }] } },
{ "if": { "approved": "Legal approval" },
  "then": [{ "status": "Approved" }],
  "else": [{ "status": "Rejected" },
           { "message": { "to": ["submitter"], "subject": "Not approved: {{TicketTitle}}", "body": "Legal did not approve." } }] }
```

## 7. Language

The forms and request types are in the language of the documents. For French documents, write the labels,
options, help texts, messages and status names in French, and set `"language": "French"` in the manifest.
The compile refuses a French document in a bundle with no `language`. For two languages, ask the user first.

## 8. Signing the reviewed paper

Two cases. Use the same pattern in every build.

**The workflow generated the document** (a document template, `unattended: true`, under a request start).
It is on the request's Documents tab. Send it from the workflow. This is proven:

```json
{ "generate": "alderbrook-msa", "unattended": true, "fill": { "vendor": "request.vendor" } },
{ "getDocument": { "template": "alderbrook-msa" } },
{ "invite": { "participant": "Vendor", "message": "Open this link to get the agreement for signature." } },
{ "sign": { "Vendor": "Vendor" }, "sender": "creator", "by": "Vendor" },
{ "status": "Sent for Signature" }
```

**A person uploaded the paper** (the vendor's paper, a redline). No workflow step can send it. Do this:

1. End the workflow with the status "Approved to Send".
2. Add this gap, word for word:

```json
{ "need": "Send the reviewed paper for signature from the workflow",
  "capability": "workflow.step-setting.send-envelope-request-documents-picker",
  "instead": "By hand, after the workflow sets the status \"Approved to Send\": the request's owner opens the request, selects the paper on the Documents tab and presses Send for Signature. No workflow step can send a paper that a person uploaded" }
```

3. The README then has the hand step:
   1. Wait for the request's status "Approved to Send" (the workflow sets it after the last approval).
   2. Open the request. On its Documents tab, select the reviewed paper and press Send for Signature.
   3. Add the signers, place the signature fields and send. The envelope stays on the request.

Do not send a one-page signature sheet in place of the paper. Do not say that the paper is signed.

## 9. The base story

When you use a library story as your pattern (`references/stories.md`), write its id in the manifest:
`"basedOnStory": "<the story's id>"`. Do this also when the user gave no story files.
Load what Claude made then shows the story. Name every item for the customer, never with the story's names.

## 10. The run record

`run.json` in the project folder is the record of the chat. Demo Hydrator keeps it with the load.

- At the start: `node scripts/run-record.mjs start <project>`. It reads the clock. Then write the user's first
  request into `prompt`, word for word. Never type a time yourself.
- Each later request in the same chat: `node scripts/run-record.mjs ask <project> "<their words>"`,
  before you change a file. Each question you ask, with its answer, goes in `questions`.
- The docusign-solution compile puts the record in the bundle. It warns when the bundle changed and the
  record did not.
- Every other skill: pass `--run <project>/run.json` to `scripts/handoff.mjs`. The .zip then carries it.

## 11. What cannot be built

Say these plainly when a request needs them. In a solution, each is a `gaps` entry.

| The request | Built? | What to do |
|---|---|---|
| Fill Agreement Manager with agreements (15 to 25 seed documents) | No | No import file exists for agreements. The bundle carries the papers in `papers/`. The user uploads them in Agreement Manager, or sets up a demo story in Demo Hydrator, which files its own agreements. |
| Reports and dashboards | No | They are views of live data (Insights, Agreement Desk reports, CLM reports), with no import file. Agreement Desk reports count closed requests only. Bind a dropdown custom field where a filter matters, and build the view by hand. |
| Reminders on an approval or a task | In part | Built: an approval due date (the request shows an overdue mark), a request due date, envelope reminders and expiration, CLM task reminders. Not built: a reminder email for a waiting Agreement Desk approval. A person presses Remind on the request. |
| Escalation (no answer in N days goes to another person) | No | An approval step waits with no time limit, and no step here moves a waiting approval to another person. In CLM, a task has reminders and a due date. In Agreement Desk a person resets the approval by hand and adds the next approver. |
| Delegation (an approver who is away) | No | No step reads who is away. Send the approval to a group, so that any member can approve. |
| Route on an amount that a person types | Yes | Under a request-submitted start, branch on the request's Number or Currency custom field, or on Total Value: `if: { field: "C_<name>", gt: 50000 }` (proven). A web form's Number or Currency answer works the same way. Not proven under a status-changed start: branch in the first workflow, or use a band dropdown. The request FORM cannot show or hide a question by amount: use a band dropdown there. |
| Currency conversion | No | No step calculates, and no step reads a rate. Ask for the amount in one currency, or add a band dropdown. A Word-format document template can print an amount multiplied by a rate that a person types (a formula field). |
| Limit who sees a request type's requests (visibility by team) | In part | A request type has no access setting. Built: an Add Request Permission step gives named users or groups view, edit or manage on each request. Keep "Manage all requests in the account" to the legal team. |
