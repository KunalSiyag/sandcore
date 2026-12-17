#!/usr/bin/env node
// sandcore: start a sand-art project, or install the sandcore skill for an agent.
import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKILL = join(ROOT, 'skills', 'sandcore');
const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const [cmd, ...args] = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const positional = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--dir'].includes(args[i - 1])));

const notEmpty = (d) => existsSync(d) && readdirSync(d).length > 0;
function fail(msg) { console.error(`sandcore: ${msg}`); process.exit(1); }

function init() {
  const dir = resolve(positional[0] || 'sand-film');
  if (notEmpty(dir) && !flag('--force')) fail(`${dir} is not empty (use --force to write into it anyway)`);
  cpSync(join(SKILL, 'assets', 'templates', 'project'), dir, { recursive: true });
  for (const lib of ['sand', 'dune', 'bottle']) cpSync(join(SKILL, 'assets', 'lib', lib), join(dir, 'src', lib), { recursive: true });
  if (flag('--examples')) cpSync(join(SKILL, 'assets', 'examples'), join(dir, 'examples'), { recursive: true });
  const pj = join(dir, 'package.json'), p = JSON.parse(readFileSync(pj, 'utf8'));
  p.name = basename(dir).toLowerCase().replace(/[^a-z0-9._-]+/g, '-') || 'sand-film';
  writeFileSync(pj, JSON.stringify(p, null, 2) + '\n');
  console.log(`Sand project ready in ${dir}

  cd ${positional[0] || 'sand-film'}
  npm install
  npm run dev                                   # open the printed URL; ?story=first or ?story=bottle
  npm run build && node tools/shot3.mjs first out/first     # a still (needs Chrome with a GPU)
  npm run build && node tools/film.mjs first out/film       # every frame of the film

Stories live in src/story3d/ (sand world) and src/storybottle/ (bottle).${flag('--examples') ? ' Finished examples are in examples/.' : ' Add --examples for finished example stories.'}`);
}

function skill() {
  const base = opt('--dir') ? resolve(opt('--dir')) : flag('--project') ? resolve('.claude', 'skills') : join(homedir(), '.claude', 'skills');
  const dest = join(base, 'sandcore');
  if (notEmpty(dest) && !flag('--force')) fail(`${dest} exists (use --force to replace it)`);
  cpSync(SKILL, dest, { recursive: true, force: true });
  console.log(`Installed the sandcore skill (v${version}) in ${dest}
Ask your agent for sand art and it will load. In Claude Code the plugin adds commands too:
  /plugin marketplace add KunalSiyag/sandcore
  /plugin install sandcore@sandcore`);
}

function help() {
  console.log(`sandcore ${version}: sand art in code that reads as real

Usage
  npx github:KunalSiyag/sandcore init [folder] [--examples] [--force]
                                                      start a project (sand world, bottle, painting, light table)
  npx github:KunalSiyag/sandcore skill [--project | --dir <skills dir>] [--force]
                                                      install the skill for your agent
                                                      (default ~/.claude/skills; --project: ./.claude/skills)
  npx github:KunalSiyag/sandcore path
                                                      print where the skill files are

Claude Code plugin (skill + /sand-new, /sand-still, /sand-film, /sand-review + a reviewer agent):
  /plugin marketplace add KunalSiyag/sandcore
  /plugin install sandcore@sandcore`);
}

({ init, skill, path: () => console.log(SKILL), '-v': () => console.log(version), '--version': () => console.log(version) }[cmd] || help)();
