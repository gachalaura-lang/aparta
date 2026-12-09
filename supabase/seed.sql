-- Import inicial de los 28 regalos del archivo aparta(2).xlsx.
-- Ejecutar una sola vez en Supabase > SQL Editor. No elimina ni modifica reservas.
alter table public.gifts add column if not exists reference_description text;

insert into public.gifts (name, category, type, quantity, available_quantity, reference_url, reference_description, sort_order)
values
  ('Air fryer', 'electrodomesticos', 'unico', 1, 1, null, 'Freidora De Aire Digital De 8 It HOLSTEIN | Falabella Colombia', 1),
  ('Sanduchera / parrillera', 'electrodomesticos', 'unico', 1, 1, null, 'Sanduchera Panini 2 Puestos Negra - Homecenter.com.co', 2),
  ('Licuadora', 'electrodomesticos', 'unico', 1, 1, null, 'Licuadora IMUSA Powermix Glass 2 Velocidades + Función de pulso 550 Watts Negra - Homecenter.com.co', 3),
  ('Juego de sartenes antiadherentes', 'cocina', 'unico', 1, 1, null, 'Set de Cacerola 16 cm Tapa Vidrio + Sartén 20 cm en Aluminio Antiadherente Negro Libre de PFOA Tapa Vidrio Hard Titanium Imusa IMUSA | Falabella Colombia', 4),
  ('Tabla para picar de acero', 'cocina', 'unico', 1, 1, null, 'Tabla de Picar Acero Inoxidable Cocina Antibacterial 23x34 - Homecenter.com.co', 5),
  ('Juego de cuchillos', 'cocina', 'unico', 1, 1, null, 'Juego de Cuchillos de Cocina 8 Piezas en Acero Inoxidable con Bloque y Mango Hueco GENERICO | Falabella Colombia', 6),
  ('Pelador de verduras', 'cocina', 'unico', 1, 1, null, 'Pelador de Verduras y Papas ILKO | Falabella Colombia', 7),
  ('Rallador', 'cocina', 'unico', 1, 1, null, 'Rallador ILKO Acero Inox Triangular Premiun ILKO | Falabella Colombia', 8),
  ('Exprimidor de limón', 'cocina', 'unico', 1, 1, null, 'Exprimidor de Limón 10Ml - Homecenter.com.co', 9),
  ('Espátulas y cucharones de silicona blanco o negro', 'cocina', 'unico', 1, 1, null, 'Set de Utensilios x 6 Unidades en Nylon y Acero Inoxidable Base Negra CASA BONITA | Falabella Colombia', 10),
  ('Colador y escurridor de pasta', 'cocina', 'unico', 1, 1, null, 'IDEALISK Colador, Acero inoxidable, 20 cm - IKEA Colombia', 11),
  ('Olleta o jarra mediana', 'cocina', 'unico', 1, 1, null, 'Chocolatera 2 Litros UNIVERSAL Aluminio', 12),
  ('Juego de vasos', 'vajilla', 'unico', 1, 1, null, 'Set de 6 Vasos Rotterdam Alto en Vidrio Transparente 510ml 12.2cm Cristar - Homecenter.com.co', 13),
  ('Copas de vino o champaña', 'vajilla', 'unico', 1, 1, null, 'SVALKA Copa de vino, vidrio incoloro, 44 cl - IKEA Colombia', 14),
  ('Jarra para agua o jugos', 'vajilla', 'unico', 1, 1, null, 'Jarra de Vidrio 1.8 Litros 25.5cm Transparente - Homecenter.com.co', 15),
  ('Juego de cubiertos', 'vajilla', 'unico', 1, 1, null, 'Juego de Cubiertos Quirama de 24 Piezas Incametal I06470 INCAMETAL | Falabella Colombia', 16),
  ('Recipientes herméticos', 'organización cocina', 'unico', 1, 1, null, 'Set de Recipientes Herméticos Manija 4 Unidades Base Translucido/Tapa Blanca Damecos - Homecenter.com.co', 17),
  ('Escurridor de platos', 'organización cocina', 'unico', 1, 1, null, 'Escurridor de Platos Plástico Extensible Negro Inoxidable 20x12,6x50 cm - Homecenter.com.co', 18),
  ('Toallas de manos', 'baño', 'libre', 2, 2, null, 'BROKGLIM Toalla de mano para invitados, Beige, 30x50 cm - IKEA Colombia', 19),
  ('Papeleras de baño', 'baño', 'libre', 2, 2, null, 'Papelera Baño True 5 Litros Verde - Homecenter.com.co', 20),
  ('Escobilla para sanitario', 'baño', 'libre', 2, 2, null, 'Cepillo para bano mango en bambu con base Ambiente Gourmet AMBIENTE GOURMET | Falabella Colombia', 21),
  ('Tapetes de baño', 'baño', 'libre', 2, 2, null, 'Tapete Bano 40x60 Cm Memo Solace - Homecenter.com.co', 22),
  ('Tapete ducha', 'baño', 'libre', 2, 2, null, 'Tapete Baño Antideslizante - Homecenter.com.co', 23),
  ('Juego de sábanas cama doble', 'habitacion', 'unico', 1, 1, null, 'Juego de Sábanas Unicolor en Polialgodón 600 Hilos Blanco Para Cama Doble GENERICO | Falabella Colombia', 24),
  ('Edredón o plumón', 'habitacion', 'unico', 1, 1, null, 'Plumón Hipoalergénico Mica 95 GSM MICA | Falabella Colombia', 25),
  ('Cesto para ropa sucia', 'lavanderia', 'unico', 1, 1, null, 'Canasta Plástica para Ropa Plegable Beige 57.2 x 29cm Kleine Wolke - Homecenter.com.co', 26),
  ('Caneca grande para basura', 'lavanderia', 'unico', 1, 1, null, 'Papelera Pedal 8 Litros Mocca Slim Rimax - Homecenter.com.co', 27),
  ('Canastas organizadoras', 'detalles', 'libre', 2, 2, null, 'Set de 3 Canastas Organizadoras Yute - Homecenter.com.co', 28);
