import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import axios from "axios";
import { renderWithQuery } from "@/test/render";
import { Role } from "@/lib/roles";
import UsersPage from "./UsersPage";

vi.mock("axios", () => {
  const mockAxios = {
    get: vi.fn(),
    post: vi.fn(),
    create: vi.fn(() => mockAxios),
  };
  return { default: mockAxios };
});

const mockedAxios = vi.mocked(axios);

const mockUsers = [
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

describe("UsersPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows loading skeleton while fetching", () => {
    mockedAxios.get.mockReturnValue(new Promise(() => {}));
    renderWithQuery(<UsersPage />);
    expect(screen.getAllByRole("row")).toHaveLength(6); // 1 header + 5 skeleton rows
  });

  it("renders users list", async () => {
    mockedAxios.get.mockResolvedValue({ data: { users: mockUsers } });
    renderWithQuery(<UsersPage />);

    await waitFor(() => {
      expect(screen.getByText("Admin User")).toBeInTheDocument();
    });

    expect(screen.getByText("agent@helpdesk.com")).toBeInTheDocument();
    expect(screen.getByText("2 users")).toBeInTheDocument();
  });

  it("displays admin badge", async () => {
    mockedAxios.get.mockResolvedValue({ data: { users: mockUsers } });
    renderWithQuery(<UsersPage />);

    await waitFor(() => {
      expect(screen.getByText("admin")).toBeInTheDocument();
    });
  });

  it("displays agent badge", async () => {
    mockedAxios.get.mockResolvedValue({ data: { users: mockUsers } });
    renderWithQuery(<UsersPage />);

    await waitFor(() => {
      expect(screen.getByText("agent")).toBeInTheDocument();
    });
  });

  it("shows error message on fetch failure", async () => {
    mockedAxios.get.mockRejectedValue(new Error("Network error"));
    renderWithQuery(<UsersPage />);

    await waitFor(() => {
      expect(screen.getByText("Network error")).toBeInTheDocument();
    });
  });

  it("shows empty state when no users", async () => {
    mockedAxios.get.mockResolvedValue({ data: { users: [] } });
    renderWithQuery(<UsersPage />);

    await waitFor(() => {
      expect(screen.getByText("No users found")).toBeInTheDocument();
    });

    expect(screen.getByText("0 users")).toBeInTheDocument();
  });

  it("shows singular count for one user", async () => {
    mockedAxios.get.mockResolvedValue({ data: { users: [mockUsers[0]] } });
    renderWithQuery(<UsersPage />);

    await waitFor(() => {
      expect(screen.getByText("1 user")).toBeInTheDocument();
    });
  });

  it("renders table headers", async () => {
    mockedAxios.get.mockResolvedValue({ data: { users: mockUsers } });
    renderWithQuery(<UsersPage />);

    await waitFor(() => {
      expect(screen.getByText("Name")).toBeInTheDocument();
    });

    expect(screen.getByText("Email")).toBeInTheDocument();
    expect(screen.getByText("Role")).toBeInTheDocument();
    expect(screen.getByText("Joined")).toBeInTheDocument();
  });

  it("formats dates correctly", async () => {
    mockedAxios.get.mockResolvedValue({ data: { users: mockUsers } });
    renderWithQuery(<UsersPage />);

    const expectedDate = new Date(mockUsers[0].createdAt).toLocaleDateString();
    await waitFor(() => {
      expect(screen.getByText(expectedDate)).toBeInTheDocument();
    });
  });

  it("rejects a whitespace-only name when creating a user", async () => {
    mockedAxios.get.mockResolvedValue({ data: { users: mockUsers } });
    const user = userEvent.setup();
    renderWithQuery(<UsersPage />);

    await user.click(
      await screen.findByRole("button", { name: /add user/i }),
    );
    await user.type(screen.getByLabelText("Name"), "    ");
    await user.type(screen.getByLabelText("Email address"), "new@helpdesk.com");
    await user.type(screen.getByLabelText("Password"), "password1234");
    await user.click(screen.getByRole("button", { name: /create user/i }));

    expect(
      await screen.findByText("Name must be at least 3 characters"),
    ).toBeInTheDocument();
    expect(mockedAxios.post).not.toHaveBeenCalled();
  });

  it("rejects a whitespace-only password when creating a user", async () => {
    mockedAxios.get.mockResolvedValue({ data: { users: mockUsers } });
    const user = userEvent.setup();
    renderWithQuery(<UsersPage />);

    await user.click(
      await screen.findByRole("button", { name: /add user/i }),
    );
    await user.type(screen.getByLabelText("Name"), "New Agent");
    await user.type(screen.getByLabelText("Email address"), "new@helpdesk.com");
    await user.type(screen.getByLabelText("Password"), "        ");
    await user.click(screen.getByRole("button", { name: /create user/i }));

    expect(
      await screen.findByText("Password cannot be only spaces"),
    ).toBeInTheDocument();
    expect(mockedAxios.post).not.toHaveBeenCalled();
  });
});