import process, { env } from 'node:process';
import { disconnect } from './db/knex-database-connection.js';
import { extractData } from './extract-data.js';
import { createJiraApi } from './jira-api.js';
import { saveData } from './save-data.js';

async function main() {
  const jira = createJiraApi({
    host: env.JIRA_HOST,
    username: env.JIRA_USERNAME,
    password: env.JIRA_PASSWORD,
  });
  const data = await extractData({ jira });
  await saveData({ data });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(disconnect);
