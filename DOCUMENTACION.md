# Documentación Técnica — Censo Iglesia Cristiana Echaurren 80

## 1. Descripción General

Aplicación web de registro (censo) para la **Iglesia Cristiana Echaurren 80** de Santiago, Chile. Permite a miembros y visitas registrar sus datos personales, de contacto, familiares y espirituales, un motivo de oración y una foto opcional, a través de un formulario multi-step. Los datos se almacenan en una hoja de cálculo de Google Sheets y las fotos en una carpeta privada de Google Drive, mediante Google Apps Script. Incluye un panel de administración protegido por contraseña para consultar, editar y eliminar registros, y ver la ficha de cada persona con su foto.

---

## 2. Arquitectura

```
┌─────────────────────┐      HTTPS (fetch)       ┌──────────────────────────┐
│   Frontend (HTML/   │ ──────────────────────►   │   Google Apps Script     │
│   CSS / JavaScript) │ ◄──────────────────────   │   (Aplicación Web)       │
│   Servidor estático │      JSON responses       │                          │
└─────────────────────┘                           └────────────┬─────────────┘
                                                               │
                                                               ▼
                                                  ┌──────────────────────────┐
                                                  │   Google Sheets (datos)  │
                                                  │   Google Drive (fotos)   │
                                                  └──────────────────────────┘
```

- **Patrón**: MVC simplificado (Vista: HTML/CSS, Controlador: app.js, Modelo: Google Sheets)
- **Compatibilidad**: Estilo cercano a ES5 (`var`, `function`, sin arrow functions ni template literals). Requiere un navegador con `fetch`, `Promise` y `canvas`
- **Hosting**: Servidor estático (ej. `python -m http.server 8080`) o cualquier hosting web

---

## 3. Estructura de Archivos

```
Censo Iglesia/
├── index.html                                    # Página principal — formulario de registro
├── admin.html                                    # Página de administración (URL separada)
├── css/
│   └── styles.css                                # Estilos completos
├── js/
│   └── app.js                                    # Lógica del frontend
├── google-apps-script.js                         # Código backend para Google Apps Script (460 líneas)
├── NEGRO Propuesta colores logo echaurren.png    # Logo de la iglesia
├── favicon.ico                                   # Favicon formato ICO
├── favicon.png                                   # Favicon formato PNG
├── banner.jpg                                    # Imagen de banner del header
└── DOCUMENTACION.md                              # Este archivo
```

---

## 4. Descripción de Archivos

### 4.1 `index.html`

Archivo HTML principal. Contiene el formulario de registro multi-step y la pantalla de bienvenida. El panel de administración fue separado a `admin.html`.

> **Nota**: El botón "Admin" fue removido de la pantalla de bienvenida. El acceso al panel admin es exclusivamente vía URL `/admin.html`.

#### Comportamiento del Paso 1:
Al iniciar el registro, el Paso 1 muestra **únicamente** la pregunta "¿Es miembro o visita?". Los demás campos (nombre, apellido, fecha de nacimiento, estado civil, foto) aparecen con animación **solo después** de seleccionar una opción. Si se selecciona "Visita", también aparece el campo de iglesia de origen.

#### Secciones principales:

| Sección | ID | Descripción |
|---|---|---|
| Header | — | Barra superior con ícono de iglesia, título y subtítulo |
| Pantalla de Bienvenida | `stepWelcome` | Logo, mensaje y botón "Registrar" |
| Barra de Progreso | `progressContainer` | 3 pasos con íconos y barra de porcentaje |
| Paso 1 | `step1` | Información Personal |
| Paso 2 | `step2` | Contacto y Familia |
| Paso 3 | `step3` | Vida Espiritual |
| Estado de Carga | `stepLoading` | Spinner mientras se envían datos |
| Estado de Error | `stepError` | Mensaje de error con botón reintentar |
| Estado de Éxito | `stepSuccess` | Confirmación con auto-retorno (4s, u 8s si hay un aviso sobre la foto) |
| Campos condicionales Paso 1 | `step1Fields` | Campos que aparecen tras seleccionar tipo asistente |

#### Campos del formulario de registro:

> A las visitas solo se les exige **nombre y apellido** (además de elegir el tipo). `actualizarObligatorios()` ajusta los asteriscos al elegir Miembro o Visita.

**Paso 1 — Información Personal:**
| Campo | ID | Tipo | Requerido |
|---|---|---|---|
| Tipo asistente | `tipoAsistente` | Toggle (MIEMBRO/VISITA) | Sí |
| Iglesia de origen | `iglesiaOrigen` | Texto (condicional: solo visitas) | No |
| Nombre | `nombre` | Texto | Sí |
| Apellido | `apellido` | Texto | Sí |
| Fecha de nacimiento | `fechaNacimiento` | Date | Solo miembros |
| Estado civil | `estadoCivil` | Select | Solo miembros |
| Foto | `fotoCamara` / `fotoGaleria` | Cámara (celular o computador) o archivo; se reduce a 800 px en JPEG | No |
| Autorización de la foto | `fotoConsentimiento` | Checkbox (aparece al agregar foto) | Solo si hay foto |

**Paso 2 — Contacto y Familia:**
| Campo | ID | Tipo | Requerido |
|---|---|---|---|
| Dirección | `direccion` | Texto | Solo miembros |
| Comuna | `comuna` | Select (34 comunas de Santiago) | Solo miembros |
| Profesión | `profesion` | Texto | No |
| Teléfono | `telefono` + `codigoPais` | Tel + Select (código país con bandera) | No* |
| Email | `email` | Email | No* |
| ¿Tiene hijos? | Toggle Sí/No | Toggle | No |
| Nombres de hijos | `hijosFields` | Campos dinámicos (agregar/quitar) | No |

> \* Opcionales, pero si se completan se validan con regex.

**Paso 3 — Vida Espiritual:**
| Campo | ID | Tipo | Requerido |
|---|---|---|---|
| ¿Ha sido bautizado? | `bautizado` | Toggle Sí/No | Solo miembros |
| Mes de conversión | `mesConversion` | Select | No |
| Año de conversión | `anioConversion` | Number (1950 - año actual, calculado en `initDateLimits()`) | No |
| ¿Pertenece a algún Ministerio? | `ministerio` | Texto (condicional: solo miembros) | No |
| Motivo de Oración | `motivoOracion` | Textarea (máx. 1000 caracteres; miembros y visitas) | No |

#### Dependencias externas:
- **Google Fonts**: `Inter` (sans-serif) + `Playfair Display` (display)
- **Material Icons Outlined**: Iconografía de la interfaz

---

### 4.2 `admin.html`

Página independiente para el panel de administración. Accesible vía URL `/admin.html`. No tiene enlace visible desde la página principal (seguridad por oscuridad).

#### Contenido:
- **Login**: Formulario de contraseña centrado en pantalla. Al autenticarse correctamente muestra el dashboard.
- **Dashboard**: Estadísticas, tabla CRUD con búsqueda, ficha, edición y eliminación de registros. La columna Foto muestra "Sí" si la persona tiene foto.
- **Ficha**: Datos de la persona con su foto; permite agregarla, cambiarla o quitarla.
- **Modales**: Editar registro y confirmar eliminación.
- **Botones "Cancelar" y "Salir"**: Redirigen a `index.html`.

Comparte el mismo `css/styles.css` y `js/app.js` que `index.html`.

---

### 4.3 `css/styles.css`

Hoja de estilos completa con diseño responsivo. Organizada en secciones:

#### Variables CSS (`:root`):
| Variable | Valor | Uso |
|---|---|---|
| `--color-primary` | `#1a3a5c` | Azul oscuro principal |
| `--color-accent` | `#c8a84e` | Dorado de acentos |
| `--color-success` | `#2e7d4f` | Verde de éxito |
| `--color-error` | `#c0392b` | Rojo de errores |
| `--color-bg` | `#f0f2f5` | Fondo general |
| `--color-bg-card` | `#ffffff` | Fondo de tarjetas |
| `--radius-md` | `12px` | Radio de bordes estándar |
| `--transition` | `0.3s cubic-bezier(...)` | Transición suave |

#### Secciones del CSS:
1. Reset y variables globales
2. Header con overlay y gradiente
3. Pantalla de bienvenida (centrado flexbox)
4. Barra de progreso (3 pasos con fill animado)
5. Formulario (grid, inputs, selects, toggles)
6. Input de teléfono (grupo select + input combinado)
7. Foto, autorización y ficha
8. Campos dinámicos de hijos
9. Estados de carga, error y éxito
10. Botones (primary, secondary, exit, admin, danger)
11. Panel de administración (overlay, login, dashboard, stats cards)
12. Tabla de administración (con divisiones verticales entre columnas)
13. Modales (ficha, editar, eliminar)
14. Footer
15. Media queries (`max-width: 768px`, `480px`)

---

### 4.4 `js/app.js`

Lógica completa del frontend. Compatible con ES5 (sin arrow functions ni template literals).

#### Constantes y Estado Global:

```javascript
var GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/.../exec';  // URL del Web App
var adminPassword = '';    // Contraseña ingresada (solo en memoria; la valida el backend)

let currentStep = 1;       // Paso actual del formulario (1-3)
const totalSteps = 3;      // Total de pasos
let tieneHijos = null;     // Estado del toggle hijos
let esBautizado = null;    // Estado del toggle bautizado
let tipoAsistente = null;  // 'MIEMBRO' o 'VISITA'

var adminData = [];        // Registros del admin
var adminHeaders = [];     // Encabezados de columnas
var editingRow = null;     // Fila en edición
var deletingRow = null;    // Fila a eliminar
```

#### Funciones — Flujo de Navegación:

| Función | Descripción |
|---|---|
| `startRegistration()` | Oculta bienvenida, muestra formulario en paso 1 |
| `exitRegistration()` | Resetea formulario y regresa a bienvenida |
| `goToWelcome()` | Muestra pantalla de bienvenida |
| `nextStep(step)` | Valida paso actual y avanza al siguiente |
| `prevStep(step)` | Retrocede sin validación |
| `goToStep(step)` | Navega al paso indicado, actualiza progress bar |
| `updateProgressBar()` | Actualiza el ancho de la barra de progreso |

#### Funciones — Inicialización:

| Función | Descripción |
|---|---|
| `initDateLimits()` | Establece fecha máxima (hoy) en campo de nacimiento y año máximo (actual) en año de conversión |
| `initInputListeners()` | Agrega listeners para limpiar errores al escribir |

#### Funciones — Validación:

| Función | Descripción |
|---|---|
| `validateCurrentStep()` | Router de validación según `currentStep` |
| `validateStep1()` | Valida: tipoAsistente, nombre, apellido; fechaNacimiento y estadoCivil (solo miembros); autorización (solo si hay foto) |
| `validateStep2()` | Valida: dirección y comuna (solo miembros), teléfono (regex: 7-15 dígitos), email (regex) |
| `validateStep3()` | Valida: bautizado (solo miembros) |
| `showFieldError(fieldId, message)` | Muestra error visual en un campo |
| `clearFieldError(field)` | Limpia error visual de un campo |

**Regex de validación de email:**
```
/^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/
```

**Regex de validación de teléfono (limpio):**
```
/^\d{7,15}$/
```

#### Funciones — Toggles:

| Función | Descripción |
|---|---|
| `toggleTipoAsistente(value)` | Alterna MIEMBRO/VISITA, muestra campos del paso 1 y muestra/oculta iglesia origen |
| `toggleHijos(value)` | Alterna Sí/No hijos, muestra/oculta campos dinámicos |
| `toggleBautizado(value)` | Alterna Sí/No bautizado |
| `addHijo()` | Agrega campo nuevo para nombre de hijo |
| `removeHijo(btn)` | Elimina campo de hijo (mínimo 1) |

#### Funciones — Foto:

| Función | Descripción |
|---|---|
| `reducirFoto(file)` | Reduce la imagen a 800 px, la convierte a JPEG y elimina metadatos (GPS) |
| `seleccionarFoto(input)` | Procesa la foto del formulario y muestra la vista previa |
| `procesarFotoRegistro(file)` / `procesarFotoFicha(file)` | Reciben la foto, venga de un archivo o de la cámara del computador |
| `quitarFoto()` | Quita la foto y la autorización |
| `tomarFoto(inputId, destino)` | En celulares abre la cámara del sistema; en computadores, la ventana de cámara |
| `initCamara()`, `esComputador()`, `camaraDisponible()` | Detectan el equipo y ocultan "Tomar foto" en computadores sin soporte de cámara |
| `crearModalCamara()`, `mostrarVistaCamara(vista, mensaje)` | Crean la ventana de la cámara y cambian su vista |
| `abrirCamara(destino)` / `cerrarCamara()` | Piden permiso y encienden la cámara / la apagan y cierran la ventana |
| `capturarCamara()`, `repetirCamara()`, `usarFotoCamara()` | Botones Capturar, Repetir y Usar foto |
| `descartarCaptura()`, `detenerStream(stream)` | Liberan la captura y la cámara |
| `openFicha(index)` / `closeFicha()` | Abre o cierra la ficha en el panel admin |
| `cargarFotoFicha()` | Pide la foto al backend (`getFoto`) |
| `cambiarFotoFicha(input)` / `quitarFotoFicha()` | Cambia o quita la foto desde la ficha, previa confirmación |
| `guardarFotoFicha(dataUrl)` | Envía el cambio al backend (`setFoto`) y actualiza la tabla |
| `payloadFoto(action)` | Arma la petición con fila, nombre, apellido e ID de foto |
| `mostrarFotoFicha(dataUrl, mensaje)` / `bloquearFicha(bloquear)` | Actualizan la imagen, el mensaje y los botones de la ficha |

#### Funciones — Envío de Datos:

| Función | Descripción |
|---|---|
| `submitForm()` | Valida, recopila datos, muestra loading, envía |
| `collectFormData()` | Retorna objeto con todos los datos del formulario |
| `sendToGoogleSheets(formData)` | Envía vía fetch, con fallback a `no-cors` |
| `showSuccessScreen(avisoFoto)` | Muestra éxito, auto-retorno a bienvenida en 4s (8s si hay aviso de foto) |
| `showErrorScreen(detalle)` | Muestra error con detalle opcional |
| `retrySubmit()` | Reintenta envío |
| `resetForm()` | Limpia todo el formulario y estados |

#### Estructura del objeto `collectFormData()`:

```javascript
{
    tipoAsistente: 'MIEMBRO' | 'VISITA',
    iglesiaOrigen: '',           // Solo si es VISITA
    nombre: '',
    apellido: '',
    fechaNacimiento: '',         // formato yyyy-MM-dd
    estadoCivil: '',             // SOLTERO | CASADO | DIVORCIADO | VIUDO
    direccion: '',
    comuna: '',
    profesion: '',
    tieneHijos: true | false | null,
    hijos: [],                   // Array de nombres
    bautizado: true | false | null,
    mesConversion: '',           // '01'-'12'
    anioConversion: '',          // ej: '2010'
    telefono: '',                // ej: '+56 912345678'
    email: '',                   // ej: 'usuario@correo.com'
    ministerio: '',              // Solo si es MIEMBRO
    motivoOracion: '',
    foto: '',                    // data URL JPEG, o vacío
    consentimientoFoto: true | false
}
```

#### Funciones — Panel de Administración:

| Función | Descripción |
|---|---|
| `showAdminLogin()` | Muestra modal de login |
| `adminLogin()` | Toma la contraseña ingresada y carga datos; el backend la valida |
| `adminRequest(payload)` | Envía una acción de administración con la contraseña (POST) |
| `rejectAdminLogin()` | Vuelve al login si el backend rechaza la contraseña |
| `closeAdmin()` | Cierra panel y limpia datos |
| `loadAdminData()` | POST `getAll` al API, carga datos en memoria |
| `renderAdminStats()` | Renderiza tarjetas: Total, Miembros, Visitas |
| `renderAdminTable()` | Renderiza tabla con todos los registros |
| `filterAdminTable()` | Filtra tabla por texto de búsqueda |
| `openEditModal(index)` | Abre modal de edición con datos precargados |
| `closeEditModal()` | Cierra modal de edición |
| `saveEditedRecord()` | POST de actualización al API |
| `openDeleteModal(index)` | Abre modal de confirmación de eliminación |
| `closeDeleteModal()` | Cierra modal de eliminación |
| `confirmDelete()` | POST de eliminación al API |

#### Funciones Auxiliares:

| Función | Descripción |
|---|---|
| `formatDateCell(val)` | Convierte `2026-02-25T18:05:12.000Z` → `2026-02-25` |
| `escapeHtml(str)` | Escapa caracteres HTML para prevenir XSS |

---

### 4.5 `google-apps-script.js`

Código backend para Google Apps Script. Contiene instrucciones de instalación (líneas 1-76) y el código ejecutable (líneas 77-460).

#### Configuración:
- **Spreadsheet ID**: `1qYS5TvPPpKJPcFDgYRm81ja3GgtNDCpwIExAzQqN714`
- **Hoja**: Primera hoja del spreadsheet (`getSheets()[0]`)
- **Propiedades del script** (no están en el código): `ADMIN_PASSWORD` (ver 6.7) y `CARPETA_FOTOS_ID` (la crea `configurarFotos()`, ver 6.8)

#### Estructura de columnas en Google Sheets:

| Columna | Letra | Header | Tipo de dato |
|---|---|---|---|
| 1 | A | Fecha Registro | Date (auto-generada) |
| 2 | B | Tipo | Texto (MIEMBRO/VISITA) |
| 3 | C | Iglesia Origen | Texto |
| 4 | D | Nombre | Texto |
| 5 | E | Apellido | Texto |
| 6 | F | Fecha Nacimiento | Texto (yyyy-MM-dd) |
| 7 | G | Estado Civil | Texto |
| 8 | H | Dirección | Texto |
| 9 | I | Comuna | Texto |
| 10 | J | Profesión | Texto |
| 11 | K | Hijos | Texto (nombres separados por coma) |
| 12 | L | Bautizado | Texto (Sí/No) |
| 13 | M | Fecha Conversión | Texto (ej: "Enero 2010") |
| 14 | N | Teléfono | Texto (ej: "+56 912345678"; se guarda con apóstrofo, ver `comoTexto`) |
| 15 | O | Email | Texto |
| 16 | P | Ministerio | Texto (solo miembros) |
| 17 | Q | Motivo de Oración | Texto |
| 18 | R | Foto | ID del archivo en Drive (no editar a mano) |

#### Función `doPost(e)`:

Maneja 6 tipos de acciones según el campo `action` del JSON recibido. **Todas las que llevan `action` exigen el campo `password`**; solo crear un registro es público. Una acción desconocida se rechaza.

| Acción | Campo `action` | Parámetros | Descripción |
|---|---|---|---|
| Listar | `'getAll'` | `password` | Retorna todos los registros con headers |
| Ver foto | `'getFoto'` | `password`, `row`, `nombre`, `apellido`, `fotoId` | Retorna la foto en base64 |
| Cambiar foto | `'setFoto'` | Los anteriores, `foto`, `consentimientoFoto` | Agrega, reemplaza o quita (si `foto` viene vacía) |
| Eliminar | `'delete'` | `password`, `row` (número de fila) | Elimina la fila indicada |
| Editar | `'update'` | `password`, `row`, `values` (array) | Reemplaza los valores de la fila |
| Crear | (ninguno/defecto) | Todos los campos del formulario | Agrega nueva fila con `appendRow` |

**Proceso de creación de registro:**
1. Construye `fechaConversion` combinando mes (nombre) + año
2. Construye `hijos` como string separado por comas, o "No tiene"
3. Formatea `bautizado` como "Sí" o "No"
4. Pasa el teléfono por `comoTexto()` para que Sheets no lo interprete como fórmula
5. Ejecuta `appendRow` con 18 valores (A-R)

> En la acción `update` también se aplica `comoTexto()` al Teléfono (índice 13), para que editar desde el panel admin no reintroduzca el error.

#### Fotos en Google Drive:

- `configurarFotos()` se ejecuta a mano **una vez**, antes de implementar: pide permiso de Drive, crea la carpeta privada "Fotos Censo Iglesia (privado)", guarda su ID en la propiedad `CARPETA_FOTOS_ID` y escribe el encabezado R1.
- `guardarFoto()` exige la autorización, acepta solo JPEG de hasta ~1,5 MB y anota la fecha de autorización en la descripción del archivo.
- Si la foto falla al registrarse, los demás datos se guardan igual y la respuesta trae `foto: 'error'`.
- `getFoto` y `setFoto` se rechazan si la fila ya no corresponde a la persona que mostraba el panel.
- Al eliminar un registro, o cambiar o quitar su foto, el archivo anterior va a la papelera de Drive.

#### Funciones de apoyo del backend:

| Función | Descripción |
|---|---|
| `rechazarSiNoEsAdmin(password)` | Retorna `null` si la contraseña es correcta, o la respuesta de error |
| `respuestaJson(objeto)` | Arma la respuesta JSON |
| `obtenerRegistros(sheet)` | Responde la acción `getAll` |
| `obtenerFoto(sheet, data)` / `cambiarFoto(sheet, data)` | Responden `getFoto` y `setFoto` |
| `filaCoincide(sheet, data)` | Comprueba que la fila siga siendo la misma persona y foto |
| `enviarFotoAPapelera(fotoId)` | Envía una foto a la papelera; si falla, solo lo registra |

#### Función `comoTexto(valor)`:

Antepone un apóstrofo (`'`) a los valores que empiezan con `+`, `-`, `=` o `@`. Sin esto, Sheets interpreta `+56 912345678` como fórmula y la celda muestra error. El apóstrofo no se ve en la celda y `getValues()` no lo devuelve, así que el panel admin muestra el número tal cual.

#### Función `repararTelefonos()` (uso manual, una sola vez):

Recorre la columna N y, en cada celda que contenga una fórmula con forma de teléfono (ej: `=+56 912345678`), reescribe el número como texto. Las demás celdas no se modifican. Para ejecutarla: en el editor de Apps Script elegir `repararTelefonos` en el menú de funciones → **Ejecutar**, y revisar el **Registro de ejecución** (muestra cada fila reparada y el total).

**Respuesta JSON:**
```javascript
{ result: 'success' }                          // Éxito
{ result: 'success', message: '...' }          // Éxito con mensaje
{ result: 'error', message: '...' }            // Error con detalle
{ result: 'error', code: 'NO_AUTORIZADO', message: '...' }   // Contraseña incorrecta
{ result: 'error', code: 'SIN_CONFIGURAR', message: '...' }  // Falta la propiedad ADMIN_PASSWORD
```

#### Función `doGet(e)`:

Público. Solo retorna `{ status: 'ok', message: 'Censo API activa' }`; nunca entrega registros.

**Formato de respuesta de la acción `getAll` (vía `doPost`):**
```javascript
{
    result: 'success',
    headers: ['Fecha Registro', 'Tipo', ...],    // Array de 18 strings
    data: [
        {
            rowNumber: 2,                         // Número de fila en la hoja (1-indexed)
            values: ['2026-02-25', 'MIEMBRO', ...] // Array de 18 valores
        },
        // ...
    ]
}
```

> Los valores `Date` se formatean automáticamente a `yyyy-MM-dd` usando `Utilities.formatDate()`.

---

## 5. Flujos de la Aplicación

### 5.1 Flujo de Registro

```
Bienvenida → [Clic "Registrar"]
    → Paso 1 (Info Personal) → [Validar] → [Siguiente]
    → Paso 2 (Contacto y Familia) → [Validar] → [Siguiente]
    → Paso 3 (Vida Espiritual) → [Validar] → [Enviar]
    → Loading → fetch POST a Google Apps Script
        → (si hay foto) Se guarda en Drive antes de agregar la fila
        → Éxito: Pantalla de éxito → Auto-retorno a Bienvenida (4s)
        → Éxito, pero la foto falló: Pantalla de éxito con aviso (8s)
        → Error: Pantalla de error → [Reintentar] o [Volver]
```

### 5.2 Flujo de Administración

El panel de administración se encuentra en una **URL separada**: `/admin.html`

```
Navegar a /admin.html
    → Pantalla de Login (centrada) → [Ingresar contraseña]
        → Incorrecto: Mensaje de error
        → Correcto: Dashboard
            → Carga datos vía POST action=getAll (con contraseña)
            → Renderiza estadísticas (Total / Miembros / Visitas)
            → Renderiza tabla con todos los registros
            → [Buscar]: Filtra tabla en tiempo real
            → [Ver ficha]: Datos y foto → POST action=getFoto
                → [Tomar foto / Elegir imagen / Quitar foto]: Confirmar → POST action=setFoto
            → [Editar]: Modal con campos editables → POST action=update
            → [Eliminar]: Modal confirmación → POST action=delete
            → [Actualizar]: Recarga datos
            → [Salir]: Redirige a index.html
        → [Cancelar]: Redirige a index.html
```

### 5.3 Estrategia de Envío (Fetch)

1. **Intento 1**: `fetch` normal con `redirect: 'follow'`
   - Si la respuesta es JSON válida con `result: 'success'` → éxito
   - Si es JSON con error → muestra error
   - Si no es JSON pero `response.ok` → éxito

2. **Intento 2 (fallback)**: Si el intento 1 falla por CORS, reintenta con `mode: 'no-cors'`
   - No se puede verificar la respuesta → asume éxito

> El respaldo `no-cors` solo se usa al crear registros. Las acciones de administración no lo usan, porque necesitan leer la respuesta.

---

## 6. Configuración e Instalación

### 6.1 Requisitos del Frontend

- Navegador web moderno (Chrome, Firefox, Edge, Safari)
- Servidor HTTP para servir los archivos estáticos

### 6.2 Levantar el servidor local

```bash
cd "Censo Iglesia"
python -m http.server 8080
```

Acceder a: `http://localhost:8080`

### 6.3 Configuración de Google Apps Script

1. Abrir la hoja de cálculo en Google Sheets
2. Ir a **Extensiones → Apps Script**
3. Pegar el código desde `google-apps-script.js` (desde la línea `function doPost(e)` en adelante)
4. Guardar (Ctrl+S)
5. **Implementar → Nueva implementación**:
   - Tipo: Aplicación web
   - Ejecutar como: Tu cuenta
   - Acceso: Cualquier persona
6. Copiar la URL generada
7. Pegarla en `js/app.js` → variable `GOOGLE_SCRIPT_URL`
8. Definir la contraseña del panel (ver 6.7)
9. Activar las fotos (ver 6.8) y publicar una nueva versión (ver 6.6)

### 6.4 Encabezados de la Hoja de Cálculo (Fila 1)

```
A: Fecha Registro    F: Fecha Nacimiento   K: Hijos
B: Tipo              G: Estado Civil       L: Bautizado
C: Iglesia Origen    H: Dirección          M: Fecha Conversión
D: Nombre            I: Comuna             N: Teléfono
E: Apellido          J: Profesión          O: Email
                                           P: Ministerio
                                           Q: Motivo de Oración
                                           R: Foto
```

### 6.5 Hoja de Cálculo en Uso

- **Nombre** (según instrucciones de instalación): "Censo Iglesia Echaurren 80"
- **Carpeta**: "catastro Hermanos-Visitas"
- **Cuenta dueña**: contacto@icech80.cl
- **Enlace directo**: https://docs.google.com/spreadsheets/d/1qYS5TvPPpKJPcFDgYRm81ja3GgtNDCpwIExAzQqN714/edit
- El script usa siempre la **primera pestaña** de la hoja.

### 6.6 Actualizar el Apps Script (sin cambiar la URL)

Cada vez que se modifique `google-apps-script.js`:

1. Abrir la hoja → **Extensiones → Apps Script**
2. Reemplazar el código por el de `google-apps-script.js` (desde `function doPost(e)` en adelante, línea 77)
3. Guardar (Ctrl+S)
4. **Implementar → Administrar implementaciones** → ícono de lápiz (Editar)
5. En **Versión**, elegir **Nueva versión** → **Implementar**

> **Importante**: No usar "Nueva implementación" para actualizar, porque genera una URL distinta y habría que cambiar `GOOGLE_SCRIPT_URL` en `js/app.js`.

> Si un cambio afecta a backend y frontend, publicar primero el Apps Script y después hacer `git push`.

### 6.7 Contraseña del Panel Admin

1. En Apps Script: **Configuración del proyecto (⚙) → Propiedades de la secuencia de comandos**
2. Agregar o editar la propiedad `ADMIN_PASSWORD` con la contraseña elegida y guardar

El cambio rige de inmediato, sin volver a implementar. Si la propiedad no existe, el panel queda bloqueado. **No escribir la contraseña en el código ni en este documento**: el repositorio es público.

### 6.8 Activar las Fotos (una sola vez)

1. En Apps Script, en el menú de funciones junto a **Depurar**, elegir `configurarFotos` (no `doPost`)
2. Presionar **Ejecutar** y autorizar el acceso a Google Drive con la cuenta contacto@icech80.cl
   - Si Google avisa que la aplicación no está verificada: **Configuración avanzada → Ir a (nombre del proyecto)**
3. Confirmar que el registro de ejecución diga `Listo. Carpeta de fotos: ...`
4. Publicar una nueva versión (ver 6.6)

La carpeta "Fotos Censo Iglesia (privado)" no debe compartirse. Ejecutar la función de nuevo no crea otra carpeta.

### 6.9 Problemas Frecuentes

| Síntoma | Causa y solución |
|---|---|
| El registro de ejecución solo dice "Se inició" y "Se completó" | Se ejecutó otra función (ej: `doPost`). Elegir `configurarFotos` en el menú. No se daña nada |
| "Falta configurar la propiedad ADMIN_PASSWORD" al entrar al panel | Crear la propiedad (ver 6.7) |
| El formulario avisa que la foto no se pudo guardar | Falta ejecutar `configurarFotos`, autorizar Drive o publicar la nueva versión. El detalle está en Apps Script → **Ejecuciones** |
| "El registro cambió..." en la ficha | La hoja se modificó después de cargar el panel. Cerrar la ficha y presionar **Actualizar** |
| Un campo nuevo no llega a la hoja | El Apps Script publicado es antiguo: repetir 6.6 con **Nueva versión** |
| "La cámara está bloqueada" en el computador | Se negó el permiso. Permitir la cámara desde el ícono junto a la dirección, o usar "Elegir imagen" |
| La cámara del computador no abre al probar en local | El navegador solo la permite en `https` o `http://localhost`, no al abrir el archivo directamente ni por IP |
| El sitio muestra la versión anterior | Esperar 1-2 minutos y recargar con Ctrl+F5 |
| El teléfono aparece como error en la hoja | Ejecutar `repararTelefonos` una vez |

---

## 7. Seguridad

| Aspecto | Implementación |
|---|---|
| Contraseña Admin | Propiedad `ADMIN_PASSWORD` de Apps Script; el backend la valida en cada listado, edición, eliminación y operación con fotos |
| Prevención XSS | `escapeHtml()` en todas las inserciones dinámicas de HTML |
| CORS | Google Apps Script maneja CORS; fallback a `no-cors` si falla |
| Validación de email | Regex del lado del cliente |
| Validación de teléfono | Regex del lado del cliente (7-15 dígitos) |
| Fotos | Carpeta privada de Drive, sin enlaces públicos; solo se ven en el panel con contraseña. No compartir la carpeta |
| Autorización de fotos | Casilla obligatoria si hay foto; el backend también la exige y anota la fecha en la descripción del archivo |
| Datos sensibles | El censo guarda datos religiosos, motivos de oración y fotos: limitar quién conoce la contraseña y quién accede a la hoja |
| Google Apps Script | Validación de rango de filas antes de editar/eliminar |

> **Nota**: La contraseña antigua, que estaba en `app.js`, sigue visible en el historial público de Git. No reutilizarla.

---

## 8. Guía para Agregar un Nuevo Campo

Para agregar un nuevo campo al formulario, se deben modificar 4 archivos:

### Paso 1: `index.html`
Agregar el HTML del campo dentro del paso correspondiente (`step1`, `step2` o `step3`), dentro de `<div class="form-grid">`.

### Paso 2: `css/styles.css`
Agregar estilos si el campo tiene un diseño especial (ej: grupo de inputs combinados).

### Paso 3: `js/app.js`
1. Agregar validación en `validateStepN()` si el campo es requerido
2. Agregar el campo en `collectFormData()`
3. Agregar limpieza en `resetForm()`
4. Actualizar los índices de `dateColumns` en `openEditModal()` si cambia el orden de columnas
5. La foto (R) debe seguir siendo la última columna visible para `openEditModal()`, `saveEditedRecord()` y `openFicha()`, que recorren solo hasta `COLUMNA_FOTO`. Si el campo nuevo va antes de la foto, mover también la columna en la hoja y actualizar `COLUMNA_FOTO` (17 en `app.js`, que cuenta desde 0; 18 en Apps Script, que cuenta desde 1)

### Paso 4: `google-apps-script.js`
1. Agregar el campo en el `appendRow` de la sección "NUEVO REGISTRO"
2. Actualizar el número de columnas en los `getRange` de `obtenerRegistros` (actualmente 18) y el `slice(0, 17)` de la acción `update`
3. Actualizar las instrucciones de encabezados en los comentarios

### Paso 5: Google Sheets
1. Agregar el encabezado en la fila 1, en la nueva columna
2. Reimplementar el Apps Script como **nueva versión**

---

## 9. Códigos de País Disponibles (Teléfono)

| Bandera | País | Código |
|---|---|---|
| 🇨🇱 | Chile | +56 |
| 🇦🇷 | Argentina | +54 |
| 🇧🇴 | Bolivia | +591 |
| 🇧🇷 | Brasil | +55 |
| 🇨🇴 | Colombia | +57 |
| 🇪🇨 | Ecuador | +593 |
| 🇲🇽 | México | +52 |
| 🇵🇪 | Perú | +51 |
| 🇵🇾 | Paraguay | +595 |
| 🇺🇾 | Uruguay | +598 |
| 🇻🇪 | Venezuela | +58 |
| 🇭🇹 | Haití | +509 |
| 🇺🇸 | Estados Unidos | +1 |
| 🇪🇸 | España | +34 |

---

## 10. Comunas Disponibles

Santiago, Providencia, Las Condes, Ñuñoa, Macul, La Florida, Puente Alto, Maipú, San Bernardo, La Granja, San Ramón, La Pintana, El Bosque, San Miguel, La Cisterna, Pedro Aguirre Cerda, Lo Espejo, Cerrillos, Estación Central, Quinta Normal, Lo Prado, Pudahuel, Cerro Navia, Renca, Quilicura, Independencia, Recoleta, Conchalí, Huechuraba, Vitacura, Lo Barnechea, La Reina, Peñalolén, San Joaquín, **Otra**.

---

## 11. Tecnologías Utilizadas

| Tecnología | Uso |
|---|---|
| HTML5 | Estructura de la aplicación |
| CSS3 | Estilos, animaciones, diseño responsivo |
| JavaScript (ES5) | Lógica del frontend |
| Google Apps Script | Backend (API REST) |
| Google Sheets | Base de datos |
| Google Drive | Almacenamiento privado de fotos |
| Google Fonts | Tipografías (Inter, Playfair Display) |
| Material Icons | Iconografía |
| Fetch API | Comunicación HTTP con el backend |

---

## 12. Historial de Versiones

| Fecha | Cambio |
|---|---|
| 2026-02-26 | Versión inicial con formulario 3 pasos, 13 columnas (A-M) |
| 2026-02-26 | Pantalla de bienvenida con logo y botón "Registrar" |
| 2026-02-26 | Botón "Salir" durante el registro |
| 2026-02-26 | Favicon con fondo blanco, título "Registro ICECH" |
| 2026-02-26 | Panel de administración con login, estadísticas, tabla CRUD |
| 2026-02-26 | Formato de fechas yyyy-MM-dd con date picker en edición |
| 2026-02-26 | Campos Teléfono (con código de país y bandera) y Email (con validación regex) |
| 2026-02-26 | Divisiones verticales entre columnas en la tabla admin |
| 2026-02-26 | Documentación técnica completa |
| 2026-03-05 | Panel admin movido a URL separada (`admin.html`), botón "Admin" eliminado de bienvenida |
| 2026-03-05 | Repositorio subido a GitHub, deploy con GitHub Pages |
| 2026-03-05 | Paso 1: campos aparecen condicionalmente tras seleccionar Miembro/Visita |
| 2026-11-27 | Paso 3: campo "¿Pertenece a algún Ministerio?" (solo miembros), columna P |
| 2026-11-27 | Teléfono guardado como texto (`comoTexto`) para evitar error de fórmula en Sheets; función `repararTelefonos()` para registros antiguos |
| 2027-01-01 | La contraseña del panel admin se valida en el backend; listar, editar y eliminar exigen contraseña |
| 2027-01-01 | El año máximo de conversión se calcula automáticamente |
| 2027-01-01 | Visitas: solo nombre y apellido obligatorios. Campo "Motivo de Oración" (ambos tipos), columna Q |
| 2027-01-01 | Foto opcional con autorización (carpeta privada de Drive), ficha en el panel admin, columna R |
| 2027-01-01 | "Tomar foto" también usa la cámara del computador |

---

## 13. Repositorio y Deploy

### 13.1 Repositorio GitHub

- **URL**: https://github.com/icech80/registroicech
- **Cuenta**: icech80
- **Rama principal**: `master`
- **Visibilidad**: Público

### 13.2 Sitio en Producción (GitHub Pages)

- **URL pública**: https://icech80.github.io/registroicech/
- **Panel admin**: https://icech80.github.io/registroicech/admin.html
- **Fuente**: Rama `master`, directorio raíz (`/`)

### 13.3 Archivos Excluidos (`.gitignore`)

```
Thumbs.db, Desktop.ini, .DS_Store    # Archivos de sistema
.vscode/                             # Configuración del editor
github-recovery-codes.txt            # Códigos de recuperación (sensible)
*.crt                                # Certificados
*.log                                # Logs
```

### 13.4 Comandos Git para Futuros Cambios

```bash
# Ver estado de cambios
git status

# Agregar los archivos modificados (solo los que ya están en el repositorio)
git add -u

# Agregar un archivo nuevo, indicando su nombre
git add nombre-del-archivo

# Hacer commit con mensaje descriptivo
git commit -m "Descripción del cambio"

# Subir cambios a GitHub (se actualiza GitHub Pages automáticamente)
git push

# Ver historial de commits
git log --oneline
```

> **Nota**: Al hacer `git push`, GitHub Pages se actualiza automáticamente en 1-2 minutos.

> **No usar `git add .`**: subiría cualquier archivo que esté en la carpeta. El repositorio es público y GitHub rechaza archivos de más de 100 MB.

---

*Documento actualizado el 1 de enero de 2027.*
*Iglesia Cristiana Echaurren 80 — Santiago, Chile.*
