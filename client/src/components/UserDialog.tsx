import axios from "axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  createUserSchema,
  updateUserSchema,
  type CreateUserInput,
  type UpdateUserInput,
} from "core";
import { getErrorMessage } from "@/lib/get-error-message";
import UserFields from "@/components/UserFields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { User } from "./UsersTable";

export type UserDialogMode =
  | { type: "create" }
  | { type: "edit"; user: User }
  | { type: "delete"; user: User };

function editDefaults(user: User | null): UpdateUserInput {
  return {
    name: user?.name ?? "",
    email: user?.email ?? "",
    password: "",
  };
}

/**
 * The single dialog used by `UsersPage`. `mode` decides whether it shows the
 * create form, the edit form, or the delete confirmation. All hooks are created
 * unconditionally; only the active mode's UI is rendered.
 */
export default function UserDialog({
  mode,
  open,
  onOpenChange,
}: {
  mode: UserDialogMode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const user = mode.type === "create" ? null : mode.user;
  const isEditing = mode.type === "edit";
  const isDeleting = mode.type === "delete";

  const createForm = useForm<CreateUserInput>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const editForm = useForm<UpdateUserInput>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: editDefaults(user),
  });

  function handleOpenChange(next: boolean) {
    if (!next) {
      createForm.reset();
      editForm.reset(editDefaults(user));
      createMutation.reset();
      editMutation.reset();
      deleteMutation.reset();
    }
    onOpenChange(next);
  }

  const createMutation = useMutation({
    mutationFn: async (data: CreateUserInput) => {
      const res = await axios.post("/api/users", data, { withCredentials: true });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      handleOpenChange(false);
    },
  });

  const editMutation = useMutation({
    mutationFn: async (data: UpdateUserInput) => {
      if (!user) throw new Error("No user selected");

      const { password, ...fields } = data;
      const body = password ? { ...fields, password } : fields;
      const res = await axios.patch(`/api/users/${user.id}`, body, {
        withCredentials: true,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      handleOpenChange(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (mode.type !== "delete") throw new Error("No user selected");

      await axios.delete(`/api/users/${mode.user.id}`, { withCredentials: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      handleOpenChange(false);
    },
  });

  const activeMutation = isDeleting
    ? deleteMutation
    : isEditing
      ? editMutation
      : createMutation;
  const serverError = getErrorMessage(activeMutation.error);
  const isPending = activeMutation.isPending;

  if (isDeleting) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete user</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {mode.user.name}? They will be
              signed out immediately. This cannot be undone.
            </DialogDescription>
          </DialogHeader>

          {serverError && (
            <div className="rounded-md bg-destructive/10 p-3">
              <p className="text-sm text-destructive">{serverError}</p>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => deleteMutation.mutate()}
              disabled={isPending}
            >
              {isPending ? "Deleting..." : "Delete user"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  const form = isEditing ? editForm : createForm;
  const onSubmit = isEditing
    ? editForm.handleSubmit((values) => editMutation.mutate(values))
    : createForm.handleSubmit((values) => createMutation.mutate(values));

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit user" : "Create user"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? `Update ${user?.name}'s details. Leave the password blank to keep the current one.`
              : "Add a new agent to the helpdesk. They can sign in with the password you set."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          <UserFields
            register={form.register}
            errors={form.formState.errors}
            passwordHint={isEditing ? "Leave blank to keep the current password." : undefined}
          />

          {serverError && (
            <div className="rounded-md bg-destructive/10 p-3">
              <p className="text-sm text-destructive">{serverError}</p>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? isEditing
                  ? "Saving..."
                  : "Creating..."
                : isEditing
                  ? "Save changes"
                  : "Create user"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
