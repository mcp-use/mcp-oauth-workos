import { z } from "zod";

export const propSchema = z.object({
  identity: z.object({
    userId: z.string(),
    email: z.string(),
    name: z.string(),
    organizationId: z.string(),
    roles: z.array(z.string()),
    permissions: z.array(z.string()),
    scopes: z.array(z.string()),
  }),
  isAuthenticated: z.boolean(),
});

export type AdminPanelProps = z.infer<typeof propSchema>;
