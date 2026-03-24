import {
  McpUseProvider,
  useCallTool,
  useWidget,
  type WidgetMetadata,
} from "mcp-use/react";
import React, { useState } from "react";
import "../styles.css";
import { propSchema, type AdminPanelProps } from "./types";

export const widgetMetadata: WidgetMetadata = {
  description: "RBAC admin panel showing identity, roles, permissions, and scope-gated actions",
  props: propSchema,
  exposeAsTool: false,
  metadata: {
    prefersBorder: true,
    invoking: "Loading identity...",
    invoked: "Identity loaded",
  },
};

const ROLE_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  admin: {
    bg: "bg-red-50 dark:bg-red-500/10",
    text: "text-red-700 dark:text-red-400",
    border: "border-red-200 dark:border-red-500/30",
  },
  "user-manager": {
    bg: "bg-blue-50 dark:bg-blue-500/10",
    text: "text-blue-700 dark:text-blue-400",
    border: "border-blue-200 dark:border-blue-500/30",
  },
};

const DEFAULT_BADGE = {
  bg: "bg-gray-50 dark:bg-gray-500/10",
  text: "text-gray-700 dark:text-gray-400",
  border: "border-gray-200 dark:border-gray-500/30",
};

function Badge({ label, variant }: { label: string; variant?: "role" | "permission" | "scope" }) {
  const roleStyle = ROLE_COLORS[label];

  if (variant === "role" && roleStyle) {
    return (
      <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold border ${roleStyle.bg} ${roleStyle.text} ${roleStyle.border}`}>
        {label}
      </span>
    );
  }

  const styles = {
    role: { bg: "bg-indigo-50 dark:bg-indigo-500/10", text: "text-indigo-700 dark:text-indigo-400", border: "border-indigo-200 dark:border-indigo-500/30" },
    permission: { bg: "bg-emerald-50 dark:bg-emerald-500/10", text: "text-emerald-700 dark:text-emerald-400", border: "border-emerald-200 dark:border-emerald-500/30" },
    scope: { bg: "bg-amber-50 dark:bg-amber-500/10", text: "text-amber-700 dark:text-amber-400", border: "border-amber-200 dark:border-amber-500/30" },
  };

  const s = styles[variant ?? "role"] ?? DEFAULT_BADGE;
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold border ${s.bg} ${s.text} ${s.border}`}>
      {label}
    </span>
  );
}

function EmptyBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs text-gray-400 dark:text-gray-500 border border-dashed border-gray-200 dark:border-gray-700">
      {label}
    </span>
  );
}

interface ActionButtonConfig {
  label: string;
  subtitle: string;
  toolName: string;
  params: Record<string, unknown>;
  accent: string;
}

const ACTIONS: ActionButtonConfig[] = [
  {
    label: "Admin Action",
    subtitle: "Requires: admin",
    toolName: "admin-action",
    params: { action: "test" },
    accent: "bg-red-500 hover:bg-red-600",
  },
  {
    label: "Manage Users",
    subtitle: "Requires: admin | user-manager",
    toolName: "manage-users",
    params: { operation: "list" },
    accent: "bg-blue-500 hover:bg-blue-600",
  },
  {
    label: "View Reports",
    subtitle: "Requires: reports:read | admin",
    toolName: "view-reports",
    params: { reportType: "usage" },
    accent: "bg-emerald-500 hover:bg-emerald-600",
  },
  {
    label: "Get Org Info",
    subtitle: "Authenticated users",
    toolName: "get-org-info",
    params: {},
    accent: "bg-indigo-500 hover:bg-indigo-600",
  },
];

function ActionButton({ config }: { config: ActionButtonConfig }) {
  const { callTool, isPending } = useCallTool(config.toolName);
  const [result, setResult] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const handleClick = async () => {
    setResult(null);
    setIsError(false);
    try {
      const res = await callTool(config.params);
      const content = (res as any)?.content;
      if (Array.isArray(content)) {
        const textItem = content.find((c: any) => c.type === "text");
        if (textItem) {
          setResult(textItem.text);
          setIsError(!!(res as any)?.isError);
          return;
        }
      }
      setResult(typeof res === "string" ? res : JSON.stringify(res, null, 2));
    } catch (e: any) {
      setResult(e.message ?? String(e));
      setIsError(true);
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <button
        onClick={handleClick}
        disabled={isPending}
        className={`w-full px-3 py-2 rounded-lg text-white text-sm font-medium transition-all ${config.accent} disabled:opacity-50 disabled:cursor-not-allowed shadow-sm`}
      >
        {isPending ? (
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-full border-2 border-white/40 border-t-white animate-spin" />
            Running...
          </span>
        ) : (
          config.label
        )}
      </button>
      <span className="text-[10px] text-gray-400 dark:text-gray-500 px-1">{config.subtitle}</span>
      {result && (
        <div
          className={`px-3 py-2 rounded-lg text-xs font-mono leading-relaxed whitespace-pre-wrap ${
            isError
              ? "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-500/20"
              : "bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700"
          }`}
        >
          {result}
        </div>
      )}
    </div>
  );
}

function UnauthenticatedView() {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
      <div className="w-14 h-14 rounded-2xl bg-indigo-100 dark:bg-indigo-500/15 flex items-center justify-center mb-4">
        <svg className="w-7 h-7 text-indigo-500" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
        </svg>
      </div>
      <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1">
        Authentication Required
      </h3>
      <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs">
        Please authenticate via WorkOS AuthKit to view your identity and access RBAC-gated actions.
      </p>
    </div>
  );
}

const AdminPanel: React.FC = () => {
  const { props, isPending } = useWidget<AdminPanelProps>();

  if (isPending) {
    return (
      <McpUseProvider autoSize>
        <div className="p-6 bg-white dark:bg-gray-950">
          <div className="flex items-center gap-3">
            <div className="h-5 w-5 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
            <span className="text-sm text-gray-500 dark:text-gray-400">Loading identity...</span>
          </div>
        </div>
      </McpUseProvider>
    );
  }

  if (!props?.isAuthenticated) {
    return (
      <McpUseProvider autoSize>
        <UnauthenticatedView />
      </McpUseProvider>
    );
  }

  const { identity } = props;

  return (
    <McpUseProvider autoSize>
      <div className="flex flex-col divide-y divide-gray-100 dark:divide-gray-800 bg-white dark:bg-gray-950">
        {/* Header */}
        <div className="px-5 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center text-white font-bold text-sm shrink-0">
            {identity.name ? identity.name.charAt(0).toUpperCase() : identity.email.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
              {identity.name || "Unknown User"}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{identity.email}</p>
          </div>
          {identity.organizationId && (
            <div className="ml-auto shrink-0">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-700">
                Org: {identity.organizationId.slice(0, 12)}...
              </span>
            </div>
          )}
        </div>

        {/* Roles / Permissions / Scopes */}
        <div className="px-5 py-4 space-y-4">
          <div>
            <h4 className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">
              Roles
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {identity.roles.length > 0
                ? identity.roles.map((r) => <Badge key={r} label={r} variant="role" />)
                : <EmptyBadge label="No roles assigned" />}
            </div>
          </div>

          <div>
            <h4 className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">
              Permissions
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {identity.permissions.length > 0
                ? identity.permissions.map((p) => <Badge key={p} label={p} variant="permission" />)
                : <EmptyBadge label="No permissions" />}
            </div>
          </div>

          <div>
            <h4 className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">
              Scopes
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {identity.scopes.length > 0
                ? identity.scopes.map((s) => <Badge key={s} label={s} variant="scope" />)
                : <EmptyBadge label="No scopes" />}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="px-5 py-4">
          <h4 className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3">
            RBAC-Gated Actions
          </h4>
          <div className="grid grid-cols-2 gap-3">
            {ACTIONS.map((a) => (
              <ActionButton key={a.toolName} config={a} />
            ))}
          </div>
        </div>
      </div>
    </McpUseProvider>
  );
};

export default AdminPanel;
