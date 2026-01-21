import { afterEach, describe, expect, it } from 'vitest';
import { knex } from '../db/knex-database-connection.js';
import { saveData } from '../save-data.js';

const transition = {
  issueId: 'PIX-1',
  timestamp: '2024-03-12T12:00:00',
  source: 'Backlog',
  destination: 'Ready for Dev',
};

describe('save data', () => {
  afterEach(async () => {
    await knex('transitions').delete();
    await knex('issues').delete();
  });

  it('persists issues and transitions in database', async () => {
    await saveData({ data: [{ issueId: 'PIX-1', labels: ['team-a'], changelog: [transition] }] });

    const issues = await knex('issues').select('issueId', 'label');
    expect(issues).to.deep.equal([{ issueId: 'PIX-1', label: 'team-a' }]);
    const [{ count }] = await knex('transitions').count();
    expect(count).to.equal(1);
  });

  it('should not persist duplicate issues nor transitions', async () => {
    await saveData({
      data: [
        { issueId: 'PIX-1', labels: [], changelog: [transition, transition] },
        { issueId: 'PIX-1', labels: [], changelog: [] },
      ],
    });

    const [{ count: issuesCount }] = await knex('issues').count();
    expect(issuesCount).to.equal(1);
    const [{ count: transitionsCount }] = await knex('transitions').count();
    expect(transitionsCount).to.equal(1);
  });
});
