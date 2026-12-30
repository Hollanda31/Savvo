"use client"

import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import * as React from "react"
import { SplitField } from "@/components/ui/split-field"

const settings = {
  length: 6,
  glass: true,
}

/** The total on the page is added up from these three. `ink` is the text color that reads well on the card. */
const cards = [
  { name: "Everyday", last4: "4821", balance: 3240.55, from: "oklch(0.4 0.2 266)", to: "oklch(0.55 0.19 248)", ink: "oklch(1 0 0)" },
  { name: "Travel", last4: "0917", balance: 1890, from: "oklch(0.79 0.17 68)", to: "oklch(0.87 0.16 96)", ink: "oklch(0.24 0.05 70)" },
  { name: "Savings", last4: "3306", balance: 7350, from: "oklch(0.4 0.17 355)", to: "oklch(0.55 0.2 18)", ink: "oklch(1 0 0)" },
]
const total = cards.reduce((sum, c) => sum + c.balance, 0)

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
/** Newest first. Day 6 is today. The bars are added up from this list. */
const spending: { name: string; kind: string; day: number; amount: number; icon: keyof typeof icons }[] = [
  { name: "Corner Coffee", kind: "Food", day: 6, amount: 6.5, icon: "cup" },
  { name: "Metro pass", kind: "Transport", day: 6, amount: 24, icon: "train" },
  { name: "Green Basket", kind: "Groceries", day: 5, amount: 82.4, icon: "bag" },
  { name: "Cinema night", kind: "Fun", day: 5, amount: 31, icon: "film" },
  { name: "Flight to Lisbon", kind: "Travel", day: 4, amount: 148, icon: "plane" },
  { name: "Noodle House", kind: "Food", day: 3, amount: 18.75, icon: "cup" },
  { name: "Phone plan", kind: "Bills", day: 2, amount: 15, icon: "phone" },
  { name: "Green Basket", kind: "Groceries", day: 1, amount: 54.2, icon: "bag" },
  { name: "Book corner", kind: "Fun", day: 1, amount: 22.9, icon: "book" },
  { name: "Gym", kind: "Health", day: 0, amount: 39, icon: "heart" },
]
const byDay = DAYS.map((_, day) => spending.filter((p) => p.day === day).reduce((sum, p) => sum + p.amount, 0))
const week = byDay.reduce((sum, v) => sum + v, 0)

const icons = {
  cup: "M6 8h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM17 9h1.5a2.5 2.5 0 0 1 0 5H17M8 4v1.5M12 4v1.5",
  train: "M7 4h10v12H7zM7 11h10M9 20l1-4M15 20l-1-4",
  bag: "M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0",
  film: "M5 5h14v14H5zM9 5v14M15 5v14M5 10h4M15 10h4M5 14.5h4M15 14.5h4",
  plane: "M3 13l18-8-6 16-3.5-6.5zM11.5 14.5L21 5",
  phone: "M8 3h8v18H8zM11 18h2",
  book: "M5 5h6v14H5zM13 5h6v14h-6z",
  heart: "M12 19s-7-4.4-7-9.3A3.7 3.7 0 0 1 12 7.6a3.7 3.7 0 0 1 7 2.1c0 4.9-7 9.3-7 9.3z",
}
const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" })
const when = (day: number) => (day === 6 ? "Today" : day === 5 ? "Yesterday" : DAYS[day])
const paint = (c: (typeof cards)[number]) => `linear-gradient(135deg, ${c.from}, ${c.to})`
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const panel = "rounded-3xl border border-border bg-card text-card-foreground"

/** True until the person is in. The amounts stay unreadable until then, and the page waits a little lower. */
const Locked = React.createContext(false)

function Amount({ children }: { children: React.ReactNode }) {
  const locked = React.useContext(Locked)
  return <span className={`inline-block transition-[filter,opacity] duration-700 ease-out ${locked ? "opacity-60 blur-[9px]" : ""}`}>{children}</span>
}

/** A part of the page that settles into place after sign in, one after the other. */
function Rise({ order, className, children }: { order: number; className?: string; children: React.ReactNode }) {
  const locked = React.useContext(Locked)
  const reduced = useReducedMotion()
  return (
    <motion.section
      className={className}
      initial={false}
      animate={{ y: locked ? 14 : 0 }}
      transition={reduced ? { duration: 0 } : { duration: 0.6, delay: locked ? 0 : 0.06 + order * 0.06, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.section>
  )
}

function Mark({ className = "size-8" }: { className?: string }) {
  const id = React.useId()
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: cards[0].from }} />
          <stop offset="1" style={{ stopColor: cards[0].to }} />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${id})`} />
      <path d="M9 11l7 11 7-11" fill="none" stroke="white" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

/** `short` shows the newest five next to the chart. On one column the whole week is shown. */
function Payments({ short }: { short?: boolean }) {
  return (
    <ul className={`divide-y divide-border ${short ? "lg:[&>li:nth-child(n+6)]:hidden" : ""}`}>
      {spending.map((p, i) => (
        <li key={i} className="flex items-center gap-3.5 px-5 py-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full" style={{ background: paint(cards[i % cards.length]), color: cards[i % cards.length].ink }}>
            <Icon d={icons[p.icon]} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{p.name}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {p.kind} · {when(p.day)}
            </p>
          </div>
          <p className="shrink-0 font-medium tabular-nums">
            <Amount>−{money(p.amount)}</Amount>
          </p>
        </li>
      ))}
    </ul>
  )
}

function App({ onSignOut }: { onSignOut: () => void }) {
  const [tab, setTab] = React.useState("Home")
  const [picked, setPicked] = React.useState(0)
  const high = Math.max(...byDay)
  // Nobody is signed in yet, so the bar shows no pages and no way out.
  const away = React.useContext(Locked) ? "opacity-0" : ""
  return (
    <div className="min-h-full bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-1 px-5">
          <Mark />
          <span className="mr-4 ml-2.5 text-lg font-semibold tracking-tight max-[420px]:hidden">Vela</span>
          {["Home", "Activity"].map((item) => (
            <button
              key={item}
              type="button"
              aria-current={item === tab ? "page" : undefined}
              onClick={() => setTab(item)}
              className={`h-9 rounded-full px-4 text-sm transition-[color,background-color,opacity] duration-300 max-[360px]:px-3 ${focus} ${away} ${item === tab ? "bg-secondary font-medium text-secondary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {item}
            </button>
          ))}
          <button
            type="button"
            onClick={onSignOut}
            className={`ml-auto h-9 rounded-full border border-input px-4 text-sm font-medium whitespace-nowrap transition-[color,background-color,opacity] duration-300 max-[360px]:px-3 hover:bg-accent hover:text-accent-foreground active:bg-accent/70 ${focus} ${away}`}
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-6">
        {tab === "Activity" ? (
          <section className={panel}>
            <div className="flex items-baseline justify-between px-5 pt-5 pb-2">
              <h1 className="text-lg font-semibold">This week</h1>
              <p className="text-sm text-muted-foreground tabular-nums">
                <Amount>{money(week)}</Amount> spent
              </p>
            </div>
            <Payments />
          </section>
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
            <Rise order={0}>
              <h1 className="text-sm text-muted-foreground">Total balance</h1>
              <p className="mt-1 text-[44px] leading-none font-semibold tracking-[-0.03em] tabular-nums max-sm:text-4xl">
                <Amount>{money(total)}</Amount>
              </p>
              <div className="-mx-5 mt-5 flex snap-x gap-4 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
                {cards.map((c, i) => (
                  <button
                    key={c.name}
                    type="button"
                    aria-pressed={i === picked}
                    onClick={() => setPicked(i)}
                    className={`relative flex h-40 w-64 shrink-0 snap-center flex-col overflow-hidden rounded-3xl p-5 text-left shadow-[inset_0_1px_0_0_rgb(255_255_255/0.35),0_18px_40px_-18px_rgb(0_0_0/0.8)] transition-[filter] duration-300 hover:brightness-110 sm:w-auto sm:flex-1 ${focus}`}
                    style={{ background: paint(c), color: c.ink }}
                  >
                    <span className="absolute -top-16 -right-10 size-44 rounded-full bg-white/12" aria-hidden="true" />
                    <span className="absolute -right-4 -bottom-24 size-52 rounded-full bg-black/10" aria-hidden="true" />
                    <span className="relative flex items-center justify-between text-sm font-medium">
                      {c.name}
                      {i === picked && (
                        <span className="rounded-full px-2 py-0.5 text-xs font-semibold" style={{ backgroundColor: c.ink, color: c.from }}>
                          In use
                        </span>
                      )}
                    </span>
                    <span className="relative mt-auto block text-2xl font-semibold tracking-tight tabular-nums">
                      <Amount>{money(c.balance)}</Amount>
                    </span>
                    <span className="relative mt-1 block text-sm font-medium tracking-widest tabular-nums">•••• {c.last4}</span>
                  </button>
                ))}
              </div>
            </Rise>

            <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
              <Rise order={1} className={`${panel} p-5`}>
                <h2 className="text-sm text-muted-foreground">Spent this week</h2>
                <p className="mt-1 text-3xl leading-none font-semibold tracking-[-0.02em] tabular-nums">
                  <Amount>{money(week)}</Amount>
                </p>
                <div className="mt-6 flex h-40 items-end gap-2.5" role="img" aria-label="Spending by day">
                  {byDay.map((v, day) => (
                    <div key={day} className="flex h-full flex-1 flex-col justify-end gap-2 text-center text-xs text-muted-foreground">
                      <div className="rounded-xl" style={{ height: `${Math.max(6, (v / high) * 100)}%`, background: paint(cards[day % cards.length]) }} />
                      {DAYS[day]}
                    </div>
                  ))}
                </div>
              </Rise>

              <Rise order={2} className={panel}>
                <div className="flex items-center justify-between px-5 pt-5 pb-2">
                  <h2 className="text-lg font-semibold">Recent activity</h2>
                  <button type="button" onClick={() => setTab("Activity")} className={`-mr-2 h-8 rounded-full px-3 text-sm text-muted-foreground transition-colors hover:text-foreground ${focus}`}>
                    See all
                  </button>
                </div>
                <Payments short />
              </Rise>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

export default function Demo(props: Partial<typeof settings>) {
  const s = { ...settings, ...props }
  const [signedIn, setSignedIn] = React.useState(false)
  const [round, setRound] = React.useState(0)
  const [shown, setShown] = React.useState(true)
  const [notice, setNotice] = React.useState("")
  const noticeTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const reduced = useReducedMotion()
  /** A short line at the top, for the links that lead nowhere in a demo. */
  const say = (text: string) => {
    setNotice(text)
    clearTimeout(noticeTimer.current)
    noticeTimer.current = setTimeout(() => setNotice(""), 2600)
  }
  React.useEffect(() => () => clearTimeout(noticeTimer.current), [])

  // The saved password is filled in the way a password manager does it, so one press shows the trick.
  // Typing another one works as usual.
  const card = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const input = card.current?.querySelector<HTMLInputElement>("input[type=password]")
    if (!input) return
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, "vela26")
    input.dispatchEvent(new Event("input", { bubbles: true }))
  }, [round, s.length])

  // A phone with "desktop site" on is about 980 px wide and very tall. Everything is drawn 1.5 times larger there.
  return (
    <div className="relative h-dvh min-h-[680px] w-full overflow-hidden bg-background [@media(orientation:portrait)_and_(min-width:900px)]:h-[calc(100dvh/1.5)] [@media(orientation:portrait)_and_(min-width:900px)]:[zoom:1.5]">
      {/* The app waits behind the glass, dimmed and out of focus, until the person is in. */}
      <motion.div
        inert={!signedIn}
        className={`h-full ${signedIn ? "overflow-y-auto" : "overflow-hidden"}`}
        initial={false}
        animate={{ filter: signedIn ? "brightness(1) saturate(1) blur(0px)" : "brightness(0.78) saturate(1.2) blur(10px)" }}
        transition={{ duration: reduced ? 0 : 0.6, delay: reduced || !signedIn ? 0 : 0.1, ease: [0.22, 1, 0.36, 1] }}
      >
        <Locked.Provider value={!signedIn}>
          <App
            onSignOut={() => {
              // A new card for the next visit. It starts hidden and fades in, like the first one left.
              setShown(false)
              setRound((r) => r + 1)
              setSignedIn(false)
              requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)))
            }}
          />
        </Locked.Provider>
      </motion.div>

      <div role="status" className="pointer-events-none absolute inset-x-0 top-4 z-10 flex justify-center px-4">
        <AnimatePresence>
          {notice && (
            <motion.p
              key={notice}
              className="rounded-full border border-border bg-popover px-4 py-2 text-sm text-popover-foreground shadow-[0_12px_32px_-12px_rgb(0_0_0/0.6)]"
              initial={{ opacity: 0, y: reduced ? 0 : -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduced ? 0 : -6 }}
              transition={{ duration: reduced ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {notice}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <div ref={card} inert={signedIn} className={`absolute inset-0 flex items-center justify-center px-4 pb-16 ${signedIn ? "pointer-events-none" : ""}`}>
        <SplitField
          key={`${round}-${s.length}`}
          // The card fades by itself. Fading a parent would cut the glass off from the page behind it.
          className={signedIn || !shown ? "scale-[0.98] opacity-0 blur-[6px]" : ""}
          length={s.length}
          glass={s.glass}
          defaultEmail="sara@hey.com"
          logo={<Mark className="size-10" />}
          copy={{
            title: "Log in to Vela",
            description: "All your cards in one wallet.",
            codeDescription: `Enter the ${s.length}-digit code sent to •• 4417.`,
          }}
          footer={
            <span>
              New here?{" "}
              <a
                href="#create-account"
                onClick={(e) => {
                  e.preventDefault()
                  say("Sign up is closed in this demo.")
                }}
                className={`relative rounded-sm font-medium text-foreground underline-offset-4 before:absolute before:-inset-x-2 before:-inset-y-3.5 before:content-[''] hover:underline ${focus}`}
              >
                Create an account
              </a>
            </span>
          }
          // Any password opens this demo, except "wrong". Any code works, except all zeros.
          onPassword={async ({ password }) => {
            await wait(120)
            return password !== "wrong"
          }}
          onCode={async (code) => {
            await wait(300)
            return !/^0+$/.test(code)
          }}
          onForgot={() => say("Reset link sent. Check your email.")}
          onDone={() => setSignedIn(true)}
        />
      </div>
    </div>
  )
}

