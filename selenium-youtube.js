// selenium-youtube-test.js
const { Builder, By, until, Key } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const fs = require('fs');
const path = require('path');

// Configuración
const NUM_PRUEBAS = 3; // Número de veces que se ejecutará la prueba
const SCREENSHOTS_DIR = './screenshots-youtube';
const RESULTS_DIR = './resultados-youtube';
const TIEMPO_ESPERA = 15000; // 15 segundos de espera máxima

// Crear directorios si no existen
if (!fs.existsSync(SCREENSHOTS_DIR)) {
    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}
if (!fs.existsSync(RESULTS_DIR)) {
    fs.mkdirSync(RESULTS_DIR, { recursive: true });
}

// Clase para almacenar resultados de cada prueba
class TestResult {
    constructor(iteracion, exito, tiempoEjecucion, pasosFallidos = [], error = null) {
        this.iteracion = iteracion;
        this.exito = exito;
        this.tiempoEjecucion = tiempoEjecucion;
        this.pasosFallidos = pasosFallidos;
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

// Función para esperar un momento
async function esperar(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Función principal de prueba
async function ejecutarPrueba(iteracion) {
    const tiempoInicio = Date.now();
    let driver;
    const pasosFallidos = [];
    
    try {
        console.log(`\n${'='.repeat(60)}`);
        console.log(`🧪 PRUEBA #${iteracion} - Iniciando pruebas de YouTube...`);
        console.log(`${'='.repeat(60)}`);

        // Configurar Chrome
        let options = new chrome.Options();
        // Comentar la siguiente línea para ver el navegador en acción
        // options.addArguments('--headless');
        options.addArguments('--start-maximized');
        options.addArguments('--disable-blink-features=AutomationControlled');
        options.addArguments('--disable-notifications');
        options.addArguments('--mute-audio'); // Silenciar audio

        // Crear driver
        driver = await new Builder()
            .forBrowser('chrome')
            .setChromeOptions(options)
            .build();

        console.log(`✅ Navegador Chrome iniciado`);

        // PASO 1: Abrir YouTube
        console.log(`\n📍 PASO 1: Navegando a YouTube...`);
        await driver.get('https://www.youtube.com');
        await esperar(3000);
        await saveScreenshot(driver, `prueba_${iteracion}_01_youtube_home.png`);
        
        const titulo = await driver.getTitle();
        console.log(`   📄 Título de la página: "${titulo}"`);
        console.log(`✅ YouTube cargado exitosamente`);

        // PASO 2: Buscar un video
        console.log(`\n📍 PASO 2: Buscando un video...`);
        try {
            const searchBox = await driver.wait(
                until.elementLocated(By.name('search_query')), 
                TIEMPO_ESPERA
            );
            await searchBox.clear();
            const terminoBusqueda = `selenium testing tutorial ${iteracion}`;
            await searchBox.sendKeys(terminoBusqueda);
            console.log(`   ✓ Término de búsqueda ingresado: "${terminoBusqueda}"`);
            
            await searchBox.sendKeys(Key.RETURN);
            console.log(`   ✓ Búsqueda enviada`);
            
            await esperar(3000);
            await saveScreenshot(driver, `prueba_${iteracion}_02_busqueda_resultados.png`);
        } catch (error) {
            pasosFallidos.push('Búsqueda de video');
            throw new Error(`Error en búsqueda: ${error.message}`);
        }

        // PASO 3: Verificar resultados de búsqueda
        console.log(`\n📍 PASO 3: Verificando resultados de búsqueda...`);
        try {
            await driver.wait(until.urlContains('search'), 10000);
            const urlActual = await driver.getCurrentUrl();
            console.log(`   ✓ URL de resultados: ${urlActual}`);
            
            // Esperar a que carguen los videos
            await driver.wait(
                until.elementLocated(By.css('ytd-video-renderer')),
                TIEMPO_ESPERA
            );
            
            const videos = await driver.findElements(By.css('ytd-video-renderer'));
            console.log(`   ✓ Se encontraron ${videos.length} videos en los resultados`);
            
            if (videos.length === 0) {
                throw new Error('No se encontraron videos en los resultados');
            }
        } catch (error) {
            pasosFallidos.push('Verificación de resultados');
            throw new Error(`Error verificando resultados: ${error.message}`);
        }

        // PASO 4: Hacer clic en el primer video
        console.log(`\n📍 PASO 4: Haciendo clic en el primer video...`);
        try {
            const primerVideo = await driver.findElement(By.css('ytd-video-renderer a#video-title'));
            const tituloVideo = await primerVideo.getAttribute('title');
            console.log(`   📹 Video seleccionado: "${tituloVideo}"`);
            
            await primerVideo.click();
            console.log(`   ✓ Clic en video ejecutado`);
            
            await esperar(5000);
            await saveScreenshot(driver, `prueba_${iteracion}_03_video_cargando.png`);
        } catch (error) {
            pasosFallidos.push('Clic en video');
            throw new Error(`Error al hacer clic en video: ${error.message}`);
        }

        // PASO 5: Verificar que el video se está reproduciendo
        console.log(`\n📍 PASO 5: Verificando reproducción del video...`);
        try {
            await driver.wait(until.urlContains('watch'), 10000);
            const urlVideo = await driver.getCurrentUrl();
            console.log(`   ✓ URL del video: ${urlVideo}`);
            
            // Esperar a que el reproductor esté presente
            await driver.wait(
                until.elementLocated(By.css('video.html5-main-video')),
                TIEMPO_ESPERA
            );
            console.log(`   ✓ Reproductor de video cargado`);
            
            // Obtener título del video
            const tituloElemento = await driver.wait(
                until.elementLocated(By.css('h1.ytd-watch-metadata yt-formatted-string')),
                TIEMPO_ESPERA
            );
            const tituloVideoActual = await tituloElemento.getText();
            console.log(`   📹 Título del video reproduciendo: "${tituloVideoActual}"`);
            
            await saveScreenshot(driver, `prueba_${iteracion}_04_video_reproduciendose.png`);
        } catch (error) {
            pasosFallidos.push('Verificación de reproducción');
            throw new Error(`Error verificando reproducción: ${error.message}`);
        }

        // PASO 6: Interactuar con controles del video
        console.log(`\n📍 PASO 6: Probando controles del video...`);
        try {
            const videoPlayer = await driver.findElement(By.css('video.html5-main-video'));
            
            // Hacer clic en el video para pausar/reproducir
            await videoPlayer.click();
            await esperar(1000);
            console.log(`   ✓ Control de pausa/reproducción probado`);
            
            await saveScreenshot(driver, `prueba_${iteracion}_05_controles_probados.png`);
        } catch (error) {
            pasosFallidos.push('Controles de video');
            console.log(`   ⚠️ Advertencia: No se pudieron probar los controles: ${error.message}`);
        }

        // PASO 7: Verificar información del video
        console.log(`\n📍 PASO 7: Recopilando información del video...`);
        try {
            // Scroll para ver más información
            await driver.executeScript('window.scrollBy(0, 300)');
            await esperar(2000);
            
            // Obtener información del canal
            try {
                const canalElemento = await driver.findElement(By.css('ytd-channel-name a'));
                const nombreCanal = await canalElemento.getText();
                console.log(`   📺 Canal: "${nombreCanal}"`);
            } catch (e) {
                console.log(`   ⚠️ No se pudo obtener nombre del canal`);
            }
            
            await saveScreenshot(driver, `prueba_${iteracion}_06_informacion_video.png`);
            console.log(`   ✓ Información del video recopilada`);
        } catch (error) {
            console.log(`   ⚠️ Advertencia: Error recopilando información: ${error.message}`);
        }

        // PASO 8: Volver a la página principal
        console.log(`\n📍 PASO 8: Volviendo a la página principal...`);
        try {
            await driver.get('https://www.youtube.com');
            await esperar(2000);
            console.log(`   ✓ Regresado a la página principal de YouTube`);
            
            await saveScreenshot(driver, `prueba_${iteracion}_07_vuelta_home.png`);
        } catch (error) {
            pasosFallidos.push('Volver a home');
            throw new Error(`Error volviendo al inicio: ${error.message}`);
        }

        const tiempoFinal = Date.now();
        const tiempoTotal = tiempoFinal - tiempoInicio;

        console.log(`\n✅ PRUEBA #${iteracion} COMPLETADA EXITOSAMENTE`);
        console.log(`⏱️  Tiempo de ejecución: ${tiempoTotal}ms (${(tiempoTotal/1000).toFixed(2)}s)`);
        if (pasosFallidos.length > 0) {
            console.log(`⚠️  Pasos con advertencias: ${pasosFallidos.join(', ')}`);
        }

        return new TestResult(iteracion, true, tiempoTotal, pasosFallidos);

    } catch (error) {
        const tiempoFinal = Date.now();
        const tiempoTotal = tiempoFinal - tiempoInicio;
        
        console.error(`\n❌ ERROR EN PRUEBA #${iteracion}: ${error.message}`);
        
        if (driver) {
            await saveScreenshot(driver, `prueba_${iteracion}_ERROR.png`);
        }

        return new TestResult(iteracion, false, tiempoTotal, pasosFallidos, error.message);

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
            pasosFallidos: r.pasosFallidos.length > 0 ? r.pasosFallidos : 'Ninguno',
            error: r.error || 'N/A',
            timestamp: r.timestamp
        }))
    };

    return estadisticas;
}

// Función para mostrar estadísticas en consola
function mostrarEstadisticas(estadisticas) {
    console.log(`\n\n${'═'.repeat(70)}`);
    console.log(`📊 ESTADÍSTICAS FINALES DE LAS PRUEBAS DE YOUTUBE`);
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
        if (detalle.pasosFallidos !== 'Ninguno') {
            console.log(`      ⚠️ Pasos con advertencias: ${detalle.pasosFallidos}`);
        }
        if (detalle.error !== 'N/A') {
            console.log(`      ❌ Error: ${detalle.error}`);
        }
    });

    console.log(`\n${'═'.repeat(70)}`);
}

// Función para guardar reporte en archivo
function guardarReporte(estadisticas) {
    const timestamp = new Date().toISOString().replace(/:/g, '-').split('.')[0];
    const nombreArchivo = `reporte_youtube_${timestamp}.json`;
    const rutaArchivo = path.join(RESULTS_DIR, nombreArchivo);
    
    const reporte = {
        fechaEjecucion: new Date().toISOString(),
        herramienta: 'Selenium WebDriver',
        navegador: 'Google Chrome',
        sitioWeb: 'YouTube',
        ...estadisticas
    };

    fs.writeFileSync(rutaArchivo, JSON.stringify(reporte, null, 2));
    console.log(`\n💾 Reporte JSON guardado en: ${rutaArchivo}`);

    // También guardar un reporte en texto plano
    const nombreTexto = `reporte_youtube_${timestamp}.txt`;
    const rutaTexto = path.join(RESULTS_DIR, nombreTexto);
    let contenidoTexto = `
${'═'.repeat(70)}
REPORTE DE PRUEBAS AUTOMATIZADAS EN YOUTUBE CON SELENIUM
${'═'.repeat(70)}

Fecha: ${new Date().toLocaleString()}
Herramienta: Selenium WebDriver
Navegador: Google Chrome
Sitio Web: YouTube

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
        if (detalle.pasosFallidos !== 'Ninguno') {
            contenidoTexto += `Pasos con advertencias: ${detalle.pasosFallidos}\n`;
        }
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
    console.log(`🚀 INICIANDO SUITE DE PRUEBAS AUTOMATIZADAS DE YOUTUBE`);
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
        
        // Pausa entre pruebas
        if (i < NUM_PRUEBAS) {
            console.log(`\n⏸️  Pausa de 3 segundos antes de la siguiente prueba...\n`);
            await esperar(3000);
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