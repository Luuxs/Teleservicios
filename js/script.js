// Enlace CSV directo utilizando el ID exacto de tu documento de Google Sheets "Teleservicios"
const SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/1iV1r8hBopIMYz1-U5CTF1TiEu3RFrSW7HxCAP25g_gM/pub?output=csv";

// Función auxiliar para limpiar textos y convertirlos en números reales (quita "S/", espacios y comas)
function limpiarNumero(texto) {
    if (!texto) return 0;
    let limpio = texto.replace(/S\/\s?|\s/g, '').replace(/,/g, '');
    let numero = parseFloat(limpio);
    return isNaN(numero) ? 0 : numero;
}

// Función principal asíncrona que jala los datos desde la nube
async function cargarDatosDesdeSheets() {
    try {
        // Hacemos la petición fetch al CSV público que habilitaste en tu Sheets
        const respuesta = await fetch(SHEET_CSV_URL);
        if (!respuesta.ok) throw new Error("No se pudo conectar a Google Sheets");
        
        const textoCSV = await respuesta.text();
        
        // Separamos el texto plano por saltos de línea y luego por comas
        const lineas = textoCSV.split("\n").map(linea => linea.split(","));
        
        const datosProcesados = [];
        
        // Empezamos en i = 1 para saltarnos la fila 1 de tus títulos (DIA/FECHA, CLIENTES AD, etc.)
        for (let i = 1; i < lineas.length; i++) {
            const fila = lineas[i];
            
            // Validamos que la fila tenga datos y que la columna de Día/Fecha no esté vacía
            if (fila.length >= 4 && fila[0].trim() !== "") {
                datosProcesados.push({
                    dia: fila[0].trim(),                // Columna A: DIA/FECHA
                    clientesAD: limpiarNumero(fila[1]), // Columna B: CLIENTES AD
                    montoAD: limpiarNumero(fila[2]),    // Columna C: MONTO AD
                    clientesRW: limpiarNumero(fila[3]), // Columna D: CLIENTES RW
                    montoRW: limpiarNumero(fila[4])     // Columna E: MONTO RW
                });
            }
        }

        // Mandamos los datos limpios a dibujar en la pantalla
        renderizarDashboard(datosProcesados);

    } catch (error) {
        console.error("Error crítico sincronizando la pizarra digital:", error);
    }
}

// Función encargada de actualizar el HTML en base a tus 5 columnas actuales
function renderizarDashboard(data) {
    const tbody = document.getElementById('tbody-datos');
    tbody.innerHTML = ''; // Limpiamos la tabla izquierda antes de reescribir para evitar duplicados

    let acumuladoAD = 0;
    let acumuladoRW = 0;

    // 1. Poblamos la tabla general del mes (Columna Izquierda)
    data.forEach(row => {
        acumuladoAD += row.montoAD;
        acumuladoRW += row.montoRW;

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><b>${row.dia}</b></td>
            <td>${row.clientesAD.toLocaleString('es-PE')}</td>
            <td>S/ ${row.montoAD.toFixed(2)}</td>
            <td>${row.clientesRW.toLocaleString('es-PE')}</td>
            <td>S/ ${row.montoRW.toFixed(2)}</td>
        `;
        tbody.appendChild(tr);
    });

    // 2. Renderizamos las cajas de Totales Acumulados Mensuales (Columna Derecha)
    document.getElementById('total-general-ad').textContent = `S/ ${acumuladoAD.toLocaleString('es-PE', {minimumFractionDigits: 2})}`;
    document.getElementById('total-general-rw').textContent = `S/ ${acumuladoRW.toLocaleString('es-PE', {minimumFractionDigits: 2})}`;

    // 3. Calculamos y ordenamos dinámicamente tus 4 cuadros TOP 3 (Columna Central)
    // El último parámetro (true/false) define si lleva formato de dinero "S/" o número de clientes entero
    calcularTop3(data, 'clientesAD', 'top-clientes-ad', false);
    calcularTop3(data, 'montoAD', 'top-monto-ad', true);
    calcularTop3(data, 'clientesRW', 'top-clientes-rw', false);
    calcularTop3(data, 'montoRW', 'top-monto-rw', true);
}

// Lógica de ordenamiento matemático para las cuadrículas TOP estilo pizarra
function calcularTop3(data, campo, idContenedor, esMoneda) {
    // Clonamos el array original para no alterar el orden por fechas, ordenamos descendentemente y extraemos los 3 mayores
    const ordenados = [...data].sort((a, b) => b[campo] - a[campo]).slice(0, 3);
    
    // Validamos que el contenedor exista en tu HTML para prevenir errores
    const contenedor = document.getElementById(idContenedor);
    if (!contenedor) return;

    const tbodyRanking = contenedor.querySelector('.ranking-body');
    tbodyRanking.innerHTML = '';

    ordenados.forEach((item, index) => {
        const tr = document.createElement('tr');
        
        let valorFormateado = esMoneda 
            ? `S/ ${item[campo].toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
            : item[campo].toLocaleString('es-PE');

        // Renderiza de forma exacta las celdas de la cuadrícula: [NÚMERO DE TOP] | [DÍA/FECHA] | [MÉTRICA]
        tr.innerHTML = `
            <td><b>${index + 1}</b></td>
            <td>${item.dia}</td>
            <td><b>${valorFormateado}</b></td>
        `;
        tbodyRanking.appendChild(tr);
    });
}

// Control de ejecución automática en tiempo real (Cada 30 segundos)
document.addEventListener('DOMContentLoaded', () => {
    // Primera carga inmediata al abrir el archivo
    cargarDatosDesdeSheets();
    
    // Consulta en segundo plano cada 30 segundos de forma cíclica
    setInterval(cargarDatosDesdeSheets, 30000); 
});