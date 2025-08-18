# Jira MCP

A collection of tools and a standalone server for managing Jira issues and automating workflows.

## Prerequisites

- JIRA instance (server, cloud)
- JIRA Token
- Locally installed Node.js

## Available MCP Tools

- **jira_issue**: Fetch a Jira issue details by its JIRA KEY.
- **jira_open_issues**: Fetch active issues from Jira.
- **jira_worklogs**: Fetch worklogs for a Jira issue and show total time for each developer.
- **jira_add_worklog**: Add a worklog to a Jira issue (track timespent on task).
- **jira_assign_to**: Assign the given JIRA issue to the specified user. (**not working currently**)

## Start MCP server

### Running as a Standalone MCP Server

1. **Install dependencies**:

   ```bash
   npm install
   ```

2. **Configure environment**:  
   Copy `.env.example` to `.env` and fill in your Jira credentials and server settings.

- JIRA_HOST
- JIRA_USER
- JIRA_TOKEN

3. **Start the server**:
   ```bash
   npm start
   ```
   The MCP server will be available at `http://localhost:3000` by default.

### Running in VS Code

**Use the Command Palette** (`Ctrl+Shift+P` or `Cmd+Shift+P`) and search for MCP command:

- `MCP: Add Server...`
- Select `Command (stdio)`
- Input `node /home/${PATH_TO_JIRA_MCP_SERVER}$/jira-mcp/server.js`
- Open MCP JSON config file `.vscode/mcp.json`
- Add / Edit required .env variables:
  - JIRA_HOST
  - JIRA_USER
  - JIRA_TOKEN

More details can be found in the [official documentation](https://code.visualstudio.com/api/extension-guides/ai/mcp).

### Running directly from github with npx

```bash
npx https://github.com/milan-holes/jira-mcp start
```
