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

function editDefaults(user: User | null): UpdateUserInput {
  return {
    name: user?.name ?? "",
    email: user?.email ?? "",
    password: "",
  };
}

/**
 * The single user dialog used by `UsersPage`.
 *
 * `user === null` means create mode; a user means edit mode. Both forms and
 * mutations are created up front (React hooks can't be conditional), but only
 * the active mode's form is rendered and submitted.
 */
export default function UserDialog({
  user = null,
  open,
  onOpenChange,
}: {
  user?: User | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const isEditing = user !== null;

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

  const form = isEditing ? editForm : createForm;
  const mutation = isEditing ? editMutation : createMutation;
  const serverError = getErrorMessage(mutation.error);
  const isPending = mutation.isPending;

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
