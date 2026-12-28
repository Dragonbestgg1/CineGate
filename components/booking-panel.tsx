"use client";

import { useMemo, useState } from "react";
import { TheaterSeatSelect } from "react-seat-select";
import type { Seat, TicketType } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { CheckoutResultNotice } from "@/components/checkout-result";
import type { CheckoutResult } from "@/lib/stripe-checkout";

function CinemaScreen() {
  return (
    <div className="mx-auto mt-8 w-full max-w-sm text-center">
      <div className="h-5 rounded-[50%_50%_0_0] border-t-4 border-slate-900" />
      <p className="text-xs font-semibold tracking-widest text-slate-600">SCREEN</p>
    </div>
  );
}

export default function BookingPanel({
  seats,
  ticketTypes,
  screeningId,
  maximumSeats,
  result,
}: {
  seats: Seat[];
  ticketTypes: TicketType[];
  screeningId: string;
  maximumSeats: number;
  result?: CheckoutResult;
}) {
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [ticketTypeId, setTicketTypeId] = useState(ticketTypes[0].id);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const ticket =
    ticketTypes.find((item) => item.id === ticketTypeId) ?? ticketTypes[0];
  const total = ticket.priceCents * selectedSeats.length;
  const seatConfig = useMemo(
    () => [
      {
        title: "Standard seating",
        seats: seats.reduce<Record<string, Seat[]>>((rows, seat) => {
          (rows[seat.row] ??= []).push(seat);
          return rows;
        }, {}),
      },
    ],
    [seats],
  );
  const reservedSeats = seats
    .filter((seat) => seat.status === "reserved")
    .map((seat) => seat.id);

  function selectSeat(seat: { id: string }) {
    setSelectedSeats((current) =>
      current.includes(seat.id) ? current : [...current, seat.id],
    );
    setError("");
  }

  function unselectSeat(seat: { id: string }) {
    setSelectedSeats((current) => current.filter((id) => id !== seat.id));
    setError("");
  }

  async function beginCheckout() {
    if (pending) return;
    if (selectedSeats.length < 1 || selectedSeats.length > maximumSeats) {
      setError("Choose between 1 and " + maximumSeats + " seats before continuing.");
      return;
    }
    setError("");
    setPending(true);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ screeningId, ticketTypeId, seatIds: selectedSeats }),
      });
      const data = (await response.json().catch(() => null)) as { url?: string; error?: string } | null;
      if (!response.ok || !data?.url) {
        setError(data?.error ?? "Checkout could not start. Please try again.");
        setPending(false);
        return;
      }
      window.location.assign(data.url);
    } catch {
      setError("Could not reach checkout. Check your connection and try again.");
      setPending(false);
    }
  }

  return (
    <>
    <CheckoutResultNotice result={result} />
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section
        aria-label="Seat selection"
        className="min-w-0 rounded-2xl border border-purple-100 bg-white p-3 shadow-sm sm:p-6"
      >
        <div className="mx-auto max-w-2xl [--seat-size:32px] [--seat-gap:6px] sm:[--seat-size:44px] sm:[--seat-gap:12px] [&_.theaterSeatSelect]:w-full [&_.theaterSeatSelect-seat-grid]:mx-auto [&_.theaterSeatSelect-seat-grid]:w-fit [&_.theaterSeatSelect-seat-group]:!m-0 [&_.theaterSeatSelect-legend-row]:flex-wrap [&_.theaterSeatSelect-legend-row]:justify-center">
          <TheaterSeatSelect
            config={seatConfig}
            reservedSeats={reservedSeats}
            onSelect={selectSeat}
            onUnselect={unselectSeat}
            maxSelectedSeats={maximumSeats}
            autoSeatExpansion={false}
            showBlankSeatLabel
            showSelectedSeatLabel
            showReservedSeatLabel
            CustomScreenComponent={CinemaScreen}
            customStyles={[
              {
                rowGap: "12px",
                columnGap: "var(--seat-gap)",
                headerStyles: {
                  color: "#334155",
                  fontSize: "16px",
                  marginBottom: "20px",
                },
                seatStyles: {
                  width: "var(--seat-size)",
                  height: "40px",
                  borderRadius: "10px",
                  fontSize: "12px",
                  fontWeight: 700,
                },
                availableStyles: {
                  backgroundColor: "#ede9fe",
                  color: "#4c1d95",
                },
                selectedStyles: {
                  backgroundColor: "#7e22ce",
                  color: "#ffffff",
                },
                reservedStyles: {
                  backgroundColor: "#e2e8f0",
                  color: "#64748b",
                },
              },
            ]}
            legendConfig={{
              availableSeatText: "Available",
              selectedSeatText: "Selected",
              reservedSeatText: "Reserved",
              bookedSeatText: "",
              disabledSeatText: "",
            }}
          />
        </div>
        <p className="mt-2 text-center text-xs text-slate-500">
          Choose up to {maximumSeats} seats per booking.
        </p>
      </section>

      <aside className="h-fit rounded-2xl bg-slate-950 p-6 text-white">
        <h2 className="text-xl font-bold">Your booking</h2>
        <label
          htmlFor="ticket-type"
          className="mt-5 block text-sm text-slate-300"
        >
          Ticket type
        </label>
        <select
          id="ticket-type"
          value={ticketTypeId}
          disabled={pending}
          onChange={(event) => {
            setTicketTypeId(event.target.value);
            setError("");
          }}
          className="mt-2 w-full cursor-pointer rounded-lg bg-white p-2 text-slate-900"
        >
          {ticketTypes.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} - {formatPrice(item.priceCents)}
            </option>
          ))}
        </select>
        <p className="mt-5 text-sm text-slate-300">
          Seats:{" "}
          {selectedSeats.length ? selectedSeats.join(", ") : "Choose seats"}
        </p>
        <p className="mt-2 text-2xl font-bold">{formatPrice(total)}</p>
        <button
          type="button"
          disabled={pending}
          aria-busy={pending}
          aria-describedby={error ? "checkout-error" : undefined}
          onClick={beginCheckout}
          className="mt-5 w-full cursor-pointer rounded-lg bg-purple-500 px-4 py-3 font-semibold hover:bg-purple-400 disabled:cursor-not-allowed disabled:bg-slate-700"
        >
          {pending ? "Opening secure checkout…" : "Continue to payment"}
        </button>
        {error && (
          <p id="checkout-error" role="alert" className="mt-4 rounded-lg bg-red-950 p-3 text-sm text-red-200">{error}</p>
        )}
        <p className="mt-3 text-xs text-slate-400">Stripe test mode. No real money is charged.</p>
      </aside>
    </div>
    </>
  );
}
