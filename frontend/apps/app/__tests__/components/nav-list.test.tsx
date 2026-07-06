/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";

const mockUsePathname = vi.fn();
vi.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
}));

import NavList from "../../components/NavList";
import { NAV_ITEMS } from "../../components/nav-items";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("NavList — rendering", () => {
  it("renders all nav items", () => {
    mockUsePathname.mockReturnValue("/items");
    render(<NavList />);

    const items = screen.getAllByRole("listitem");
    expect(items.length).toBe(NAV_ITEMS.length);
    NAV_ITEMS.forEach((item, i) => {
      expect(items[i].textContent).toContain(item.label);
    });
  });
});

describe("NavList — active state", () => {
  it("marks Items active with aria-current=page for an exact path match", () => {
    mockUsePathname.mockReturnValue("/items");
    render(<NavList />);

    const itemsLink = screen.getByRole("link", { name: "Items" });
    expect(itemsLink.getAttribute("aria-current")).toBe("page");
  });

  it("marks Items active for a nested path (/items/abc-123)", () => {
    mockUsePathname.mockReturnValue("/items/abc-123");
    render(<NavList />);

    const itemsLink = screen.getByRole("link", { name: "Items" });
    expect(itemsLink.getAttribute("aria-current")).toBe("page");
  });

  it("does not mark any item active for an unrelated path", () => {
    mockUsePathname.mockReturnValue("/profile");
    render(<NavList />);

    const links = screen.getAllByRole("link");
    links.forEach((link) => expect(link.hasAttribute("aria-current")).toBe(false));
  });
});

describe("NavList — onItemClick", () => {
  it("fires onItemClick when an enabled item is clicked", () => {
    mockUsePathname.mockReturnValue("/items");
    const onItemClick = vi.fn();
    render(<NavList onItemClick={onItemClick} />);

    fireEvent.click(screen.getByRole("link", { name: "Items" }));

    expect(onItemClick).toHaveBeenCalledTimes(1);
  });
});
