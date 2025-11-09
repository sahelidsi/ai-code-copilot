import { describe, it, expect } from '@jest/globals';
import { ScanCache } from '../../src/utils/cache';
import fs from 'fs';
import path from 'path';

describe('ScanCache', () => {
  let cache: ScanCache;
  const testCacheDir = '.test-cache';

  beforeEach(() => {
    cache = new ScanCache(
      1000, // 1 second memory TTL
      2,    // 2 max memory entries
      5000, // 5 second disk TTL
      testCacheDir
    );
  });

  afterEach(() => {
    cache.clear();
    if (fs.existsSync(testCacheDir)) {
      fs.rmSync(testCacheDir, { recursive: true, force: true });
    }
  });

  describe('set and get', () => {
    it('should store and retrieve results from memory cache', async () => {
      const testContent = 'test content';
      const testResult = {
        fileName: 'test.html',
        fileType: 'HTML',
        isValid: true,
        issues: [],
        aiSuggestedPatches: [],
        rationale: 'test'
      };

      cache.set(testContent, testResult);
      const retrieved = await cache.get(testContent);
      expect(retrieved).toEqual(testResult);
    });

    it('should evict old entries when max memory entries exceeded', async () => {
      const results = Array.from({ length: 3 }).map((_, i) => ({
        fileName: `test${i}.html`,
        fileType: 'HTML',
        isValid: true,
        issues: [],
        aiSuggestedPatches: [],
        rationale: `test${i}`
      }));

      // Add 3 entries (max is 2)
      cache.set('content1', results[0]);
      cache.set('content2', results[1]);
      cache.set('content3', results[2]);

      // First entry should be evicted
      const first = await cache.get('content1');
      expect(first).toBeUndefined();

      // Latest entries should still be available
      const second = await cache.get('content2');
      const third = await cache.get('content3');
      expect(second).toEqual(results[1]);
      expect(third).toEqual(results[2]);
    });
  });

  describe('disk cache', () => {
    it('should persist results to disk when memory cache fails', async () => {
      const testContent = 'test content';
      const testResult = {
        fileName: 'test.html',
        fileType: 'HTML',
        isValid: true,
        issues: [],
        aiSuggestedPatches: [],
        rationale: 'test'
      };

      cache.set(testContent, testResult);

      // Clear memory cache
      cache.clear();

      // Should still be able to get from disk
      const retrieved = await cache.get(testContent);
      expect(retrieved).toEqual(testResult);
    });
  });

  describe('metadata', () => {
    it('should track hits and misses', async () => {
      const content = 'test content';
      const result = {
        fileName: 'test.html',
        fileType: 'HTML',
        isValid: true,
        issues: [],
        aiSuggestedPatches: [],
        rationale: 'test'
      };

      // Miss
      await cache.get(content);
      
      // Hit
      cache.set(content, result);
      await cache.get(content);

      const metadata = cache.getMetadata();
      expect(metadata.hits).toBe(1);
      expect(metadata.misses).toBe(1);
    });
  });
});