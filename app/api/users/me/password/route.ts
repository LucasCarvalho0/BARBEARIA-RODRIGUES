import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { getRequestUser, unauthorizedResponse } from "@/lib/api-auth"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const user = await getRequestUser(request)
  if (!user) return unauthorizedResponse()
  const credential = await prisma.account.findFirst({
    where: { userId: user.id, providerId: "credential", password: { not: null } },
    select: { id: true },
  })
  return NextResponse.json({ hasPassword: Boolean(credential) }, { headers: { "Cache-Control": "no-store" } })
}

export async function POST(request: Request) {
  const user = await getRequestUser(request)
  if (!user) return unauthorizedResponse()

  try {
    const body = await request.json()
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : ""
    const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : ""
    if (newPassword.length < 8 || newPassword.length > 128) {
      return NextResponse.json({ error: "A senha deve ter entre 8 e 128 caracteres." }, { status: 400 })
    }

    const credential = await prisma.account.findFirst({
      where: { userId: user.id, providerId: "credential", password: { not: null } },
      select: { id: true },
    })
    if (credential && !currentPassword) {
      return NextResponse.json({ error: "Informe sua senha atual." }, { status: 400 })
    }

    const result = credential
      ? await auth.api.changePassword({
          body: { currentPassword, newPassword, revokeOtherSessions: true },
          headers: request.headers,
        })
      : await auth.api.setPassword({
          body: { newPassword },
          headers: request.headers,
        })

    if ((result as { error?: unknown } | null)?.error) {
      return NextResponse.json({ error: "Não foi possível salvar a senha. Confira a senha atual." }, { status: 400 })
    }
    return NextResponse.json({ success: true, hasPassword: true })
  } catch (error) {
    console.error("password update failed", error)
    return NextResponse.json({ error: "Não foi possível alterar a senha. Confira os dados e tente novamente." }, { status: 400 })
  }
}
