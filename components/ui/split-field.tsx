import { motion } from "motion/react"
import * as React from "react"

type Copy = Record<
  | "title" | "description" | "email" | "password" | "forgot" | "submit" | "checking"
  | "missingEmail" | "missingPassword" | "wrongPassword" | "codeTitle" | "codeDescription"
  | "code" | "resend" | "resent" | "verify" | "verifying" | "incomplete" | "wrongCode"
  | "accepted" | "verified" | "opening" | "back", string>

export interface SplitFieldProps {
  onPassword: (login: { email: string; password: string }) => boolean | Promise<boolean>
  onCode: (code: string) => boolean | Promise<boolean>
  onDone?: () => void
  onForgot?: () => void
  onResend?: () => void
  logo?: React.ReactNode
  footer?: React.ReactNode
  glass?: boolean
  copy: Copy
}

const field = "h-14 w-full rounded-xl border border-foreground/40 bg-foreground/10 px-4 outline-none focus:border-ring"

export function SplitField({ onPassword, onCode, onDone, onForgot, onResend, logo, footer, glass, copy }: SplitFieldProps) {
  const [step, setStep] = React.useState<"login" | "code">("login")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [code, setCode] = React.useState("")
  const [busy, setBusy] = React.useState(false)
  const [message, setMessage] = React.useState("")
  const onLogin = step === "login"

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    if (onLogin && (!email.trim() || !password)) return setMessage(email.trim() ? copy.missingPassword : copy.missingEmail)
    if (!onLogin && code.length < 6) return setMessage(copy.incomplete)
    setBusy(true)
    setMessage("")
    let ok = false
    try {
      ok = await (onLogin ? onPassword({ email: email.trim(), password }) : onCode(code))
    } catch {
      ok = false
    }
    setBusy(false)
    if (!ok) return setMessage(onLogin ? copy.wrongPassword : copy.wrongCode)
    if (onLogin) setStep("code")
    else onDone?.()
  }

  return (
    <form noValidate onSubmit={submit} className={`w-full max-w-sm rounded-3xl border border-border p-7 text-card-foreground shadow-2xl ${glass ? "bg-card/60 backdrop-blur-2xl" : "bg-card"}`}>
      {logo && <div className="mb-5">{logo}</div>}
      <h1 className="text-2xl font-semibold">{onLogin ? copy.title : copy.codeTitle}</h1>
      <p className="mt-1 mb-5 text-muted-foreground">{onLogin ? copy.description : copy.codeDescription}</p>

      {onLogin ? (
        <div className="space-y-4">
          <label className="block space-y-2 text-sm font-medium">
            <span>{copy.email}</span>
            <input className={field} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="block space-y-2 text-sm font-medium">
            <span>{copy.password}</span>
            <input className={field} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {onForgot && <button type="button" onClick={onForgot} className="text-sm underline">{copy.forgot}</button>}
        </div>
      ) : (
        <div className="relative flex h-14 gap-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <motion.span
              key={i}
              aria-hidden="true"
              initial={{ x: (2.5 - i) * 8, borderRadius: 0 }}
              animate={{ x: 0, borderRadius: 10 }}
              transition={{ type: "spring", delay: i * 0.05 }}
              className={`grid flex-1 place-items-center border bg-foreground/10 text-2xl font-semibold ${i === Math.min(code.length, 5) ? "border-ring" : "border-foreground/40"}`}
            >
              {code[i]}
            </motion.span>
          ))}
          <input autoFocus aria-label={copy.code} inputMode="numeric" autoComplete="one-time-code" value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            className="absolute inset-0 w-full opacity-0" />
        </div>
      )}

      <p role="alert" className="min-h-8 pt-2 text-sm text-destructive">{message}</p>
      <button type="submit" disabled={busy} className="h-14 w-full rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-60">
        {busy ? (onLogin ? copy.checking : copy.verifying) : onLogin ? copy.submit : copy.verify}
      </button>
      <div className="mt-5 flex justify-center gap-4 text-sm">
        {onLogin ? footer : (
          <>
            <button type="button" onClick={onResend} className="underline">{copy.resend}</button>
            <button type="button" onClick={() => { setStep("login"); setCode(""); setMessage("") }} className="underline">{copy.back}</button>
          </>
        )}
      </div>
    </form>
  )
}
