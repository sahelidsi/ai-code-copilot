import { describe, it, expect } from '@jest/globals';
import { verifyFixes } from '../src/patcher/verifyPatches';

describe('Verification Tests', () => {
  describe('Accessibility Verification', () => {
    it('should detect reduced accessibility issues', async () => {
      const originalContent = `
        <div>
          <img src="test.jpg" /> <!-- Missing alt tag -->
          <img src="logo.png" /> <!-- Missing alt tag -->
        </div>
      `;

      const modifiedContent = `
        <div>
          <img src="test.jpg" alt="Test image" />
          <img src="logo.png" /> <!-- Still missing alt tag -->
        </div>
      `;

      const result = await verifyFixes(originalContent, modifiedContent, 'test.html');
      
      // Check metrics
      expect(result.beforeMetrics.accessibility.before).toBe(2);
      expect(result.afterMetrics.accessibility.after).toBe(1);

      // Check report formatting
      expect(result.report).toContain('Accessibility issues reduced by 50.0% (2 → 1)');
    });

    it('should handle case when all accessibility issues are fixed', async () => {
      const originalContent = `
        <div>
          <img src="test.jpg" /> <!-- Missing alt tag -->
          <img src="logo.png" /> <!-- Missing alt tag -->
        </div>
      `;

      const modifiedContent = `
        <div>
          <img src="test.jpg" alt="Test image" />
          <img src="logo.png" alt="Company logo" />
        </div>
      `;

      const result = await verifyFixes(originalContent, modifiedContent, 'test.html');
      
      // Check metrics
      expect(result.beforeMetrics.accessibility.before).toBe(2);
      expect(result.afterMetrics.accessibility.after).toBe(0);

      // Check report formatting
      expect(result.report).toContain('Accessibility issues reduced by 100.0% (2 → 0)');
    });

    it('should handle case when no accessibility issues exist', async () => {
      const originalContent = `
        <div>
          <img src="test.jpg" alt="Test image" />
          <img src="logo.png" alt="Company logo" />
        </div>
      `;

      const modifiedContent = `
        <div>
          <img src="test.jpg" alt="Test image" />
          <img src="logo.png" alt="Company logo" />
        </div>
      `;

      const result = await verifyFixes(originalContent, modifiedContent, 'test.html');
      
      // Check metrics
      expect(result.beforeMetrics.accessibility.before).toBe(0);
      expect(result.afterMetrics.accessibility.after).toBe(0);

      // Check report
      expect(result.report).toContain('No measurable improvements detected');
    });
  });
});