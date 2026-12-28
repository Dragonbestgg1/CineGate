import { validateBooking } from "@/lib/booking";

type Booking = Exclude<ReturnType<typeof validateBooking>, { error: string }>;

type StripeSession = {
  id?: string;
  url?: string | null;
  mode?: string;
  livemode?: boolean;
  status?: string;
  payment_status?: string;
  currency?: string;
  amount_total?: number;
  metadata?: Record<string, string>;
};

export type CheckoutResult =
  | {
      status: "success";
      amountCents: number;
      seatIds: string[];
      ticketName: string;
    }
  | { status: "cancelled" }
  | { status: "error"; message: string };

export class CheckoutUnavailable extends Error {}

function getTestKey() {
  const secret = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secret || !/^(sk|rk)_test_/.test(secret)) {
    throw new CheckoutUnavailable(
      "Test checkout is not configured. Add a Stripe test secret key and restart the app.",
    );
  }
  return secret;
}

export function getCheckoutOrigin(requestUrl: string) {
  const configuredOrigin = process.env.CINEGATE_BASE_URL?.trim();
  let url: URL;
  try {
    url = new URL(configuredOrigin || requestUrl);
  } catch {
    throw new CheckoutUnavailable(
      "Checkout return address is not configured correctly.",
    );
  }
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (
    (!configuredOrigin && !local) ||
    (!local && url.protocol !== "https:") ||
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password
  ) {
    throw new CheckoutUnavailable(
      "Set CINEGATE_BASE_URL to the trusted return address for this app.",
    );
  }
  return url.origin;
}

// Only server routes/pages import this module. Hosted Checkout handles all card data.
async function stripeRequest(path: string, body?: URLSearchParams) {
  const response = await fetch(
    "https://api.stripe.com/v1/checkout/sessions" + path,
    {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: "Bearer " + getTestKey(),
        ...(body && { "Content-Type": "application/x-www-form-urlencoded" }),
      },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    },
  );
  if (!response.ok)
    throw new Error("Stripe request failed (" + response.status + ").");
  return (await response.json()) as StripeSession;
}

export async function createCheckout(booking: Booking, origin: string) {
  const bookingUrl =
    origin + "/booking/" + encodeURIComponent(booking.screeningId);
  const session = await stripeRequest(
    "",
    new URLSearchParams({
      mode: "payment",
      "payment_method_types[0]": "card",
      success_url: bookingUrl + "?session_id={CHECKOUT_SESSION_ID}",
      cancel_url: bookingUrl + "?checkout=cancelled",
      "line_items[0][price_data][currency]":
        booking.ticket.currency.toLowerCase(),
      "line_items[0][price_data][product_data][name]":
        booking.movieTitle + " – " + booking.ticket.name,
      "line_items[0][price_data][unit_amount]": String(
        booking.ticket.priceCents,
      ),
      "line_items[0][quantity]": String(booking.seatIds.length),
      "metadata[application]": "cinegate",
      "metadata[screeningId]": booking.screeningId,
      "metadata[ticketTypeId]": booking.ticket.id,
      "metadata[seatIds]": booking.seatIds.join(","),
    }),
  );

  if (
    session.livemode !== false ||
    !session.id?.startsWith("cs_test_") ||
    !session.url
  ) {
    throw new Error("Stripe did not return a test checkout session.");
  }
  const url = new URL(session.url);
  if (url.origin !== "https://checkout.stripe.com")
    throw new Error("Unexpected checkout address.");
  return url.href;
}

export async function confirmCheckout(
  screeningId: string,
  sessionId: string | string[] | undefined,
  checkout: string | string[] | undefined,
): Promise<CheckoutResult | undefined> {
  if (sessionId === undefined) {
    return checkout === "cancelled" ? { status: "cancelled" } : undefined;
  }
  if (
    typeof sessionId !== "string" ||
    !/^cs_test_[a-zA-Z0-9]{1,250}$/.test(sessionId)
  ) {
    return { status: "error", message: "This checkout link is not valid." };
  }

  try {
    const session = await stripeRequest("/" + encodeURIComponent(sessionId));
    const details = session.metadata;
    if (
      session.id !== sessionId ||
      session.livemode !== false ||
      session.mode !== "payment" ||
      details?.application !== "cinegate" ||
      details.screeningId !== screeningId
    ) {
      return {
        status: "error",
        message: "This checkout does not match the screening.",
      };
    }
    if (session.status !== "complete" || session.payment_status !== "paid") {
      return {
        status: "error",
        message: "Stripe has not confirmed a payment for this session.",
      };
    }
    const booking = validateBooking({
      screeningId,
      ticketTypeId: details.ticketTypeId,
      seatIds: details.seatIds?.split(","),
    });
    if (
      "error" in booking ||
      booking.totalCents !== session.amount_total ||
      booking.ticket.currency.toLowerCase() !== session.currency
    ) {
      return {
        status: "error",
        message: "The payment did not match the booking details.",
      };
    }
    return {
      status: "success",
      amountCents: booking.totalCents,
      ticketName: booking.ticket.name,
      seatIds: booking.seatIds,
    };
  } catch {
    return {
      status: "error",
      message:
        "We could not confirm this payment. Try refreshing this page before starting another checkout.",
    };
  }
}
