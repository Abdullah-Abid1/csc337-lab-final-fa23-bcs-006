import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BookingForm from "@/components/BookingForm";
import type { StudyRoom } from "@/lib/types";

const rooms: StudyRoom[] = [
  { id: "room-1", name: "Study Room 01", building: "Library", floor: 1, capacity: 4, amenities: ["Wi-Fi"], available: true },
];

describe("BookingForm", () => {
  it("shows a validation message and does not submit when the input is empty", async () => {
    const onSubmit = jest.fn();
    render(<BookingForm rooms={rooms} onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole("button", { name: /book room/i }));

    expect(screen.getByRole("alert")).toHaveTextContent(/please fill in all fields/i);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows the message returned by the API (409) next to the form", () => {
    const msg = "Time slot overlaps: Study Room 01 is already booked on 2027-01-15 from 10:00 to 12:00.";
    render(<BookingForm rooms={rooms} onSubmit={jest.fn()} apiError={msg} />);

    expect(screen.getByTestId("api-error")).toHaveTextContent(msg);
  });
});
