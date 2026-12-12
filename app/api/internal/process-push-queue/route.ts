import { NextResponse } from "next/server"
import { processPushQueue } from "@/lib/push-queue"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim()
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 })
  }

  try {
    const result = await processPushQueue({ limit: 10 })
    return NextResponse.json(result)
  } catch (error) {
    console.error("[web-push] Falha no worker agendado", error)
    return NextResponse.json({ error: "Falha ao processar a fila" }, { status: 500 })
  }
}
