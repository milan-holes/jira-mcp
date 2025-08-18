import { Buffer } from "buffer";

class JiraClient {
  constructor({ hostname, user, token, project, components, jql, accountId, version, auth }) {
    this.hostname = hostname;
    this.user = user;
    this.token = token;
    this.project = project;
    this.components = components;
    this.jql = jql;
    this.accountId = accountId;
    this.version = version || 3;
    this.auth = auth || "basic";
  }

  async getData(path) {
    const response = await this._fetch(
      path,
      { method: "GET" },
    );
    if (!response) {
      throw new Error(`Failed to fetch data from Jira: ${path}`);
    }
    return response;
  }

  async postData(path, payload) {
    const response = await this._fetch(
      path,
      { method: "POST",
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" } },
    );
    if (!response) {
      throw new Error(`Failed to fetch data from Jira: ${path}`);
    }
    return response;
  }

  async putData(path, payload) {
    const response = await this._fetch(
      path,
      { method: "PUT",
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" } },
    );
    if (!response) {
      throw new Error(`Failed to fetch data from Jira: ${path}`);
    }
    return response;
  }

  async _fetch(path, options = {}) {
    const response = await fetch(
      `${this.hostname}${path}`,
      {
        ...options,
        headers: {
          Authorization: this.auth === "basic" ? `Basic ${Buffer.from(`${this.user}:${this.token}`).toString("base64")}` : `Bearer ${this.token}`,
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
    return this.getData(`/rest/api/${this.version}/search?jql=project=${this.project} AND ${this.jql.unresolved}`);
  }

  async fetchIssue(key) {
    return this.getData(`/rest/api/${this.version}/issue/${key}`);
  }

  async fetchWorklogs(issueKey) {
    const data = await this.getData(`/rest/api/${this.version}/issue/${issueKey}/worklog`);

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
    const response = await this.postData(
      `/rest/api/${this.version}/issue/${issueKey}/worklog`,
      {
        timeSpentSeconds: Math.round(hours * 3600),
      },
    );
    if (!response.ok) {
      return null;
    }
    return response.json();
  }

  async assignToUser(issueKey, assignee) {
    const response = await this.putData(
      `/rest/api/${this.version}/issue/${issueKey}/assignee`,
      {
        key: assignee,
      },
    );
    if (!response.ok) {
      return null;
    }
    return response.json();
  }
}

export default JiraClient;
