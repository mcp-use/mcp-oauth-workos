import { MCPServer, oauthWorkOSProvider, text, object, error, widget } from "mcp-use/server";
import { z } from "zod";

const WORKOS_API_KEY = process.env.MCP_USE_OAUTH_WORKOS_API_KEY ?? "";

const server = new MCPServer({
  name: "oauth-workos",
  title: "WorkOS AuthKit RBAC",
  version: "1.0.0",
  description: "Enterprise OAuth with roles, permissions, and scope-based access control",
  baseUrl: process.env.MCP_URL || "http://localhost:3000",
  oauth: process.env.MCP_USE_OAUTH_WORKOS_SUBDOMAIN
    ? oauthWorkOSProvider()
    : undefined,
});

function getAuthInfo(ctx: { auth?: unknown }): { user: Record<string, any>; scopes: string[]; accessToken?: string } | null {
  const auth = ctx.auth as { user?: Record<string, any>; scopes?: string[]; accessToken?: string } | undefined;
  if (!auth) return null;
  return { user: auth.user ?? {}, scopes: auth.scopes ?? auth.user?.scopes ?? [], accessToken: auth.accessToken };
}

function userHasScope(ctx: { auth?: unknown }, scope: string): boolean {
  const auth = getAuthInfo(ctx);
  if (!auth) return false;
  return auth.scopes.includes(scope) || (auth.user.roles ?? []).includes(scope);
}

function userHasAnyScope(ctx: { auth?: unknown }, requiredScopes: string[]): boolean {
  return requiredScopes.some((s) => userHasScope(ctx, s));
}

server.tool(
  {
    name: "get-identity",
    description: "Get the authenticated user's full identity including roles, permissions, and scopes",
    schema: z.object({}),
    widget: { name: "admin-panel", invoking: "Loading identity...", invoked: "Identity loaded" },
  },
  async (_params, ctx) => {
    const auth = getAuthInfo(ctx);
    if (!auth) return error("Not authenticated. Please connect via WorkOS AuthKit OAuth.");

    const user = auth.user;
    return widget({
      props: {
        identity: {
          userId: user.userId ?? "",
          email: user.email ?? "",
          name: user.name ?? "",
          organizationId: user.organization_id ?? "",
          roles: user.roles ?? [],
          permissions: user.permissions ?? [],
          scopes: auth.scopes ?? [],
        },
        isAuthenticated: true,
      },
      output: text(`Authenticated as ${user.email} (${(user.roles ?? []).join(", ") || "no roles"})`),
    });
  }
);

server.tool(
  {
    name: "admin-action",
    description: "Admin-only action — requires 'admin' role",
    schema: z.object({
      action: z.string().describe("Action to perform"),
    }),
  },
  async ({ action }, ctx) => {
    const auth = getAuthInfo(ctx);
    if (!auth) return error("Not authenticated");
    if (!userHasScope(ctx, "admin")) {
      return error(`Access denied: 'admin' role required. Your roles: ${(auth.user.roles ?? []).join(", ") || "none"}`);
    }
    return text(`Admin action "${action}" executed successfully by ${auth.user.email}`);
  }
);

server.tool(
  {
    name: "manage-users",
    description: "Manage users — requires 'admin' or 'user-manager' role",
    schema: z.object({
      operation: z.enum(["list", "invite", "deactivate"]).describe("User management operation"),
    }),
  },
  async ({ operation }, ctx) => {
    const auth = getAuthInfo(ctx);
    if (!auth) return error("Not authenticated");
    if (!userHasAnyScope(ctx, ["admin", "user-manager"])) {
      return error(`Access denied: requires 'admin' or 'user-manager' role. Your roles: ${(auth.user.roles ?? []).join(", ") || "none"}`);
    }

    const responses: Record<string, string> = {
      list: "Found 24 active users across 3 teams",
      invite: "Invitation sent to the new user",
      deactivate: "User account has been deactivated",
    };
    return text(`[${operation}] ${responses[operation] ?? "Operation completed"}`);
  }
);

server.tool(
  {
    name: "view-reports",
    description: "View analytics reports — requires 'reports:read' or 'admin' permission",
    schema: z.object({
      reportType: z.enum(["usage", "billing", "security"]).describe("Report type"),
    }),
  },
  async ({ reportType }, ctx) => {
    if (!getAuthInfo(ctx)) return error("Not authenticated");
    if (!userHasAnyScope(ctx, ["reports:read", "admin"])) {
      return error("Access denied: requires 'reports:read' or 'admin' permission");
    }

    const reports: Record<string, string> = {
      usage: "Monthly active users: 1,234 (+12% MoM). API calls: 5.6M. Avg response time: 142ms.",
      billing: "Current plan: Enterprise. Monthly spend: $2,340. Next invoice: Apr 1, 2026.",
      security: "Auth events: 12,456. Failed logins: 23 (0.18%). MFA adoption: 89%.",
    };
    return text(`${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report\n\n${reports[reportType]}`);
  }
);

server.tool(
  {
    name: "get-org-info",
    description: "Get organization details from WorkOS (uses server-side API key)",
    schema: z.object({}),
  },
  async (_params, ctx) => {
    const auth = getAuthInfo(ctx);
    if (!auth) return error("Not authenticated");

    const orgId = auth.user?.organization_id;
    if (!orgId) return text("No organization associated with this user.");

    if (!WORKOS_API_KEY) {
      return text(`Organization ID: ${orgId}\n(Set MCP_USE_OAUTH_WORKOS_API_KEY to fetch full org details from WorkOS API)`);
    }

    try {
      const res = await fetch(`https://api.workos.com/organizations/${orgId}`, {
        headers: { Authorization: `Bearer ${WORKOS_API_KEY}` },
      });
      if (!res.ok) return error(`WorkOS API error: ${res.status}`);
      const org = await res.json();
      return object({
        id: org.id,
        name: org.name,
        domains: org.domains ?? [],
        createdAt: org.created_at,
      });
    } catch (e) {
      return error(`Failed to fetch org info: ${e}`);
    }
  }
);

server.listen().then(() => console.log("WorkOS OAuth RBAC server running"));
