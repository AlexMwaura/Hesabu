"use client";

import { useActionState } from "react";
import { signIn, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});
  return (
    <form className="form" action={action}>
      <label>
        <span>Owner key</span>
        <input name="key" type="password" autoComplete="off" required placeholder="own_…" />
        <span className="hint">Hesabu gave you this key when your shop was set up.</span>
      </label>
      {state.error ? <p className="error" role="alert">{state.error}</p> : null}
      <div>
        <button type="submit" disabled={pending}>{pending ? "Checking…" : "Sign in"}</button>
      </div>
    </form>
  );
}
