import { describe, expect, it, vi } from 'vitest';
import { extractData } from '../extract-data';

describe('extract data', () => {
  it('returns issues with labels and status transitions, across all pages', async () => {
    const items = [
      {
        field: 'status',
        fromString: 'Backlog',
        toString: 'Ready for Dev',
      },
      {
        field: 'assignee',
      },
    ];
    const jira = {
      searchJql: vi.fn()
        .mockResolvedValueOnce({ issues: [{ key: 'PIX-1', fields: { labels: ['team-a'] } }], isLast: false, nextPageToken: 'token-2' })
        .mockResolvedValueOnce({ issues: [{ key: 'PIX-2', fields: { labels: [] } }], isLast: true }),
      getIssueChangelog: vi.fn()
        .mockResolvedValueOnce({
          values: [{ id: '1', created: '2024-03-12T12:00:00', items }],
          isLast: false,
        })
        .mockResolvedValueOnce({
          values: [{ id: '2', created: '2024-03-13T12:00:00', items: [{ field: 'status', fromString: 'Ready for Dev', toString: 'Doing' }] }],
          isLast: true,
        })
        .mockResolvedValueOnce({ values: [], isLast: true }),
    };

    const data = await extractData({ jira });

    expect(jira.searchJql).toHaveBeenCalledTimes(2);
    expect(jira.searchJql.mock.calls[1][0].nextPageToken).to.equal('token-2');
    expect(jira.getIssueChangelog).toHaveBeenNthCalledWith(2, 'PIX-1', { startAt: 1 });
    expect(data).to.deep.equal([
      {
        issueId: 'PIX-1',
        labels: ['team-a'],
        changelog: [
          { issueId: 'PIX-1', timestamp: '2024-03-12T12:00:00', source: 'Backlog', destination: 'Ready for Dev' },
          { issueId: 'PIX-1', timestamp: '2024-03-13T12:00:00', source: 'Ready for Dev', destination: 'Doing' },
        ],
      },
      {
        issueId: 'PIX-2',
        labels: [],
        changelog: [],
      },
    ]);
  });
});
