"use client";

import { useActionState, useState } from "react";
import { loginAction, type LoginState } from "@/app/[lang]/admin/actions";
import type { Locale } from "@/lib/config";
import { getDictionary } from "@/lib/i18n";

export function LoginForm({ locale }: { locale: Locale }) {
  const d = getDictionary(locale).admin;
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, { step: "email" });
  // "Use another email" pins the email step until the next action result arrives.
  const [pinnedAt, setPinnedAt] = useState<LoginState | null>(null);
  const step = pinnedAt === state ? "email" : state.step;

  return (
    <section className="card mx-auto max-w-md p-6">
      <h1 className="text-xl font-bold">{d.signInTitle}</h1>
      <p className="mt-1 text-sm text-muted">{step === "email" ? d.signInHint : state.message}</p>

      <form action={action} className="mt-5 space-y-4" key={step}>
        <input type="hidden" name="lang" value={locale} />
        {step === "email" ? (
          <>
            <input type="hidden" name="intent" value="send" />
            <label className="block">
              <span className="label">{d.email}</span>
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                defaultValue={state.email}
                className="field"
                dir="ltr"
              />
            </label>
            <button className="btn-primary w-full" disabled={pending}>
              {d.sendCode}
            </button>
          </>
        ) : (
          <>
            <input type="hidden" name="intent" value="verify" />
            <input type="hidden" name="email" value={state.email} />
            <label className="block">
              <span className="label">{d.code}</span>
              <input
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                pattern="[0-9 ]{6,12}"
                className="field text-center text-2xl tracking-[0.4em]"
                dir="ltr"
                autoFocus
              />
            </label>
            <button className="btn-primary w-full" disabled={pending}>
              {d.verify}
            </button>
            <button type="button" className="w-full text-sm text-muted hover:text-text" onClick={() => setPinnedAt(state)}>
              {d.useOtherEmail}
            </button>
          </>
        )}
        {state.error && pinnedAt !== state && <p className="text-sm text-rose-600">{state.error}</p>}
      </form>
    </section>
  );
}
