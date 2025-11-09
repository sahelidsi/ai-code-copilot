import { describe, it, expect } from '@jest/globals';
import { InteractivePrompts } from '../../src/utils/prompts';
import inquirer from 'inquirer';

// Mock inquirer
jest.mock('inquirer');
const mockedInquirer = jest.mocked(inquirer);

describe('InteractivePrompts', () => {
  let prompts: InteractivePrompts;

  beforeEach(() => {
    prompts = InteractivePrompts.getInstance();
    prompts.clearContext();
    jest.clearAllMocks();
  });

  describe('Singleton', () => {
    it('should always return the same instance', () => {
      const instance1 = InteractivePrompts.getInstance();
      const instance2 = InteractivePrompts.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('promptForViewport', () => {
    it('should return cached value if already prompted', async () => {
      mockedInquirer.prompt.mockResolvedValueOnce({ viewport: 'desktop' });
      
      const result1 = await prompts.promptForViewport();
      const result2 = await prompts.promptForViewport();
      
      expect(result1).toBe('desktop');
      expect(result2).toBe('desktop');
      expect(mockedInquirer.prompt).toHaveBeenCalledTimes(1);
    });

    it('should use provided default value', async () => {
      mockedInquirer.prompt.mockResolvedValueOnce({ viewport: 'mobile' });
      
      const result = await prompts.promptForViewport('mobile');
      
      expect(result).toBe('mobile');
      expect(mockedInquirer.prompt).toHaveBeenCalledWith([{
        type: 'list',
        name: 'viewport',
        message: 'Which viewport are you targeting?',
        default: 'mobile',
        choices: [
          { name: 'Desktop (1024px+)', value: 'desktop' },
          { name: 'Tablet (768px - 1023px)', value: 'tablet' },
          { name: 'Mobile (320px - 767px)', value: 'mobile' },
          { name: 'Responsive (all sizes)', value: 'responsive' }
        ]
      }]);
    });
  });

  describe('promptForLocale', () => {
    it('should handle custom locale input', async () => {
      mockedInquirer.prompt
        .mockResolvedValueOnce({ locale: 'other' })
        .mockResolvedValueOnce({ customLocale: 'pt-BR' });
      
      const result = await prompts.promptForLocale();
      
      expect(result).toBe('pt-BR');
      expect(mockedInquirer.prompt).toHaveBeenCalledTimes(2);
    });
  });

  describe('gatherRequiredContext', () => {
    it('should gather only requested context', async () => {
      mockedInquirer.prompt
        .mockResolvedValueOnce({ viewport: 'desktop' })
        .mockResolvedValueOnce({ locale: 'en-US' });
      
      const context = await prompts.gatherRequiredContext(['viewport', 'locale']);
      
      expect(context).toEqual({
        viewport: 'desktop',
        locale: 'en-US'
      });
    });
  });

  describe('promptForTargetDevices', () => {
    it('should return array of selected devices', async () => {
      mockedInquirer.prompt.mockResolvedValueOnce({
        devices: ['desktop', 'mobile']
      });
      
      const result = await prompts.promptForTargetDevices();
      
      expect(result).toEqual(['desktop', 'mobile']);
    });
  });

  describe('promptForColorScheme', () => {
    it('should return selected color scheme', async () => {
      mockedInquirer.prompt.mockResolvedValueOnce({
        scheme: 'both'
      });
      
      const result = await prompts.promptForColorScheme();
      
      expect(result).toBe('both');
    });
  });

  describe('promptForA11yLevel', () => {
    it('should return selected accessibility level', async () => {
      mockedInquirer.prompt.mockResolvedValueOnce({
        level: 'AA'
      });
      
      const result = await prompts.promptForA11yLevel();
      
      expect(result).toBe('AA');
    });
  });
});