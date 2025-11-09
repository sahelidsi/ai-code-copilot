import { describe, it, expect } from '@jest/globals';
import { generateHtmlAstPatch, generateTsxAstPatch } from '../../src/patcher/astPatcher';
import { generateVerifiedPatch } from '../../src/patcher/verifyPatches';

describe('AST Patching', () => {
  describe('HTML AST Patching', () => {
    it('should add missing alt attributes', () => {
      const input = '<img src="test.jpg">';
      const { modified, rationale } = generateHtmlAstPatch('test.html', input);
      
      expect(modified).toContain('alt=');
      expect(rationale).toContain('Added alt');
    });

    it('should add lang attribute to html tag', () => {
      const input = '<html><body>Test</body></html>';
      const { modified, rationale } = generateHtmlAstPatch('test.html', input);
      
      expect(modified).toContain('lang="en-US"');
      expect(rationale).toContain('lang');
    });

    it('should add JSON-LD when missing', () => {
      const input = '<html><head></head><body>Test</body></html>';
      const { modified, rationale, aiContent } = generateHtmlAstPatch('test.html', input);
      
      expect(modified).toContain('application/ld+json');
      expect(rationale).toContain('JSON-LD');
      expect(aiContent).not.toBeNull();
    });
  });

  describe('TSX AST Patching', () => {
    it('should add missing alt attributes to img elements', () => {
      const input = 'function Test() { return <img src="test.jpg" />; }';
      const { modified, rationale } = generateTsxAstPatch('test.tsx', input);
      
      expect(modified).toContain('alt=');
      expect(rationale).toContain('Added alt');
    });

    it('should preserve existing JSX attributes', () => {
      const input = 'function Test() { return <img src="test.jpg" className="test" />; }';
      const { modified } = generateTsxAstPatch('test.tsx', input);
      
      expect(modified).toContain('className="test"');
      expect(modified).toContain('alt=');
    });

    it('should use src filename as alt text suggestion', () => {
      const input = 'function Test() { return <img src="user-avatar.jpg" />; }';
      const { modified } = generateTsxAstPatch('test.tsx', input);
      
      expect(modified).toContain('alt="user avatar"');
    });
  });
});

describe('Patch Generation', () => {
  it('should generate patch with verification results', async () => {
    const original = '<img src="test.jpg">';
    const modified = '<img src="test.jpg" alt="Test image">';
    const verificationResult = {
      beforeMetrics: {
        accessibility: { before: 1, after: 0 },
        seo: { before: 0, after: 0 },
        security: { before: 0, after: 0 },
        performance: { before: 0, after: 0 },
        severityScores: {
          before: { high: 0, medium: 1, low: 0 },
          after: { high: 0, medium: 0, low: 0 }
        }
      },
      afterMetrics: {
        accessibility: { before: 1, after: 0 },
        seo: { before: 0, after: 0 },
        security: { before: 0, after: 0 },
        performance: { before: 0, after: 0 },
        severityScores: {
          before: { high: 0, medium: 1, low: 0 },
          after: { high: 0, medium: 0, low: 0 }
        }
      },
      report: ['Accessibility issues reduced by 100.0% (1 → 0)']
    };

    const patch = generateVerifiedPatch('test.html', original, modified, verificationResult);
    
    expect(patch).toContain('VERIFICATION RESULTS:');
    expect(patch).toContain('100.0%');
    expect(patch).toContain('test.html');
    expect(patch).toContain('+<img src="test.jpg" alt="Test image">');
  });
});