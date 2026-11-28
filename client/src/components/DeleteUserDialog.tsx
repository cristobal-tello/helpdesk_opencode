import UserDialog from "./UserDialog";
import type { User } from "./UsersTable";

/** Delete-mode wrapper kept for callers that want a purpose-named component. */
export default function DeleteUserDialog({
  user,
  open,
  onOpenChange,
}: {
  user: User | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!user) return null;

  return (
    <UserDialog
      mode={{ type: "delete", user }}
      open={open}
      onOpenChange={onOpenChange}
    />
  );
}
