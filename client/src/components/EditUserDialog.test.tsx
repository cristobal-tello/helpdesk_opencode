import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import axios from "axios";
import { renderWithQuery } from "@/test/render";
import { Role } from "@/lib/roles";
import EditUserDialog from "./EditUserDialog";
import type { User } from "./UsersTable";

vi.mock("axios", () => {
  const mockAxios = {
    get: vi.fn(),
    patch: vi.fn(),
    create: vi.fn(() => mockAxios),
  };
  return { default: mockAxios };
});

const mockedAxios = vi.mocked(axios);

const existingUser: User = {
  id: "2",
  name: "Agent User",
  email: "agent@helpdesk.com",
  role: Role.agent,
  createdAt: "2026-02-20T14:30:00Z",
};

describe("EditUserDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("populates the fields from the user and leaves the password blank", () => {
    renderWithQuery(
      <EditUserDialog user={existingUser} open onOpenChange={() => {}} />,
    );

    expect(screen.getByLabelText("Name")).toHaveValue("Agent User");
    expect(screen.getByLabelText("Email address")).toHaveValue("agent@helpdesk.com");
    expect(screen.getByLabelText("Password")).toHaveValue("");
  });

  it("omits the password when it is left blank", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    mockedAxios.patch.mockResolvedValue({ data: { user: existingUser } });
    renderWithQuery(
      <EditUserDialog user={existingUser} open onOpenChange={onOpenChange} />,
    );

    await user.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => {
      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/users/2",
        { name: "Agent User", email: "agent@helpdesk.com" },
        { withCredentials: true },
      );
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("sends the password when one is provided", async () => {
    const user = userEvent.setup();
    mockedAxios.patch.mockResolvedValue({ data: { user: existingUser } });
    renderWithQuery(
      <EditUserDialog user={existingUser} open onOpenChange={() => {}} />,
    );

    await user.type(screen.getByLabelText("Password"), "newpassword123");
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => {
      expect(mockedAxios.patch).toHaveBeenCalledWith(
        "/api/users/2",
        {
          name: "Agent User",
          email: "agent@helpdesk.com",
          password: "newpassword123",
        },
        { withCredentials: true },
      );
    });
  });

  it("shows the server error and keeps the dialog open when saving fails", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    mockedAxios.patch.mockRejectedValue({
      response: { data: { error: "Email already in use" } },
    });
    renderWithQuery(
      <EditUserDialog user={existingUser} open onOpenChange={onOpenChange} />,
    );

    await user.click(screen.getByRole("button", { name: /save changes/i }));

    expect(await screen.findByText("Email already in use")).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("shows validation errors without calling the API", async () => {
    const user = userEvent.setup();
    renderWithQuery(
      <EditUserDialog user={existingUser} open onOpenChange={() => {}} />,
    );

    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "Ab");
    await user.type(screen.getByLabelText("Password"), "short");
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    expect(
      await screen.findByText("Name must be at least 3 characters"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Password must be at least 8 characters"),
    ).toBeInTheDocument();
    expect(mockedAxios.patch).not.toHaveBeenCalled();
  });
});
