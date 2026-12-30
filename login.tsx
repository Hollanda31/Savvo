import { useState } from "react"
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
const tipo = () => (criando ? "email-verification" : "sign-in")

// Mostra em que etapa o login parou, para não culpar a senha por qualquer falha.
function avisar(etapa: string, e?: any) {
  console.error(etapa, e)
  const el = document.getElementById("detalhe")
  if (el) el.textContent = etapa ? `${etapa} (${e?.code || e?.status || e?.message || "sem detalhe"})` : ""
}

async function onPassword(login: { email: string; password: string }) {
  avisar("")
  let etapa = "Não consegui carregar o sistema de login"
  try {
    const a = await auth()
    if (criando) {
      etapa = "Não consegui criar a conta"
      const { error } = await a.signUp.email({ ...login, name: login.email.split("@")[0] })
      if (error && !/ALREADY_EXISTS/i.test(error.code || "")) throw error
    } else {
      etapa = "O servidor recusou o e-mail ou a senha"
      const { error } = await a.signIn.email({ ...login, rememberMe: true })
      if (error && error.code !== "EMAIL_NOT_VERIFIED") throw error
      // Encerra a sessão da senha: nesta tela, só o código abre a conta.
      etapa = "Não consegui preparar a etapa do código"
      if (!error) {
        const saida = await a.signOut()
        if (saida.error) throw saida.error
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
  if (!criando) return !(await a.signIn.emailOtp({ email: pending.email, otp })).error
  if ((await a.emailOtp.verifyEmail({ email: pending.email, otp })).error) return false
  const { data } = await a.getSession()
  return !!data?.user || !(await a.signIn.email(pending)).error
}

async function google() {
  avisar("")
  try {
    const a = await auth()
    try { sessionStorage.setItem("savvo_google", "1") } catch {}
    const { error } = await a.signIn.social({ provider: "google", callbackURL: location.origin + "/", errorCallbackURL: location.origin + "/?conta=1&erro_login=1" })
    if (error) throw error
  } catch (e) {
    avisar("Não consegui entrar com o Google", e)
  }
}

function Tela() {
  const [novo, setNovo] = useState(false)
  const trocar = () => { criando = !novo; avisar(""); setNovo(!novo) }
  return (
  <main className="relative flex flex-col gap-3 min-h-dvh items-center justify-center overflow-hidden p-4">
    <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-center gap-6 opacity-70 blur-2xl">
      <div className="flex justify-center gap-6">
        {["#5A3B8C", "#8b5cf6", "#3b1d6e"].map((c) => <div key={c} className="h-44 w-72 shrink-0 rounded-3xl" style={{ background: c }} />)}
      </div>
      <div className="mx-auto h-40 w-full max-w-4xl rounded-3xl bg-foreground/5" />
      <div className="flex justify-center gap-40">
        {["#8b5cf6", "#C9C2E3"].map((c) => <div key={c} className="h-32 w-20 rounded-2xl" style={{ background: c }} />)}
      </div>
    </div>
    <SplitField
      key={String(novo)}
      glass
      onPassword={onPassword}
      onCode={onCode}
      onDone={openApp}
      onForgot={openApp}
      onResend={() => void auth().then((a) => a.emailOtp.sendVerificationOtp({ email: pending.email, type: tipo() }))}
      logo={<img src="/icone.png" alt="Savvo" className="size-12 rounded-xl" />}
      footer={
        <span className="flex flex-col items-center gap-3">
          <button type="button" onClick={google} className="w-full rounded-xl border border-border px-6 py-2.5 font-medium">Continuar com Google</button>
          <button type="button" onClick={trocar} className="underline">{novo ? "Já tenho conta" : "Criar conta"}</button>
          <a href="/?conta=1" className="text-xs">Outras opções</a>
        </span>
      }
      copy={{
        title: novo ? "Crie sua conta" : "Acesse sua conta", description: novo ? "Cadastre seu e-mail e uma senha." : "Entre com seu e-mail.", email: "E-mail", password: "Senha",
        forgot: "Esqueceu a senha?", submit: novo ? "Criar conta" : "Entrar", checking: "Conferindo",
        missingEmail: "Digite seu e-mail.", missingPassword: "Digite sua senha.",
        wrongPassword: "Não consegui entrar.",
        codeTitle: "Confirme seu e-mail", codeDescription: "Digite o código enviado para seu e-mail.",
        code: "Código", resend: "Reenviar código", resent: "Código enviado", verify: "Confirmar",
        verifying: "Conferindo", incomplete: "Digite o código completo.",
        wrongCode: "Código incorreto. Tente de novo.", accepted: "Código aceito.",
        verified: "Confirmado", opening: "Entrando", back: "Voltar para a senha",
      }}
    />
    <p id="detalhe" role="alert" className="relative max-w-sm text-center text-sm text-destructive" />
  </main>
  )
}

createRoot(document.getElementById("root")!).render(<Tela />)
