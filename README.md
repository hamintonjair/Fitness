# Fitness Pro - SaaS Fitness Ecosystem

FlexFlow es una plataforma SaaS moderna, de alto rendimiento y arquitectura full-stack, diseñada para la gestión integral de centros de entrenamiento, entrenadores y atletas. Ofrece un panel de control avanzado para administradores y una aplicación web altamente interactiva (Mobile-first PWA) para que los atletas realicen un seguimiento pormenorizado de su rendimiento.

---

## 🎨 Identidad Visual y Diseño

FlexFlow está diseñado con una estética **Premium Dark Mode**:
- **Paleta de Colores**: Fondo de carbón profundo (`#0c0c0e` y `#121215`) combinado con acentos interactivos de alto impacto, configurables dinámicamente desde el panel de administración (Lima, Esmeralda, Dorado, Cian, Pizarra o personalizados en Hexadecimal).
- **Tipografía**: Títulos con tipografías display de corte tecnológico ("Space Grotesk" / "Outfit") emparejadas con "Inter" para legibilidad en datos densos, y "JetBrains Mono" para métricas y marcas de tiempo críticas.
- **Interactividad**: Transiciones fluidas y micro-animaciones dinámicas creadas con **Framer Motion** (`motion/react`) para dar feedback instantáneo y retroalimentación interactiva a cada gesto táctil o clic de ratón.

---

## 🚀 Tecnologías Principales

- **Frontend**: React 18+ con TypeScript (Compilado vía Vite).
- **Estilos**: Tailwind CSS de alto contraste.
- **Animaciones**: Framer Motion de control cinético.
- **Iconografía**: Lucide React.
- **Estado Global**: Zustand (almacenamiento desacoplado extremadamente rápido y persistente en `localStorage`).
- **Base de Datos & Backend**: Supabase PostgreSQL con Row Level Security (RLS) y autenticación integrada.
- **Offline Sync & Cache**: Gestión inteligente nativa de modo sin conexión para entrenamientos.

---

## 🛡️ Reglas de Negocio Destacadas: Control de Membresías

Un aspecto neurálgico del flujo administrativo de FlexFlow es la **renovación proactiva y segura** de membresías:
- **Botón "Membresía" Inteligente**: En la sección de Gestión de Atletas, el botón para asignar o renovar membresías se bloquea automáticamente si el atleta posee un plan activo.
- **Ventana de Reactivación (2 Días Antes)**: El botón se habilitará automáticamente cuando falten exactamente dos (2) días o menos para la fecha de expiración de la suscripción, permitiendo a los administradores registrar renovaciones anticipadas sin interrumpir el servicio ni duplicar periodos accidentalmente.

---

## 📂 Gestión de Archivos Multimedia (Imágenes y Videos de Ejercicios)

FlexFlow utiliza **Supabase Storage** de forma pública para alojar las imágenes/GIFs descriptivos y los videos explicativos de cada ejercicio.

### 1. Configuración del Bucket en Supabase
Para el correcto funcionamiento del sistema de recursos multimedia, se debe crear un bucket en la consola de Supabase con las siguientes especificaciones:
- **Nombre del Bucket**: `Ejercicios`
- **Privacidad**: **Público** (`Public bucket` activado). Esto permite que cualquiera pueda leer los objetos sin necesidad de tokens de autorización.
- **Límites**: Sin restricciones de tamaño de archivo (se recomienda un límite de 50 MB) y sin restricciones de tipos MIME (se recomienda admitir imágenes y videos como mp4, webm, png, jpg, gif).

### 2. Estructura de Carpetas por Categoría de Fuerza
Dentro del bucket `Ejercicios`, los archivos multimedia se organizan en subcarpetas normalizadas basadas en la categoría del ejercicio. El sistema utiliza una función de resolución de rutas en `src/lib/exerciseImages.ts` que traduce los nombres de las categorías a minúsculas y sin acentos.

La estructura recomendada en el bucket es la siguiente:
- `Ejercicios/fuerza/` - Contiene las imágenes/videos de ejercicios de fuerza o desarrollo muscular.
- `Ejercicios/cardio/` - Contiene las imágenes/videos de ejercicios cardiovasculares.
- `Ejercicios/flexibilidad/` - Contiene las imágenes/videos de ejercicios de estiramiento y flexibilidad.
- `Ejercicios/otros/` - Categoría por defecto para cualquier otro tipo de ejercicio.

Los nombres de los archivos en el almacenamiento deben coincidir exactamente con el nombre o identificador guardado en la base de datos para cada ejercicio.

### 3. Resolución de URLs Dinámicas
El sistema construye dinámicamente las URLs de los recursos utilizando la función `getExerciseMediaUrl(folder, filename)` ubicada en `src/lib/exerciseImages.ts`. 

- **Entorno de Desarrollo y Producción**: Si se define la variable de entorno `VITE_SUPABASE_URL` en el archivo `.env`, las URLs se construirán utilizando dicho dominio.
- **Fallback**: De lo contrario, se utiliza la URL por defecto del proyecto configurado: `https://zvahfajfkowlulsfpxmi.supabase.co/storage/v1/object/public/Ejercicios`.

---

# 📖 MANUAL COMPLETO DE MÓDULOS

FlexFlow está estructurado en dos grandes áreas funcionales: el **Panel de Administración Web** y el **Ecosistema Móvil del Atleta**.

---

## I. Módulo 1: Panel de Administración (Desktop-First Panel)

Este entorno proporciona a los administradores del gimnasio o club deportivo un control absoluto de las finanzas, bases de datos y usuarios.

### 1. Dashboard General (`Dashboard.tsx`)
- **Vistazo de Negocio**: Gráficas de ingresos mensuales y análisis de salud financiera.
- **Métricas de Rendimiento**: Seguimiento de usuarios activos totales, atletas registrados y porcentaje de atletas suspendidos vs. activos.
- **Actividad en Tiempo Real**: Feed dinámico que muestra los últimos eventos (nuevos workouts completados, pagos reportados y registros de usuarios).

### 2. Gestión de Atletas (`Clients.tsx`)
- **Control Detallado**: Buscador y visualizador de todos los atletas con su información básica (foto, email, estado actual, membrecía activa y entrenador asignado).
- **Asignación de Entrenadores**: Dropdown interactivo para vincular a cada atleta con un profesor de la planta (`Coach`).
- **Acciones Rápidas**:
  - **Suspender / Activar**: Bloqueo o desbloqueo instantáneo del acceso del usuario.
  - **Renovación de Membresía**: Interfase inteligente para extender planes, protegida bajo la regla temporal de activación de *2 días antes de vencer*.
- **Creación de Atletas**: Modal de formulario para registrar nuevos perfiles de forma manual y directa.

### 3. Gestión de Usuarios (`Users.tsx`)
- **Asignación de Roles**: Permite conceder o revocar permisos de `Admin`, transformando usuarios ordinarios en administradores o viceversa.
- **Auditoría**: Vista general técnica de los IDs de usuario del sistema de autenticación de Supabase.

### 4. Biblioteca de Ejercicios (`Exercises.tsx`)
- **Control de Contenido**: Base de datos global con los nombres, músculos objetivos, categorías de fuerza (Fuerza, Cardio, Flexibilidad) y enlaces a videos explicativos de cada movimiento.
- **Creador y Editor**: Creación de nuevos ejercicios interactivos asignándoles descripciones y GIFs/imágenes explicativos.

### 5. Biblioteca de Rutinas (`Routines.tsx`)
- **Diseño de Sesiones**: Constructor visual de rutinas asociándoles múltiples ejercicios con número de series, repeticiones prescritas y tiempos de descanso.
- **Asignación Directa**: Permite asignar rutinas preestablecidas directamente a los entrenamientos de los atletas.

### 6. Catálogo de Suscripciones (`Subscriptions.tsx`)
- **Estructura de Tarifas**: Creación de los planes de membresía que se venden al público (ej. Plan Mensual, Plan Semestral, VIP anual).
- **Configuraciones**: Configuración de precios, duraciones en días, descripciones promocionales y estados de visibilidad del catálogo.

### 7. Historial de Pagos (`Payments.tsx`)
- **Auditoría Financiera**: Registro detallado de cada transacción realizada en la plataforma.
- **Control de Estados**: Visualización interactiva para verificar si una transacción ha sido aprobada, rechazada o se encuentra pendiente de validación.

### 8. Calendario de Cumpleaños (`Birthdays.tsx`)
- **Fidelización y Comunidad**: Módulo de calendario y listado cronológico de los cumpleaños de los atletas para coordinar campañas de felicitaciones automáticas o eventos presenciales.

### 9. Tienda de Artículos / Suplementos (`Store.tsx`)
- **Inventario Administrativo**: Módulo eCommerce interno para subir productos (suplementos, ropa deportiva, accesorios) con fotografías, precio, stock de seguridad y descripción comercial.

### 10. Reportes y Estadísticas (`Reports.tsx`)
- **Inteligencia de Negocios**: Informes técnicos de rendimiento operativo mediante gráficas y métricas clave sobre abandono de usuarios, crecimiento neto del gimnasio y proyecciones trimestrales de facturación.

### 11. Ajustes del Sistema (`Settings.tsx`)
- **Personalización de Marca (White-Label)**: Cambio instantáneo del color primario, nombre del negocio, logotipo corporativo, moneda local regulada (USD, EUR, COP, etc.) y conmutador para el Modo Compacto del Panel.

---

## II. Módulo 2: Ecosistema Móvil (Athlete PWA App)

Diseñado con un enfoque móvil nativo, es el compañero diario del atleta para registrar entrenamientos en tiempo real y consumir el contenido premium.

### 1. Pantalla de Inicio (`WorkoutHome.tsx`)
- **Consola Diaria**: Visualización de la racha de entrenamientos activos, nivel actual de experiencia de usuario, calendario dinámico semanal y recordatorios de entrenamientos programados.
- **Acceso Directo**: Botón flotante de inicio rápido de entrenamientos.

### 2. Entrenamiento Activo (`ActiveWorkout.tsx`)
- **Registrador en Caliente**: Interfaz sin distracciones que guía al atleta set a set:
  - Temporizador de descanso interactivo con vibración acústica/visual.
  - Registro dinámico de peso levantado, repeticiones efectuadas y marcas RPE (Esfuerzo Percibido).
  - Almacenamiento local para garantizar resiliencia en caso de caídas de conexión de red.

### 3. Historial de Entrenamientos (`WorkoutHistory.tsx`)
- **Diario de Lifts**: Visualización histórica de cada entrenamiento realizado en el pasado. Permite desglosar de forma interactiva qué pesos exactos se levantaron set por set en días anteriores.

### 4. Biblioteca de Rutinas (`RoutineLibrary.tsx`)
- **Explorador Personalizado**: Sección donde el atleta visualiza tanto las rutinas diseñadas por su coach asignado como las rutinas generales de la comunidad, permitiendo cargarlas al módulo de entrenamiento activo con un solo toque.

### 5. Guía de Ejercicios (`ExerciseLibrary.tsx`)
- **Educación Técnica**: El Atleta puede revisar cómo ejecutar de manera segura cada ejercicio mediante videos instructivos e instrucciones detalladas del músculo primario y secundario.

### 6. Control Diario de Nutrición (`Nutrition.tsx`)
- **Mapeo de Macros y Calorías**: Visualizador dinámico de consumo de calorías en tres apartados principales: Proteínas, Carbohidratos y Grasas.
- **Planificador de Comidas**: Calendario integrado para organizar platos diarios y añadir ingredientes personalizados.

### 7. Perfil de Usuario, Gráficos y Facturación (`Profile.tsx`)
- **Evolución Física**: Registro histórico de peso corporal, porcentaje de grasa, agua y métricas de cinta métrica.
- **Gráficos Interactivos**: Diagramas con curvas de tendencia que visualizan el proceso físico del atleta a través del tiempo.
- **Control de Vigencia y Facturación**: Interfaz mejorada que muestra los días de vigencia de membresía restantes con precisión matemática, la fecha exacta de expiración y un sumador acumulativo inteligente para proteger renovaciones anticipadas. El panel de facturación incluye un listado con scroll seguro para evitar desbordamientos y botones optimizados de cerrado.

### 8. Logros e Incentivos (`Awards.tsx`)
- **Gamificación**: Sistema de medallas de bronce, plata y oro que se desbloquean al batir marcas personales (número de workouts, consistencia semanal o volúmenes de carga total).

### 9. Canal de Entrenadores (`MobileCoachDashboard.tsx`)
- **Comunicación Eficiente**: Permite a los atletas visualizar la hoja de vida, consejos, programas subidos y planes específicos de su profesor asignado.

### 10. Tienda de Suplementos (`MobileStore.tsx`)
- **Experiencia de Compra Móvil**: Catálogo visual optimizado con carrito de compras para que los atletas compren barras de proteína, creatina, camisetas oficiales y accesorios con check-out móvil integrado.

### 11. Historial de Compras (`MobilePurchases.tsx`)
- **Historial de Pedidos**: Visualización sofisticada de cada compra detallando los nombres originales de los productos de la tienda, cantidades adquiridas, valor unitario y subtotales por artículo. Incorpora un motor de paginación fluida de alto rendimiento y controles dinámicos para optimizar el consumo de recursos de base de datos.

### 12. Centro de Ayuda (`HelpCenter.tsx`)
- **Asistencia Directa**: Preguntas frecuentes sobre el uso de la app, consejos de progresión doble para atletas novatos y canal directo para resolver dudas técnicas sobre la PWA.

---

## ⚙️ Estructura y Estructura Técnica

```
├── /src
│   ├── /components         # Elementos UI compartidos y layouts (AdminLayout, MobileLayout)
│   ├── /data               # Contenidos estáticos y guías para seeds iniciales
│   ├── /lib                # Configuración de clientes de bases de datos de bajo nivel (Supabase)
│   ├── /services           # Conectores y lógica de llamadas de servidor (adminService, settingsService etc.)
│   ├── /store              # Gestores de estados Zustand (useAuthStore, useToastStore)
│   └── /views              # Capa de interfaces React organizadas por perfiles (Admin y Atletas Móviles)
├── .env.example            # Documentación estricta de variables de configuración exigidas
├── supabase_schema.sql     # Esquema maestro de base de datos relacional y políticas RLS
```

---

## ⚙️ Puesta en Marcha en Local

1. Instala las dependencias necesarias:
   ```bash
   npm install
   ```
2. Duplica el archivo de configuración `.env.example` como un archivo `.env` completo y rellena los datos con tus credenciales seguras de Supabase.
3. Introduce el contenido del archivo `supabase_schema.sql` en el panel SQL de tu base de datos Supabase para crear las tablas y las políticas de fila de seguridad (RLS).
4. Ejecuta el servidor en modo de desarrollo local:
   ```bash
   npm run dev
   ```
5. El sistema estará disponible instantáneamente en `http://localhost:3000`.

---

## 📱 Desarrollo Móvil con Capacitor (Android)

FlexFlow está integrado con **Capacitor** para ofrecer una experiencia nativa en Android.

### 1. Generación de Recursos (Iconos y Splash Screen)
Para actualizar el icono de la aplicación y la pantalla de carga, asegúrate de que los archivos `icon.png` y `splash.png` estén en la carpeta `/assets` de la raíz del proyecto y ejecuta:

```bash
npx @capacitor/assets generate --android
```

### 2. Sincronización con Android Studio
Cada vez que realices cambios en el código de la aplicación web (`src/`), debes compilar el proyecto y sincronizarlo con la carpeta nativa:

```bash
# 1. Compilar el proyecto web
npm run build

# 2. Sincronizar activos con Android
npx cap sync android
```

### 3. Apertura en Android Studio
Para compilar y depurar la aplicación directamente en un dispositivo físico o emulador:

```bash
npx cap open android
```

> **Nota sobre Gradle**: Si Android Studio solicita actualizar el **Android Gradle Plugin (AGP)**, se recomienda seguir los pasos del asistente de actualización para mantener la compatibilidad con las últimas herramientas de compilación de Google.

---

## 🍏 Despliegue en iOS (vía Codemagic)

Dado que la compilación de iOS requiere macOS, utilizamos **Codemagic** para generar los archivos `.ipa` o compilar para simuladores desde la nube.

### 1. Configuración de Recursos
Para generar los iconos y pantallas de carga de iOS:

```bash
npx @capacitor/assets generate --ios
```

### 2. Sincronización
```bash
npm run build
npx cap sync ios
```

### 3. Codemagic Workflow
1. Sube tus cambios a GitHub. **Asegúrate de incluir la carpeta `/ios`**, especialmente los archivos dentro de `ios/App/CapApp-SPM`.
2. En [Codemagic](https://codemagic.io/), añade un nuevo catálogo y selecciona tu repositorio.
3. Selecciona el archivo `codemagic.yaml` para la configuración.
4. En los ajustes de compilación (Environment Variables), asegúrate de crear el grupo `app_vars` si vas a añadir claves de API (como `VITE_SUPABASE_ANON_KEY`).
5. La compilación se ejecutará usando **Swift Package Manager (SPM)**, evitando errores de CocoaPods.
