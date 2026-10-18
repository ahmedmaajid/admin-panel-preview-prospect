"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AdminLogin() {
  const router = useRouter();
  const [step, setStep] = useState("username");
  const [slideDirection, setSlideDirection] = useState("right");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const stepMotion = slideDirection === "right" ? "animate-[admin-step-right_260ms_cubic-bezier(.2,.8,.2,1)_both]" : "animate-[admin-step-left_260ms_cubic-bezier(.2,.8,.2,1)_both]";

  async function handleSubmit(event) {
    event.preventDefault();
    if (step === "username") {
      setSlideDirection("right");
      setStep("password");
      return;
    }

    setLoading(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessage(data.message || "Unable to sign in. Please try again.");
        return;
      }
      router.push("/admin");
    } catch {
      setMessage("Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main id="main" className="grid min-h-svh place-items-center bg-neutral-50/40 p-5 font-montreal text-[#1d1d1f]">
      <section className="w-full max-w-[400px] rounded-[14px] bg-white px-8 pt-7 pb-6 max-[400px]:p-6" aria-labelledby="login-heading">
        <div className="text-center">
          <h1 id="login-heading" className="m-0 text-[30px] leading-[1.15] font-medium tracking-[-0.045em]">Sign in</h1>
          <p className="mt-2 mb-6 text-sm leading-snug text-[#6e6e73]">{step === "username" ? "Enter your username to continue." : "Enter your password to sign in."}</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-left">
          {step === "username" ? (
            <div key="username" className={`flex flex-col gap-1.5 ${stepMotion}`}>
              <label htmlFor="admin-username" className="text-[13px] font-medium">Username</label>
              <div className="flex h-10 items-center rounded-md bg-[#f5f5f7] px-3 transition-colors hover:bg-[#ebebed] focus-within:bg-[#f5f5f7] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#0071e3]">
                <input id="admin-username" name="username" type="text" placeholder="Username" autoComplete="username" autoCapitalize="none" spellCheck={false} required value={username} onChange={(event) => { setUsername(event.target.value); setMessage(""); }} autoFocus className="h-full min-w-0 w-full border-0 bg-transparent text-sm outline-none placeholder:text-[#86868b]" />
              </div>
              <p className="m-0 text-[11px] leading-[1.35] text-[#86868b]">Enter the username assigned to you.</p>
            </div>
          ) : (
            <div key="password" className={`flex flex-col gap-1.5 ${stepMotion}`}>
              <div className="mb-1 flex min-h-7 items-center justify-between text-xs text-[#6e6e73]"><span>{username}</span><button type="button" onClick={() => { setSlideDirection("left"); setStep("username"); setMessage(""); }} className="text-[#0071e3] hover:text-[#005bb5]">Change</button></div>
              <label htmlFor="admin-password" className="text-[13px] font-medium">Password</label>
              <div className="flex h-10 items-center rounded-md bg-[#f5f5f7] px-3 transition-colors hover:bg-[#ebebed] focus-within:bg-[#f5f5f7] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#0071e3]">
                <input id="admin-password" name="password" type={showPassword ? "text" : "password"} placeholder="Password" autoComplete="current-password" required value={password} onChange={(event) => { setPassword(event.target.value); setMessage(""); }} autoFocus className="h-full min-w-0 w-full border-0 bg-transparent text-sm outline-none placeholder:text-[#86868b]" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-pressed={showPassword} aria-controls="admin-password" className="h-7 pl-2.5 text-[13px] text-[#0071e3] hover:text-[#005bb5]">{showPassword ? "Hide" : "Show"}</button>
              </div>
              <p className="m-0 text-[11px] leading-[1.35] text-[#86868b]">Your password is case-sensitive.</p>
            </div>
          )}
          <button type="submit" className="mt-1 h-10 rounded-[10px] bg-[#0071e3] text-sm font-medium text-white transition-[background,transform] hover:bg-[#0077ed] active:scale-[.98] disabled:cursor-wait disabled:opacity-65" disabled={loading}>{step === "username" ? "Next" : loading ? "Signing in…" : "Sign in"}</button>
          <p className="m-0 -mt-1.5 text-center text-xs leading-snug text-[#b3261e] empty:hidden" role="alert">{message}</p>
        </form>
        <Link href="/" className="mx-auto mt-6 block w-fit text-xs text-[#6e6e73] transition-colors hover:text-[#0071e3]">Back to storefront</Link>
      </section>
    </main>
  );
}
