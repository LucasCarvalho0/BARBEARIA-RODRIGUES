import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Barbearia Rodrigues | Estilo & Tradicao",
    short_name: "Barbearia Rodrigues",
    description: "Sistema de agendamento online da Barbearia Rodrigues. Agende seu horario com praticidade e estilo.",
    start_url: "/",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#f4c025",
    icons: [
      {
        src: "/favicon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  }
}
