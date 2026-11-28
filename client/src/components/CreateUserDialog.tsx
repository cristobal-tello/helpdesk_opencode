import UserDialog from "./UserDialog";

/** Create-mode wrapper kept for callers that want a purpose-named component. */
export default function CreateUserDialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return <UserDialog mode={{ type: "create" }} {...props} />;
}
