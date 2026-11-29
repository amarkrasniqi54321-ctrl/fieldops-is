// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PriorityBadge, StatusBadge } from "./status-badge";

describe("StatusBadge", () => {
  it("shows the Slovenian label for the ticket status", () => {
    render(<StatusBadge status="IN_PROGRESS" />);
    expect(screen.getByText("V obravnavi")).toBeInTheDocument();
  });

  it("shows the Slovenian label for high priority", () => {
    render(<PriorityBadge priority="HIGH" />);
    expect(screen.getByText("Visoka")).toBeInTheDocument();
  });
});
