import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { render } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { Role } from "@/lib/roles";
import UsersTable, { type User } from "./UsersTable";

const users: User[] = [
  {
    id: "1",
    name: "Admin User",
    email: "admin@helpdesk.com",
    role: Role.admin,
    createdAt: "2026-01-15T10:00:00Z",
  },
  {
    id: "2",
    name: "Agent User",
    email: "agent@helpdesk.com",
    role: Role.agent,
    createdAt: "2026-02-20T14:30:00Z",
  },
];

describe("UsersTable", () => {
  it("renders one labelled edit button per row", () => {
    render(<UsersTable users={users} onEdit={() => {}} />);

    expect(screen.getAllByRole("button", { name: /^edit /i })).toHaveLength(2);
    expect(
      screen.getByRole("button", { name: "Edit Admin User" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Edit Agent User" }),
    ).toBeInTheDocument();
  });

  it("calls onEdit with the user from the clicked row", async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    render(<UsersTable users={users} onEdit={onEdit} />);

    await user.click(screen.getByRole("button", { name: "Edit Agent User" }));

    expect(onEdit).toHaveBeenCalledWith(users[1]);
  });
});
