/**
 * =====================================================
 * GOOGLE APPS SCRIPT - Censo Iglesia Echaurren 80
 * =====================================================
 * 
 * INSTRUCCIONES DE INSTALACIÓN:
 * 
 * 1. Abra Google Sheets en https://sheets.google.com
 * 2. Cree una nueva hoja de cálculo dentro de la carpeta 
 *    "catastro Hermanos-Visitas"
 *    (o muévala allí después de crearla).
 *    Nómbrela: "Censo Iglesia Echaurren 80"
 * 
 * 3. En la fila 1, escriba estos encabezados (uno por celda, de A a R):
 *    A: Fecha Registro
 *    B: Tipo
 *    C: Iglesia Origen
 *    D: Nombre
 *    E: Apellido
 *    F: Fecha Nacimiento
 *    G: Estado Civil
 *    H: Dirección
 *    I: Comuna
 *    J: Profesión
 *    K: Hijos
 *    L: Bautizado
 *    M: Fecha Conversión
 *    N: Teléfono
 *    O: Email
 *    P: Ministerio
 *    Q: Motivo de Oración
 *    R: Foto (la escribe configurarFotos)
 *
 * 4. Vaya a: Extensiones → Apps Script
 * 
 * 5. Borre todo el código que aparece y pegue TODO el código 
 *    que está debajo de esta sección de instrucciones 
 *    (desde la línea "function doPost(e)" en adelante).
 * 
 * 6. Guarde el proyecto (Ctrl+S). Nómbrelo "Censo API".
 * 
 * 7. Haga clic en "Implementar" → "Nueva implementación"
 *    - En el engranaje (⚙), seleccione tipo: "Aplicación web"
 *    - Ejecutar como: "Yo" (su cuenta contacto@icech80.cl)
 *    - Quién tiene acceso: "Cualquier persona"
 *    - Clic en "Implementar"
 * 
 * 8. Google le pedirá autorización:
 *    - Clic en "Autorizar acceso"
 *    - Seleccione su cuenta
 *    - Si dice "Esta aplicación no está verificada", clic en
 *      "Avanzado" → "Ir a Censo API (no seguro)"
 *    - Clic en "Permitir"
 * 
 * 9. Copie la URL que aparece (empieza con https://script.google.com/...)
 * 
 * 10. Pegue esa URL en el archivo js/app.js, en la variable
 *     GOOGLE_SCRIPT_URL (línea indicada al inicio del archivo).
 * 
 * 11. Defina la contraseña del panel admin (NO se escribe en el código):
 *     - En Apps Script: Configuración del proyecto (⚙) →
 *       "Propiedades de la secuencia de comandos" → agregar propiedad
 *     - Propiedad: ADMIN_PASSWORD    Valor: la contraseña elegida
 * 
 * 12. Active las fotos: en el menú de funciones del editor elija
 *     "configurarFotos", presione "Ejecutar" y autorice el acceso a
 *     Google Drive. Crea una carpeta privada para las fotos. Hágalo
 *     ANTES de implementar.
 * 
 * ¡Listo! El formulario ya guardará los datos automáticamente.
 * 
 * =====================================================
 * CÓDIGO PARA PEGAR EN APPS SCRIPT (copiar desde aquí)
 * =====================================================
 */

function doPost(e) {
  try {
    var ss = SpreadsheetApp.openById('1qYS5TvPPpKJPcFDgYRm81ja3GgtNDCpwIExAzQqN714');
    var sheet = ss.getSheets()[0];
    var data = JSON.parse(e.postData.contents);
    
    // ========== ACCIONES DE ADMINISTRACIÓN: EXIGEN CONTRASEÑA ==========
    // Solo el registro nuevo (sin "action") es público.
    if (data.action) {
      var rechazo = rechazarSiNoEsAdmin(data.password);
      if (rechazo) {
        return rechazo;
      }
      if (data.action === 'getAll') {
        return obtenerRegistros(sheet);
      }
      if (data.action === 'getFoto') {
        return obtenerFoto(sheet, data);
      }
      if (data.action === 'setFoto') {
        return cambiarFoto(sheet, data);
      }
      if (data.action !== 'update' && data.action !== 'delete') {
        return respuestaJson({ result: 'error', message: 'Acción desconocida' });
      }
    }
    
    // ========== ACCIÓN: ELIMINAR REGISTRO ==========
    if (data.action === 'delete') {
      var rowToDelete = data.row; // número de fila (1-indexed)
      if (rowToDelete > 1 && rowToDelete <= sheet.getLastRow()) {
        var fotoEliminada = sheet.getRange(rowToDelete, COLUMNA_FOTO).getValue();
        sheet.deleteRow(rowToDelete);
        enviarFotoAPapelera(fotoEliminada);
        return ContentService
          .createTextOutput(JSON.stringify({ result: 'success', message: 'Registro eliminado' }))
          .setMimeType(ContentService.MimeType.JSON);
      } else {
        return ContentService
          .createTextOutput(JSON.stringify({ result: 'error', message: 'Fila inválida' }))
          .setMimeType(ContentService.MimeType.JSON);
      }
    }
    
    // ========== ACCIÓN: EDITAR REGISTRO ==========
    if (data.action === 'update') {
      var rowToUpdate = data.row;
      var values = data.values.slice(0, 17); // A-Q; la foto (R) solo cambia con setFoto
      // N: Teléfono (índice 13) como texto, para que Sheets no lo tome como fórmula
      if (values.length > 13) {
        values[13] = comoTexto(values[13]);
      }
      // Q: Motivo de Oración (índice 16), texto libre
      if (values.length > 16) {
        values[16] = comoTexto(values[16]);
      }
      if (rowToUpdate > 1 && rowToUpdate <= sheet.getLastRow()) {
        var range = sheet.getRange(rowToUpdate, 1, 1, values.length);
        range.setValues([values]);
        return ContentService
          .createTextOutput(JSON.stringify({ result: 'success', message: 'Registro actualizado' }))
          .setMimeType(ContentService.MimeType.JSON);
      } else {
        return ContentService
          .createTextOutput(JSON.stringify({ result: 'error', message: 'Fila inválida' }))
          .setMimeType(ContentService.MimeType.JSON);
      }
    }
    
    // ========== ACCIÓN: NUEVO REGISTRO (por defecto) ==========
    // Construir la fecha de conversión
    var fechaConversion = '';
    if (data.anioConversion) {
      fechaConversion = data.anioConversion;
      if (data.mesConversion) {
        var meses = {
          '01': 'Enero', '02': 'Febrero', '03': 'Marzo',
          '04': 'Abril', '05': 'Mayo', '06': 'Junio',
          '07': 'Julio', '08': 'Agosto', '09': 'Septiembre',
          '10': 'Octubre', '11': 'Noviembre', '12': 'Diciembre'
        };
        fechaConversion = meses[data.mesConversion] + ' ' + data.anioConversion;
      }
    }
    
    // Construir lista de hijos
    var hijos = '';
    if (data.hijos && data.hijos.length > 0) {
      hijos = data.hijos.join(', ');
    } else if (data.tieneHijos === false) {
      hijos = 'No tiene';
    }
    
    // Formatear bautizado
    var bautizado = '';
    if (data.bautizado === true) {
      bautizado = 'Sí';
    } else if (data.bautizado === false) {
      bautizado = 'No';
    }
    
    // Guardar la foto (opcional). Si falla, el registro se guarda igual.
    var fotoId = '';
    var estadoFoto = '';
    if (data.foto) {
      try {
        fotoId = guardarFoto(data);
        estadoFoto = 'ok';
      } catch (errorFoto) {
        console.error('Error al guardar la foto: ' + errorFoto);
        estadoFoto = 'error';
      }
    }
    
    // Agregar fila
    sheet.appendRow([
      new Date(),              // A: Fecha Registro
      data.tipoAsistente,      // B: Tipo (MIEMBRO / VISITA)
      data.iglesiaOrigen || '',// C: Iglesia Origen
      data.nombre,             // D: Nombre
      data.apellido,           // E: Apellido
      data.fechaNacimiento,    // F: Fecha Nacimiento
      data.estadoCivil,        // G: Estado Civil
      data.direccion,          // H: Dirección
      data.comuna,             // I: Comuna
      data.profesion || '',    // J: Profesión
      hijos,                   // K: Hijos
      bautizado,               // L: Bautizado
      fechaConversion,         // M: Fecha Conversión
      comoTexto(data.telefono),// N: Teléfono (como texto: empieza con +)
      data.email || '',        // O: Email
      data.ministerio || '',   // P: Ministerio (solo miembros)
      comoTexto(data.motivoOracion), // Q: Motivo de Oración
      fotoId                   // R: Foto (ID del archivo en Drive)
    ]);
    
    return ContentService
      .createTextOutput(JSON.stringify({ result: 'success', foto: estadoFoto }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ result: 'error', message: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// ========== FOTOS ==========
var COLUMNA_FOTO = 18; // R
var MAX_FOTO_BASE64 = 2000000; // ~1,5 MB; el formulario envía unos 200 KB

/**
 * EJECUTAR A MANO UNA VEZ, antes de implementar: elegir "configurarFotos" en el
 * menú de funciones y presionar "Ejecutar". Pide la autorización de Drive, crea la
 * carpeta privada de fotos y escribe el encabezado "Foto" en R1.
 * Ejecutarla de nuevo no crea otra carpeta.
 */
function configurarFotos() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('CARPETA_FOTOS_ID');
  var carpeta;
  if (id) {
    carpeta = DriveApp.getFolderById(id);
  } else {
    carpeta = DriveApp.createFolder('Fotos Censo Iglesia (privado)');
    props.setProperty('CARPETA_FOTOS_ID', carpeta.getId());
  }

  var sheet = SpreadsheetApp.openById('1qYS5TvPPpKJPcFDgYRm81ja3GgtNDCpwIExAzQqN714').getSheets()[0];
  var encabezado = sheet.getRange(1, COLUMNA_FOTO);
  if (!encabezado.getValue()) {
    encabezado.setValue('Foto');
  }
  Logger.log('Listo. Carpeta de fotos: ' + carpeta.getUrl());
}

/**
 * Valida la foto recibida (data URL JPEG) y la guarda en la carpeta privada.
 * Retorna el ID del archivo. Lanza un error si no es válida.
 */
function guardarFoto(data) {
  var prefijo = 'data:image/jpeg;base64,';
  if (data.consentimientoFoto !== true) {
    throw new Error('Falta la autorización para guardar la foto');
  }
  if (typeof data.foto !== 'string' || data.foto.indexOf(prefijo) !== 0 || data.foto.length > MAX_FOTO_BASE64) {
    throw new Error('La foto no es válida o es muy grande');
  }
  var bytes = Utilities.base64Decode(data.foto.substring(prefijo.length));
  // Firma JPEG: FF D8 FF (Apps Script usa bytes con signo)
  if (bytes.length < 3 || (bytes[0] & 255) !== 255 || (bytes[1] & 255) !== 216 || (bytes[2] & 255) !== 255) {
    throw new Error('El archivo no es una imagen JPEG');
  }
  var carpetaId = PropertiesService.getScriptProperties().getProperty('CARPETA_FOTOS_ID');
  if (!carpetaId) {
    throw new Error('Falta ejecutar configurarFotos en Apps Script');
  }

  var ahora = new Date();
  var persona = (String(data.apellido || '') + ' ' + String(data.nombre || '')).trim().substring(0, 100);
  var archivo = DriveApp.getFolderById(carpetaId)
    .createFile(Utilities.newBlob(bytes, 'image/jpeg', persona + ' - ' + ahora.getTime() + '.jpg'));
  archivo.setDescription('Uso de la foto autorizado el ' + ahora.toISOString());
  return archivo.getId();
}

/**
 * Envía una foto a la papelera de Drive. Si falla, solo lo deja en el registro.
 */
function enviarFotoAPapelera(fotoId) {
  if (!fotoId) {
    return;
  }
  try {
    DriveApp.getFileById(String(fotoId)).setTrashed(true);
  } catch (error) {
    console.error('No se pudo eliminar la foto ' + fotoId + ': ' + error);
  }
}

/**
 * Comprueba que la fila siga siendo la misma persona y foto que veía el panel.
 * Así un cambio en la hoja no asigna ni muestra la foto de otra persona.
 */
function filaCoincide(sheet, data) {
  if (!(data.row > 1 && data.row <= sheet.getLastRow())) {
    return false;
  }
  var fila = sheet.getRange(data.row, 1, 1, COLUMNA_FOTO).getValues()[0];
  return String(fila[3]) === String(data.nombre) &&
    String(fila[4]) === String(data.apellido) &&
    String(fila[COLUMNA_FOTO - 1]) === String(data.fotoId || '');
}

var MENSAJE_FILA_CAMBIADA = 'El registro cambió. Cierre la ficha y presione "Actualizar"';

function obtenerFoto(sheet, data) {
  if (!data.fotoId || !filaCoincide(sheet, data)) {
    return respuestaJson({ result: 'error', message: MENSAJE_FILA_CAMBIADA });
  }
  var bytes = DriveApp.getFileById(data.fotoId).getBlob().getBytes();
  return respuestaJson({ result: 'success', foto: 'data:image/jpeg;base64,' + Utilities.base64Encode(bytes) });
}

/**
 * Agrega o reemplaza la foto de una fila; si "foto" viene vacía, la quita.
 */
function cambiarFoto(sheet, data) {
  if (!filaCoincide(sheet, data)) {
    return respuestaJson({ result: 'error', message: MENSAJE_FILA_CAMBIADA });
  }
  var nuevaId = data.foto ? guardarFoto(data) : '';
  sheet.getRange(data.row, COLUMNA_FOTO).setValue(nuevaId);
  enviarFotoAPapelera(data.fotoId);
  return respuestaJson({ result: 'success', fotoId: nuevaId });
}

/**
 * Antepone un apóstrofo a los valores que Sheets interpretaría como fórmula
 * (los que empiezan con +, -, = o @, como "+56 912345678").
 * El apóstrofo no se ve en la celda y getValues() no lo devuelve.
 */
function comoTexto(valor) {
  var texto = (valor === null || valor === undefined) ? '' : String(valor);
  if (/^[+\-=@]/.test(texto)) {
    return "'" + texto;
  }
  return texto;
}

/**
 * REPARACIÓN DE UN SOLO USO: recupera los teléfonos que quedaron como
 * fórmula con error (ej: =+56 912345678) y los reescribe como texto.
 * Ejecutar a mano desde el editor de Apps Script: elegir "repararTelefonos"
 * en el menú de funciones y presionar "Ejecutar". Ver el resultado en
 * "Registro de ejecución". Solo toca celdas de la columna N que contengan
 * una fórmula con forma de teléfono; el resto no se modifica.
 */
function repararTelefonos() {
  var ss = SpreadsheetApp.openById('1qYS5TvPPpKJPcFDgYRm81ja3GgtNDCpwIExAzQqN714');
  var sheet = ss.getSheets()[0];
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    Logger.log('No hay registros.');
    return;
  }

  var columnaTelefono = 14; // N
  var formulas = sheet.getRange(2, columnaTelefono, lastRow - 1, 1).getFormulas();
  var reparados = 0;

  for (var i = 0; i < formulas.length; i++) {
    var formula = formulas[i][0];
    var coincide = /^=\s*(\+?[\d\s]+)$/.exec(formula);
    if (coincide) {
      var telefono = coincide[1].trim();
      if (telefono.charAt(0) !== '+') {
        telefono = '+' + telefono;
      }
      sheet.getRange(i + 2, columnaTelefono).setValue("'" + telefono);
      Logger.log('Fila ' + (i + 2) + ': ' + formula + ' -> ' + telefono);
      reparados++;
    }
  }

  Logger.log('Teléfonos reparados: ' + reparados);
}

/**
 * Valida la contraseña de administrador contra la propiedad ADMIN_PASSWORD
 * del proyecto (Configuración del proyecto → Propiedades de la secuencia de comandos).
 * Retorna null si es correcta, o la respuesta de error si no lo es.
 */
function rechazarSiNoEsAdmin(password) {
  var esperada = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
  if (!esperada) {
    return respuestaJson({
      result: 'error',
      code: 'SIN_CONFIGURAR',
      message: 'Falta configurar la propiedad ADMIN_PASSWORD en Apps Script'
    });
  }
  if (password !== esperada) {
    Utilities.sleep(1000); // frena los intentos repetidos
    return respuestaJson({ result: 'error', code: 'NO_AUTORIZADO', message: 'Contraseña incorrecta' });
  }
  return null;
}

function respuestaJson(objeto) {
  return ContentService
    .createTextOutput(JSON.stringify(objeto))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Retorna todos los registros con sus encabezados. Llamar solo tras validar la contraseña.
 */
function obtenerRegistros(sheet) {
  var lastRow = sheet.getLastRow();
  
  if (lastRow < 2) {
    return ContentService
      .createTextOutput(JSON.stringify({ result: 'success', data: [], headers: [] }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  
  var headers = sheet.getRange(1, 1, 1, 18).getValues()[0];
  var dataRange = sheet.getRange(2, 1, lastRow - 1, 18).getValues();
  
  var records = [];
  for (var i = 0; i < dataRange.length; i++) {
    var row = dataRange[i];
    // Formatear todas las celdas que sean Date a yyyy-MM-dd
    for (var j = 0; j < row.length; j++) {
      if (row[j] instanceof Date) {
        row[j] = Utilities.formatDate(row[j], Session.getScriptTimeZone(), 'yyyy-MM-dd');
      }
    }
    records.push({
      rowNumber: i + 2,
      values: row
    });
  }
  
  return ContentService
    .createTextOutput(JSON.stringify({ result: 'success', headers: headers, data: records }))
    .setMimeType(ContentService.MimeType.JSON);
}

// Público: solo informa el estado. Los registros se piden por doPost con contraseña.
function doGet(e) {
  try {
    // ========== STATUS (por defecto) ==========
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'ok', message: 'Censo API activa' }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ result: 'error', message: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
