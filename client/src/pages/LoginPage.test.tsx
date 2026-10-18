import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import LoginPage from "./LoginPage";

const signInEmail = vi.fn();

vi.mock("@/lib/auth-client", () => ({
  signIn: {
    email: (...args: unknown[]) => signInEmail(...args),
  },
}));

describe("LoginPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects a whitespace-only password", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByLabelText("Email address"), "admin@helpdesk.com");
    await user.type(screen.getByLabelText("Password"), "    ");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(
      await screen.findByText("Password cannot be only spaces"),
    ).toBeInTheDocument();
    expect(signInEmail).not.toHaveBeenCalled();
  });

  it("rejects an empty password with the required message", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByLabelText("Email address"), "admin@helpdesk.com");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(
      await screen.findByText("Password is required"),
    ).toBeInTheDocument();
    expect(signInEmail).not.toHaveBeenCalled();
  });

  it("submits a valid password", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    await user.type(screen.getByLabelText("Email address"), "admin@helpdesk.com");
    await user.type(screen.getByLabelText("Password"), "password1234");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(signInEmail).toHaveBeenCalledWith(
      { email: "admin@helpdesk.com", password: "password1234" },
      expect.anything(),
    );
  });
});
