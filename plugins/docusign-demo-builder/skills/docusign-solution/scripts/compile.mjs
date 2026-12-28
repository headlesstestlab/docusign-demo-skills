#!/usr/bin/env node
/**
 * Compile a Docusign SOLUTION manifest into its bundle, with every offline check.
 *
 *   node compile.mjs <project>/manifest.json [--account <values.json>] [--out <file.zip>] [--lab-prefix "ZZ Lab "] [--no-print] [--strict-papers]
 *
 * The project folder holds the specs the manifest writes, in `<kind>/specs/<id>.json`; the skill's library
 * (references/library/) is the other spec root, so a manifest can name any library spec by id. `account.json`
 * beside the manifest is used when --account is not given.
 *
 * The project's own eSignature templates (`esign-templates/specs/<id>.json`) need their PDFs in `esign-templates/documents/`:
 * each missing one is printed first with headless Chrome or Chromium (set CHROME to its path if it is not found);
 * --no-print writes only the HTML beside it, to print by hand.
 *
 * The run record: `run.json` beside the manifest (SKILL.md, Run record) goes into the bundle, finished with the skill's
 * and plugin's versions, what was built and the warnings. None, or not JSON: a WARNING, never a refusal.
 * `.run-state.json` beside it (written here) is what the last bundle was made from: a later compile of a changed
 * bundle with an unchanged record prints a WARNING (references/build-rules.md, The run record).
 *
 * A real build for a customer (`strict`): the manifest has `customer` and `tailoring`, every created name carries the
 * customer's name, and more than 3 new custom fields need `approvedNewFields` (references/build-rules.md).
 *
 * The tailoring: `tailoring.json` beside the manifest (Demo Hydrator's story files; `node scripts/tailoring.mjs` reads it)
 * is the location pack the manifest's `tailoring` and `region` are checked against. Without it: the skill's own pack.
 *
 * Exit 0: written (WARNING lines are for the user). Exit 1: refused, every problem printed; nothing written.
 * Plain Node 18+, no dependencies: scripts/lib/ is generated from the gallery repo's measured compilers.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkSolution } from './lib/solution-check.mjs';
import { printEsignPdfs } from './lib/esign-template-print.mjs';
import { printAccountSettings } from './account-settings.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.dirname(HERE);
const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const accountArg = flag('--account');
const outArg = flag('--out');
// --lab-prefix "ZZ Lab ": a lab copy for testing. It changes object NAMES only (namePrefix); placeholder addresses and
// people stay as they are, to be replaced in the account as the README says.
const labPrefix = flag('--lab-prefix');
const noPrint = args.includes('--no-print') && args.splice(args.indexOf('--no-print'), 1);
// --strict-papers (or STRICT_PAPERS=1): a thin demo paper refuses the compile instead of warning.
const strictPapers = (args.includes('--strict-papers') && args.splice(args.indexOf('--strict-papers'), 1).length > 0) || process.env.STRICT_PAPERS === '1';
const file = args[0];
if (!file) { console.error('usage: node compile.mjs <project>/manifest.json [--account <values.json>] [--out <file.zip>]'); process.exit(1); }

const fail = (lines) => { for (const l of lines) console.error(`ERROR   ${l}`); console.log('nothing written'); process.exit(1); };
const readJson = (f, what) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { fail([`cannot read ${what} ${f}: ${e.message}`]); } };

const manifest0 = readJson(file, 'the manifest');
// The lab prefix goes before the manifest's own prefix (labPrefix), so the names still carry the customer's name, and
// the request statuses get it too (a customer's own prefix leaves them plain and shared).
const manifest = labPrefix !== undefined ? { ...manifest0, labPrefix } : manifest0;
const project = path.dirname(path.resolve(file));
const accountFile = accountArg ?? (fs.existsSync(path.join(project, 'account.json')) ? path.join(project, 'account.json') : undefined);
const values = accountFile ? readJson(accountFile, 'the account values') : undefined;

// The run record Claude keeps (SKILL.md, Run record): absent stays undefined; not JSON is carried as a problem.
const runFile = path.join(project, 'run.json');
const run = { skill: 'docusign-solution', skillVersion: null, plugin: null };
if (fs.existsSync(runFile)) { try { run.record = JSON.parse(fs.readFileSync(runFile, 'utf8')); } catch (e) { run.problems = [`not JSON (${e.message.replace(/\s+/g, ' ')}): fix it and compile again`]; } }
const stateFile = path.join(project, '.run-state.json');
if (fs.existsSync(stateFile)) { try { run.previous = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch { /* unreadable: no comparison */ } }
const front = fs.readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8').split('\n---\n')[0];
run.skill = front.match(/^name:\s*(\S+)/m)?.[1] ?? run.skill;
run.skillVersion = front.match(/^metadata:\s*\n(?:[ \t]+.*\n)*?[ \t]+version:\s*"?([^"\n]+)"?/m)?.[1] ?? null;
// Installed from the plugin: <plugin root>/skills/docusign-solution, beside <plugin root>/.claude-plugin/plugin.json.
const pluginFile = path.join(SKILL, '..', '..', '.claude-plugin', 'plugin.json');
if (fs.existsSync(pluginFile)) { try { const p = JSON.parse(fs.readFileSync(pluginFile, 'utf8')); run.plugin = { name: p.name, version: p.version }; } catch { /* not a plugin's */ } }

// Demo Hydrator's tailoring.json, copied beside the manifest: the check holds the manifest's tailoring and region to it.
const tailoringPath = path.join(project, 'tailoring.json');
let tailoringFile;
if (fs.existsSync(tailoringPath)) { try { tailoringFile = JSON.parse(fs.readFileSync(tailoringPath, 'utf8')); } catch { tailoringFile = null; } }

// The project's own eSignature templates: print each missing PDF before the compile reads it.
let printing;
try { printing = printEsignPdfs(project, noPrint ? { browser: null } : {}); } catch (e) { fail([e.message]); }
for (const p of printing.printed) console.log(`printed ${path.relative(process.cwd(), p)}`);
if (printing.missing.length) fail([`no PDF for ${printing.missing.map((p) => path.relative(process.cwd(), p)).join(', ')}`,
  `print the HTML beside each one to that PDF (Letter, no headers or footers; the page margins are in the HTML), then run this again${noPrint ? '' : ' — or set CHROME to a Chrome or Chromium binary'}`]);

const r = checkSolution(manifest, {
  roots: [project, path.join(SKILL, 'references', 'library')],
  exportKeys: readJson(path.join(HERE, 'lib', 'export-keys.json'), 'the export keys').types,
  capabilities: readJson(path.join(SKILL, 'references', 'capabilities.json'), 'the capability map').capabilities,
  ...(values ? { values } : {}),
  strictPapers,
  run,
  // The customer from the tailoring answers: Demo Hydrator's name check reads solution.json `customer` (docs: references/solution-spec.md).
  requireCustomer: true,
  // The rules from real builds (references/build-rules.md): tailoring, names for the customer, the new-field limit.
  strict: true,
  ...(tailoringFile !== undefined ? { tailoringFile } : {}),
  builtBy: 'the docusign-solution skill (`node scripts/compile.mjs`)',
});
if (r.errors.length) fail(r.errors);
const b = r.bundle;
// A bare bundle.zip is a file the user cannot tell apart in their Downloads folder (SKILL.md, Hand-off).
if (outArg && /^bundle\.zip$/i.test(path.basename(outArg))) fail([`--out ${outArg}: name the bundle for the customer and process, for example ${b.id}-bundle.zip`]);
const out = path.resolve(outArg ?? path.join(project, `${b.id}-bundle.zip`));
fs.writeFileSync(out, b.zip);
if (r.runState) fs.writeFileSync(stateFile, `${JSON.stringify(r.runState)}\n`);
for (const w of r.warnings) console.log(`WARNING ${w}`);
console.log(`wrote ${out}`);
for (const s of b.steps) console.log(`  ${s.n}. ${s.kind}: ${s.name}`);
for (const f of b.files) if (/esign-template.*\.json$/.test(f.path)) printAccountSettings(JSON.parse(f.data), `${f.path}: `);
// What the load leaves on the account (solution.json `footprint`): give these numbers to the user.
const fp = b.solution.footprint;
if (fp) {
  console.log(`  FOOTPRINT new custom fields, for good: ${fp.customFields.new.length}${fp.customFields.new.length ? ` (${fp.customFields.new.join(', ')})` : ''}; library fields reused: ${fp.customFields.reused.length}`);
  console.log(`  FOOTPRINT request statuses: ${fp.statuses.created} new, of ${fp.statuses.cap} that an account can hold`);
  for (const [name, pct] of Object.entries(fp.workflowSizePct)) console.log(`  FOOTPRINT workflow "${name}": ${pct}% of the step limit`);
}
for (const p of b.solution.prerequisites) console.log(`  ${p.check === 'counted' ? 'COUNTED' : 'CONFIRM'} ${p.text}`);
// A gap whose `instead` starts with "built" is built, only not proven live (the README lists it so too).
for (const g of b.solution.gaps) console.log(g.onRequest ? `  LEFT OUT ON REQUEST ${g.need}` : /^built\b/i.test(g.instead?.trim() ?? '') ? `  UNPROVEN ${g.need} — ${g.instead}` : `  NOT BUILT ${g.need}${g.instead ? ` — instead: ${g.instead}` : ''}`);
console.log(`HAND-OFF share ${out} with the user as a file now, then end your reply with the Hand-off block (SKILL.md, Hand-off)`);
