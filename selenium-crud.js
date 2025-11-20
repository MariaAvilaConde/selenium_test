// selenium-crud-productos-test.js
const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const fs = require('fs');
const path = require('path');

// ==================== CONFIGURACIÓN ====================
const CONFIG = {
    // URL de tu aplicación frontend (CAMBIAR según tu configuración)
    APP_URL: 'http://127.0.0.1:5500/public/index.html',
    
    // Configuración de pruebas
    NUM_PRUEBAS: 3,
    PAUSA_ENTRE_PRUEBAS: 2000, // ms
    TIMEOUT_DEFAULT: 10000, // ms
    
    // Directorios
    SCREENSHOTS_DIR: './screenshots-crud',
    RESULTS_DIR: './resultados-crud'
};

// ==================== SETUP INICIAL ====================
function inicializarDirectorios() {
    [CONFIG.SCREENSHOTS_DIR, CONFIG.RESULTS_DIR].forEach(dir => {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
    });
}

// ==================== CLASE RESULTADO ====================
class TestResult {
    constructor(iteracion, exito, tiempoEjecucion, detalles = {}, error = null) {
        this.iteracion = iteracion;
        this.exito = exito;
        this.tiempoEjecucion = tiempoEjecucion;
        this.detalles = detalles;
        this.error = error;
        this.timestamp = new Date().toISOString();
    }
}

// ==================== UTILIDADES ====================
async function saveScreenshot(driver, nombre) {
    try {
        const screenshot = await driver.takeScreenshot();
        const filepath = path.join(CONFIG.SCREENSHOTS_DIR, nombre);
        fs.writeFileSync(filepath, screenshot, 'base64');
        console.log(`   📸 Screenshot: ${nombre}`);
        return filepath;
    } catch (error) {
        console.error(`   ❌ Error en screenshot: ${error.message}`);
        return null;
    }
}

async function esperarYClick(driver, locator, descripcion) {
    // Esperar a que el elemento esté presente
    await driver.wait(until.elementLocated(locator), CONFIG.TIMEOUT_DEFAULT);
    await driver.sleep(300);
    
    // Re-localizar el elemento justo antes del click
    const elemento = await driver.findElement(locator);
    await driver.wait(until.elementIsVisible(elemento), CONFIG.TIMEOUT_DEFAULT);
    
    // Hacer scroll al elemento
    await driver.executeScript("arguments[0].scrollIntoView({block: 'center'});", elemento);
    await driver.sleep(300);
    
    // Intentar click, con fallback a JavaScript
    try {
        await elemento.click();
    } catch (e) {
        // Fallback: usar JavaScript para hacer click
        await driver.executeScript("arguments[0].click();", elemento);
    }
    
    console.log(`   ✓ Click en: ${descripcion}`);
    return elemento;
}

async function esperarYEscribir(driver, locator, texto, descripcion) {
    // Esperar y re-localizar el elemento para evitar stale reference
    await driver.wait(until.elementLocated(locator), CONFIG.TIMEOUT_DEFAULT);
    await driver.sleep(300); // Pequeña pausa para estabilidad
    
    // Re-localizar el elemento justo antes de usarlo
    const elemento = await driver.findElement(locator);
    await driver.wait(until.elementIsVisible(elemento), CONFIG.TIMEOUT_DEFAULT);
    
    // Limpiar y escribir con JavaScript como fallback
    try {
        await elemento.clear();
        await elemento.sendKeys(texto);
    } catch (e) {
        // Fallback: usar JavaScript para establecer el valor
        await driver.executeScript(`arguments[0].value = '${texto}';`, elemento);
    }
    
    console.log(`   ✓ Campo completado: ${descripcion}`);
    return elemento;
}

// ==================== FUNCIONES DE PRUEBA ====================

async function probarCrearProducto(driver, iteracion) {
    console.log(`\n📝 CREANDO NUEVO PRODUCTO...`);
    
    const productoTest = {
        nombre: `Producto Test ${iteracion}`,
        categoria: 'Electrónica',
        precio: (Math.random() * 1000 + 100).toFixed(2),
        cantidad: Math.floor(Math.random() * 50) + 10,
        estado: 'A',
        descripcion: `Descripción del producto de prueba #${iteracion} creado automáticamente por Selenium`
    };

    // Esperar a que el formulario esté listo
    await driver.wait(until.elementLocated(By.id('productForm')), CONFIG.TIMEOUT_DEFAULT);
    await driver.sleep(500);

    // Llenar formulario - Re-localizar cada elemento antes de usarlo
    await esperarYEscribir(driver, By.id('nombre'), productoTest.nombre, 'Nombre');
    await driver.sleep(300);
    
    await esperarYEscribir(driver, By.id('categoria'), productoTest.categoria, 'Categoría');
    await driver.sleep(300);
    
    await esperarYEscribir(driver, By.id('precio'), productoTest.precio, 'Precio');
    await driver.sleep(300);
    
    await esperarYEscribir(driver, By.id('cantidad'), productoTest.cantidad.toString(), 'Cantidad');
    await driver.sleep(300);
    
    // Seleccionar estado
    const selectEstado = await driver.findElement(By.id('activo'));
    await driver.executeScript("arguments[0].scrollIntoView(true);", selectEstado);
    await driver.sleep(300);
    await selectEstado.click();
    await driver.sleep(300);
    
    const opcionActivo = await driver.findElement(By.css('option[value="A"]'));
    await opcionActivo.click();
    console.log(`   ✓ Estado seleccionado: Activo`);
    await driver.sleep(300);
    
    await esperarYEscribir(driver, By.id('descripcion'), productoTest.descripcion, 'Descripción');
    await driver.sleep(500);
    
    await saveScreenshot(driver, `test_${iteracion}_01_formulario_lleno.png`);
    
    // Enviar formulario - Buscar el botón justo antes de hacer click
    console.log(`   ⏳ Preparando para enviar formulario...`);
    await driver.sleep(500);
    
    // Usar JavaScript para hacer click en el botón submit de forma más confiable
    await driver.executeScript(`
        const submitBtn = document.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.click();
        }
    `);
    console.log(`   ✓ Formulario enviado`);
    
    // Esperar a que aparezca la alerta
    await driver.sleep(2000);
    
    try {
        const alert = await driver.switchTo().alert();
        const alertText = await alert.getText();
        console.log(`   ✓ Alerta recibida: "${alertText}"`);
        await alert.accept();
    } catch (e) {
        console.log(`   ⚠ No se detectó alerta JavaScript`);
    }
    
    // Esperar a que se recargue la tabla
    await driver.sleep(3000);
    
    await saveScreenshot(driver, `test_${iteracion}_02_producto_creado.png`);
    
    return productoTest;
}

async function probarListarProductos(driver, iteracion) {
    console.log(`\n📋 VALIDANDO LISTA DE PRODUCTOS...`);
    
    // Click en botón actualizar
    await esperarYClick(driver, By.css('button.btn-success'), 'Botón Actualizar');
    
    // Esperar a que se cargue la tabla - MÁS TIEMPO
    await driver.sleep(3000);
    
    // Contar productos en la tabla
    const filas = await driver.findElements(By.css('#productosTable tr'));
    const numProductos = filas.length;
    
    console.log(`   ✓ Productos encontrados en tabla: ${numProductos}`);
    
    if (numProductos > 0) {
        // Validar que la primera fila tiene datos
        const primeraFila = filas[0];
        const celdas = await primeraFila.findElements(By.css('td'));
        
        if (celdas.length > 1) {
            const id = await celdas[0].getText();
            const nombre = await celdas[1].getText();
            console.log(`   ✓ Primer producto - ID: ${id}, Nombre: ${nombre}`);
        }
    }
    
    await saveScreenshot(driver, `test_${iteracion}_03_lista_actualizada.png`);
    
    return numProductos;
}

async function probarEditarProducto(driver, iteracion) {
    console.log(`\n✏️ EDITANDO PRODUCTO...`);
    
    // Esperar más tiempo después de actualizar
    await driver.sleep(1000);
    
    // Debug: verificar qué botones hay
    const debug = await driver.executeScript(`
        const allButtons = document.querySelectorAll('button');
        const warningButtons = document.querySelectorAll('button.btn-warning');
        const editButtons = document.querySelectorAll('.btn-warning');
        const actionButtons = document.querySelectorAll('td button');
        
        return {
            totalButtons: allButtons.length,
            warningButtons: warningButtons.length,
            editButtons: editButtons.length,
            actionButtons: actionButtons.length,
            html: actionButtons.length > 0 ? actionButtons[0].outerHTML : 'none'
        };
    `);
    
    console.log(`   🔍 Debug - Botones encontrados:`, JSON.stringify(debug, null, 2));
    
    // Intentar varios selectores
    const clickResult = await driver.executeScript(`
        // Intentar múltiples selectores
        let botonEditar = document.querySelector('button.btn-warning');
        
        if (!botonEditar) {
            botonEditar = document.querySelector('.btn-warning');
        }
        
        if (!botonEditar) {
            // Buscar por el icono dentro del botón
            const iconos = document.querySelectorAll('i.bi-pencil');
            if (iconos.length > 0) {
                botonEditar = iconos[0].closest('button');
            }
        }
        
        if (!botonEditar) {
            // Buscar en la columna de acciones
            const botones = document.querySelectorAll('td .action-buttons button, td button');
            for (let btn of botones) {
                if (btn.classList.contains('btn-warning') || btn.innerHTML.includes('pencil')) {
                    botonEditar = btn;
                    break;
                }
            }
        }
        
        if (botonEditar) {
            botonEditar.click();
            return true;
        }
        
        return false;
    `);
    
    if (!clickResult) {
        throw new Error('No se pudo encontrar el botón de editar. Verifica el HTML en el screenshot.');
    }
    
    console.log(`   ✓ Click en botón Editar del primer producto`);
    
    // Esperar a que se llene el formulario
    await driver.sleep(2000);
    
    // Validar que el formulario cambió a modo edición
    const formTitle = await driver.findElement(By.id('formTitle')).getText();
    console.log(`   ✓ Título del formulario: "${formTitle}"`);
    
    if (!formTitle.includes('Editar')) {
        throw new Error('El formulario no cambió a modo edición');
    }
    
    await saveScreenshot(driver, `test_${iteracion}_04_modo_edicion.png`);
    
    // Modificar TODOS los campos requeridos
    const nuevoNombre = `Producto Editado ${iteracion} - ${Date.now()}`;
    const nuevaCategoria = 'Categoría Actualizada';
    const nuevoPrecio = (Math.random() * 1000 + 200).toFixed(2);
    const nuevaCantidad = Math.floor(Math.random() * 50) + 20;
    const nuevaDescripcion = `Descripción actualizada en la prueba ${iteracion}`;
    
    await driver.sleep(500);
    
    // Llenar TODOS los campos
    await esperarYEscribir(driver, By.id('nombre'), nuevoNombre, 'Nuevo nombre');
    await driver.sleep(300);
    
    await esperarYEscribir(driver, By.id('categoria'), nuevaCategoria, 'Nueva categoría');
    await driver.sleep(300);
    
    await esperarYEscribir(driver, By.id('precio'), nuevoPrecio, 'Nuevo precio');
    await driver.sleep(300);
    
    await esperarYEscribir(driver, By.id('cantidad'), nuevaCantidad.toString(), 'Nueva cantidad');
    await driver.sleep(300);
    
    // Asegurar que el estado siga siendo Activo
    const selectEstado = await driver.findElement(By.id('activo'));
    await driver.executeScript("arguments[0].scrollIntoView(true);", selectEstado);
    await driver.sleep(300);
    const valorActual = await selectEstado.getAttribute('value');
    console.log(`   ✓ Estado actual: ${valorActual}`);
    
    await esperarYEscribir(driver, By.id('descripcion'), nuevaDescripcion, 'Nueva descripción');
    await driver.sleep(500);
    
    await saveScreenshot(driver, `test_${iteracion}_05_datos_editados.png`);
    
    // Guardar cambios con JavaScript
    console.log(`   ⏳ Preparando para actualizar producto...`);
    await driver.sleep(500);
    
    await driver.executeScript(`
        const submitBtn = document.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.click();
        }
    `);
    console.log(`   ✓ Producto actualizado`);
    
    // Esperar y manejar alerta
    await driver.sleep(2000);
    
    try {
        const alert = await driver.switchTo().alert();
        const alertText = await alert.getText();
        console.log(`   ✓ Alerta de actualización: "${alertText}"`);
        await alert.accept();
    } catch (e) {
        console.log(`   ⚠ No se detectó alerta JavaScript`);
    }
    
    await driver.sleep(3000);
    await saveScreenshot(driver, `test_${iteracion}_06_producto_actualizado.png`);
    
    return { 
        nuevoNombre, 
        nuevaCategoria, 
        nuevoPrecio, 
        nuevaCantidad,
        nuevaDescripcion 
    };
}

async function probarEliminarProducto(driver, iteracion) {
    console.log(`\n🗑️ ELIMINANDO PRODUCTO...`);
    
    await driver.sleep(1000);
    
    // Debug: verificar botones de eliminar
    const debugEliminar = await driver.executeScript(`
        const dangerButtons = document.querySelectorAll('button.btn-danger');
        const allDeleteButtons = document.querySelectorAll('td button');
        
        return {
            dangerButtons: dangerButtons.length,
            allButtons: allDeleteButtons.length
        };
    `);
    
    console.log(`   🔍 Debug - Botones eliminar:`, JSON.stringify(debugEliminar, null, 2));
    
    // Primero contar cuántos hay
    const numProductosAntes = await driver.executeScript(`
        const botonesEliminar = document.querySelectorAll('button.btn-danger');
        return botonesEliminar.length;
    `);
    
    if (numProductosAntes === 0) {
        throw new Error('No hay productos para eliminar');
    }
    
    console.log(`   ℹ️ Productos antes de eliminar: ${numProductosAntes}`);
    
    // Ahora hacer click en el último
    await driver.executeScript(`
        const botonesEliminar = document.querySelectorAll('button.btn-danger');
        if (botonesEliminar.length > 0) {
            botonesEliminar[botonesEliminar.length - 1].click();
        }
    `);
    
    console.log(`   ✓ Click en botón Eliminar`);
    
    // Esperar y manejar el PRIMER alert (confirm de eliminación)
    await driver.sleep(1000);
    
    try {
        const alert = await driver.switchTo().alert();
        const alertText = await alert.getText();
        console.log(`   ✓ Confirmación recibida: "${alertText}"`);
        await alert.accept();
        console.log(`   ✓ Confirmación aceptada`);
    } catch (e) {
        console.log(`   ⚠ No se detectó confirmación JavaScript: ${e.message}`);
    }
    
    // Esperar y manejar el SEGUNDO alert (mensaje de éxito)
    await driver.sleep(1500);
    
    try {
        const alert2 = await driver.switchTo().alert();
        const alertText2 = await alert2.getText();
        console.log(`   ✓ Alerta de éxito recibida: "${alertText2}"`);
        await alert2.accept();
        console.log(`   ✓ Alerta de éxito aceptada`);
    } catch (e) {
        console.log(`   ⚠ No se detectó segunda alerta: ${e.message}`);
    }
    
    // Esperar a que se actualice la tabla
    await driver.sleep(2000);
    
    // Contar productos después
    const numProductosDespues = await driver.executeScript(`
        const botones = document.querySelectorAll('button.btn-danger');
        return botones.length;
    `);
    
    console.log(`   ℹ️ Productos después de eliminar: ${numProductosDespues}`);
    
    // Validar que efectivamente se eliminó uno
    if (numProductosDespues === numProductosAntes - 1) {
        console.log(`   ✅ Producto eliminado correctamente (${numProductosAntes} → ${numProductosDespues})`);
    } else {
        console.log(`   ⚠️ Advertencia: El conteo no coincide (${numProductosAntes} → ${numProductosDespues})`);
    }
    
    await saveScreenshot(driver, `test_${iteracion}_07_producto_eliminado.png`);
    
    return { antes: numProductosAntes, despues: numProductosDespues };
}

// ==================== FUNCIÓN PRINCIPAL DE PRUEBA ====================
async function ejecutarPrueba(iteracion) {
    const tiempoInicio = Date.now();
    let driver;
    const detalles = {};
    
    try {
        console.log(`\n${'='.repeat(70)}`);
        console.log(`🧪 PRUEBA #${iteracion} - INICIANDO TEST CRUD PRODUCTOS`);
        console.log(`${'='.repeat(70)}`);

        // Configurar Chrome
        let options = new chrome.Options();
        // Descomentar para modo headless
        // options.addArguments('--headless');
        options.addArguments('--start-maximized');
        options.addArguments('--disable-blink-features=AutomationControlled');
        
        // Suprimir errores de GCM/sync de Chrome (opcionales)
        options.addArguments('--disable-background-networking');
        options.addArguments('--disable-sync');
        options.addArguments('--disable-translate');
        options.addArguments('--disable-extensions');
        options.addArguments('--disable-gpu');
        options.addArguments('--no-first-run');
        options.addArguments('--no-default-browser-check');
        
        // Opciones de logging para reducir mensajes
        options.setLoggingPrefs({ browser: 'OFF', driver: 'OFF' });
        options.excludeSwitches(['enable-logging']);

        // Crear driver
        driver = await new Builder()
            .forBrowser('chrome')
            .setChromeOptions(options)
            .build();

        console.log(`✅ Navegador Chrome iniciado`);

        // PASO 1: Abrir la aplicación
        console.log(`\n📍 PASO 1: Abriendo aplicación CRUD...`);
        await driver.get(CONFIG.APP_URL);
        
        // Esperar a que la página cargue completamente
        await driver.wait(until.elementLocated(By.id('productForm')), CONFIG.TIMEOUT_DEFAULT);
        await driver.sleep(2000); // Esperar a que JS termine de cargar productos
        
        const titulo = await driver.getTitle();
        console.log(`   ✓ Título de la página: "${titulo}"`);
        
        await saveScreenshot(driver, `test_${iteracion}_00_pagina_inicial.png`);

        // PASO 2: Crear producto
        console.log(`\n📍 PASO 2: Prueba de CREAR producto`);
        detalles.productoCreado = await probarCrearProducto(driver, iteracion);

        // PASO 3: Listar productos
        console.log(`\n📍 PASO 3: Prueba de LISTAR productos`);
        detalles.numProductos = await probarListarProductos(driver, iteracion);

        // PASO 4: Editar producto
        console.log(`\n📍 PASO 4: Prueba de EDITAR producto`);
        detalles.productoEditado = await probarEditarProducto(driver, iteracion);

        // PASO 5: Eliminar producto
        console.log(`\n📍 PASO 5: Prueba de ELIMINAR producto`);
        detalles.productoEliminado = await probarEliminarProducto(driver, iteracion);

        // Screenshot final
        await saveScreenshot(driver, `test_${iteracion}_08_final.png`);

        const tiempoFinal = Date.now();
        const tiempoTotal = tiempoFinal - tiempoInicio;

        console.log(`\n✅ PRUEBA #${iteracion} COMPLETADA EXITOSAMENTE`);
        console.log(`⏱️  Tiempo de ejecución: ${tiempoTotal}ms (${(tiempoTotal/1000).toFixed(2)}s)`);

        return new TestResult(iteracion, true, tiempoTotal, detalles);

    } catch (error) {
        const tiempoFinal = Date.now();
        const tiempoTotal = tiempoFinal - tiempoInicio;
        
        console.error(`\n❌ ERROR EN PRUEBA #${iteracion}: ${error.message}`);
        console.error(`   Stack: ${error.stack}`);
        
        if (driver) {
            await saveScreenshot(driver, `test_${iteracion}_ERROR.png`);
        }

        return new TestResult(iteracion, false, tiempoTotal, detalles, error.message);

    } finally {
        if (driver) {
            await driver.quit();
            console.log(`🔚 Navegador cerrado`);
        }
    }
}

// ==================== ESTADÍSTICAS ====================
function generarEstadisticas(resultados) {
    const exitosas = resultados.filter(r => r.exito).length;
    const fallidas = resultados.filter(r => !r.exito).length;
    const tiempos = resultados.map(r => r.tiempoEjecucion);
    const tiempoTotal = tiempos.reduce((a, b) => a + b, 0);
    const tiempoPromedio = tiempoTotal / resultados.length;

    return {
        resumen: {
            totalPruebas: resultados.length,
            exitosas: exitosas,
            fallidas: fallidas,
            tasaExito: ((exitosas / resultados.length) * 100).toFixed(2) + '%'
        },
        tiempos: {
            total: `${tiempoTotal}ms (${(tiempoTotal/1000).toFixed(2)}s)`,
            promedio: `${tiempoPromedio.toFixed(2)}ms (${(tiempoPromedio/1000).toFixed(2)}s)`,
            minimo: `${Math.min(...tiempos)}ms`,
            maximo: `${Math.max(...tiempos)}ms`
        },
        detalles: resultados.map(r => ({
            prueba: r.iteracion,
            estado: r.exito ? 'EXITOSA' : 'FALLIDA',
            tiempo: `${r.tiempoEjecucion}ms`,
            detalles: r.detalles,
            error: r.error || 'N/A',
            timestamp: r.timestamp
        }))
    };
}

function mostrarEstadisticas(estadisticas) {
    console.log(`\n\n${'═'.repeat(70)}`);
    console.log(`📊 ESTADÍSTICAS FINALES - TEST CRUD PRODUCTOS`);
    console.log(`${'═'.repeat(70)}\n`);

    console.log(`📈 RESUMEN:`);
    console.log(`   Total: ${estadisticas.resumen.totalPruebas}`);
    console.log(`   ✅ Exitosas: ${estadisticas.resumen.exitosas}`);
    console.log(`   ❌ Fallidas: ${estadisticas.resumen.fallidas}`);
    console.log(`   📊 Tasa de éxito: ${estadisticas.resumen.tasaExito}\n`);

    console.log(`⏱️  TIEMPOS:`);
    console.log(`   Total: ${estadisticas.tiempos.total}`);
    console.log(`   Promedio: ${estadisticas.tiempos.promedio}\n`);

    console.log(`📋 DETALLES:`);
    estadisticas.detalles.forEach(det => {
        console.log(`   ${det.estado === 'EXITOSA' ? '✅' : '❌'} Prueba #${det.prueba}: ${det.estado} - ${det.tiempo}`);
    });

    console.log(`\n${'═'.repeat(70)}`);
}

function guardarReporte(estadisticas) {
    const timestamp = new Date().toISOString().replace(/:/g, '-').split('.')[0];
    const nombreArchivo = `reporte_crud_${timestamp}.json`;
    const rutaArchivo = path.join(CONFIG.RESULTS_DIR, nombreArchivo);
    
    const reporte = {
        fechaEjecucion: new Date().toISOString(),
        aplicacion: 'CRUD Productos',
        herramienta: 'Selenium WebDriver',
        navegador: 'Google Chrome',
        configuracion: CONFIG,
        ...estadisticas
    };

    fs.writeFileSync(rutaArchivo, JSON.stringify(reporte, null, 2));
    console.log(`\n💾 Reporte JSON: ${rutaArchivo}`);
}

// ==================== EJECUCIÓN PRINCIPAL ====================
async function ejecutarTodasLasPruebas() {
    console.log(`\n${'█'.repeat(70)}`);
    console.log(`🚀 SUITE DE PRUEBAS AUTOMATIZADAS - CRUD PRODUCTOS`);
    console.log(`${'█'.repeat(70)}`);
    console.log(`📁 Screenshots: ${path.resolve(CONFIG.SCREENSHOTS_DIR)}`);
    console.log(`📁 Reportes: ${path.resolve(CONFIG.RESULTS_DIR)}`);
    console.log(`🔢 Número de pruebas: ${CONFIG.NUM_PRUEBAS}`);
    console.log(`🌐 URL de la aplicación: ${CONFIG.APP_URL}\n`);

    inicializarDirectorios();

    const resultados = [];
    const tiempoInicioTotal = Date.now();

    for (let i = 1; i <= CONFIG.NUM_PRUEBAS; i++) {
        const resultado = await ejecutarPrueba(i);
        resultados.push(resultado);
        
        if (i < CONFIG.NUM_PRUEBAS) {
            console.log(`\n⏸️  Pausa de ${CONFIG.PAUSA_ENTRE_PRUEBAS/1000}s antes de la siguiente prueba...\n`);
            await new Promise(resolve => setTimeout(resolve, CONFIG.PAUSA_ENTRE_PRUEBAS));
        }
    }

    const tiempoTotalEjecucion = Date.now() - tiempoInicioTotal;

    const estadisticas = generarEstadisticas(resultados);
    mostrarEstadisticas(estadisticas);
    
    console.log(`\n⏱️  TIEMPO TOTAL: ${tiempoTotalEjecucion}ms (${(tiempoTotalEjecucion/1000).toFixed(2)}s)`);

    guardarReporte(estadisticas);

    console.log(`\n${'█'.repeat(70)}`);
    console.log(`✅ SUITE DE PRUEBAS COMPLETADA`);
    console.log(`${'█'.repeat(70)}\n`);
}

// ==================== INICIO ====================
ejecutarTodasLasPruebas().catch(error => {
    console.error('❌ Error fatal:', error);
    process.exit(1);
});