/**
 * email.ts — Serviço de envio de e-mail via Resend
 * Configurar: RESEND_API_KEY no .env.local e na Vercel
 */

const BARBER_NAME = "Barbearia Rodrigues"
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || "noreply@agendamento2027.vercel.app"

async function sendEmail(to: string, subject: string, html: string) {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    throw new Error("Serviço de e-mail não configurado")
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `${BARBER_NAME} <${FROM_EMAIL}>`,
      to,
      subject,
      html,
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Resend rejected the email (${res.status}): ${err}`)
  }
}

export async function sendVerificationEmail(email: string, name: string, verificationUrl: string) {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY nao configurada")
  }

  const safeName = name.replace(/[&<>\"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '\"': "&quot;",
      "'": "&#39;",
    }
    return entities[character]
  })
  const safeUrl = verificationUrl.replace(/&/g, "&amp;").replace(/\"/g, "&quot;")
  const html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
    <body style="margin:0;padding:32px;background:#050505;color:#fff;font-family:Arial,sans-serif;">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#111;border:1px solid #242424;border-radius:16px;">
        <tr><td style="padding:32px;">
          <h1 style="margin:0 0 16px;color:#FFD500;font-size:22px;">Confirme seu e-mail</h1>
          <p style="color:#ddd;line-height:1.6;">Ola, ${safeName || "cliente"}. Confirme seu endereco de e-mail para ativar sua conta e poder entrar com o Google.</p>
          <p style="margin:28px 0;text-align:center;">
            <a href="${safeUrl}" style="display:inline-block;padding:14px 24px;border-radius:10px;background:#FFD500;color:#050505;font-weight:bold;text-decoration:none;">Confirmar e-mail</a>
          </p>
          <p style="color:#999;font-size:12px;line-height:1.6;">O link e valido por uma hora. Se voce nao criou esta conta, ignore esta mensagem.</p>
        </td></tr>
      </table>
    </body>
    </html>
  `
  await sendEmail(email, `Confirme seu e-mail - ${BARBER_NAME}`, html)
}

export async function sendResetPasswordEmail(email: string, name: string, resetUrl: string) {
  const escapeHtml = (value: string) => value.replace(/[&<>\"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '\"': "&quot;", "'": "&#39;",
  })[character]!)
  const safeName = escapeHtml(name || "cliente")
  const safeUrl = resetUrl.replace(/&/g, "&amp;").replace(/\"/g, "&quot;")
  const html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
    <body style="margin:0;padding:0;background:#050505;font-family:'Segoe UI',Arial,sans-serif;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background:#050505;padding:40px 20px;">
        <tr><td align="center">
          <table width="100%" style="max-width:520px;background:#111111;border:1px solid #242424;border-radius:20px;overflow:hidden;">
            <!-- Header -->
            <tr>
              <td style="background:#111111;padding:32px 32px 24px;border-bottom:1px solid #242424;">
                <table cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="background:#FFD500;border-radius:12px;width:44px;height:44px;text-align:center;vertical-align:middle;">
                      <span style="font-size:22px;">✂️</span>
                    </td>
                    <td style="padding-left:12px;">
                      <span style="color:#FFFFFF;font-weight:800;font-size:16px;letter-spacing:-0.5px;text-transform:uppercase;">
                        Barbearia <span style="color:#FFD500;">Rodrigues</span>
                      </span><br>
                      <span style="color:#A5A5A5;font-size:11px;text-transform:uppercase;letter-spacing:2px;">Desde 2017</span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <!-- Body -->
            <tr>
              <td style="padding:32px;">
                <h1 style="color:#FFFFFF;font-size:22px;font-weight:800;margin:0 0 8px;">Redefinição de Senha</h1>
                  <p style="color:#A5A5A5;font-size:14px;margin:0 0 24px;">Olá, <strong style="color:#FFFFFF;">${safeName}</strong>!</p>
                <p style="color:#A5A5A5;font-size:14px;line-height:1.6;margin:0 0 24px;">
                  Recebemos uma solicitação para redefinir a senha da sua conta. Clique no botão abaixo para criar uma nova senha:
                </p>
                <table cellpadding="0" cellspacing="0" width="100%">
                  <tr>
                    <td align="center">
                      <a href="${safeUrl}" style="display:inline-block;background:#FFD500;color:#050505;font-weight:800;font-size:14px;text-decoration:none;padding:14px 32px;border-radius:12px;text-transform:uppercase;letter-spacing:1px;">
                        Redefinir Senha
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="color:#A5A5A5;font-size:12px;margin:24px 0 0;line-height:1.6;">
                  Este link é válido por <strong style="color:#FFD500;">1 hora</strong> e só pode ser utilizado uma vez.
                  Se você não solicitou a redefinição de senha, ignore este e-mail com segurança.
                </p>
                <div style="border-top:1px solid #242424;margin-top:24px;padding-top:16px;">
                  <p style="color:#555555;font-size:11px;margin:0;">
                    Se o botão não funcionar, copie e cole este link no navegador:<br>
                    <span style="color:#FFD500;">${safeUrl}</span>
                  </p>
                </div>
              </td>
            </tr>
            <!-- Footer -->
            <tr>
              <td style="background:#0B0B0B;padding:16px 32px;border-top:1px solid #242424;">
                <p style="color:#555555;font-size:11px;margin:0;text-align:center;">
                  © ${new Date().getFullYear()} Barbearia Rodrigues · Agendamentos online
                </p>
              </td>
            </tr>
          </table>
        </td></tr>
      </table>
    </body>
    </html>
  `
  await sendEmail(email, `Redefinir senha — ${BARBER_NAME}`, html)
}
