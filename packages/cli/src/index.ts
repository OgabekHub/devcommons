#!/usr/bin/env node
import { Command } from 'commander';
import fetch from 'node-fetch';
import chalk from 'chalk';
import fs from 'fs';
import path from 'path';

const program = new Command();
const API_BASE = (
  process.env.DEVCOMMONS_API || 'https://devcommons.uz/api/v1/cli'
).replace(/\/+$/, '');

const TARGETS = [
  { id: 'agents', path: 'AGENTS.md', description: 'Universal open instruction file' },
  { id: 'claude', path: 'CLAUDE.md', description: 'Claude Code instruction file' },
  { id: 'cursor', path: '.cursor/rules/<slug>.mdc', description: 'Cursor scoped rule (.mdc)' },
  { id: 'windsurf', path: '.windsurf/rules/<slug>.md', description: 'Windsurf project rule' },
  { id: 'skill', path: '.agents/skills/<slug>/SKILL.md', description: 'Portable agent skill' },
  { id: 'raw', path: '<original filename>', description: 'Original package files without wrapping' },
];

/**
 * Safely writes a file strictly inside the current working directory (cwd).
 * Rejects absolute paths and `..` traversal attempts from untrusted responses.
 */
function safeWrite(rawName: string, content: string): boolean {
  if (typeof rawName !== 'string' || !rawName.trim()) {
    console.error(chalk.red('  └─ Skipped: invalid filename'));
    return false;
  }
  if (path.isAbsolute(rawName)) {
    console.error(chalk.red(`  └─ Skipped (absolute path not allowed): ${rawName}`));
    return false;
  }
  const cwd = process.cwd();
  const target = path.resolve(cwd, rawName);
  const rel = path.relative(cwd, target);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    console.error(chalk.red(`  └─ Skipped (path escapes project directory): ${rawName}`));
    return false;
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, 'utf-8');
  return true;
}

interface PullFile {
  path: string;
  content: string;
  role?: string;
}

interface PullApiResponse {
  status?: string;
  message?: string;
  data?: {
    id: string;
    slug?: string;
    title: string;
    type: string;
    version?: string;
    targets?: string[];
    files?: PullFile[];
    target_filename?: string;
    content?: string;
  };
}

async function fetchAndWritePackage(idOrSlug: string, target: string) {
  console.log(
    chalk.blue(`Fetching "${idOrSlug}" from DevCommons (target: ${target})...`)
  );

  const url = `${API_BASE}/pull?id=${encodeURIComponent(idOrSlug)}&target=${encodeURIComponent(target)}`;
  const res = await fetch(url);
  const json = (await res.json()) as PullApiResponse;

  if (!res.ok || json.status !== 'success' || !json.data) {
    console.error(
      chalk.red(`Failed: ${json.message || `${res.status} ${res.statusText}`}`)
    );
    process.exit(1);
  }

  const pkg = json.data;
  console.log(
    chalk.yellow(
      `📦 ${pkg.title} ${chalk.gray(`(${pkg.type}, v${pkg.version || '1.0.0'})`)}`
    )
  );

  const files: PullFile[] =
    Array.isArray(pkg.files) && pkg.files.length > 0
      ? pkg.files
      : pkg.target_filename && typeof pkg.content === 'string'
      ? [{ path: pkg.target_filename, content: pkg.content }]
      : [];

  if (files.length === 0) {
    console.error(chalk.red('No files returned for this package.'));
    process.exit(1);
  }

  let written = 0;
  for (const file of files) {
    if (safeWrite(file.path, file.content)) {
      console.log(chalk.green(`  └─ Saved ${file.path}`));
      written += 1;
    }
  }

  if (written > 0) {
    console.log(chalk.green(`\n✅ Installed ${written} file(s) from DevCommons.`));
  }
}

program
  .name('devcommons')
  .description(
    'DevCommons CLI — Universal registry client for AI agent skills, rules, specs & workflows'
  )
  .version('1.1.0');

program
  .command('add <idOrSlug>')
  .description('Install a package by ID or slug into target AI tool format(s)')
  .option(
    '-t, --target <targets>',
    'Comma-separated targets: agents,claude,cursor,windsurf,skill,raw',
    'agents'
  )
  .action(async (idOrSlug: string, options: { target: string }) => {
    try {
      await fetchAndWritePackage(idOrSlug, options.target);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(chalk.red(`Error adding package: ${message}`));
      process.exit(1);
    }
  });

program
  .command('pull <idOrSlug>')
  .description('Pull a package by ID or slug (alias for add)')
  .option(
    '-t, --target <targets>',
    'Comma-separated targets: agents,claude,cursor,windsurf,skill,raw',
    'raw'
  )
  .action(async (idOrSlug: string, options: { target: string }) => {
    try {
      await fetchAndWritePackage(idOrSlug, options.target);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(chalk.red(`Error pulling package: ${message}`));
      process.exit(1);
    }
  });

program
  .command('targets')
  .description('List supported AI tool / IDE output adapters')
  .action(() => {
    console.log(chalk.bold.underline('\nSupported DevCommons Targets:\n'));
    for (const target of TARGETS) {
      console.log(
        `  ${chalk.cyan(target.id.padEnd(10))} ${chalk.gray('->')} ${target.path.padEnd(32)} ${chalk.gray(target.description)}`
      );
    }
    console.log(
      chalk.gray('\nExample: devcommons add nextjs-rls --target cursor,claude,agents\n')
    );
  });

program
  .command('search <query>')
  .description('Search DevCommons registry')
  .action(async (query: string) => {
    try {
      console.log(chalk.blue(`Searching DevCommons for "${query}"...`));
      const res = await fetch(`${API_BASE}/search?q=${encodeURIComponent(query)}`);

      if (!res.ok) {
        console.error(chalk.red(`Search failed: ${res.statusText}`));
        process.exit(1);
      }

      const json = (await res.json()) as {
        success?: boolean;
        error?: string;
        data?: {
          snippets?: { id: string; title: string; language?: string }[];
          prompts?: { id: string; title: string; category?: string }[];
          bundles?: { id: string; title: string }[];
        };
      };

      if (!json.success || !json.data) {
        console.error(chalk.red(`Error: ${json.error || 'Unknown error'}`));
        process.exit(1);
      }

      const snippets = json.data.snippets || [];
      const prompts = json.data.prompts || [];
      const bundles = json.data.bundles || [];

      console.log(chalk.bold.underline('\nBundles / Workflows:'));
      bundles.forEach((b) => console.log(`- ${chalk.yellow(b.id)}: ${b.title}`));
      if (bundles.length === 0) console.log(chalk.gray('  No bundles found.'));

      console.log(chalk.bold.underline('\nSnippets / Rules:'));
      snippets.forEach((s) =>
        console.log(`- ${chalk.cyan(s.id)}: ${s.title} [${s.language || 'text'}]`)
      );
      if (snippets.length === 0) console.log(chalk.gray('  No snippets found.'));

      console.log(chalk.bold.underline('\nPrompts / Skills:'));
      prompts.forEach((p) =>
        console.log(`- ${chalk.magenta(p.id)}: ${p.title} [${p.category || 'general'}]`)
      );
      if (prompts.length === 0) console.log(chalk.gray('  No prompts found.'));

      console.log('');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(chalk.red(`Search error: ${message}`));
      process.exit(1);
    }
  });

program.parse(process.argv);
