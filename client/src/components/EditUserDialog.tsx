import UserDialog from "./UserDialog";
import type { User } from "./UsersTable";

/** Edit-mode wrapper kept for callers that want a purpose-named component. */
export default function EditUserDialog({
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
      mode={{ type: "edit", user }}
      open={open}
      onOpenChange={onOpenChange}
    />
  );
}
