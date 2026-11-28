import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useState } from "react";
import axios from "axios";
import { renderWithQuery } from "@/test/render";
import CreateUserDialog from "./CreateUserDialog";

vi.mock("axios", () => {
  const mockAxios = {
    get: vi.fn(),
    post: vi.fn(),
    create: vi.fn(() => mockAxios),
  };
  return { default: mockAxios };
});

const mockedAxios = vi.mocked(axios);

describe("CreateUserDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("marks every invalid field with a red border once submitted", async () => {
    const user = userEvent.setup();
    renderWithQuery(<CreateUserDialog open onOpenChange={() => {}} />);

    await user.click(screen.getByRole("button", { name: /create user/i }));

    await screen.findByText("Name must be at least 3 characters");
    await screen.findByText("Invalid email address");
    await screen.findByText("Password must be at least 8 characters");

    for (const label of ["Name", "Email address", "Password"]) {
      const field = screen.getByLabelText(label);
      expect(field).toHaveAttribute("aria-invalid", "true");
      expect(field).toHaveClass("border-destructive");
      expect(field).not.toHaveClass("border-input");
    }

    expect(mockedAxios.post).not.toHaveBeenCalled();
  });

  it("keeps valid fields free of the red border", async () => {
    const user = userEvent.setup();
    mockedAxios.post.mockResolvedValue({ data: { user: {} } });
    renderWithQuery(<CreateUserDialog open onOpenChange={() => {}} />);

    await user.type(screen.getByLabelText("Name"), "New Agent");
    await user.type(screen.getByLabelText("Email address"), "new@helpdesk.com");
    await user.type(screen.getByLabelText("Password"), "password1234");
    await user.click(screen.getByRole("button", { name: /create user/i }));

    await waitFor(() => {
      expect(mockedAxios.post).toHaveBeenCalled();
    });

    const name = screen.getByLabelText("Name");
    expect(name).not.toHaveClass("border-destructive");
    expect(name).toHaveClass("border-input");
  });

  it("submits the validated values and closes the dialog", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    mockedAxios.post.mockResolvedValue({ data: { user: { id: "3" } } });
    renderWithQuery(<CreateUserDialog open onOpenChange={onOpenChange} />);

    await user.type(screen.getByLabelText("Name"), "New Agent");
    await user.type(screen.getByLabelText("Email address"), "new@helpdesk.com");
    await user.type(screen.getByLabelText("Password"), "password1234");
    await user.click(screen.getByRole("button", { name: /create user/i }));

    await waitFor(() => {
      expect(mockedAxios.post).toHaveBeenCalledWith(
        "/api/users",
        {
          name: "New Agent",
          email: "new@helpdesk.com",
          password: "password1234",
        },
        { withCredentials: true },
      );
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("shows the server error and keeps the dialog open when creation fails", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    mockedAxios.post.mockRejectedValue({
      response: { data: { error: "Email already in use" } },
    });
    renderWithQuery(<CreateUserDialog open onOpenChange={onOpenChange} />);

    await user.type(screen.getByLabelText("Name"), "New Agent");
    await user.type(screen.getByLabelText("Email address"), "new@helpdesk.com");
    await user.type(screen.getByLabelText("Password"), "password1234");
    await user.click(screen.getByRole("button", { name: /create user/i }));

    expect(await screen.findByText("Email already in use")).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("clears the fields when the dialog is dismissed", async () => {
    const user = userEvent.setup();

    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open dialog</button>
          <CreateUserDialog open={open} onOpenChange={setOpen} />
        </>
      );
    }

    renderWithQuery(<Harness />);

    await user.click(screen.getByRole("button", { name: /open dialog/i }));
    await user.type(screen.getByLabelText("Name"), "Typed name");
    await user.type(screen.getByLabelText("Email address"), "typed@helpdesk.com");
    await user.keyboard("{Escape}");

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /open dialog/i }));

    expect(screen.getByLabelText("Name")).toHaveValue("");
    expect(screen.getByLabelText("Email address")).toHaveValue("");
    expect(screen.getByLabelText("Password")).toHaveValue("");
  });
});
