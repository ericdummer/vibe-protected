/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";

vi.mock("next/navigation", () => ({
  usePathname: () => "/items",
}));

import MobileNavDrawer from "../../components/MobileNavDrawer";

afterEach(() => {
  cleanup();
});

function makeTrigger() {
  const trigger = document.createElement("button");
  trigger.textContent = "trigger";
  document.body.appendChild(trigger);
  trigger.focus();
  return trigger;
}

describe("MobileNavDrawer — closed state", () => {
  it("renders nothing when isOpen is false", () => {
    const triggerRef = { current: makeTrigger() };
    render(<MobileNavDrawer isOpen={false} onClose={vi.fn()} triggerRef={triggerRef} />);

    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("MobileNavDrawer — open state", () => {
  it("moves focus into the dialog on open", () => {
    const triggerRef = { current: makeTrigger() };
    render(<MobileNavDrawer isOpen={true} onClose={vi.fn()} triggerRef={triggerRef} />);

    expect(document.activeElement).toBe(screen.getByRole("dialog"));
  });

  it("renders the shared NavList inside the drawer", () => {
    const triggerRef = { current: makeTrigger() };
    render(<MobileNavDrawer isOpen={true} onClose={vi.fn()} triggerRef={triggerRef} />);

    expect(screen.getByRole("link", { name: "Dashboard" })).toBeTruthy();
  });

  it("calls onClose on Escape keydown", () => {
    const triggerRef = { current: makeTrigger() };
    const onClose = vi.fn();
    render(<MobileNavDrawer isOpen={true} onClose={onClose} triggerRef={triggerRef} />);

    fireEvent.keyDown(document, { key: "Escape" });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when the backdrop is clicked", () => {
    const triggerRef = { current: makeTrigger() };
    const onClose = vi.fn();
    const { container } = render(
      <MobileNavDrawer isOpen={true} onClose={onClose} triggerRef={triggerRef} />,
    );

    const backdrop = container.querySelector('[aria-hidden="true"]');
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop as Element);

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("MobileNavDrawer — focus trap", () => {
  it("wraps Tab from the last focusable element to the first", () => {
    const triggerRef = { current: makeTrigger() };
    render(<MobileNavDrawer isOpen={true} onClose={vi.fn()} triggerRef={triggerRef} />);

    const focusables = screen.getAllByRole("link");
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    last.focus();
    expect(document.activeElement).toBe(last);

    fireEvent.keyDown(document, { key: "Tab" });

    expect(document.activeElement).toBe(first);
  });

  it("wraps Shift+Tab from the first focusable element to the last", () => {
    const triggerRef = { current: makeTrigger() };
    render(<MobileNavDrawer isOpen={true} onClose={vi.fn()} triggerRef={triggerRef} />);

    const focusables = screen.getAllByRole("link");
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    first.focus();
    expect(document.activeElement).toBe(first);

    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });

    expect(document.activeElement).toBe(last);
  });
});

describe("MobileNavDrawer — focus restoration", () => {
  it("returns focus to the trigger element when the drawer unmounts", () => {
    const trigger = makeTrigger();
    const triggerRef = { current: trigger };
    const { unmount } = render(
      <MobileNavDrawer isOpen={true} onClose={vi.fn()} triggerRef={triggerRef} />,
    );

    unmount();

    expect(document.activeElement).toBe(trigger);
  });

  it("returns focus to the trigger element when isOpen flips to false", () => {
    const trigger = makeTrigger();
    const triggerRef = { current: trigger };
    const { rerender } = render(
      <MobileNavDrawer isOpen={true} onClose={vi.fn()} triggerRef={triggerRef} />,
    );

    rerender(<MobileNavDrawer isOpen={false} onClose={vi.fn()} triggerRef={triggerRef} />);

    expect(document.activeElement).toBe(trigger);
  });
});
