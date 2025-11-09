import { describe, it, expect } from '@jest/globals';
import { ModelRouter } from '../../src/model/modelRouter';

describe('ModelRouter', () => {
  const config = {
    maxInputLength: 1000,
    maxLatency: 2000,
    maxCost: 5
  };

  let router: ModelRouter;

  beforeEach(() => {
    router = new ModelRouter(config);
  });

  describe('routeRequest', () => {
    it('should route to the most cost-effective eligible model', async () => {
      const result = await router.routeRequest('test input');
      expect(result.model).toBe('mock'); // Mock model has lowest cost
      expect(result.confidence).toBeGreaterThan(0);
    });

    it('should respect maxLatency constraint', async () => {
      const result = await router.routeRequest('test input', { maxLatency: 1000 });
      expect(result.model).toBe('mock'); // Only mock model meets latency requirement
    });

    it('should respect maxCost constraint', async () => {
      const result = await router.routeRequest('test input', { maxCost: 1 });
      expect(result.model).toBe('mock'); // Only mock model meets cost requirement
    });

    it('should fall back to rule-based handling if no models available', async () => {
      const result = await router.routeRequest('test input', { maxCost: 0 });
      expect(result.model).toBe('rule-based');
    });
  });
});