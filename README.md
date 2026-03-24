# OAuth WorkOS — Authentication with WorkOS

<p>
  <a href="https://github.com/mcp-use/mcp-use">Built with <b>mcp-use</b></a>
  &nbsp;
  <a href="https://github.com/mcp-use/mcp-use">
    <img src="https://img.shields.io/github/stars/mcp-use/mcp-use?style=social" alt="mcp-use stars">
  </a>
</p>

OAuth-protected MCP App using [WorkOS AuthKit](https://workos.com/authkit). Demonstrates the `oauthWorkOSProvider()` integration, `ctx.auth` for enterprise SSO, and an admin panel widget with org management and role-based access.

> **Note:** This template requires a WorkOS account. Set `MCP_USE_OAUTH_WORKOS_SUBDOMAIN` and related environment variables before starting.

## Features

- **WorkOS OAuth** — `oauthWorkOSProvider()` handles enterprise SSO
- **Enterprise SSO** — SAML, OIDC, Google, Microsoft via WorkOS
- **Admin panel widget** — identity info, org management, reporting
- **Role-based access** — admin actions gated by organization role

## Tools

| Tool | Description |
|------|-------------|
| `get-identity` | Show the authenticated user's identity in an admin panel |
| `admin-action` | Perform a privileged admin action |
| `manage-users` | List and manage organization users |
| `view-reports` | View organizational reports |
| `get-org-info` | Get organization details |

## Available Widgets

| Widget | Preview |
|--------|---------|
| `admin-panel` | *(requires WorkOS auth to render)* |

## Local development

```bash
git clone https://github.com/mcp-use/mcp-oauth-workos.git
cd mcp-oauth-workos
npm install

# Set WorkOS environment variables
export MCP_USE_OAUTH_WORKOS_SUBDOMAIN=your-subdomain

npm run dev
```

## Deploy

```bash
npx mcp-use deploy
npx mcp-use deployments env set MCP_USE_OAUTH_WORKOS_SUBDOMAIN your-subdomain
```

## Built with

- [mcp-use](https://github.com/mcp-use/mcp-use) — MCP server framework
- [WorkOS](https://workos.com/) — enterprise identity platform

## License

MIT
