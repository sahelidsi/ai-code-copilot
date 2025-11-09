import { describe, it, expect } from '@jest/globals';
import { MockModel, suggestAltTextContextual } from '../../src/model/mockModel';

describe('MockModel', () => {
  let model: MockModel;

  beforeEach(() => {
    model = new MockModel();
  });

  describe('generateSuggestion', () => {
    it('should detect missing alt attributes', async () => {
      const input = '<img src="test.jpg">';
      const result = await model.generateSuggestion(input);
      
      expect(result.suggestion).toContain('alt attribute');
      expect(result.confidence).toBeGreaterThan(0.8);
      expect(result.model).toBe('mock');
    });

    it('should detect missing rel attributes on _blank links', async () => {
      const input = '<a href="test.com" target="_blank">Link</a>';
      const result = await model.generateSuggestion(input);
      
      expect(result.suggestion).toContain('rel="noopener noreferrer"');
      expect(result.confidence).toBeGreaterThan(0.8);
    });

    it('should detect missing lang attribute on html tag', async () => {
      const input = '<html><body>Content</body></html>';
      const result = await model.generateSuggestion(input);
      
      expect(result.suggestion).toContain('lang attribute');
      expect(result.confidence).toBeGreaterThan(0.8);
    });

    it('should return low confidence when no issues found', async () => {
      const input = `
        <html lang="en">
          <head>
            <title>Test</title>
          </head>
          <body>
            <img src="test.jpg" alt="Test">
            <a href="test.com">Link</a>
          </body>
        </html>`;
      const result = await model.generateSuggestion(input);
      
      expect(result.suggestion).toBe('No issues found');
      expect(result.confidence).toBe(0.5);
      expect(result.model).toBe('mock');
      expect(result.reasoning).toBe('No matching patterns in rule set');
    });
  });
});

describe('suggestAltTextContextual', () => {
  it('should generate alt text from filename', async () => {
    const result = await suggestAltTextContextual('path/to/hero-banner-01.jpg');
    expect(result).toBe('hero banner');
  });

  it('should handle empty input', async () => {
    const result = await suggestAltTextContextual('');
    expect(result).toBe('Image');
  });

  it('should handle path with no filename', async () => {
    const result = await suggestAltTextContextual('/');
    expect(result).toBe('Image');
  });

  it('should clean up filenames', async () => {
    const result = await suggestAltTextContextual('user_profile_123.png');
    expect(result).toBe('user profile');
  });
});