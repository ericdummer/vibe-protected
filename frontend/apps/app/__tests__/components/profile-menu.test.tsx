/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";

vi.mock("@/app/actions", () => ({
  handleSignOut: vi.fn(),
}));

import ProfileMenu from "../../components/ProfileMenu";

afterEach(() => {
  cleanup();
});

describe("ProfileMenu — default state", () => {
  it("is closed by default", () => {
    render(<ProfileMenu />);
    expect(screen.queryByRole("menu")).toBeNull();
  });
});

describe("ProfileMenu — open/close", () => {
  it("opens the menu on toggle click", () => {
    render(<ProfileMenu />);
    fireEvent.click(screen.getByRole("button", { name: "Profile menu" }));

    expect(screen.getByRole("menu")).toBeTruthy();
  });

  it("shows exactly a Profile link to /profile and a Sign out submit button inside a form", () => {
    render(<ProfileMenu />);
    fireEvent.click(screen.getByRole("button", { name: "Profile menu" }));

    const items = screen.getAllByRole("menuitem");
    expect(items.length).toBe(2);

    const profileLink = screen.getByRole("menuitem", { name: "Profile" });
    expect(profileLink.tagName).toBe("A");
    expect(profileLink.getAttribute("href")).toBe("/profile");

    const signOutButton = screen.getByRole("menuitem", { name: "Sign out" });
    expect(signOutButton.tagName).toBe("BUTTON");
    expect(signOutButton.getAttribute("type")).toBe("submit");
    expect(signOutButton.closest("form")).not.toBeNull();
  });

  it("closes the menu on Escape and returns focus to the toggle button", () => {
    render(<ProfileMenu />);
    const toggle = screen.getByRole("button", { name: "Profile menu" });
    fireEvent.click(toggle);
    expect(screen.getByRole("menu")).toBeTruthy();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(toggle);
  });

  it("closes the menu on an outside click", () => {
    render(
      <div>
        <ProfileMenu />
        <button type="button">outside</button>
      </div>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Profile menu" }));
    expect(screen.getByRole("menu")).toBeTruthy();

    fireEvent.mouseDown(screen.getByRole("button", { name: "outside" }));

    expect(screen.queryByRole("menu")).toBeNull();
  });
});
