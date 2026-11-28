// Mapeamento das imagens locais em public/images/ para os serviços da barbearia
const SERVICE_PHOTOS: Record<string, string> = {
  maquina: "/images/corte maquina.jpg",
  tesoura: "/images/corte tesoura.jpg",
  navalhado: "/images/corte navalhado.jpg",
  pezinho: "/images/pezinho.jpg",
  barba: "/images/barba.jpg",
  pigmentacao: "/images/Pigmentação.jpg",
  sobrancelha: "/images/sobrancelha.jpg",
  luzes: "/images/luzes.jpg",
  nevou: "/images/nevou.jpg",
  coloracao: "/images/coloracao.jpg",
}

const DEFAULT_PHOTO = "/images/hero1.png"

export function getServiceImage(serviceName: string): string {
  const normalized = (serviceName || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()

  for (const [key, url] of Object.entries(SERVICE_PHOTOS)) {
    if (normalized.includes(key)) return url
  }
  return DEFAULT_PHOTO
}
