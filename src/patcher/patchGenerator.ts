import { readFileSync, writeFileSync } from 'fs';
import { createPatch } from 'diff';
import path from 'path';
import { suggestAltFromSrc } from '../scanner/htmlScanner';
import { InteractivePrompts, ContextConfig } from '../utils/prompts';
import { generateHtmlAstPatch, generateTsxAstPatch, createUnifiedPatch } from './astPatcher';

import { verifyFixes, generateVerifiedPatch } from './verifyPatches';

export async function previewFixForFile(filePath: string): Promise<string> {
  const prompts = InteractivePrompts.getInstance();
  const src = readFileSync(filePath, 'utf8');
  let modified = src;
  
  // Determine file type and required context
  const ext = path.extname(filePath).toLowerCase();
  let context: ContextConfig = {};
  let patches: Array<{description: string, patch: string}> = [];
  
  // Gather required context based on file type and content
  if (ext === '.html' || ext === '.jsx' || ext === '.tsx') {
    // Check if file contains viewport-sensitive elements
    if (/<meta\s+name=["']viewport["']/.test(src) || /media=/i.test(src)) {
      context.viewport = await prompts.promptForViewport();
    }
    
    // Check if file needs localization
    if (/<html\b/.test(src) || /lang=/.test(src)) {
      context.locale = await prompts.promptForLocale();
    }

    // Check for color scheme sensitivity
    if (/color|background|theme/i.test(src)) {
      context.colorScheme = await prompts.promptForColorScheme();
    }

    // Check for accessibility requirements
    if (/<img|aria-|role=/.test(src)) {
      context.a11yLevel = await prompts.promptForA11yLevel();
    }
  }
  
  if (ext === '.css') {
    // For CSS files, always ask about viewport and color scheme
    context.viewport = await prompts.promptForViewport();
    context.colorScheme = await prompts.promptForColorScheme();
    await prompts.promptForTargetDevices();
  }

  // Prefer AST-driven patching for HTML and TSX/JSX
  if (ext === '.html' || ext === '.htm') {
    const res = generateHtmlAstPatch(filePath, src);
    if (res.modified !== src) {
      const unified = createUnifiedPatch(path.basename(filePath), src, res.modified);
      patches.push({
        description: res.rationale,
        patch: unified
      });
    }
  } else if (ext === '.tsx' || ext === '.jsx') {
    const res = generateTsxAstPatch(filePath, src);
    if (res.modified !== src) {
      const unified = createUnifiedPatch(path.basename(filePath), src, res.modified);
      patches.push({
        description: res.rationale,
        patch: unified
      });
    }
  } else {
    // Fallback to heuristic-based changes for other files
    let currentContent = modified;
    
    // Fix 1: Add missing alt attributes
    const imgRegex = /<img\b([^>]*?)>/gi;
    let imgFixed = currentContent.replace(imgRegex, (match, attrs) => {
      if (/\balt=/.test(attrs)) return match;
      const srcMatch = /src=["']?([^"'\s>]+)["']?/.exec(attrs);
      const suggestion = suggestAltFromSrc((srcMatch && srcMatch[1]) || '');
      return `<img ${attrs} alt="${suggestion}" ${context.a11yLevel === 'AAA' ? 'role="img"' : ''}>`;
    });
    
    if (imgFixed !== currentContent) {
      patches.push({
        description: 'Added missing alt attributes to img tags for accessibility',
        patch: createUnifiedPatch(path.basename(filePath), currentContent, imgFixed)
      });
      currentContent = imgFixed;
    }

    // Fix 2: Add viewport meta
    if (context.viewport && !/meta.*viewport/.test(currentContent)) {
      const viewportContent = context.viewport === 'responsive' 
        ? 'width=device-width, initial-scale=1.0' 
        : `width=${context.viewport === 'mobile' ? '420' : context.viewport === 'tablet' ? '768' : '1024'}`;
      const withViewport = currentContent.replace(/<head>/, `<head>\n  <meta name="viewport" content="${viewportContent}">`);
      if (withViewport !== currentContent) {
        patches.push({
          description: 'Added viewport meta tag for responsive design',
          patch: createUnifiedPatch(path.basename(filePath), currentContent, withViewport)
        });
        currentContent = withViewport;
      }
    }

    // Fix 3: Add language attribute
    if (context.locale && /<html[^>]*>/.test(currentContent) && !/<html[^>]*lang=/.test(currentContent)) {
      const withLang = currentContent.replace(/<html/, `<html lang="${context.locale}"`);
      if (withLang !== currentContent) {
        patches.push({
          description: 'Added language attribute for accessibility and SEO',
          patch: createUnifiedPatch(path.basename(filePath), currentContent, withLang)
        });
        currentContent = withLang;
      }
    }

    // Fix 4: Add color scheme support
    if (context.colorScheme === 'both' && !/@media.*(prefers-color-scheme)/.test(currentContent)) {
      const withColorScheme = currentContent.replace(/<\/head>/, `  <meta name="color-scheme" content="light dark">\n</head>`);
      if (withColorScheme !== currentContent) {
        patches.push({
          description: 'Added color scheme meta tag for dark mode support',
          patch: createUnifiedPatch(path.basename(filePath), currentContent, withColorScheme)
        });
      }
    }
  }

  // Get verification results
  const verificationResult = await verifyFixes(src, modified, filePath);
  
  // Combine patches with verification results
  if (patches.length === 0) {
    return '/* No fixes required */\n';
  }

  const verificationHeader = [
    '/* VERIFICATION RESULTS:',
    ...verificationResult.report.map(line => ` * ${line}`),
    ' */',
    '',
    '/* FIXES APPLIED:'
  ].join('\n');

  const patchesContent = patches.map(({description, patch}) => 
    ` * ${description}`
  ).join('\n');

  const patchesHeader = patchesContent + '\n */\n\n';

  const patchContent = patches.map(({patch}) => patch).join('\n\n');

  return `${verificationHeader}\n${patchesHeader}${patchContent}`;
}

export async function applyFixForFile(filePath: string): Promise<string> {
  const patch = await previewFixForFile(filePath);
  const out = filePath + '.patch';
  writeFileSync(out, patch, 'utf8');
  return out;
}
