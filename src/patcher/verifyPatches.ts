import { readFileSync, writeFileSync, unlinkSync } from 'fs';
import path from 'path';
import { scanFile } from '../scanner/htmlScanner';
import type { Issue } from '../scanner/htmlScanner';
import { createPatch } from 'diff';

export interface VerificationMetrics {
  accessibility: { before: number; after: number };
  seo: { before: number; after: number };
  security: { before: number; after: number };
  performance: { before: number; after: number };
  severityScores: {
    before: { high: number; medium: number; low: number };
    after: { high: number; medium: number; low: number };
  };
}

function computeMetrics(issues: Issue[]) {
  return {
    accessibility: issues.filter(i => i.rule?.startsWith('img-')).length,
    seo: issues.filter(i => i.rule?.startsWith('seo-')).length,
    security: issues.filter(i => i.rule?.startsWith('security-')).length,
    performance: issues.filter(i => i.rule?.startsWith('perf-')).length,
    severityScores: {
      high: issues.filter(i => i.severity === 'error').length,
      medium: issues.filter(i => i.severity === 'warning').length,
      low: issues.filter(i => i.severity === 'info').length
    }
  };
}

function formatPercentageChange(before: number, after: number): string {
  if (before === 0) return after === 0 ? 'no issues' : 'new issues found';
  const percentChange = ((before - after) / before * 100);
  return `${percentChange.toFixed(1)}% (${before} → ${after})`;
}

function generateVerificationReport(before: VerificationMetrics, after: VerificationMetrics): string[] {
  const report: string[] = [];

  if (before.accessibility.before !== after.accessibility.after) {
    report.push(`Accessibility issues reduced by ${formatPercentageChange(
      before.accessibility.before, after.accessibility.after)}`);
  }

  if (before.seo.before !== after.seo.after) {
    report.push(`SEO issues reduced by ${formatPercentageChange(
      before.seo.before, after.seo.after)}`);
  }

  if (before.security.before !== after.security.after) {
    report.push(`Security issues reduced by ${formatPercentageChange(
      before.security.before, after.security.after)}`);
  }

  if (before.performance.before !== after.performance.after) {
    report.push(`Performance issues reduced by ${formatPercentageChange(
      before.performance.before, after.performance.after)}`);
  }

  if (report.length === 0) {
    report.push('No measurable improvements detected');
  }

  return report;
}

export interface VerificationResult {
  beforeMetrics: VerificationMetrics;
  afterMetrics: VerificationMetrics;
  report: string[];
}

export async function verifyFixes(originalContent: string, modifiedContent: string, filePath: string): Promise<VerificationResult> {
  // Write temporary files for scanning
  const beforePath = `${filePath}.before.tmp`;
  const afterPath = `${filePath}.after.tmp`;
  
  try {
    // Write temporary files
    writeFileSync(beforePath, originalContent, 'utf8');
    writeFileSync(afterPath, modifiedContent, 'utf8');

    // Scan both versions
    const beforeIssues = scanFile(beforePath);
    const afterIssues = scanFile(afterPath);

    // Compute metrics from scan results
    const beforeStats = computeMetrics(beforeIssues);
    const afterStats = computeMetrics(afterIssues);

    // Convert to VerificationMetrics format
    const beforeMetrics: VerificationMetrics = {
      accessibility: { before: beforeStats.accessibility, after: 0 },
      seo: { before: beforeStats.seo, after: 0 },
      security: { before: beforeStats.security, after: 0 },
      performance: { before: beforeStats.performance, after: 0 },
      severityScores: {
        before: beforeStats.severityScores,
        after: { high: 0, medium: 0, low: 0 }
      }
    };

    const afterMetrics: VerificationMetrics = {
      accessibility: { before: beforeStats.accessibility, after: afterStats.accessibility },
      seo: { before: beforeStats.seo, after: afterStats.seo },
      security: { before: beforeStats.security, after: afterStats.security },
      performance: { before: beforeStats.performance, after: afterStats.performance },
      severityScores: {
        before: beforeStats.severityScores,
        after: afterStats.severityScores
      }
    };

    // Generate report
    const report = generateVerificationReport(beforeMetrics, afterMetrics);

    return {
      beforeMetrics,
      afterMetrics,
      report
    };
  } finally {
    // Clean up temporary files
    try {
      unlinkSync(beforePath);
      unlinkSync(afterPath);
    } catch {}
  }
}

export function generateVerifiedPatch(filePath: string, originalContent: string, modifiedContent: string, verificationResult: VerificationResult): string {
  const patch = createPatch(path.basename(filePath), originalContent, modifiedContent);
  
  // Create header with verification results
  const header = [
    '/* VERIFICATION RESULTS:',
    ...verificationResult.report.map(line => ` * ${line}`),
    ' */',
    '',
    patch
  ].join('\n');

  return header;
}