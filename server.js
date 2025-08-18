import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import dotenv from "dotenv";
import JiraClient from "./modules/Jira.js";

dotenv.config();

const jira = new JiraClient({
  hostname: process.env.JIRA_HOST,
  user: process.env.JIRA_USER,
  token: process.env.JIRA_TOKEN,
  project: process.env.JIRA_PROJECT || null,
  components: process.env.JIRA_COMPONENTS?.split(",") || [],
  version: process.env.JIRA_API_VERSION || 3,
  auth: process.env.JIRA_AUTH_METHOD || "basic",
  jql: {
    unresolved: process.env.JIRA_JQL_UNRESOLVED || "resolution IS EMPTY",
  },
});

const imageUrlToBase64 = (url) => {
  return fetch(url)
    .then(response => response.arrayBuffer())
    .then(buffer => Buffer.from(buffer).toString("base64"));
};

const server = new McpServer({
  name: "Jira MCP Server",
  version: "1.0.0",
});

server.tool(
  "jira_issue",
  "Fetch a Jira issue details by its JIRA KEY",
  {
    issueKey: z.string().describe("The KEY of the Jira issue"),
  },
  async ({ issueKey }) => {
    const jiraIssue = await jira.fetchIssue(issueKey);
    if (!jiraIssue) {
      throw new Error(`Jira issue not found: ${issueKey}`);
    }

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            key: issueKey,
            summary: jiraIssue.fields.summary,
            description: jiraIssue.fields.description,
          }),
        },
        ...(jiraIssue.fields.attachment || []).map(async attachment => ({
          type: "image",
          data: await imageUrlToBase64(attachment.thumbnail || attachment.content),
          name: attachment.filename,
          mimeType: attachment.mimeType,
          annotations: {
            audience: ["user"],
            priority: 0.9,
          },
        })),
        {
          type: "resource_link",
          uri: `${process.env.JIRA_HOST}/browse/${issueKey}`,
          name: `View Jira Issue ${issueKey}`,
          mimeType: "text/html",
        },
      ],
    };
  },
);

server.tool(
  "jira_open_issues",
  "Fetch open issues from Jira",
  {
  },
  async () => {
    const openIssues = await jira.openIssues();
    if (!openIssues) {
      throw new Error("No open issues found");
    }

    return {
      content: openIssues.issues.map(issue => ({
        type: "text",
        text: JSON.stringify({
          key: issue.key,
          summary: issue.fields.summary,
          description: issue.fields.description,
        }),
      })),
    };
  },
);

server.tool(
  "jira_worklogs",
  "Fetch worklogs for a Jira issue and show total time for each author",
  {
    issueKey: z.string().describe("The KEY of the Jira issue"),
  },
  async ({ issueKey }) => {
    const worklogs = await jira.fetchWorklogs(issueKey);
    if (!worklogs) {
      throw new Error(`No worklogs found for issue: ${issueKey}`);
    }
    return {
      content: worklogs.map(wl => ({
        type: "text",
        text: JSON.stringify({
          author: wl.author,
          seconds: wl.seconds,
          hours: wl.hours,
        }),
      })),
    };
  },
);

server.tool(
  "jira_add_worklog",
  "Add a worklog to a Jira issue (track timespent on task)",
  {
    issueId: z.string().describe("The ID of the Jira issue"),
    hours: z.number().describe("Time spent in hours"),
  },
  async ({ issueId, hours }) => {
    const result = await jira.addWorklog(
      issueId,
      hours,
    );
    if (!result) {
      throw new Error(`Failed to add worklog to issue: ${issueId}`);
    }
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(result),
        },
      ],
    };
  },
);

server.tool(
  "jira_assign_to",
  "Assign the given JIRA issue to the specified user",
  {
    issueKey: z.string().describe("The KEY of the Jira issue"),
    assignee: z.string().describe("The account of the user to assign the issue to"),
  },
  async ({ issueKey, assignee }) => {
    const result = await jira.assignToUser(
      issueKey,
      assignee,
    );
    if (!result) {
      throw new Error(`Failed to assign issue ${issueKey} to user ${assignee}`);
    }
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(result),
        },
      ],
    };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
