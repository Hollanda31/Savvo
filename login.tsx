import { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import { SplitField } from "./components/ui/split-field"

const AUTH_URL = "https://ep-sparkling-glitter-blagrj27.neonauth.c-17.us-east-1.aws.neon.tech/neondb/auth"
const SDK = "https://cdn.jsdelivr.net/npm/@neon/auth@0.8.2/+esm"

let client: Promise<any> | undefined
const auth = () =>
  (client ??= import(SDK).then((m) => m.createAuthClient(AUTH_URL)).catch((e) => {
    client = undefined
    throw e
  }))

// O index.html já retoma a sessão e abre a conta.
const openApp = () => location.assign("/?conta=1")
let pending = { email: "", password: "" }
let criando = false
const tipo = () => "email-verification"
const API_2FA = "https://br-holy-hall-bljvfj78-dados.compute.c-17.us-east-1.aws.neon.tech/2fa"

async function dois(corpo: object) {
  const a = await auth()
  let token = (await a.getSession()).data?.session?.token
  if (!token || token.split(".").length !== 3) token = (await a.token()).data?.token
  const r = await fetch(API_2FA, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(corpo) })
  const d = await r.json()
  if (!r.ok) throw new Error(d.erro)
  if (d.passe) try { localStorage.setItem("savvo2fa", d.passe) } catch {}
  return d
}

async function recuperar() {
  const codigo = window.prompt("Digite um código de recuperação")
  if (!codigo) return
  try { await dois({ acao: "entrar", codigo }); openApp() } catch (e) { avisar("Não consegui entrar", e) }
}

// Mostra em que etapa o login parou, para não culpar a senha por qualquer falha.
function avisar(etapa: string, e?: any) {
  console.error(etapa, e)
  const el = noSite?.shadowRoot?.getElementById("detalhe") ?? document.getElementById("detalhe")
  if (el) el.textContent = etapa ? `${etapa} (${e?.code || e?.status || e?.message || "sem detalhe"})` : ""
}

async function onPassword(login: { email: string; password: string }) {
  avisar("")
  let etapa = "Não consegui carregar o sistema de login"
  try {
    localStorage.removeItem("savvo2fa")
    const a = await auth()
    if (criando) {
      etapa = "Não consegui criar a conta"
      const { error } = await a.signUp.email({ ...login, name: login.email.split("@")[0] })
      if (error && !/ALREADY_EXISTS/i.test(error.code || "")) throw error
    } else {
      etapa = "O servidor recusou o e-mail ou a senha"
      const { error } = await a.signIn.email({ ...login, rememberMe: true })
      if (error && error.code !== "EMAIL_NOT_VERIFIED") throw error
      if (error) criando = true // e-mail ainda não confirmado: segue pelo código de e-mail
      else {
        etapa = "Não consegui conferir o autenticador"
        if ((await dois({ acao: "estado" })).ativo) { pending = login; return true }
        openApp()
        return new Promise<boolean>(() => {})
      }
    }
    etapa = "O código não foi enviado"
    const sent = await a.emailOtp.sendVerificationOtp({ email: login.email, type: tipo() })
    if (sent.error) throw sent.error
  } catch (e) {
    avisar(etapa, e)
    return false
  }
  pending = login
  return true
}

async function onCode(otp: string) {
  const a = await auth()
  if (!criando) {
    try { await dois({ acao: "entrar", codigo: otp }); avisar(""); return true } catch (e) { avisar("Não consegui confirmar", e); return false }
  }
  if ((await a.emailOtp.verifyEmail({ email: pending.email, otp })).error) return false
  const { data } = await a.getSession()
  return !!data?.user || !(await a.signIn.email(pending)).error
}

async function google() {
  avisar("")
  try {
    const a = await auth()
    try { localStorage.removeItem("savvo2fa"); sessionStorage.setItem("savvo_google", "1") } catch {}
    const { error } = await a.signIn.social({ provider: "google", callbackURL: location.origin + "/", errorCallbackURL: location.origin + "/?conta=1&erro_login=1" })
    if (error) throw error
  } catch (e) {
    avisar("Não consegui entrar com o Google", e)
  }
}

const noSite = document.getElementById("savvo-cartao")

// Recuperar senha, conta antiga etc. continuam no formulário original do site.
function outras() {
  const antigo = document.getElementById("antigo")
  if (!antigo) return location.assign("/?conta=1")
  antigo.hidden = false
  noSite!.style.display = "none"
}

function Tela() {
  useEffect(() => {
    const antigo = document.getElementById("antigo")
    if (antigo) antigo.hidden = true
  }, [])
  const [novo, setNovo] = useState(false)
  const [porEmail, setPorEmail] = useState(false)
  const trocar = () => { criando = !novo; setPorEmail(!novo); avisar(""); setNovo(!novo) }
  return (
  <main className={`relative flex w-full flex-col items-center justify-center gap-3 ${noSite ? "" : "min-h-dvh overflow-hidden p-4"}`}>
    {!noSite && <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,#47474766,transparent_60%)]" />}
    <SplitField
      key={String(novo)}
      glass
      onPassword={async (l) => { criando = novo; const certo = await onPassword(l); setPorEmail(criando); return certo }}
      onCode={onCode}
      onDone={openApp}
      onForgot={outras}
      onResend={() => porEmail ? void auth().then((a) => a.emailOtp.sendVerificationOtp({ email: pending.email, type: tipo() })) : void recuperar()}
      logo={noSite ? undefined : <img src="/icone.png" alt="Savvo" className="size-12 rounded-xl" />}
      footer={
        <span className="flex flex-col items-center gap-3">
          <button type="button" onClick={google} className="w-full rounded-xl border border-border px-6 py-2.5 font-medium">Continuar com Google</button>
          <button type="button" onClick={trocar} className="underline">{novo ? "Já tenho conta" : "Criar conta"}</button>
          <button type="button" onClick={outras} className="text-xs">Outras opções</button>
        </span>
      }
      copy={{
        title: novo ? "Crie sua conta" : "Acesse sua conta", description: novo ? "Cadastre seu e-mail e uma senha." : "Entre com seu e-mail.", email: "E-mail", password: "Senha",
        forgot: "Esqueceu a senha?", submit: novo ? "Criar conta" : "Entrar", checking: "Conferindo",
        missingEmail: "Digite seu e-mail.", missingPassword: "Digite sua senha.",
        wrongPassword: "Não consegui entrar.",
        codeTitle: porEmail ? "Confirme seu e-mail" : "Código do autenticador",
        codeDescription: porEmail ? "Digite o código enviado para seu e-mail." : "Abra o aplicativo e digite o código do Savvo.",
        code: "Código", resend: porEmail ? "Reenviar código" : "Perdi o celular", resent: porEmail ? "Código enviado" : "Perdi o celular", verify: "Confirmar",
        verifying: "Conferindo", incomplete: "Digite o código completo.",
        wrongCode: "Código incorreto. Tente de novo.", accepted: "Código aceito.",
        verified: "Confirmado", opening: "Entrando", back: "Voltar para a senha",
      }}
    />
    <p id="detalhe" role="alert" className="relative max-w-sm text-center text-sm text-destructive" />
  </main>
  )
}

if (noSite) {
  // Shadow DOM: o CSS do cartão não mexe no resto do site, e o do site não mexe no cartão.
  const sombra = noSite.attachShadow({ mode: "open" })
  // No index.html o CSS vem embutido, para não depender de outro arquivo.
  const css = document.createElement("style")
  css.textContent = document.getElementById("savvo-css")!.textContent
  const caixa = document.createElement("div")
  caixa.style.cssText = "width:100%;max-width:24rem;color:#f4f6f5;text-align:left;font-family:system-ui,sans-serif;line-height:1.5"
  sombra.append(css, caixa)
  // As regras @property só valem no documento, não dentro do Shadow DOM.
  const regras = Array.from(css.sheet!.cssRules).filter((r) => r.cssText.startsWith("@property"))
  document.head.appendChild(document.createElement("style")).textContent = regras.map((r) => r.cssText).join("")
  createRoot(caixa).render(<Tela />)
  // Avisos do site (ex.: falha no Google) iam para o formulário escondido.
  const msg = document.getElementById("msg")
  if (msg) new MutationObserver(() => {
    const el = sombra.getElementById("detalhe")
    if (el) el.textContent = msg.textContent
  }).observe(msg, { childList: true, characterData: true, subtree: true })
} else createRoot(document.getElementById("root")!).render(<Tela />)
