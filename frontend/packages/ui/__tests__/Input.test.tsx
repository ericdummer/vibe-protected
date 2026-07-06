import { render, screen } from "@testing-library/react"
import { describe, it, expect } from "vitest"
import { Input } from "../components/Input"

describe("Input", () => {
  it("renders an input element", () => {
    render(<Input name="email" />)
    expect(screen.getByRole("textbox")).toBeInTheDocument()
  })

  it("applies CSS var classes", () => {
    render(<Input name="email" />)
    const input = screen.getByRole("textbox")
    expect(input.className).toContain("border-[var(--color-border)]")
    expect(input.className).toContain("bg-[var(--color-surface)]")
    expect(input.className).toContain("text-[var(--color-text-base)]")
    expect(input.className).toContain("focus:ring-[var(--color-primary)]")
  })

  it("forwards props to the underlying input", () => {
    render(<Input name="email" type="email" placeholder="you@example.com" required />)
    const input = screen.getByRole("textbox")
    expect(input).toHaveAttribute("type", "email")
    expect(input).toHaveAttribute("placeholder", "you@example.com")
    expect(input).toBeRequired()
  })

  it("merges className", () => {
    render(<Input name="q" className="extra-class" />)
    expect(screen.getByRole("textbox").className).toContain("extra-class")
  })
})
