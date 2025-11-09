import { ConsolidatedIssue } from '../scanner';

export interface VerificationMetrics {
  accessibility: {
    before: number;
    after: number;
  };
  seo: {
    before: number;
    after: number;
  };
  security: {
    before: number;
    after: number;
  };
  performance: {
    before: number;
    after: number;
  };
  severityScores: {
    before: {
      high: number;
      medium: number;
      low: number;
    };
    after: {
      high: number;
      medium: number;
      low: number;
    };
  };
}

export function computeMetrics(issues: ConsolidatedIssue[]): {
  accessibility: number;
  seo: number;
  security: number;
  performance: number;
  severityScores: {
    high: number;
    medium: number;
    low: number;
  };
} {
  const result = {
    accessibility: 0,
    seo: 0,
    security: 0,
    performance: 0,
    severityScores: {
      high: 0,
      medium: 0,
      low: 0
    }
  };

  for (const issue of issues) {
    // Count by category
    switch (issue.category) {
      case 'accessibility':
        result.accessibility++;
        break;
      case 'seo':
        result.seo++;
        break;
      case 'security':
        result.security++;
        break;
      case 'performance':
        result.performance++;
        break;
    }

    // Count by severity
    switch (issue.severity) {
      case 'high':
        result.severityScores.high++;
        break;
      case 'medium':
        result.severityScores.medium++;
        break;
      case 'low':
        result.severityScores.low++;
        break;
    }
  }

  return result;
}

export function formatPercentageChange(before: number, after: number): string {
  if (before === 0) return after === 0 ? 'no change' : 'new issues found';
  const percentChange = ((before - after) / before * 100);
  return `${percentChange.toFixed(1)}% (${before} → ${after})`;
}

export function generateVerificationReport(before: VerificationMetrics, after: VerificationMetrics): string[] {
  const report: string[] = [];

  // Report accessibility changes
  if (before.accessibility.before !== after.accessibility.after) {
    report.push(`Accessibility issues reduced by ${formatPercentageChange(
      before.accessibility.before,
      after.accessibility.after
    )}`);
  }

  // Report SEO changes
  if (before.seo.before !== after.seo.after) {
    report.push(`SEO issues reduced by ${formatPercentageChange(
      before.seo.before,
      after.seo.after
    )}`);
  }

  // Report security changes
  if (before.security.before !== after.security.after) {
    report.push(`Security issues reduced by ${formatPercentageChange(
      before.security.before,
      after.security.after
    )}`);
  }

  // Report performance changes
  if (before.performance.before !== after.performance.after) {
    report.push(`Performance issues reduced by ${formatPercentageChange(
      before.performance.before,
      after.performance.after
    )}`);
  }

  // Report severity changes
  const severityTypes: Array<'high' | 'medium' | 'low'> = ['high', 'medium', 'low'];
  for (const severity of severityTypes) {
    if (before.severityScores.before[severity] !== after.severityScores.after[severity]) {
      report.push(`${severity} severity issues reduced by ${formatPercentageChange(
        before.severityScores.before[severity],
        after.severityScores.after[severity]
      )}`);
    }
  }

  return report;
}