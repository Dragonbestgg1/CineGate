"use client";

import { useState, type FormEvent } from "react";

type FeedbackField = "name" | "email" | "message";
type FieldErrors = Partial<Record<FeedbackField, string>>;

const fields = [
  { name: "name", label: "Name" },
  { name: "email", label: "Email" },
  { name: "message", label: "Message" },
] as const;

const fieldClass = "w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-purple-700 focus:ring-2 focus:ring-purple-200 aria-invalid:border-red-600";

export default function FeedbackForm() {
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  function submitFeedback(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const value = (name: FeedbackField) => String(values.get(name) ?? "").trim();
    const nextErrors: FieldErrors = {};

    if (value("name").length < 2) nextErrors.name = "Enter a name with at least 2 characters.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value("email"))) nextErrors.email = "Enter a valid email address.";
    if (value("message").length < 10) nextErrors.message = "Enter a message with at least 10 characters.";

    setErrors(nextErrors);
    const firstInvalid = fields.find(({ name }) => nextErrors[name]);
    setSubmitted(!firstInvalid);
    if (firstInvalid) {
      const field = form.elements.namedItem(firstInvalid.name);
      if (field instanceof HTMLElement) field.focus();
      return;
    }
    form.reset();
  }

  return (
    <form
      noValidate
      className="space-y-5 rounded-2xl border border-purple-100 bg-white p-6 shadow-sm"
      onSubmit={submitFeedback}
    >
      {fields.map(({ name, label }) => {
        const id = "feedback-" + name;
        const error = errors[name];
        const control = {
          id,
          name,
          "aria-required": true,
          "aria-invalid": Boolean(error),
          "aria-describedby": error ? id + "-error" : undefined,
          className: fieldClass,
          onChange: () => {
            if (submitted) setSubmitted(false);
            if (error) setErrors((previous) => ({ ...previous, [name]: undefined }));
          },
        };

        return (
          <div key={name}>
            <label htmlFor={id} className="mb-2 block text-sm font-semibold text-slate-900">{label}</label>
            {name === "message"
              ? <textarea {...control} rows={5} />
              : <input {...control} type={name === "email" ? "email" : "text"} autoComplete={name} />}
            {error && <p id={id + "-error"} role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
          </div>
        );
      })}
      <button type="submit" className="cursor-pointer rounded-lg bg-purple-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-purple-800">
        Send feedback
      </button>
      {submitted && (
        <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          Thanks! This coursework demo validates the form locally and does not send your data.
        </p>
      )}
    </form>
  );
}
