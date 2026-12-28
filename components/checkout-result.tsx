"use client";

import { Dialog } from "@base-ui/react/dialog";
import type { CheckoutResult } from "@/lib/stripe-checkout";
import { formatPrice } from "@/lib/utils";

export function CheckoutResultNotice({ result }: { result?: CheckoutResult }) {
  if (!result) return null;
  if (result.status !== "success") {
    return (
      <p role={result.status === "error" ? "alert" : "status"} className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        {result.status === "cancelled"
          ? "Checkout was cancelled. No payment was completed. Select your seats to try again."
          : result.message}
      </p>
    );
  }

  return (
    <>
      <p role="status" className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
        Test payment confirmed by Stripe.
      </p>
      <Dialog.Root defaultOpen>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-50 bg-slate-950/60" />
          <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 text-slate-950 shadow-xl">
            <Dialog.Title className="text-xl font-bold">Test payment successful</Dialog.Title>
            <Dialog.Description className="mt-2 text-sm text-slate-600">
              Stripe confirmed this test payment. No real money was charged, and no real seats were reserved.
            </Dialog.Description>
            <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-xl bg-purple-50 p-4 text-sm">
              <dt className="font-semibold">Tickets</dt><dd>{result.ticketName} × {result.seatIds.length}</dd>
              <dt className="font-semibold">Seats</dt><dd>{result.seatIds.join(", ")}</dd>
              <dt className="font-semibold">Total</dt><dd>{formatPrice(result.amountCents)}</dd>
            </dl>
            <Dialog.Close className="mt-5 w-full cursor-pointer rounded-lg bg-purple-700 px-4 py-2 font-semibold text-white hover:bg-purple-800">
              Done
            </Dialog.Close>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
