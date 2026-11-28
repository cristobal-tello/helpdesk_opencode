import type { ReactNode } from "react";
import { Pencil, Shield, Trash2, User as UserIcon } from "lucide-react";
import { Role } from "@/lib/roles";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/** A user as returned by `GET /api/users`. */
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

function RoleBadge({ role }: { role: Role }) {
  const admin = role === Role.admin;

  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium capitalize"
      style={{
        backgroundColor: admin ? "var(--color-primary)" : "var(--color-muted)",
        color: admin ? "var(--color-primary-foreground)" : "var(--color-muted-foreground)",
      }}
    >
      {admin ? <Shield className="h-3 w-3" /> : <UserIcon className="h-3 w-3" />}
      {role}
    </span>
  );
}

function SkeletonRow() {
  return (
    <div
      data-testid="users-skeleton-row"
      className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
    >
      <div className="w-1/3 space-y-2">
        <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
      </div>
      <div className="flex shrink-0 items-center gap-4">
        <div className="h-5 w-16 animate-pulse rounded-full bg-muted" />
        <div className="h-4 w-20 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}

export default function UsersTable({
  users,
  isLoading = false,
  action,
  onEdit,
  onDelete,
}: {
  users: User[];
  isLoading?: boolean;
  action?: ReactNode;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Users</CardTitle>
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="divide-y">
            {[...Array(5)].map((_, i) => (
              <SkeletonRow key={i} />
            ))}
          </div>
        ) : users.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">No users found</p>
        ) : (
          <ul className="divide-y">
            {users.map((user) => (
              <li
                key={user.id}
                className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">{user.name}</p>
                  <p className="truncate text-sm text-muted-foreground">{user.email}</p>
                </div>
                <div className="flex shrink-0 items-center gap-4">
                  <RoleBadge role={user.role} />
                  <span className="text-sm text-muted-foreground">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${user.name}`}
                    onClick={() => onEdit(user)}
                  >
                    <Pencil />
                  </Button>
                  {user.role !== Role.admin && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${user.name}`}
                      onClick={() => onDelete(user)}
                    >
                      <Trash2 />
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
