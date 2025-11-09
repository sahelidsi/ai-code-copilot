#!/usr/bin/env node

import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import { scanAndReport } from './scanner/index';
import { previewFixForFile, applyFixForFile } from './patcher/patchGenerator';
import { InteractivePrompts } from './utils/prompts';
import { redactSecretsInObject } from './utils/redact';

const argv = yargs(hideBin(process.argv))
  .command('scan', 'Scan a path for issues and optionally write consolidated JSON', (y) => {
    return y.option('path', { type: 'string', default: '.', describe: 'Directory to scan' })
      .option('out', { type: 'string', describe: 'Write consolidated JSON to this file' });
  }, async (args) => {
    const out = args.out ? String(args.out) : undefined;
    const results = await scanAndReport(String(args.path));
    // Redact any sensitive information before output
    const redactedResults = redactSecretsInObject(results);
    if (out) {
      const fs = await import('fs');
      fs.writeFileSync(out, JSON.stringify(redactedResults, null, 2), 'utf8');
      console.log('Wrote consolidated report to', out);
    } else {
      console.log(JSON.stringify(redactedResults, null, 2));
    }
  })
  .command('preview-fix', 'Show a suggested patch for a file', (y) => {
    return y.option('file', { type: 'string', demandOption: true })
            .option('interactive', { type: 'boolean', default: true, description: 'Enable interactive prompts for context' })
            .option('viewport', { type: 'string', choices: ['desktop', 'tablet', 'mobile', 'responsive'] })
            .option('locale', { type: 'string' })
            .option('colorScheme', { type: 'string', choices: ['light', 'dark', 'both'] })
            .option('a11yLevel', { type: 'string', choices: ['A', 'AA', 'AAA'] });
  }, async (args) => {
    const prompts = InteractivePrompts.getInstance();
    // Use CLI arguments or interactive prompts based on mode
    if (!args.interactive && (args.viewport || args.locale || args.colorScheme || args.a11yLevel)) {
      const context = await prompts.gatherRequiredContext([]);
      if (args.viewport) await prompts.promptForViewport(String(args.viewport));
      if (args.locale) await prompts.promptForLocale(String(args.locale));
      if (args.colorScheme) await prompts.promptForColorScheme();
      if (args.a11yLevel) await prompts.promptForA11yLevel();
    }
    const patch = await previewFixForFile(String(args.file));
    console.log(patch);
    prompts.clearContext();
  })
  .command('apply-fix', 'Apply suggested fix to a file (writes .patch file)', (y) => {
    return y.option('file', { type: 'string', demandOption: true });
  }, async (args) => {
    const out = await applyFixForFile(String(args.file));
    console.log('Patch written to', out);
  })
  .demandCommand(1)
  .help()
  .argv;
