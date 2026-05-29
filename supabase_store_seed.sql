-- =========================================================================
-- FLEXFLOW - ESQUEMA Y REGISTROS REALES PARA TIENDA / CAFETERÍA
-- =========================================================================
-- Instrucciones:
-- 1. Ve a tu panel de Supabase (https://supabase.com)
-- 2. Dirígete a la pestaña "SQL Editor" en la barra lateral izquierda
-- 3. Crea una nueva consulta (New Query)
-- 4. Copia y pega TODO este archivo y pulsa el botón "Run" (Ejecutar)
-- 5. ¡Listo! La cafetería/tienda comenzará a operar con registros 100% reales en la nube.
-- =========================================================================

-- 1. EXTENSIÓN PARA UUIDs (Por si no está cargada)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =========================================================================
-- 2. CREACIÓN DE TABLAS DE LA TIENDA
-- =========================================================================

-- Tabla de Productos / Inventario
CREATE TABLE IF NOT EXISTS public.products (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  stock INTEGER DEFAULT 0 NOT NULL,
  category TEXT DEFAULT 'Suplementos' NOT NULL, -- 'Bebidas', 'Suplementos', 'Snacks'
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Tabla de Ventas (Cabecera)
CREATE TABLE IF NOT EXISTS public.sales (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL, -- Enlace al Atleta (Null para consumidor ocasional)
  total_amount DECIMAL(10,2) NOT NULL,
  payment_status TEXT DEFAULT 'pending' NOT NULL, -- 'paid' (Pago Inmediato), 'pending' (Cargar a Cuenta)
  payment_method TEXT NOT NULL, -- 'cash', 'transfer', 'tab' (Cuenta / Por cobrar al salir)
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Tabla de Detalles de Venta (Detalles de los artículos comprados)
CREATE TABLE IF NOT EXISTS public.sale_items (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  sale_id UUID REFERENCES public.sales(id) ON DELETE CASCADE NOT NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  quantity INTEGER DEFAULT 1 NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL
);

-- =========================================================================
-- 3. CONFIGURACIÓN DE SEGURIDAD (Row Level Security - RLS) Y PERMISOS
-- =========================================================================

-- Habilitar permisos de tablas en PostgreSQL para el API de Supabase
GRANT ALL ON public.products TO anon, authenticated, service_role;
GRANT ALL ON public.sales TO anon, authenticated, service_role;
GRANT ALL ON public.sale_items TO anon, authenticated, service_role;

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;

-- Limpieza de políticas antiguas para evitar duplicados
DROP POLICY IF EXISTS "Everyone can view products" ON public.products;
DROP POLICY IF EXISTS "Admins can manage products" ON public.products;
DROP POLICY IF EXISTS "Users can view own sales" ON public.sales;
DROP POLICY IF EXISTS "Admins can manage sales" ON public.sales;
DROP POLICY IF EXISTS "Users can view own sale items" ON public.sale_items;
DROP POLICY IF EXISTS "Admins can manage sale items" ON public.sale_items;
DROP POLICY IF EXISTS "Admins/Staff can manage products" ON public.products;

-- Políticas de Productos
CREATE POLICY "Everyone can view products" 
  ON public.products FOR SELECT 
  USING (true);

CREATE POLICY "Everyone authenticated can manage products" 
  ON public.products FOR ALL 
  USING (auth.role() = 'authenticated');

-- Políticas de Ventas
CREATE POLICY "Everyone authenticated can manage sales" 
  ON public.sales FOR ALL 
  USING (auth.role() = 'authenticated' OR auth.uid() = user_id);

-- Políticas de Items de Ventas
CREATE POLICY "Everyone authenticated can manage sale_items" 
  ON public.sale_items FOR ALL 
  USING (auth.role() = 'authenticated');

-- =========================================================================
-- 4. FUNCIÓN Y RPC PARA AUTO-RESTADO DE STOCK EN COMPRA (SECURITY DEFINER)
-- =========================================================================

CREATE OR REPLACE FUNCTION public.decrement_product_stock(product_id UUID, qty_to_dec INTEGER)
RETURNS VOID AS $$
BEGIN
  UPDATE public.products
  SET stock = CASE WHEN stock - qty_to_dec < 0 THEN 0 ELSE stock - qty_to_dec END
  WHERE id = product_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- =========================================================================
-- 5. POBLAMIENTO INICIAL: REGISTRO DE LOS PRODUCTOS EN EL INVENTARIO ACTUAL
-- =========================================================================

-- Limpia productos antiguos de prueba si lo deseas (Opcional)
TRUNCATE TABLE public.sale_items CASCADE;
TRUNCATE TABLE public.sales CASCADE;
DELETE FROM public.products;

-- Registra los productos de alta calidad y reales del club deportivo/gimnasio
INSERT INTO public.products (id, name, description, price, stock, category) VALUES
('17075e81-d788-4f27-a0bf-8869150ef4ad', 'Gatorade Limón Mandarina', 'Bebida isotónica hidratante 500ml', 5000.00, 45, 'Bebidas'),
('29b92f94-7140-4284-bfbc-ef50dfdc48fe', 'Agua Mineral Cristal 600ml', 'Agua potable tratada premium, helada', 3000.00, 80, 'Bebidas'),
('3ea183ef-d0ed-4a3d-a764-ee09bbedc5bb', 'Servicio Proteína Whey', 'Porción individual de proteína de suero aislada mix en shaker', 8000.00, 120, 'Suplementos'),
('47b19dc3-e69c-48be-88be-9e2c4c3bbde3', 'Servicio Creatina Monohidrato', 'Porción de 5g de creatina micronizada de alta pura solubilidad', 4000.00, 155, 'Suplementos'),
('5a319f3e-bc5d-4f10-bdd7-2b7e1c8fd8dc', 'Barra Quest Protein', 'Barra proteica baja en carbohidratos, sabor chocolate chips', 12000.00, 30, 'Snacks'),
('6b219ed2-fc3d-4c3e-a22e-bf7e3ba97ddc', 'Pre-Workout C4 (Porción)', 'Servicio de óxido nítrico, energía extrema y rendimiento muscular', 7000.00, 50, 'Suplementos'),
('7f119be3-bc1e-4c55-a4ee-cd4ebae3811c', 'Aminoácidos BCAA Blend', 'Porción mixta de aminoácidos ramificados con electrolitos hidratantes', 5000.00, 65, 'Suplementos'),
('8d019ab4-ea2d-4d44-be1a-de5ebd690ccd', 'Batido Proteico Fit', 'Batido preparado al instante con proteína Whey, leche/agua, avena y banano', 9000.00, 100, 'Snacks');

-- =========================================================================
-- Verificación final rápida:
-- SELECT * FROM public.products ORDER BY category, name;
-- =========================================================================

-- AUTO-PROMOCIÓN DE PERFIL A ADMINISTRADOR PARA EL PROPIETARIO DEL CLUB
UPDATE public.profiles 
SET role = 'admin'::public.user_role 
WHERE email = 'hamintonjair@gmail.com';
