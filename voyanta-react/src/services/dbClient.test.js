import { fetchDbSummary, fetchBootstrapData } from './dbClient.js';

describe('dbClient unit tests', () => {
  test('fetchDbSummary returns parsed JSON when response is ok', async () => {
    const mockSummary = { engine: 'SQLite 3', tables: { trips: 3 } };
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => mockSummary
    });

    const result = await fetchDbSummary(mockFetch);
    expect(mockFetch).toHaveBeenCalledWith('/api/db/summary');
    expect(result).toEqual(mockSummary);
  });

  test('fetchDbSummary returns null on network error or non-ok response', async () => {
    const failingFetch = jest.fn().mockRejectedValue(new Error('Network down'));
    expect(await fetchDbSummary(failingFetch)).toBeNull();

    const notOkFetch = jest.fn().mockResolvedValue({ ok: false });
    expect(await fetchBootstrapData(notOkFetch)).toBeNull();
  });
});
