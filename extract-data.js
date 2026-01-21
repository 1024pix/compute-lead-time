const JQL = `project = PIX
AND "Parent Link" IS NOT EMPTY
AND status = 'Deployed In Prod'
AND "Appli Pix?[Dropdown]"
  IN (API, "Pix App", "Pix Admin", "Pix Orga", "Pix Certif", Pix1D)`;

export async function extractData({ jira }) {
  const allIssues = await searchAllIssues({ jira });

  const issues = [];
  for (const [index, issue] of allIssues.entries()) {
    if (index % 50 === 0) {
      // eslint-disable-next-line no-console
      console.log(`Fetching changelogs ${index + 1}/${allIssues.length}...`);
    }
    issues.push({
      issueId: issue.key,
      labels: issue.fields?.labels ?? [],
      changelog: await getStatusChangelog({ issueId: issue.key, jira }),
    });
  }
  return issues;
}

async function searchAllIssues({ jira }) {
  const allIssues = [];
  let nextPageToken;

  do {
    // eslint-disable-next-line no-console
    console.log('Extracting page...');
    const result = await jira.searchJql({
      jql: JQL,
      fields: ['labels'],
      nextPageToken,
    });
    allIssues.push(...(result.issues ?? []));
    nextPageToken = result.isLast ? undefined : result.nextPageToken;
  } while (nextPageToken);

  return allIssues;
}

async function getStatusChangelog({ issueId, jira }) {
  const histories = [];
  let startAt = 0;

  while (true) {
    const page = await jira.getIssueChangelog(issueId, { startAt });
    const values = page.values ?? [];
    histories.push(...values);
    startAt += values.length;
    if (page.isLast !== false || values.length === 0)
      break;
  }

  return histories.flatMap(({ created, items }) => {
    return items
      .filter(({ field }) => field === 'status')
      .map(({ fromString, toString }) => ({
        issueId,
        timestamp: created,
        source: fromString,
        destination: toString,
      }));
  });
}
