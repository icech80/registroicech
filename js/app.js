/**
 * ========================================
 * CENSO IGLESIA CRISTIANA ECHAURREN 80
 * Lógica del formulario multi-step
 * ========================================
 */

// =============================================
// URL del Google Apps Script (PEGAR AQUÍ LA URL)
// =============================================
var GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxh8OdJZsbpFx2A6wN0aXNDLCzLG9BZJaFgzhA0ys4CInw19amjPKdTSnfIskmeATNf/exec';

// Estado actual del formulario
let currentStep = 1;
const totalSteps = 3;
let tieneHijos = null;
let esBautizado = null;
let tipoAsistente = null;
var fotoRegistro = '';     // Foto reducida (data URL JPEG), vacía si no hay
var fotoSeleccionId = 0;   // Descarta reducciones que quedaron obsoletas

// Inicialización
document.addEventListener('DOMContentLoaded', function () {
    initDateLimits();
    initInputListeners();
    initCamara();
});

/**
 * Inicia el flujo de registro desde la pantalla de bienvenida.
 */
function startRegistration() {
    // Ocultar welcome
    document.getElementById('stepWelcome').classList.remove('active');
    document.getElementById('stepWelcome').style.display = 'none';

    // Mostrar progress bar y formulario
    document.getElementById('progressContainer').style.display = '';
    document.getElementById('formContainer').style.display = '';

    // Activar paso 1
    document.getElementById('step1').classList.add('active');
    document.querySelector('.progress-step[data-step="1"]').classList.add('active');
    currentStep = 1;
    updateProgressBar();

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * Sale del proceso de registro y regresa a la pantalla de bienvenida.
 */
function exitRegistration() {
    resetForm();
    goToWelcome();
}

/**
 * Regresa a la pantalla de bienvenida.
 */
function goToWelcome() {
    // Ocultar formulario y progress
    document.getElementById('progressContainer').style.display = 'none';
    document.getElementById('formContainer').style.display = 'none';

    // Mostrar welcome
    var welcome = document.getElementById('stepWelcome');
    welcome.style.display = '';
    welcome.classList.add('active');

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * Establece los límites de fecha para los campos de calendario.
 */
function initDateLimits() {
    const today = new Date().toISOString().split('T')[0];
    const fechaNac = document.getElementById('fechaNacimiento');
    if (fechaNac) {
        fechaNac.setAttribute('max', today);
    }

    // Año de conversión: como máximo, el año actual
    var anioConversion = document.getElementById('anioConversion');
    if (anioConversion) {
        anioConversion.max = new Date().getFullYear();
    }
}

/**
 * Agrega listeners para limpiar errores al escribir.
 */
function initInputListeners() {
    var inputs = document.querySelectorAll('.form-input, .form-select');
    for (var i = 0; i < inputs.length; i++) {
        inputs[i].addEventListener('input', function () {
            clearFieldError(this);
        });
        inputs[i].addEventListener('change', function () {
            clearFieldError(this);
        });
    }
}

/**
 * Limpia el estado de error de un campo.
 * @param {HTMLElement} field - El campo del formulario.
 */
function clearFieldError(field) {
    field.classList.remove('error');
    var errorEl = document.getElementById(field.id + 'Error');
    if (errorEl) {
        errorEl.classList.remove('visible');
    }
}

/**
 * Muestra un error en un campo específico.
 * @param {string} fieldId - ID del campo.
 * @param {string} message - Mensaje de error (opcional).
 */
function showFieldError(fieldId, message) {
    var field = document.getElementById(fieldId);
    var errorEl = document.getElementById(fieldId + 'Error');
    if (field) {
        field.classList.add('error');
    }
    if (errorEl) {
        if (message) {
            errorEl.textContent = message;
        }
        errorEl.classList.add('visible');
    }
}

// ========================================
// NAVEGACIÓN ENTRE PASOS
// ========================================

/**
 * Avanza al paso indicado, validando el paso actual.
 * @param {number} step - Número del paso destino.
 */
function nextStep(step) {
    if (!validateCurrentStep()) {
        return;
    }
    goToStep(step);
}

/**
 * Retrocede al paso indicado sin validación.
 * @param {number} step - Número del paso destino.
 */
function prevStep(step) {
    goToStep(step);
}

/**
 * Navega al paso indicado y actualiza la UI.
 * @param {number} step - Número del paso destino.
 */
function goToStep(step) {
    // Ocultar paso actual
    var currentEl = document.getElementById('step' + currentStep);
    if (currentEl) {
        currentEl.classList.remove('active');
    }

    // Mostrar nuevo paso
    var nextEl = document.getElementById('step' + step);
    if (nextEl) {
        nextEl.classList.add('active');
    }

    // Actualizar estado de pasos completados
    var progressSteps = document.querySelectorAll('.progress-step');
    for (var i = 0; i < progressSteps.length; i++) {
        var stepNum = parseInt(progressSteps[i].getAttribute('data-step'));
        progressSteps[i].classList.remove('active', 'completed');

        if (stepNum === step) {
            progressSteps[i].classList.add('active');
        } else if (stepNum < step) {
            progressSteps[i].classList.add('completed');
            // Cambiar icono a check
            var circle = progressSteps[i].querySelector('.progress-step__circle .material-icons-outlined');
            circle.textContent = 'check';
        }
    }

    currentStep = step;
    updateProgressBar();

    // Scroll suave hacia arriba
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * Actualiza el ancho de la barra de progreso.
 */
function updateProgressBar() {
    var fill = document.getElementById('progressFill');
    if (fill) {
        var percentage = (currentStep / totalSteps) * 100;
        fill.style.width = percentage + '%';
    }
}

// ========================================
// VALIDACIONES
// ========================================

/**
 * Valida los campos del paso actual.
 * @returns {boolean} true si todos los campos requeridos son válidos.
 */
function validateCurrentStep() {
    var isValid = true;

    if (currentStep === 1) {
        isValid = validateStep1();
    } else if (currentStep === 2) {
        isValid = validateStep2();
    } else if (currentStep === 3) {
        isValid = validateStep3();
    }

    return isValid;
}

/**
 * Valida los campos del Paso 1: Información Personal.
 */
function validateStep1() {
    var isValid = true;

    if (tipoAsistente === null) {
        showFieldError('tipoAsistente');
        isValid = false;
    }

    var nombre = document.getElementById('nombre');
    if (!nombre.value.trim()) {
        showFieldError('nombre');
        isValid = false;
    }

    var apellido = document.getElementById('apellido');
    if (!apellido.value.trim()) {
        showFieldError('apellido');
        isValid = false;
    }

    var fechaNac = document.getElementById('fechaNacimiento');
    if (tipoAsistente === 'MIEMBRO' && !fechaNac.value) {
        showFieldError('fechaNacimiento');
        isValid = false;
    }

    var estadoCivil = document.getElementById('estadoCivil');
    if (tipoAsistente === 'MIEMBRO' && !estadoCivil.value) {
        showFieldError('estadoCivil');
        isValid = false;
    }

    // La foto es opcional, pero si se agrega requiere autorización
    if (fotoRegistro && !document.getElementById('fotoConsentimiento').checked) {
        showFieldError('fotoConsentimiento');
        isValid = false;
    }

    return isValid;
}

/**
 * Valida los campos del Paso 2: Contacto y Familia.
 */
function validateStep2() {
    var isValid = true;

    var direccion = document.getElementById('direccion');
    if (tipoAsistente === 'MIEMBRO' && !direccion.value.trim()) {
        showFieldError('direccion');
        isValid = false;
    }

    var comuna = document.getElementById('comuna');
    if (tipoAsistente === 'MIEMBRO' && !comuna.value) {
        showFieldError('comuna');
        isValid = false;
    }

    // Validar teléfono (opcional pero si se ingresa debe ser válido)
    var telefono = document.getElementById('telefono');
    if (telefono.value.trim()) {
        var telefonoClean = telefono.value.trim().replace(/[\s\-\(\)]/g, '');
        if (!/^\d{7,15}$/.test(telefonoClean)) {
            showFieldError('telefono');
            isValid = false;
        }
    }

    // Validar email con expresión regular
    var email = document.getElementById('email');
    if (email.value.trim()) {
        var emailRegex = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(email.value.trim())) {
            showFieldError('email');
            isValid = false;
        }
    }

    return isValid;
}

/**
 * Valida los campos del Paso 3: Vida Espiritual.
 */
function validateStep3() {
    var isValid = true;

    if (tipoAsistente === 'MIEMBRO' && esBautizado === null) {
        showFieldError('bautizado');
        isValid = false;
    }

    return isValid;
}

// ========================================
// TOGGLE: TIPO ASISTENTE (MIEMBRO / VISITA)
// ========================================

/**
 * Ajusta los campos que solo son obligatorios para miembros:
 * a las visitas solo se les exige nombre y apellido.
 * @param {boolean} esMiembro
 */
function actualizarObligatorios(esMiembro) {
    var asteriscos = document.querySelectorAll('.solo-miembro');
    for (var i = 0; i < asteriscos.length; i++) {
        asteriscos[i].style.display = esMiembro ? '' : 'none';
    }
    var opcionales = document.querySelectorAll('.solo-visita');
    for (var j = 0; j < opcionales.length; j++) {
        opcionales[j].style.display = esMiembro ? 'none' : '';
    }

    var campos = ['fechaNacimiento', 'estadoCivil', 'direccion', 'comuna', 'bautizado'];
    for (var k = 0; k < campos.length; k++) {
        var campo = document.getElementById(campos[k]);
        if (campo.type !== 'hidden') {
            campo.required = esMiembro;
        }
        clearFieldError(campo);
    }
}

/**
 * Activa/desactiva el tipo de asistente y muestra el campo de iglesia de origen si es visita.
 * @param {string} value - 'MIEMBRO' o 'VISITA'.
 */
function toggleTipoAsistente(value) {
    tipoAsistente = value;
    var btnMiembro = document.getElementById('tipoMiembro');
    var btnVisita = document.getElementById('tipoVisita');
    var container = document.getElementById('iglesiaOrigenContainer');
    var step1Fields = document.getElementById('step1Fields');
    var hidden = document.getElementById('tipoAsistente');
    var errorEl = document.getElementById('tipoAsistenteError');

    btnMiembro.classList.remove('active', 'active-yes');
    btnVisita.classList.remove('active', 'active-yes');

    // Mostrar los campos restantes del paso 1
    step1Fields.style.display = '';
    step1Fields.style.animation = 'none';
    step1Fields.offsetHeight;
    step1Fields.style.animation = '';

    actualizarObligatorios(value === 'MIEMBRO');

    // Campo Ministerio (paso 3): solo para miembros
    var ministerioContainer = document.getElementById('ministerioContainer');
    if (ministerioContainer) {
        ministerioContainer.style.display = (value === 'MIEMBRO') ? 'block' : 'none';
    }

    if (value === 'MIEMBRO') {
        btnMiembro.classList.add('active-yes');
        container.style.display = 'none';
    } else {
        btnVisita.classList.add('active-yes');
        container.style.display = 'block';
        container.style.animation = 'none';
        container.offsetHeight;
        container.style.animation = '';
    }

    hidden.value = value;

    if (errorEl) {
        errorEl.classList.remove('visible');
    }
}

// ========================================
// TOGGLE: HIJOS
// ========================================

/**
 * Activa/desactiva la sección de hijos.
 * @param {boolean} value - true si tiene hijos, false si no.
 */
function toggleHijos(value) {
    tieneHijos = value;
    var container = document.getElementById('hijosContainer');
    var btnSi = document.getElementById('hijosSi');
    var btnNo = document.getElementById('hijosNo');

    btnSi.classList.remove('active', 'active-yes');
    btnNo.classList.remove('active');

    if (value) {
        btnSi.classList.add('active-yes');
        container.style.display = 'block';
        container.style.animation = 'none';
        // Forzar reflow para reiniciar la animación
        container.offsetHeight;
        container.style.animation = '';
    } else {
        btnNo.classList.add('active');
        container.style.display = 'none';
    }
}

/**
 * Agrega un campo nuevo para ingresar nombre de hijo.
 */
function addHijo() {
    var container = document.getElementById('hijosFields');
    var count = container.querySelectorAll('.hijo-field').length + 1;

    var div = document.createElement('div');
    div.className = 'hijo-field';
    div.innerHTML =
        '<input type="text" name="hijo_' + count + '" class="form-input" placeholder="Nombre del hijo/a">' +
        '<button type="button" class="btn-icon btn-icon--remove" onclick="removeHijo(this)" title="Eliminar">' +
        '<span class="material-icons-outlined">remove_circle</span>' +
        '</button>';

    container.appendChild(div);
    // Focus en el nuevo campo
    div.querySelector('input').focus();
}

/**
 * Elimina un campo de hijo.
 * @param {HTMLElement} btn - Botón que disparó la acción.
 */
function removeHijo(btn) {
    var container = document.getElementById('hijosFields');
    var fields = container.querySelectorAll('.hijo-field');

    // Mantener al menos un campo
    if (fields.length > 1) {
        btn.closest('.hijo-field').remove();
    } else {
        // Si es el último, solo limpiar el input
        fields[0].querySelector('input').value = '';
    }
}

// ========================================
// FOTO
// ========================================

/**
 * Reduce una imagen a 800 px por lado como máximo y la convierte a JPEG.
 * Al redibujarla también se eliminan los metadatos (como la ubicación GPS).
 * @param {File} file
 * @returns {Promise<string>} data URL JPEG.
 */
function reducirFoto(file) {
    return new Promise(function (resolve, reject) {
        var url = URL.createObjectURL(file);
        var img = new Image();
        img.onload = function () {
            URL.revokeObjectURL(url);
            var escala = Math.min(1, 800 / Math.max(img.naturalWidth, img.naturalHeight));
            var canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.naturalWidth * escala));
            canvas.height = Math.max(1, Math.round(img.naturalHeight * escala));
            var ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            var dataUrl = canvas.toDataURL('image/jpeg', 0.8);
            if (dataUrl.indexOf('data:image/jpeg;base64,') === 0) {
                resolve(dataUrl);
            } else {
                reject(new Error('No se pudo convertir la imagen'));
            }
        };
        img.onerror = function () {
            URL.revokeObjectURL(url);
            reject(new Error('Formato de imagen no compatible'));
        };
        img.src = url;
    });
}

/**
 * Procesa la foto elegida en el formulario y muestra la vista previa.
 * @param {HTMLInputElement} input
 */
function seleccionarFoto(input) {
    var file = input.files[0];
    input.value = ''; // permite volver a elegir el mismo archivo
    if (file) procesarFotoRegistro(file);
}

/**
 * Reduce la foto del formulario, venga de un archivo o de la cámara del computador.
 * @param {Blob} file
 */
function procesarFotoRegistro(file) {
    quitarFoto();
    var seleccion = fotoSeleccionId;
    reducirFoto(file).then(function (dataUrl) {
        if (seleccion !== fotoSeleccionId) return;
        fotoRegistro = dataUrl;
        document.getElementById('fotoPreview').src = dataUrl;
        document.getElementById('fotoPreview').style.display = '';
        document.getElementById('fotoQuitar').style.display = '';
        document.getElementById('fotoConsentimientoContainer').style.display = '';
    }).catch(function () {
        if (seleccion !== fotoSeleccionId) return;
        showFieldError('foto', 'No se pudo leer la imagen. Intente con otra foto (JPG o PNG).');
    });
}

/**
 * Quita la foto del formulario. La autorización vale solo para la foto mostrada.
 */
function quitarFoto() {
    fotoSeleccionId++;
    fotoRegistro = '';
    document.getElementById('fotoPreview').removeAttribute('src');
    document.getElementById('fotoPreview').style.display = 'none';
    document.getElementById('fotoQuitar').style.display = 'none';
    document.getElementById('fotoConsentimientoContainer').style.display = 'none';
    document.getElementById('fotoConsentimiento').checked = false;
    document.getElementById('fotoConsentimientoError').classList.remove('visible');
    document.getElementById('fotoError').classList.remove('visible');
}

// ========================================
// CÁMARA DEL COMPUTADOR
// ========================================

var camaraStream = null;    // transmisión activa de la cámara
var camaraFoto = null;      // foto capturada, pendiente de confirmar
var camaraDestino = null;   // función que recibe la foto
var camaraAperturaId = 0;   // descarta permisos que llegan con la ventana ya cerrada

/**
 * Indica si es un computador (mouse o touchpad como puntero principal).
 */
function esComputador() {
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

function camaraDisponible() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}

/**
 * En un computador sin soporte de cámara, oculta "Tomar foto":
 * solo abriría el mismo selector de archivos que "Elegir imagen".
 */
function initCamara() {
    if (esComputador() && !camaraDisponible()) {
        var botones = document.querySelectorAll('.btn-camara');
        for (var i = 0; i < botones.length; i++) {
            botones[i].style.display = 'none';
        }
    }
    window.addEventListener('pagehide', cerrarCamara);
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') cerrarCamara();
    });
}

/**
 * Abre la cámara: la del sistema en celulares, o una ventana propia en computadores.
 * @param {string} inputId - Campo de archivo que abre la cámara del celular.
 * @param {Function} destino - Recibe la foto tomada con la cámara del computador.
 */
function tomarFoto(inputId, destino) {
    if (esComputador() && camaraDisponible()) {
        abrirCamara(destino);
    } else {
        document.getElementById(inputId).click();
    }
}

/**
 * Crea la ventana de la cámara la primera vez (la comparten formulario y panel).
 */
function crearModalCamara() {
    if (document.getElementById('camaraModal')) return;
    var modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.id = 'camaraModal';
    modal.style.display = 'none';
    modal.innerHTML =
        '<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="camaraTitulo">' +
          '<div class="modal-header">' +
            '<h3 id="camaraTitulo"><span class="material-icons-outlined">photo_camera</span> Tomar foto</h3>' +
            '<button type="button" class="btn-icon" onclick="cerrarCamara()" title="Cerrar"><span class="material-icons-outlined">close</span></button>' +
          '</div>' +
          '<div class="modal-body">' +
            '<video id="camaraVideo" class="camara-vista" autoplay playsinline muted></video>' +
            '<img id="camaraCaptura" class="camara-vista" alt="Foto capturada">' +
            '<p id="camaraEstado" class="camara-estado" role="status"></p>' +
          '</div>' +
          '<div class="modal-footer">' +
            '<button type="button" class="btn btn--primary" id="camaraCapturar" onclick="capturarCamara()"><span class="material-icons-outlined">photo_camera</span> Capturar</button>' +
            '<button type="button" class="btn btn--primary" id="camaraUsar" onclick="usarFotoCamara()"><span class="material-icons-outlined">check</span> Usar foto</button>' +
            '<button type="button" class="btn btn--secondary" id="camaraRepetir" onclick="repetirCamara()"><span class="material-icons-outlined">refresh</span> Repetir</button>' +
            '<button type="button" class="btn btn--secondary" onclick="cerrarCamara()">Cancelar</button>' +
          '</div>' +
        '</div>';
    document.body.appendChild(modal);
}

/**
 * Muestra la ventana en una de sus vistas.
 * @param {string} vista - 'mensaje', 'vivo' o 'captura'.
 * @param {string} [mensaje]
 */
function mostrarVistaCamara(vista, mensaje) {
    function mostrar(id, visible) {
        document.getElementById(id).style.display = visible ? '' : 'none';
    }
    mostrar('camaraVideo', vista === 'vivo');
    mostrar('camaraCapturar', vista === 'vivo');
    mostrar('camaraCaptura', vista === 'captura');
    mostrar('camaraUsar', vista === 'captura');
    mostrar('camaraRepetir', vista === 'captura');
    mostrar('camaraEstado', vista === 'mensaje');
    document.getElementById('camaraEstado').textContent = mensaje || '';
}

function abrirCamara(destino) {
    crearModalCamara();
    cerrarCamara();
    camaraDestino = destino;
    var apertura = camaraAperturaId;
    mostrarVistaCamara('mensaje', 'Permita el uso de la cámara en el aviso del navegador...');
    document.getElementById('camaraModal').style.display = '';

    navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
    }).then(function (stream) {
        if (apertura !== camaraAperturaId) {
            detenerStream(stream);
            return;
        }
        camaraStream = stream;
        var video = document.getElementById('camaraVideo');
        video.srcObject = stream;
        // Capturar solo cuando ya hay imagen
        document.getElementById('camaraCapturar').disabled = true;
        video.onloadeddata = function () {
            document.getElementById('camaraCapturar').disabled = false;
        };
        mostrarVistaCamara('vivo');
    }).catch(function (error) {
        if (apertura !== camaraAperturaId) return;
        console.error('Error al abrir la cámara:', error);
        var mensaje = 'No se pudo abrir la cámara. Revise que otro programa no la esté usando, o use "Elegir imagen".';
        if (error.name === 'NotAllowedError') {
            mensaje = 'La cámara está bloqueada. Permítala desde el ícono junto a la dirección de la página, o use "Elegir imagen".';
        } else if (error.name === 'NotFoundError') {
            mensaje = 'No se encontró una cámara en este computador. Use "Elegir imagen".';
        }
        mostrarVistaCamara('mensaje', mensaje);
    });
}

function capturarCamara() {
    var video = document.getElementById('camaraVideo');
    if (!video.videoWidth) return;
    var canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    var apertura = camaraAperturaId;
    canvas.toBlob(function (blob) {
        if (apertura !== camaraAperturaId || !blob) return;
        descartarCaptura();
        camaraFoto = blob;
        document.getElementById('camaraCaptura').src = URL.createObjectURL(blob);
        mostrarVistaCamara('captura');
    }, 'image/jpeg', 0.95);
}

function repetirCamara() {
    descartarCaptura();
    mostrarVistaCamara('vivo');
}

function usarFotoCamara() {
    var foto = camaraFoto;
    var destino = camaraDestino;
    cerrarCamara();
    if (foto && destino) destino(foto);
}

function descartarCaptura() {
    var img = document.getElementById('camaraCaptura');
    if (img.src) {
        URL.revokeObjectURL(img.src);
        img.removeAttribute('src');
    }
    camaraFoto = null;
}

function detenerStream(stream) {
    var tracks = stream.getTracks();
    for (var i = 0; i < tracks.length; i++) {
        tracks[i].stop();
    }
}

/**
 * Cierra la ventana y apaga la cámara.
 */
function cerrarCamara() {
    camaraAperturaId++;
    if (camaraStream) {
        detenerStream(camaraStream);
        camaraStream = null;
    }
    camaraDestino = null;
    var modal = document.getElementById('camaraModal');
    if (modal) {
        document.getElementById('camaraVideo').srcObject = null;
        descartarCaptura();
        modal.style.display = 'none';
    }
}

// ========================================
// TOGGLE: BAUTIZADO
// ========================================

/**
 * Activa/desactiva el estado de bautizado.
 * @param {boolean} value - true si es bautizado, false si no.
 */
function toggleBautizado(value) {
    esBautizado = value;
    var btnSi = document.getElementById('bautizadoSi');
    var btnNo = document.getElementById('bautizadoNo');
    var hidden = document.getElementById('bautizado');
    var errorEl = document.getElementById('bautizadoError');

    btnSi.classList.remove('active', 'active-yes');
    btnNo.classList.remove('active');

    if (value) {
        btnSi.classList.add('active-yes');
        hidden.value = 'SI';
    } else {
        btnNo.classList.add('active');
        hidden.value = 'NO';
    }

    // Limpiar error
    if (errorEl) {
        errorEl.classList.remove('visible');
    }
}

// ========================================
// ENVÍO DEL FORMULARIO
// ========================================

/**
 * Recopila y envía los datos del formulario a Google Sheets.
 */
function submitForm() {
    if (!validateCurrentStep()) {
        return;
    }

    // Recopilar datos
    var formData = collectFormData();

    // Mostrar pantalla de carga
    document.getElementById('step' + currentStep).classList.remove('active');
    document.getElementById('stepLoading').classList.add('active');

    // Enviar a Google Sheets
    sendToGoogleSheets(formData);
}

/**
 * Envía los datos a Google Sheets vía Apps Script.
 * Usa fetch con redirect: follow para capturar errores correctamente.
 * @param {Object} formData - Datos recopilados del formulario.
 */
function sendToGoogleSheets(formData) {
    fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(formData),
        redirect: 'follow'
    })
    .then(function (response) {
        // Intentar leer la respuesta como texto
        return response.text().then(function (text) {
            console.log('Respuesta del servidor:', text);
            try {
                var result = JSON.parse(text);
                if (result.result === 'success') {
                    showSuccessScreen(formData.foto && result.foto !== 'ok'
                        ? 'La foto no se pudo guardar, pero el resto de sus datos sí.' : '');
                } else {
                    console.error('Error del servidor:', result.message);
                    showErrorScreen('Error del servidor: ' + (result.message || 'Respuesta inesperada'));
                }
            } catch (e) {
                // Si no es JSON válido pero la respuesta fue OK, considerar éxito
                if (response.ok) {
                    showSuccessScreen();
                } else {
                    showErrorScreen('Error HTTP ' + response.status + ': La respuesta no es válida.');
                }
            }
        });
    })
    .catch(function (error) {
        console.error('Error al enviar:', error);
        // Si falla por CORS, intentar con no-cors como respaldo
        console.log('Intentando envío alternativo (no-cors)...');
        fetch(GOOGLE_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: {
                'Content-Type': 'text/plain;charset=utf-8'
            },
            body: JSON.stringify(formData),
            redirect: 'follow'
        })
        .then(function () {
            // Con no-cors no podemos verificar — mostrar éxito con advertencia
            console.warn('Envío realizado en modo no-cors. No se puede verificar el resultado.');
            showSuccessScreen(formData.foto ? 'No pudimos confirmar si la foto se guardó.' : '');
        })
        .catch(function (error2) {
            console.error('Error en envío alternativo:', error2);
            showErrorScreen('No se pudo conectar con el servidor. Verifique su conexión a internet.');
        });
    });
}

/**
 * Muestra la pantalla de éxito tras enviar correctamente.
 * @param {string} [avisoFoto] - Aviso si hubo un problema con la foto.
 */
function showSuccessScreen(avisoFoto) {
    var aviso = document.getElementById('fotoAviso');
    aviso.textContent = avisoFoto || '';
    aviso.style.display = avisoFoto ? '' : 'none';

    document.getElementById('stepLoading').classList.remove('active');
    document.getElementById('stepSuccess').classList.add('active');

    // Actualizar progress bar a 100%
    var fill = document.getElementById('progressFill');
    if (fill) {
        fill.style.width = '100%';
    }

    // Marcar todos los pasos como completados
    var progressSteps = document.querySelectorAll('.progress-step');
    for (var i = 0; i < progressSteps.length; i++) {
        progressSteps[i].classList.remove('active');
        progressSteps[i].classList.add('completed');
        var circle = progressSteps[i].querySelector('.progress-step__circle .material-icons-outlined');
        circle.textContent = 'check';
    }

    // Auto-retorno a la pantalla de bienvenida (4 segundos, o 8 si hay un aviso que leer)
    setTimeout(function () {
        resetForm();
        goToWelcome();
    }, avisoFoto ? 8000 : 4000);
}

/**
 * Muestra la pantalla de error si falla el envío.
 * @param {string} [detalle] - Mensaje de detalle opcional para mostrar al usuario.
 */
function showErrorScreen(detalle) {
    document.getElementById('stepLoading').classList.remove('active');
    document.getElementById('stepError').classList.add('active');

    // Mostrar detalle del error si se proporcionó
    var errorDetail = document.getElementById('errorDetail');
    if (errorDetail && detalle) {
        errorDetail.textContent = detalle;
        errorDetail.style.display = 'block';
    } else if (errorDetail) {
        errorDetail.style.display = 'none';
    }
}

/**
 * Reintenta el envío del formulario.
 */
function retrySubmit() {
    document.getElementById('stepError').classList.remove('active');
    document.getElementById('stepLoading').classList.add('active');
    var formData = collectFormData();
    sendToGoogleSheets(formData);
}

/**
 * Recopila todos los datos del formulario en un objeto.
 * @returns {Object} Datos del formulario.
 */
function collectFormData() {
    var hijos = [];
    if (tieneHijos) {
        var inputs = document.querySelectorAll('#hijosFields .hijo-field input');
        for (var i = 0; i < inputs.length; i++) {
            var val = inputs[i].value.trim();
            if (val) {
                hijos.push(val);
            }
        }
    }

    // Construir teléfono completo con código de país
    var codigoPais = document.getElementById('codigoPais').value;
    var telefonoRaw = document.getElementById('telefono').value.trim();
    var telefonoCompleto = telefonoRaw ? (codigoPais + ' ' + telefonoRaw) : '';

    return {
        tipoAsistente: tipoAsistente,
        iglesiaOrigen: tipoAsistente === 'VISITA' ? document.getElementById('iglesiaOrigen').value.trim() : '',
        nombre: document.getElementById('nombre').value.trim(),
        apellido: document.getElementById('apellido').value.trim(),
        fechaNacimiento: document.getElementById('fechaNacimiento').value,
        estadoCivil: document.getElementById('estadoCivil').value,
        direccion: document.getElementById('direccion').value.trim(),
        comuna: document.getElementById('comuna').value,
        profesion: document.getElementById('profesion').value.trim(),
        tieneHijos: tieneHijos,
        hijos: hijos,
        bautizado: esBautizado,
        mesConversion: document.getElementById('mesConversion').value,
        anioConversion: document.getElementById('anioConversion').value,
        telefono: telefonoCompleto,
        email: document.getElementById('email').value.trim(),
        ministerio: tipoAsistente === 'MIEMBRO' ? document.getElementById('ministerio').value.trim() : '',
        motivoOracion: document.getElementById('motivoOracion').value.trim(),
        foto: fotoRegistro,
        consentimientoFoto: document.getElementById('fotoConsentimiento').checked
    };
}

/**
 * Reinicia el formulario para un nuevo registro.
 */
function resetForm() {
    // Reset del form HTML
    document.getElementById('censoForm').reset();

    // Reset de estados
    tieneHijos = null;
    esBautizado = null;
    tipoAsistente = null;
    currentStep = 1;

    // Reset de toggles
    var toggleBtns = document.querySelectorAll('.toggle-btn');
    for (var i = 0; i < toggleBtns.length; i++) {
        toggleBtns[i].classList.remove('active', 'active-yes');
    }

    // Ocultar campos condicionales
    document.getElementById('step1Fields').style.display = 'none';
    document.getElementById('hijosContainer').style.display = 'none';
    document.getElementById('iglesiaOrigenContainer').style.display = 'none';
    document.getElementById('iglesiaOrigen').value = '';
    document.getElementById('ministerioContainer').style.display = 'none';
    document.getElementById('ministerio').value = '';
    document.getElementById('motivoOracion').value = '';
    quitarFoto();

    // Reset teléfono y email
    document.getElementById('codigoPais').value = '+56';
    document.getElementById('telefono').value = '';
    document.getElementById('email').value = '';

    // Reset campos hijos (dejar solo uno)
    var hijosFields = document.getElementById('hijosFields');
    hijosFields.innerHTML =
        '<div class="hijo-field">' +
        '<input type="text" name="hijo_1" class="form-input" placeholder="Nombre del hijo/a">' +
        '<button type="button" class="btn-icon btn-icon--remove" onclick="removeHijo(this)" title="Eliminar">' +
        '<span class="material-icons-outlined">remove_circle</span>' +
        '</button>' +
        '</div>';

    // Limpiar errores
    var errors = document.querySelectorAll('.form-error');
    for (var j = 0; j < errors.length; j++) {
        errors[j].classList.remove('visible');
    }
    var errorInputs = document.querySelectorAll('.error');
    for (var k = 0; k < errorInputs.length; k++) {
        errorInputs[k].classList.remove('error');
    }

    // Ocultar todas las secciones
    var steps = document.querySelectorAll('.form-step');
    for (var l = 0; l < steps.length; l++) {
        steps[l].classList.remove('active');
    }

    // Ocultar paso 1 (se mostrará al iniciar registro)
    // No activar step1 aquí, se activa en startRegistration()

    // Reset progress
    var progressSteps = document.querySelectorAll('.progress-step');
    var icons = ['person', 'family_restroom', 'auto_stories'];
    for (var m = 0; m < progressSteps.length; m++) {
        progressSteps[m].classList.remove('active', 'completed');
        var circle = progressSteps[m].querySelector('.progress-step__circle .material-icons-outlined');
        circle.textContent = icons[m];
    }

    updateProgressBar();
}

// ========================================
// PANEL DE ADMINISTRACIÓN
// ========================================

// La contraseña la valida el backend (propiedad ADMIN_PASSWORD de Apps Script).
// Aquí solo se guarda en memoria la que escribió el usuario, hasta cerrar la página.
var adminPassword = '';
var COLUMNA_FOTO = 17;    // índice de la columna R (ID del archivo en Drive)
var fichaIndex = null;    // ficha abierta
var fichaAperturaId = 0;  // descarta respuestas de fichas ya cerradas
var adminData = [];       // registros cargados
var adminHeaders = [];    // encabezados
var editingRow = null;    // fila que se está editando
var deletingRow = null;   // fila que se va a eliminar

/**
 * Muestra el modal de login de administrador.
 */
function showAdminLogin() {
    document.getElementById('adminOverlay').style.display = '';
    document.getElementById('adminLogin').style.display = '';
    document.getElementById('adminDashboard').style.display = 'none';
    document.getElementById('adminPassword').value = '';
    document.getElementById('adminPasswordError').classList.remove('visible');
    document.getElementById('adminPassword').focus();
}

/**
 * Envía una acción de administración al backend, incluyendo la contraseña.
 * Sin respaldo no-cors: la respuesta es necesaria para saber si fue autorizada,
 * y reintentar a ciegas una eliminación podría borrar otra fila.
 * @param {Object} payload - Acción y sus parámetros.
 * @returns {Promise<Object>} Respuesta JSON del backend.
 */
function adminRequest(payload) {
    payload.password = adminPassword;
    return fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        redirect: 'follow'
    })
    .then(function (response) { return response.text(); })
    .then(function (text) { return JSON.parse(text); });
}

/**
 * Vuelve al login mostrando el error de contraseña incorrecta.
 */
function rejectAdminLogin() {
    adminPassword = '';
    adminData = [];
    adminHeaders = [];
    document.getElementById('adminStats').innerHTML = '';
    showAdminLogin();
    document.getElementById('adminPasswordError').classList.add('visible');
    document.getElementById('adminPassword').classList.add('error');
}

/**
 * Ingresa al panel admin. El backend valida la contraseña al cargar los datos.
 */
function adminLogin() {
    var input = document.getElementById('adminPassword');
    if (!input.value) {
        document.getElementById('adminPasswordError').classList.add('visible');
        input.classList.add('error');
        input.focus();
        return;
    }
    adminPassword = input.value;
    input.value = '';
    input.classList.remove('error');
    document.getElementById('adminLogin').style.display = 'none';
    document.getElementById('adminDashboard').style.display = '';
    loadAdminData();
}

/**
 * Cierra el panel de admin y regresa a la página principal.
 */
function closeAdmin() {
    window.location.href = 'index.html';
}

/**
 * Carga todos los registros desde Google Sheets.
 */
function loadAdminData() {
    var tableBody = document.getElementById('adminTableBody');
    var tableHead = document.getElementById('adminTableHead');
    var loading = document.getElementById('adminLoading');
    var empty = document.getElementById('adminEmpty');

    tableBody.innerHTML = '';
    tableHead.innerHTML = '';
    loading.style.display = '';
    empty.style.display = 'none';

    adminRequest({ action: 'getAll' })
        .then(function (json) {
            loading.style.display = 'none';

            if (json.result === 'success') {
                adminHeaders = json.headers || [];
                adminData = json.data || [];
                renderAdminStats();
                renderAdminTable();
            } else if (json.code === 'NO_AUTORIZADO') {
                rejectAdminLogin();
            } else {
                empty.style.display = '';
                empty.querySelector('p').textContent = 'Error al cargar: ' + (json.message || 'desconocido');
            }
        })
        .catch(function (error) {
            console.error('Error cargando datos admin:', error);
            loading.style.display = 'none';
            empty.style.display = '';
            empty.querySelector('p').textContent = 'Error de conexión. Verifique la URL del script.';
        });
}

/**
 * Renderiza las estadísticas (total, miembros, visitas).
 */
function renderAdminStats() {
    var total = adminData.length;
    var miembros = 0;
    var visitas = 0;
    for (var i = 0; i < adminData.length; i++) {
        var tipo = (adminData[i].values[1] || '').toString().toUpperCase();
        if (tipo === 'MIEMBRO') miembros++;
        else if (tipo === 'VISITA') visitas++;
    }

    document.getElementById('adminStats').innerHTML =
        '<div class="stat-card">' +
          '<div class="stat-card__icon stat-card__icon--total"><span class="material-icons-outlined">groups</span></div>' +
          '<div><div class="stat-card__value">' + total + '</div><div class="stat-card__label">Total Registros</div></div>' +
        '</div>' +
        '<div class="stat-card">' +
          '<div class="stat-card__icon stat-card__icon--miembro"><span class="material-icons-outlined">church</span></div>' +
          '<div><div class="stat-card__value">' + miembros + '</div><div class="stat-card__label">Miembros</div></div>' +
        '</div>' +
        '<div class="stat-card">' +
          '<div class="stat-card__icon stat-card__icon--visita"><span class="material-icons-outlined">person_add</span></div>' +
          '<div><div class="stat-card__value">' + visitas + '</div><div class="stat-card__label">Visitas</div></div>' +
        '</div>';
}

/**
 * Renderiza la tabla de registros.
 */
function renderAdminTable() {
    var thead = document.getElementById('adminTableHead');
    var tbody = document.getElementById('adminTableBody');
    var empty = document.getElementById('adminEmpty');

    // Header
    var headerRow = '<tr>';
    headerRow += '<th>#</th>';
    for (var h = 0; h < adminHeaders.length; h++) {
        headerRow += '<th>' + escapeHtml(h === COLUMNA_FOTO ? 'Foto' : adminHeaders[h]) + '</th>';
    }
    headerRow += '<th>Acciones</th>';
    headerRow += '</tr>';
    thead.innerHTML = headerRow;

    // Body
    if (adminData.length === 0) {
        empty.style.display = '';
        return;
    }
    empty.style.display = 'none';

    var html = '';
    for (var i = 0; i < adminData.length; i++) {
        var record = adminData[i];
        html += '<tr data-row="' + record.rowNumber + '" data-index="' + i + '">';
        html += '<td>' + (i + 1) + '</td>';
        for (var j = 0; j < record.values.length; j++) {
            var cellVal = formatDateCell(String(record.values[j] || ''));
            if (j === COLUMNA_FOTO) {
                cellVal = cellVal ? 'Sí' : ''; // no mostrar el ID interno
            }
            html += '<td title="' + escapeHtml(cellVal) + '">' + escapeHtml(cellVal) + '</td>';
        }
        html += '<td class="actions-cell">';
        html += '<button class="btn-icon--edit" title="Ver ficha" onclick="openFicha(' + i + ')"><span class="material-icons-outlined">badge</span></button>';
        html += '<button class="btn-icon--edit" title="Editar" onclick="openEditModal(' + i + ')"><span class="material-icons-outlined">edit</span></button>';
        html += '<button class="btn-icon--delete" title="Eliminar" onclick="openDeleteModal(' + i + ')"><span class="material-icons-outlined">delete</span></button>';
        html += '</td>';
        html += '</tr>';
    }
    tbody.innerHTML = html;
}

/**
 * Si el valor es una fecha ISO (ej: 2026-02-25T18:05:12.000Z), retorna solo yyyy-MM-dd.
 * @param {string} val
 * @returns {string}
 */
function formatDateCell(val) {
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(val)) {
        return val.substring(0, 10);
    }
    return val;
}

/**
 * Filtra la tabla según el texto de búsqueda.
 */
function filterAdminTable() {
    var query = document.getElementById('adminSearch').value.toLowerCase().trim();
    var rows = document.querySelectorAll('#adminTableBody tr');

    for (var i = 0; i < rows.length; i++) {
        var text = rows[i].textContent.toLowerCase();
        rows[i].style.display = text.indexOf(query) !== -1 ? '' : 'none';
    }
}

/**
 * Escapa caracteres HTML para prevenir inyección.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ========================================
// FICHA CON FOTO
// ========================================

/**
 * Abre la ficha de una persona y carga su foto si tiene.
 * @param {number} index - Índice en adminData.
 */
function openFicha(index) {
    var values = adminData[index].values;
    fichaIndex = index;

    var html = '';
    for (var i = 0; i < Math.min(adminHeaders.length, COLUMNA_FOTO); i++) {
        var valor = formatDateCell(String(values[i] || ''));
        html += '<dt>' + escapeHtml(adminHeaders[i]) + '</dt><dd>' + (escapeHtml(valor) || '—') + '</dd>';
    }
    document.getElementById('fichaDatos').innerHTML = html;
    document.getElementById('fichaModal').style.display = '';
    cargarFotoFicha();
}

function closeFicha() {
    document.getElementById('fichaModal').style.display = 'none';
    document.getElementById('fichaFoto').removeAttribute('src');
    fichaIndex = null;
    fichaAperturaId++;
}

/**
 * Arma una acción de foto. Incluye los datos visibles de la fila para que el
 * backend la rechace si la hoja cambió y la fila ya es de otra persona.
 */
function payloadFoto(action) {
    var record = adminData[fichaIndex];
    return {
        action: action,
        row: record.rowNumber,
        nombre: record.values[3],
        apellido: record.values[4],
        fotoId: record.values[COLUMNA_FOTO] || ''
    };
}

/**
 * Muestra una foto o un mensaje en la ficha.
 */
function mostrarFotoFicha(dataUrl, mensaje) {
    var img = document.getElementById('fichaFoto');
    if (dataUrl) {
        img.src = dataUrl;
    } else {
        img.removeAttribute('src');
    }
    img.style.display = dataUrl ? '' : 'none';
    document.getElementById('fichaFotoEstado').textContent = mensaje || '';
    var tieneFoto = fichaIndex !== null && adminData[fichaIndex].values[COLUMNA_FOTO];
    document.getElementById('fichaQuitar').style.display = tieneFoto ? '' : 'none';
}

function bloquearFicha(bloquear) {
    var botones = document.querySelectorAll('.ficha-accion');
    for (var i = 0; i < botones.length; i++) {
        botones[i].disabled = bloquear;
    }
}

function cargarFotoFicha() {
    var apertura = ++fichaAperturaId;
    bloquearFicha(false);
    if (!adminData[fichaIndex].values[COLUMNA_FOTO]) {
        mostrarFotoFicha('', 'Sin foto');
        return;
    }
    mostrarFotoFicha('', 'Cargando foto...');
    adminRequest(payloadFoto('getFoto')).then(function (json) {
        if (apertura !== fichaAperturaId) return;
        if (json.result === 'success') {
            mostrarFotoFicha(json.foto);
        } else {
            mostrarFotoFicha('', json.message || 'No se pudo cargar la foto');
        }
    }).catch(function () {
        if (apertura !== fichaAperturaId) return;
        mostrarFotoFicha('', 'No se pudo cargar la foto');
    });
}

/**
 * Reemplaza (o agrega) la foto de la ficha abierta.
 * @param {HTMLInputElement} input
 */
function cambiarFotoFicha(input) {
    var file = input.files[0];
    input.value = '';
    if (file) procesarFotoFicha(file);
}

/**
 * Reduce y guarda la foto de la ficha, venga de un archivo o de la cámara del computador.
 * @param {Blob} file
 */
function procesarFotoFicha(file) {
    if (fichaIndex === null) return;
    if (!confirm('¿La persona (o el adulto responsable, si es menor de edad) autorizó guardar esta foto?')) return;

    var apertura = ++fichaAperturaId;
    bloquearFicha(true);
    reducirFoto(file).then(function (dataUrl) {
        if (apertura !== fichaAperturaId) return;
        guardarFotoFicha(dataUrl);
    }).catch(function () {
        if (apertura !== fichaAperturaId) return;
        bloquearFicha(false);
        alert('No se pudo leer la imagen. Intente con otra foto (JPG o PNG).');
    });
}

function quitarFotoFicha() {
    if (fichaIndex === null) return;
    if (!confirm('¿Quitar la foto de esta ficha?')) return;
    guardarFotoFicha('');
}

/**
 * Guarda la foto de la ficha abierta, o la quita si viene vacía.
 * @param {string} dataUrl
 */
function guardarFotoFicha(dataUrl) {
    var apertura = ++fichaAperturaId;
    var record = adminData[fichaIndex];
    var payload = payloadFoto('setFoto');
    payload.foto = dataUrl;
    payload.consentimientoFoto = !!dataUrl;

    bloquearFicha(true);
    mostrarFotoFicha('', dataUrl ? 'Guardando foto...' : 'Quitando foto...');
    adminRequest(payload).then(function (json) {
        if (json.result === 'success') {
            record.values[COLUMNA_FOTO] = json.fotoId;
            renderAdminTable();
            filterAdminTable();
            if (apertura !== fichaAperturaId) return;
            bloquearFicha(false);
            mostrarFotoFicha(dataUrl, dataUrl ? '' : 'Sin foto');
        } else {
            alert('Error con la foto: ' + (json.message || 'desconocido'));
            if (apertura === fichaAperturaId) cargarFotoFicha();
        }
    }).catch(function () {
        alert('No se pudo confirmar el cambio de foto. Revise la ficha en la lista actualizada.');
        closeFicha();
        loadAdminData();
    });
}

// ========================================
// MODAL EDITAR
// ========================================

/**
 * Abre el modal de edición con los datos del registro seleccionado.
 * @param {number} index - Índice en adminData.
 */
function openEditModal(index) {
    var record = adminData[index];
    editingRow = { rowNumber: record.rowNumber, index: index };

    var body = document.getElementById('editModalBody');
    var html = '';

    // Índices de columnas que contienen fechas (Fecha Registro=0, Fecha Nacimiento=5)
    // Columnas: 0-FechaReg, 1-Tipo, 2-IglesiaOrigen, 3-Nombre, 4-Apellido, 5-FechaNac,
    //           6-EstadoCivil, 7-Dirección, 8-Comuna, 9-Profesión, 10-Hijos, 11-Bautizado,
    //           12-FechaConversión, 13-Teléfono, 14-Email, 15-Ministerio, 16-MotivoOración
    var dateColumns = [0, 5];
    var textareaColumns = [16]; // texto largo: conserva los saltos de línea

    // La foto se cambia desde la ficha, no aquí
    for (var i = 0; i < Math.min(adminHeaders.length, COLUMNA_FOTO); i++) {
        var readOnly = (i === 0) ? ' readonly style="background:#f5f5f5; cursor:not-allowed;"' : '';
        var cellValue = formatDateCell(String(record.values[i] || ''));
        var inputType = (dateColumns.indexOf(i) !== -1) ? 'date' : 'text';
        html += '<div class="edit-field">';
        html += '<label>' + escapeHtml(adminHeaders[i]) + '</label>';
        if (textareaColumns.indexOf(i) !== -1) {
            html += '<textarea id="editField_' + i + '" class="form-input form-textarea" rows="4">' + escapeHtml(cellValue) + '</textarea>';
        } else {
            html += '<input type="' + inputType + '" id="editField_' + i + '" value="' + escapeHtml(cellValue) + '"' + readOnly + '>';
        }
        html += '</div>';
    }
    body.innerHTML = html;

    document.getElementById('editModal').style.display = '';
}

/**
 * Cierra el modal de edición.
 */
function closeEditModal() {
    document.getElementById('editModal').style.display = 'none';
    editingRow = null;
}

/**
 * Guarda los cambios del registro editado.
 */
function saveEditedRecord() {
    if (!editingRow) return;

    var values = [];
    for (var i = 0; i < Math.min(adminHeaders.length, COLUMNA_FOTO); i++) {
        values.push(document.getElementById('editField_' + i).value);
    }

    var payload = {
        action: 'update',
        row: editingRow.rowNumber,
        values: values
    };

    // Deshabilitar botón
    var saveBtn = document.querySelector('#editModal .btn--primary');
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<span class="material-icons-outlined">hourglass_top</span> Guardando...';

    adminRequest(payload)
    .then(function (json) {
        if (json.result === 'success') {
            closeEditModal();
            loadAdminData();
        } else {
            alert('Error al guardar: ' + (json.message || 'desconocido'));
        }
    })
    .catch(function (error) {
        console.error('Error guardando:', error);
        alert('No se pudo confirmar si se guardó. Presione "Actualizar" y revise el registro antes de reintentar.');
    })
    .then(function () {
        saveBtn.disabled = false;
        saveBtn.innerHTML = '<span class="material-icons-outlined">save</span> Guardar';
    });
}

// ========================================
// MODAL ELIMINAR
// ========================================

/**
 * Abre el modal de confirmación de eliminación.
 * @param {number} index - Índice en adminData.
 */
function openDeleteModal(index) {
    var record = adminData[index];
    deletingRow = { rowNumber: record.rowNumber, index: index };

    var nombre = (record.values[3] || '') + ' ' + (record.values[4] || '');
    document.getElementById('deleteRecordName').textContent = nombre.trim() || 'Registro #' + (index + 1);

    document.getElementById('deleteModal').style.display = '';
}

/**
 * Cierra el modal de eliminación.
 */
function closeDeleteModal() {
    document.getElementById('deleteModal').style.display = 'none';
    deletingRow = null;
}

/**
 * Confirma y ejecuta la eliminación del registro.
 */
function confirmDelete() {
    if (!deletingRow) return;

    var payload = {
        action: 'delete',
        row: deletingRow.rowNumber
    };

    var deleteBtn = document.querySelector('#deleteModal .btn--danger');
    deleteBtn.disabled = true;
    deleteBtn.innerHTML = '<span class="material-icons-outlined">hourglass_top</span> Eliminando...';

    adminRequest(payload)
    .then(function (json) {
        if (json.result === 'success') {
            closeDeleteModal();
            loadAdminData();
        } else {
            alert('Error al eliminar: ' + (json.message || 'desconocido'));
        }
    })
    .catch(function (error) {
        console.error('Error eliminando:', error);
        // Recargar: si la fila sí se eliminó, los números de fila cambiaron
        closeDeleteModal();
        loadAdminData();
        alert('No se pudo confirmar la eliminación. Revise la lista actualizada antes de reintentar.');
    })
    .then(function () {
        deleteBtn.disabled = false;
        deleteBtn.innerHTML = '<span class="material-icons-outlined">delete</span> Eliminar';
    });
}
