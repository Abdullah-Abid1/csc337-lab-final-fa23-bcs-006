import { render, screen } from "@testing-library/react";
import ResourceCard from "@/components/ResourceCard";
import type { StudyRoom } from "@/lib/types";

const base: StudyRoom = {
  id: "room-1",
  name: "Study Room 01",
  building: "Library",
  floor: 1,
  capacity: 4,
  amenities: ["Whiteboard", "Wi-Fi"],
  available: true,
};

describe("ResourceCard", () => {
  it("shows 'Available' for an available study room", () => {
    render(<ResourceCard room={base} />);
    expect(screen.getByRole("heading", { name: "Study Room 01" })).toBeInTheDocument();
    expect(screen.getByTestId("availability")).toHaveTextContent("Available");
    expect(screen.getByRole("link", { name: /view details/i })).toHaveAttribute("href", "/resources/room-1");
  });

  it("shows 'Unavailable' for a room closed for maintenance", () => {
    render(<ResourceCard room={{ ...base, id: "room-5", available: false }} />);
    expect(screen.getByTestId("availability")).toHaveTextContent("Unavailable");
  });
});
