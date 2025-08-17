import { Buffer } from "buffer";

class JiraClient {
  constructor({ hostname, user, token, project, components, jql, accountId }) {
    this.hostname = hostname;
    this.user = user;
    this.token = token;
    this.project = project;
    this.components = components;
    this.jql = jql;
    this.accountId = accountId;
  }

  async _fetch(path, options = {}) {
    const response = await fetch(
      `${this.hostname}${path}`,
      {
        ...options,
        headers: {
          Authorization: `Basic ${Buffer.from(`${this.user}:${this.token}`).toString("base64")}`,
          Accept: "application/json",
          ...(options.headers || {}),
        },
      },
    );
    if (!response.ok) {
      return null;
    }
    return response.json();
  }

  async openIssues() {
    const path = `/rest/api/3/search?jql=project=${this.project} AND ${this.jql.unresolved}`;
    return this._fetch(
      path,
      { method: "GET" },
    );
  }

  async fetchIssue(key) {
    const path = `/rest/api/3/issue/${key}`;
    return this._fetch(
      path,
      { method: "GET" },
    );
  }

  async fetchWorklogs(issueKey) {
    const path = `/rest/api/3/issue/${issueKey}/worklog`;
    const data = await this._fetch(
      path,
      { method: "GET" },
    );
    if (!data || !data.worklogs) return null;

    // Sum timeSpentSeconds per author
    const authorTimes = {};
    for (const log of data.worklogs) {
      const author = log.author && (log.author.displayName || log.author.name || log.author.accountId) || "Unknown";
      authorTimes[author] = (authorTimes[author] || 0) + (log.timeSpentSeconds || 0);
    }

    // Convert seconds to hours for readability
    const result = Object.entries(authorTimes).map(([
      author,
      seconds,
    ]) => ({
      author,
      seconds,
      hours: +(seconds / 3600).toFixed(2),
    }));
    return result;
  }

  async addWorklog(issueKey, hours) {
    const path = `/rest/api/3/issue/${issueKey}/worklog`;
    const body = JSON.stringify({
      timeSpentSeconds: Math.round(hours * 3600),
    });
    const response = await fetch(
      `${this.hostname}${path}`,
      {
        method: "POST",
        headers: {
          "Authorization": `Basic ${Buffer.from(`${this.user}:${this.token}`).toString("base64")}`,
          "Accept": "application/json",
          "Content-Type": "application/json",
        },
        body,
      },
    );
    if (!response.ok) {
      return null;
    }
    return response.json();
  }

  async assignToUser(issueKey, assignee) {
    const path = `/rest/api/3/issue/${issueKey}/assignee`;

    const response = await this._fetch(
      path,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          key: assignee,
        }),
      },
    );
    if (!response.ok) {
      return null;
    }
    return response.json();
  }
}

export default JiraClient;
