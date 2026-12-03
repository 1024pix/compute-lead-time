import { Buffer } from 'node:buffer';

// Minimal Jira Cloud REST client.
// The legacy search endpoint (/rest/api/2/search) used by `jira-client` has been removed by Atlassian,
// so we call the enhanced search endpoint (/rest/api/3/search/jql) directly.
export function createJiraApi({ host, username, password }) {
  const authorization = `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`;

  async function request(path, { method = 'GET', body } = {}) {
    const response = await fetch(`https://${host}${path}`, {
      method,
      headers: {
        Authorization: authorization,
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok)
      throw new Error(`Jira ${method} ${path} failed: ${response.status} ${await response.text()}`);

    return response.json();
  }

  return {
    searchJql({ jql, fields, nextPageToken, maxResults = 100 }) {
      return request('/rest/api/3/search/jql', {
        method: 'POST',
        body: { jql, fields, maxResults, nextPageToken },
      });
    },

    getIssueChangelog(issueKey, { startAt = 0, maxResults = 100 } = {}) {
      const query = new URLSearchParams({ startAt, maxResults });
      return request(`/rest/api/3/issue/${encodeURIComponent(issueKey)}/changelog?${query}`);
    },
  };
}
