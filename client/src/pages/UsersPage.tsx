import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import CreateUserDialog from "@/components/CreateUserDialog";
import UsersTable, { type User } from "@/components/UsersTable";

interface UsersResponse {
  users: User[];
}

export default function UsersPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const { data, isLoading, error } = useQuery<UsersResponse, Error>({
    queryKey: ["users"],
    queryFn: async () => {
      const res = await axios.get("/api/users", { withCredentials: true });
      return res.data;
    },
  });

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-lg border border-destructive bg-destructive/10 p-4 text-destructive">
          <p className="text-sm">{error.message}</p>
        </div>
      </div>
    );
  }

  const users = data?.users ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <UsersTable
        users={users}
        isLoading={isLoading}
        action={
          isLoading ? (
            <div className="h-9 w-28 animate-pulse rounded bg-muted" />
          ) : (
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">
                {users.length} {users.length === 1 ? "user" : "users"}
              </span>
              <Button onClick={() => setIsCreateOpen(true)}>
                <Plus />
                Add user
              </Button>
            </div>
          )
        }
      />

      <CreateUserDialog open={isCreateOpen} onOpenChange={setIsCreateOpen} />
    </div>
  );
}
