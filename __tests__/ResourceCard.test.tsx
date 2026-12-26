import { render, screen } from "@testing-library/react";
import ResourceCard from "@/components/ResourceCard";
import type { StudyRoom } from "@/lib/types";

const base: StudyRoom = {
  id: "r_101",
  name: "Study Room 101",
  building: "Library",
  floor: 1,
  capacity: 6,
  features: ["whiteboard", "screen"],
  isActive: true,
};

describe("ResourceCard", () => {
  it("shows 'Available' for an available study room", () => {
    render(<ResourceCard room={base} />);
    expect(screen.getByRole("heading", { name: "Study Room 101" })).toBeInTheDocument();
    expect(screen.getByTestId("availability")).toHaveTextContent("Available");
    expect(screen.getByRole("link", { name: /view details/i })).toHaveAttribute("href", "/resources/r_101");
  });

  it("shows 'Unavailable' for a room closed for maintenance", () => {
    render(<ResourceCard room={{ ...base, id: "r_104", isActive: false }} />);
    expect(screen.getByTestId("availability")).toHaveTextContent("Unavailable");
  });
});
