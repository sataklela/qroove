import { describe, expect, it } from 'vitest';
import { syncedLimit, trackEstimate } from './progression';

describe('syncedLimit', () => {
  it('gives 5 songs for every 15 minutes, between 5 and 50', () => {
    expect(syncedLimit(15, 160)).toBe(5);
    expect(syncedLimit(30, 160)).toBe(10);
    expect(syncedLimit(60, 160)).toBe(20);
    expect(syncedLimit(90, 160)).toBe(30);
    expect(syncedLimit(240, 160)).toBe(50);
    expect(syncedLimit(480, 160)).toBe(50);
  });
  it('never goes above what the event may hold', () => {
    expect(syncedLimit(60, 15)).toBe(15);
  });
});

describe('trackEstimate', () => {
  it('is one song every 3.5 to 5 minutes, at least 2 and 3', () => {
    expect(trackEstimate(60)).toEqual({ min: 12, max: 18 });
    expect(trackEstimate(15)).toEqual({ min: 3, max: 5 });
    expect(trackEstimate(5)).toEqual({ min: 2, max: 3 });
  });
});
