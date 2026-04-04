#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';

const cwd = process.cwd();

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i += 1) {
    const current = argv[i];
    const next = argv[i + 1];
    if (current === '--base' && next) {
      args.base = next;
      i += 1;
    } else if (current === '--head' && next) {
      args.head = next;
      i += 1;
    }
  }
  return args;
}

function gitDiffNameOnly(base, head) {
  const output = execFileSync('git', ['diff', '--name-only', base, head], {
    cwd,
    encoding: 'utf8',
  });

  return output
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function writeOutput(key, value) {
  const outputFile = process.env.GITHUB_OUTPUT;
  if (!outputFile) {
    return;
  }

  fs.appendFileSync(outputFile, `${key}=${value}\n`);
}

const { base, head } = parseArgs(process.argv);
const baseSha = base ?? process.env.BASE_SHA ?? 'HEAD~1';
const headSha = head ?? process.env.HEAD_SHA ?? 'HEAD';
const changedFiles = gitDiffNameOnly(baseSha, headSha);

const sensitivePatterns = [
  /^src\/modules\/payments\//,
  /^src\/modules\/.*\/infrastructure\//,
  /^src\/controllers\/.*Webhook.*\.ts$/,
  /^tests\/integration\//,
  /^src\/bootstrap\.ts$/,
  /^src\/run\.ts$/,
];

const sensitiveFiles = changedFiles.filter((file) =>
  sensitivePatterns.some((pattern) => pattern.test(file)),
);

const integrationRequired = sensitiveFiles.length > 0;
const reason = integrationRequired
  ? `Sensitive paths touched: ${sensitiveFiles.join(', ')}`
  : 'No sensitive paths touched';

writeOutput('integration_required', String(integrationRequired));
writeOutput('integration_reason', reason.replace(/\n/g, ' '));
writeOutput('changed_files_json', JSON.stringify(changedFiles));
writeOutput('sensitive_files_json', JSON.stringify(sensitiveFiles));

console.log(reason);
console.log(`Changed files: ${changedFiles.length}`);
if (sensitiveFiles.length > 0) {
  console.log(`Sensitive files: ${sensitiveFiles.join(', ')}`);
}

