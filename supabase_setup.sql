-- 
-- SCHEMA PARA O SISTEMA DE AGENDAMENTO DA BARBEARIA (ATUALIZADO)
-- Execute este script no SQL Editor do seu projeto Supabase
--

-- 1. Tabela de Clientes (Novo)
CREATE TABLE IF NOT EXISTS public.clients (
  id text NOT NULL,
  name text NOT NULL,
  email text NOT NULL,
  whatsapp text NULL,
  role text NULL DEFAULT 'CLIENT'::text,
  created_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT clients_pkey PRIMARY KEY (id)
);
CREATE INDEX IF NOT EXISTS idx_clients_email ON public.clients USING btree (email);

-- 2. Tabela de Usuários (Interno/Admin)
CREATE TABLE IF NOT EXISTS public.users (
  id text NOT NULL,
  name text NOT NULL,
  email text NOT NULL,
  whatsapp text NOT NULL,
  role text NOT NULL DEFAULT 'client'::text,
  password text NOT NULL,
  CONSTRAINT users_pkey PRIMARY KEY (id)
);

-- 3. Tabela de Serviços
CREATE TABLE IF NOT EXISTS public.services (
  id text NOT NULL,
  name text NOT NULL,
  price numeric NOT NULL,
  duration integer NOT NULL,
  active boolean NULL DEFAULT true,
  created_at timestamp with time zone NULL DEFAULT now(),
  description text NULL,
  icon text NULL DEFAULT 'content_cut'::text,
  CONSTRAINT services_pkey PRIMARY KEY (id)
);

-- 4. Tabela de Agendamentos (Legado/Atual)
CREATE TABLE IF NOT EXISTS public.appointments (
  id text NOT NULL,
  "clientName" text NULL,
  "clientEmail" text NULL,
  "clientWhatsapp" text NULL,
  barber text NULL,
  services jsonb NULL,
  date text NULL,
  time text NULL,
  "totalPrice" numeric NULL,
  "paymentMethod" text NULL,
  status text NULL,
  "createdAt" timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT appointments_pkey PRIMARY KEY (id)
);

-- 5. Tabela de Bookings (Nova Estrutura)
CREATE TABLE IF NOT EXISTS public.bookings (
  id text NOT NULL,
  client_id text NOT NULL,
  client_name text NOT NULL,
  client_whatsapp text NULL,
  barber_name text NULL DEFAULT 'Barbearia Rodrigues'::text,
  services jsonb NOT NULL,
  date date NOT NULL,
  time text NOT NULL,
  total_price numeric NOT NULL,
  payment_method text NOT NULL,
  status text NULL DEFAULT 'PENDING'::text,
  is_vip boolean NULL DEFAULT false,
  created_at timestamp with time zone NULL DEFAULT now(),
  CONSTRAINT bookings_pkey PRIMARY KEY (id),
  CONSTRAINT unique_booking_slot UNIQUE (date, "time"),
  CONSTRAINT bookings_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients (id) ON DELETE CASCADE
);

-- 6. Tabela de Planos VIP
CREATE TABLE IF NOT EXISTS public.vip_plans (
  id text NOT NULL,
  "clientName" text NOT NULL,
  "clientEmail" text NOT NULL,
  "clientWhatsapp" text NOT NULL,
  month text NOT NULL,
  year integer NOT NULL,
  "fixedTime" text NOT NULL,
  price numeric NOT NULL,
  status text NOT NULL,
  "createdAt" timestamp with time zone NOT NULL DEFAULT now(),
  "planType" text NULL,
  "usedCuts" integer NULL DEFAULT 0,
  "usedBarba" integer NULL DEFAULT 0,
  "usedPigmentacao" integer NULL DEFAULT 0,
  "selectedSaturdays" text[] NULL,
  CONSTRAINT vip_plans_pkey PRIMARY KEY (id)
);

-- 7. Tabela de Configurações
CREATE TABLE IF NOT EXISTS public.settings (
  id text NOT NULL,
  data jsonb NOT NULL,
  CONSTRAINT settings_pkey PRIMARY KEY (id)
);

--
-- POLÍTICAS DE SEGURANÇA (RLS)
--
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vip_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public access" ON public.clients FOR ALL USING (true);
CREATE POLICY "Allow public access" ON public.users FOR ALL USING (true);
CREATE POLICY "Allow public access" ON public.services FOR ALL USING (true);
CREATE POLICY "Allow public access" ON public.appointments FOR ALL USING (true);
CREATE POLICY "Allow public access" ON public.bookings FOR ALL USING (true);
CREATE POLICY "Allow public access" ON public.vip_plans FOR ALL USING (true);
CREATE POLICY "Allow public access" ON public.settings FOR ALL USING (true);

--
-- DADOS INICIAIS (SEED)
--

-- Administrador
INSERT INTO public.users (id, name, email, whatsapp, role, password)
VALUES ('admin', 'Caique Rodrigues', 'barbeariarodrigues2026@gmail.com', '', 'admin', 'Caique1718')
ON CONFLICT (id) DO NOTHING;

-- Serviços
INSERT INTO public.services (id, name, description, price, duration, icon, active) VALUES
('1', 'Máquina', 'Corte prático e rápido feito inteiramente na máquina.', 30, 20, 'content_cut', true),
('2', 'Tesoura', 'Corte clássico e detalhado feito inteiramente na tesoura.', 33, 30, 'content_cut', true),
('3', 'Corte Navalhado', 'Corte com acabamento ultra liso utilizando navalha.', 30, 30, 'content_cut', true),
('4', 'Pezinho', 'Acabamento e contorno do cabelo para um visual sempre limpo.', 10, 15, 'face', true),
('5', 'Barba', 'Aparagem e modelagem completa da barba.', 15, 20, 'face', true),
('6', 'Pigmentação', 'Técnica para realçar o contorno do cabelo e barba.', 15, 20, 'palette', true),
('7', 'Sobrancelha', 'Design e limpeza das sobrancelhas com navalha.', 10, 15, 'visibility', true),
('8', 'Luzes a partir de', 'Mechas descoloridas para iluminar o visual.', 40, 60, 'wb_incandescent', true),
('9', 'Nevou', 'Descoloração total dos fios para o efeito platinado global.', 100, 120, 'ac_unit', true),
('10', 'Coloração', 'Aplicação de cor para cobrir fios brancos ou mudar o tom.', 30, 60, 'color_lens', true)
ON CONFLICT (id) DO NOTHING;

-- Configurações
INSERT INTO public.settings (id, data)
VALUES ('business_settings', '{
  "name": "Barbearia Rodrigues",
  "phone": "(24) 99859-7539",
  "whatsapp": "(24) 99859-7539",
  "address": "Endereço da Barbearia",
  "description": "Estilo & Tradição",
  "instagram": "@barbeariarodrigues",
  "vipPlanName": "VIP",
  "vipPrice": 130,
  "pixKey": "barbeariarodrigues2026@gmail.com",
  "workingHours": {
    "0": {"isOpen": false, "start": "09:00", "end": "17:00", "slotDuration": 60},
    "1": {"isOpen": true, "start": "09:00", "end": "17:00", "slotDuration": 60},
    "2": {"isOpen": true, "start": "09:00", "end": "17:00", "slotDuration": 60},
    "3": {"isOpen": true, "start": "09:00", "end": "17:00", "slotDuration": 60},
    "4": {"isOpen": true, "start": "09:00", "end": "17:00", "slotDuration": 60},
    "5": {"isOpen": true, "start": "09:00", "end": "17:00", "slotDuration": 60},
    "6": {"isOpen": true, "start": "09:00", "end": "17:00", "slotDuration": 60}
  }
}'::jsonb)
ON CONFLICT (id) DO NOTHING;
