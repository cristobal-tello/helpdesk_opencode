import type { UseFormRegisterReturn } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FieldName = "name" | "email" | "password";
type FieldErrorLike = { message?: string };

/**
 * The three user form fields, shared by the create and edit modes of `UserDialog`.
 * The dialog owns the `useForm` calls and zod schemas; this component only
 * renders the fields and their per-field errors.
 */
export default function UserFields({
  register,
  errors,
  passwordHint,
}: {
  register: (name: FieldName) => UseFormRegisterReturn;
  errors: Partial<Record<FieldName, FieldErrorLike>>;
  passwordHint?: string;
}) {
  function renderField(
    name: FieldName,
    label: string,
    type: string,
    autoComplete: string,
  ) {
    const error = errors[name];

    return (
      <div className="space-y-2" key={name}>
        <Label htmlFor={name}>{label}</Label>
        <Input
          id={name}
          type={type}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          className={error ? "border-destructive" : undefined}
          {...register(name)}
        />
        {error?.message && (
          <p className="text-sm text-destructive">{error.message}</p>
        )}
        {name === "password" && passwordHint && !error && (
          <p className="text-sm text-muted-foreground">{passwordHint}</p>
        )}
      </div>
    );
  }

  return (
    <>
      {renderField("name", "Name", "text", "name")}
      {renderField("email", "Email address", "email", "email")}
      {renderField("password", "Password", "password", "new-password")}
    </>
  );
}
