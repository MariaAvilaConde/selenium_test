// selenium-automated-test.js
const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const fs = require('fs');
const path = require('path');

// Configuración
const NUM_PRUEBAS = 5; // Número de veces que se ejecutará la prueba
const SCREENSHOTS_DIR = './screenshots';
const RESULTS_DIR = './resultados';

// Crear directorios si no existen
if (!fs.existsSync(SCREENSHOTS_DIR)) {
    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}
if (!fs.existsSync(RESULTS_DIR)) {
    fs.mkdirSync(RESULTS_DIR, { recursive: true });
}

// Clase para almacenar resultados de cada prueba
class TestResult {
    constructor(iteracion, exito, tiempoEjecucion, error = null) {
        this.iteracion = iteracion;
        this.exito = exito;
        this.tiempoEjecucion = tiempoEjecucion;
        this.error = error;
        this.timestamp = new Date().toISOString();
    }
}

// Función para guardar screenshot
async function saveScreenshot(driver, nombre) {
    try {
        const screenshot = await driver.takeScreenshot();
        const filepath = path.join(SCREENSHOTS_DIR, nombre);
        fs.writeFileSync(filepath, screenshot, 'base64');
        console.log(`   📸 Screenshot guardado: ${filepath}`);
        return filepath;
    } catch (error) {
        console.error(`   ❌ Error guardando screenshot: ${error.message}`);
        return null;
    }
}

// Función principal de prueba
async function ejecutarPrueba(iteracion) {
    const tiempoInicio = Date.now();
    let driver;
    
    try {
        console.log(`\n${'='.repeat(60)}`);
        console.log(`🧪 PRUEBA #${iteracion} - Iniciando...`);
        console.log(`${'='.repeat(60)}`);

        // Configurar Chrome
        let options = new chrome.Options();
        // Comentar la siguiente línea para ver el navegador en acción
        // options.addArguments('--headless');
        options.addArguments('--start-maximized');
        options.addArguments('--disable-blink-features=AutomationControlled');

        // Crear driver
        driver = await new Builder()
            .forBrowser('chrome')
            .setChromeOptions(options)
            .build();

        console.log(`✅ Navegador Chrome iniciado`);

        // PASO 1: Abrir la página
        console.log(`\n📍 PASO 1: Navegando a la página de prueba...`);
        await driver.get('https://www.selenium.dev/selenium/web/web-form.html');
        await saveScreenshot(driver, `prueba_${iteracion}_01_pagina_inicial.png`);
        console.log(`✅ Página cargada exitosamente`);

        // Validar título
        const titulo = await driver.getTitle();
        console.log(`   📄 Título de la página: "${titulo}"`);
        if (titulo !== 'Web form') {
            throw new Error('El título de la página no es el esperado');
        }

        // PASO 2: Llenar el formulario
        console.log(`\n📍 PASO 2: Llenando el formulario...`);
        
        // Campo de texto
        const campoTexto = await driver.wait(
            until.elementLocated(By.id('my-text-id')), 
            10000
        );
        await campoTexto.clear();
        await campoTexto.sendKeys(`Prueba automatizada #${iteracion}`);
        console.log(`   ✓ Campo de texto completado`);

        // Campo de contraseña
        const campoPassword = await driver.findElement(By.name('my-password'));
        await campoPassword.clear();
        await campoPassword.sendKeys('Test123!@#');
        console.log(`   ✓ Campo de contraseña completado`);

        // Textarea
        const textarea = await driver.findElement(By.name('my-textarea'));
        await textarea.clear();
        await textarea.sendKeys('Este es un comentario de prueba automatizado para validar el funcionamiento del formulario.');
        console.log(`   ✓ Área de texto completada`);

        await saveScreenshot(driver, `prueba_${iteracion}_02_formulario_texto.png`);

        // Dropdown (Select)
        const dropdown = await driver.findElement(By.name('my-select'));
        await dropdown.click();
        await driver.sleep(500);
        const opcion = await driver.findElement(By.css('option[value="2"]'));
        await opcion.click();
        console.log(`   ✓ Opción del dropdown seleccionada`);

        // Datalist
        const datalist = await driver.findElement(By.name('my-datalist'));
        await datalist.sendKeys('San Francisco');
        console.log(`   ✓ Datalist completado`);

        // Checkbox
        const checkbox = await driver.findElement(By.id('my-check-2'));
        if (!await checkbox.isSelected()) {
            await checkbox.click();
        }
        console.log(`   ✓ Checkbox marcado`);

        // Radio button
        const radioButton = await driver.findElement(By.id('my-radio-2'));
        await radioButton.click();
        console.log(`   ✓ Radio button seleccionado`);

        await saveScreenshot(driver, `prueba_${iteracion}_03_formulario_completo.png`);

        // PASO 3: Enviar el formulario
        console.log(`\n📍 PASO 3: Enviando el formulario...`);
        const botonSubmit = await driver.findElement(By.css('button[type="submit"]'));
        await botonSubmit.click();
        console.log(`   ✓ Clic en botón Submit ejecutado`);

        // PASO 4: Validar resultados
        console.log(`\n📍 PASO 4: Validando resultados...`);
        
        // Esperar a que cambie la URL
        await driver.wait(until.urlContains('submitted'), 10000);
        const urlFinal = await driver.getCurrentUrl();
        console.log(`   ✓ URL después del submit: ${urlFinal}`);

        // Esperar y obtener el mensaje de confirmación
        const mensajeElemento = await driver.wait(
            until.elementLocated(By.id('message')), 
            10000
        );
        const textoMensaje = await mensajeElemento.getText();
        console.log(`   ✓ Mensaje recibido: "${textoMensaje}"`);

        await saveScreenshot(driver, `prueba_${iteracion}_04_resultado_final.png`);

        // Validar que el mensaje contiene "Received!"
        if (!textoMensaje.includes('Received!')) {
            throw new Error('El mensaje de confirmación no contiene el texto esperado');
        }

        const tiempoFinal = Date.now();
        const tiempoTotal = tiempoFinal - tiempoInicio;

        console.log(`\n✅ PRUEBA #${iteracion} COMPLETADA EXITOSAMENTE`);
        console.log(`⏱️  Tiempo de ejecución: ${tiempoTotal}ms (${(tiempoTotal/1000).toFixed(2)}s)`);

        return new TestResult(iteracion, true, tiempoTotal);

    } catch (error) {
        const tiempoFinal = Date.now();
        const tiempoTotal = tiempoFinal - tiempoInicio;
        
        console.error(`\n❌ ERROR EN PRUEBA #${iteracion}: ${error.message}`);
        
        if (driver) {
            await saveScreenshot(driver, `prueba_${iteracion}_ERROR.png`);
        }

        return new TestResult(iteracion, false, tiempoTotal, error.message);

    } finally {
        if (driver) {
            await driver.quit();
            console.log(`🔚 Navegador cerrado`);
        }
    }
}

// Función para generar estadísticas
function generarEstadisticas(resultados) {
    const exitosas = resultados.filter(r => r.exito).length;
    const fallidas = resultados.filter(r => !r.exito).length;
    const tiempos = resultados.map(r => r.tiempoEjecucion);
    const tiempoTotal = tiempos.reduce((a, b) => a + b, 0);
    const tiempoPromedio = tiempoTotal / resultados.length;
    const tiempoMin = Math.min(...tiempos);
    const tiempoMax = Math.max(...tiempos);

    const estadisticas = {
        resumen: {
            totalPruebas: resultados.length,
            exitosas: exitosas,
            fallidas: fallidas,
            tasaExito: ((exitosas / resultados.length) * 100).toFixed(2) + '%'
        },
        tiempos: {
            total: `${tiempoTotal}ms (${(tiempoTotal/1000).toFixed(2)}s)`,
            promedio: `${tiempoPromedio.toFixed(2)}ms (${(tiempoPromedio/1000).toFixed(2)}s)`,
            minimo: `${tiempoMin}ms (${(tiempoMin/1000).toFixed(2)}s)`,
            maximo: `${tiempoMax}ms (${(tiempoMax/1000).toFixed(2)}s)`
        },
        detalles: resultados.map(r => ({
            prueba: r.iteracion,
            estado: r.exito ? 'EXITOSA' : 'FALLIDA',
            tiempo: `${r.tiempoEjecucion}ms`,
            error: r.error || 'N/A',
            timestamp: r.timestamp
        }))
    };

    return estadisticas;
}

// Función para mostrar estadísticas en consola
function mostrarEstadisticas(estadisticas) {
    console.log(`\n\n${'═'.repeat(70)}`);
    console.log(`📊 ESTADÍSTICAS FINALES DE LAS PRUEBAS`);
    console.log(`${'═'.repeat(70)}\n`);

    console.log(`📈 RESUMEN GENERAL:`);
    console.log(`   Total de pruebas ejecutadas: ${estadisticas.resumen.totalPruebas}`);
    console.log(`   ✅ Pruebas exitosas: ${estadisticas.resumen.exitosas}`);
    console.log(`   ❌ Pruebas fallidas: ${estadisticas.resumen.fallidas}`);
    console.log(`   📊 Tasa de éxito: ${estadisticas.resumen.tasaExito}\n`);

    console.log(`⏱️  TIEMPOS DE EJECUCIÓN:`);
    console.log(`   Tiempo total: ${estadisticas.tiempos.total}`);
    console.log(`   Tiempo promedio por prueba: ${estadisticas.tiempos.promedio}`);
    console.log(`   Tiempo mínimo: ${estadisticas.tiempos.minimo}`);
    console.log(`   Tiempo máximo: ${estadisticas.tiempos.maximo}\n`);

    console.log(`📋 DETALLE DE CADA PRUEBA:`);
    console.log(`${'─'.repeat(70)}`);
    estadisticas.detalles.forEach(detalle => {
        const icono = detalle.estado === 'EXITOSA' ? '✅' : '❌';
        console.log(`   ${icono} Prueba #${detalle.prueba}: ${detalle.estado} - ${detalle.tiempo}`);
        if (detalle.error !== 'N/A') {
            console.log(`      Error: ${detalle.error}`);
        }
    });

    console.log(`\n${'═'.repeat(70)}`);
}

// Función para guardar reporte en archivo
function guardarReporte(estadisticas) {
    const timestamp = new Date().toISOString().replace(/:/g, '-').split('.')[0];
    const nombreArchivo = `reporte_${timestamp}.json`;
    const rutaArchivo = path.join(RESULTS_DIR, nombreArchivo);
    
    const reporte = {
        fechaEjecucion: new Date().toISOString(),
        herramienta: 'Selenium WebDriver',
        navegador: 'Google Chrome',
        ...estadisticas
    };

    fs.writeFileSync(rutaArchivo, JSON.stringify(reporte, null, 2));
    console.log(`\n💾 Reporte guardado en: ${rutaArchivo}`);

    // También guardar un reporte en texto plano
    const nombreTexto = `reporte_${timestamp}.txt`;
    const rutaTexto = path.join(RESULTS_DIR, nombreTexto);
    let contenidoTexto = `
${'═'.repeat(70)}
REPORTE DE PRUEBAS AUTOMATIZADAS CON SELENIUM
${'═'.repeat(70)}

Fecha: ${new Date().toLocaleString()}
Herramienta: Selenium WebDriver
Navegador: Google Chrome

RESUMEN GENERAL:
- Total de pruebas: ${estadisticas.resumen.totalPruebas}
- Exitosas: ${estadisticas.resumen.exitosas}
- Fallidas: ${estadisticas.resumen.fallidas}
- Tasa de éxito: ${estadisticas.resumen.tasaExito}

TIEMPOS DE EJECUCIÓN:
- Total: ${estadisticas.tiempos.total}
- Promedio: ${estadisticas.tiempos.promedio}
- Mínimo: ${estadisticas.tiempos.minimo}
- Máximo: ${estadisticas.tiempos.maximo}

DETALLE DE PRUEBAS:
${'─'.repeat(70)}
`;

    estadisticas.detalles.forEach(detalle => {
        contenidoTexto += `\nPrueba #${detalle.prueba}: ${detalle.estado} - ${detalle.tiempo}\n`;
        if (detalle.error !== 'N/A') {
            contenidoTexto += `Error: ${detalle.error}\n`;
        }
    });

    contenidoTexto += `\n${'═'.repeat(70)}\n`;
    
    fs.writeFileSync(rutaTexto, contenidoTexto);
    console.log(`💾 Reporte en texto guardado en: ${rutaTexto}`);
}

// Función principal
async function ejecutarTodasLasPruebas() {
    console.log(`\n${'█'.repeat(70)}`);
    console.log(`🚀 INICIANDO SUITE DE PRUEBAS AUTOMATIZADAS CON SELENIUM`);
    console.log(`${'█'.repeat(70)}`);
    console.log(`📁 Screenshots se guardarán en: ${path.resolve(SCREENSHOTS_DIR)}`);
    console.log(`📁 Reportes se guardarán en: ${path.resolve(RESULTS_DIR)}`);
    console.log(`🔢 Número de pruebas a ejecutar: ${NUM_PRUEBAS}\n`);

    const resultados = [];
    const tiempoInicioTotal = Date.now();

    // Ejecutar todas las pruebas
    for (let i = 1; i <= NUM_PRUEBAS; i++) {
        const resultado = await ejecutarPrueba(i);
        resultados.push(resultado);
        
        // Pausa entre pruebas (opcional)
        if (i < NUM_PRUEBAS) {
            console.log(`\n⏸️  Pausa de 2 segundos antes de la siguiente prueba...\n`);
            await new Promise(resolve => setTimeout(resolve, 2000));
        }
    }

    const tiempoFinalTotal = Date.now();
    const tiempoTotalEjecucion = tiempoFinalTotal - tiempoInicioTotal;

    // Generar y mostrar estadísticas
    const estadisticas = generarEstadisticas(resultados);
    mostrarEstadisticas(estadisticas);
    
    console.log(`\n⏱️  TIEMPO TOTAL DE EJECUCIÓN (incluyendo pausas): ${tiempoTotalEjecucion}ms (${(tiempoTotalEjecucion/1000).toFixed(2)}s)`);

    // Guardar reporte
    guardarReporte(estadisticas);

    console.log(`\n${'█'.repeat(70)}`);
    console.log(`✅ SUITE DE PRUEBAS COMPLETADA`);
    console.log(`${'█'.repeat(70)}\n`);
}

// Ejecutar
ejecutarTodasLasPruebas().catch(error => {
    console.error('❌ Error fatal:', error);
    process.exit(1);
});