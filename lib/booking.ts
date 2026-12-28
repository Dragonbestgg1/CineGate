import { movies, screenings, seats, ticketTypes } from "./mock-data";

export const MAX_BOOKING_SEATS = 8;

type BookingValidation =
  | { error: string }
  | {
      screeningId: string;
      movieTitle: string;
      ticket: (typeof ticketTypes)[number];
      seatIds: string[];
      totalCents: number;
    };

export function validateBooking(input: unknown): BookingValidation {
  if (!input || typeof input !== "object") return { error: "Missing booking details." };

  const { screeningId, ticketTypeId, seatIds } = input as Record<string, unknown>;
  const screening = screenings.find((item) => item.id === screeningId);
  const movie = screening && movies.find((item) => item.id === screening.movieId);
  if (!screening || !movie) return { error: "Choose an available screening." };

  const ticket = ticketTypes.find((item) => item.id === ticketTypeId);
  if (!ticket) return { error: "Choose a valid ticket type." };

  if (!Array.isArray(seatIds) || seatIds.length < 1 || seatIds.length > MAX_BOOKING_SEATS) {
    return { error: "Choose between 1 and 8 seats." };
  }

  const allowedSeats = new Set<string>(
    seats.filter((seat) => seat.status !== "reserved").map((seat) => seat.id),
  );
  if (seatIds.some((id) => typeof id !== "string" || !allowedSeats.has(id))) {
    return { error: "One or more selected seats are unavailable." };
  }
  if (new Set(seatIds).size !== seatIds.length) {
    return { error: "Select each seat only once." };
  }

  return {
    screeningId: screening.id,
    movieTitle: movie.title,
    ticket,
    seatIds,
    totalCents: ticket.priceCents * seatIds.length,
  };
}
