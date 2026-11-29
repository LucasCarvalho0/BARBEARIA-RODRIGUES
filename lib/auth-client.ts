import { createAuthClient } from "better-auth/react"
import { dashClient } from "@better-auth/infra/client"

const baseURL =
  typeof window !== "undefined"
    ? window.location.origin
    : (process.env.NEXT_PUBLIC_APP_URL ?? "https://agendamento2027.vercel.app").trim()

export const authClient = createAuthClient({
  baseURL,
  plugins: [dashClient()],
})

export const {
  signIn,
  signOut,
  signUp,
  useSession,
  requestPasswordReset,
  resetPassword,
  changePassword,
  updateUser,
} = authClient
