import { render, screen } from "@testing-library/react"
import { describe, it, expect } from "vitest"
import { Button } from "../components/Button"

describe("Button", () => {
  it("renders children", () => {
    render(<Button>Save</Button>)
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument()
  })

  it("applies primary CSS var classes by default", () => {
    render(<Button>Save</Button>)
    const btn = screen.getByRole("button")
    expect(btn.className).toContain("bg-[var(--color-primary)]")
    expect(btn.className).toContain("text-[var(--color-primary-fg)]")
  })

  it("applies ghost variant classes", () => {
    render(<Button variant="ghost">Cancel</Button>)
    const btn = screen.getByRole("button")
    expect(btn.className).toContain("border-[var(--color-border)]")
    expect(btn.className).toContain("text-[var(--color-text-base)]")
  })

  it("shows pendingText and is disabled when pending", () => {
    render(<Button pending pendingText="Saving…">Save</Button>)
    const btn = screen.getByRole("button")
    expect(btn).toHaveTextContent("Saving…")
    expect(btn).toBeDisabled()
  })

  it("is disabled when disabled prop is set", () => {
    render(<Button disabled>Save</Button>)
    expect(screen.getByRole("button")).toBeDisabled()
  })

  it("forwards additional props", () => {
    render(<Button type="submit" data-testid="submit-btn">Go</Button>)
    const btn = screen.getByTestId("submit-btn")
    expect(btn).toHaveAttribute("type", "submit")
  })
})
