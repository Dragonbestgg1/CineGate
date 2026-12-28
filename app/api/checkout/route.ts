import { validateBooking } from "@/lib/booking";
import {
  CheckoutUnavailable,
  createCheckout,
  getCheckoutOrigin,
} from "@/lib/stripe-checkout";

export const runtime = "nodejs";

function errorResponse(error: string, status: number) {
  return Response.json({ error }, { status });
}

export async function POST(request: Request) {
  if (
    !request.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith("application/json")
  ) {
    return errorResponse("Invalid booking request.", 415);
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 4096)
      return errorResponse("Booking request is too large.", 413);
    body = JSON.parse(raw);
  } catch {
    return errorResponse("Invalid booking request.", 400);
  }

  const booking = validateBooking(body);
  if ("error" in booking) return errorResponse(booking.error, 400);

  try {
    const origin = getCheckoutOrigin(request.url);
    const sender = request.headers.get("origin");
    if (sender && sender !== origin)
      return errorResponse("Invalid booking origin.", 403);
    return Response.json({ url: await createCheckout(booking, origin) });
  } catch (error) {
    if (error instanceof CheckoutUnavailable)
      return errorResponse(error.message, 503);
    return errorResponse(
      "Stripe Checkout is temporarily unavailable. Please try again.",
      502,
    );
  }
}
