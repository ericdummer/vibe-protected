import { render, screen } from "@testing-library/react"
import { describe, it, expect } from "vitest"
import { Label } from "../components/Label"

describe("Label", () => {
  it("renders children", () => {
    render(<Label>Email</Label>)
    expect(screen.getByText("Email")).toBeInTheDocument()
  })

  it("applies CSS var text class", () => {
    render(<Label>Email</Label>)
    expect(screen.getByText("Email").className).toContain("text-[var(--color-text-base)]")
  })

  it("associates with an input via htmlFor", () => {
    render(
      <>
        <Label htmlFor="email">Email</Label>
        <input id="email" />
      </>
    )
    expect(screen.getByText("Email")).toHaveAttribute("for", "email")
  })

  it("merges className", () => {
    render(<Label className="extra-class">Name</Label>)
    expect(screen.getByText("Name").className).toContain("extra-class")
  })
})
