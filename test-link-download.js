// Script de prueba para verificar qué se descarga del link
// Usando fetch nativo de Node.js

async function testLinkDownload(url) {
  try {
    console.log(`🔗 Probando descarga desde: ${url}`);
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        'Accept': 'application/pdf,application/octet-stream,*/*',
        'Accept-Encoding': 'gzip, deflate, br',
      },
      redirect: 'follow',
    });

    console.log(`📡 Response status: ${response.status}`);
    console.log(`📡 Response headers:`, Object.fromEntries(response.headers.entries()));

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const contentType = response.headers.get('content-type');
    console.log(`📄 Content-Type detectado: ${contentType}`);

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    console.log(`📊 Tamaño del archivo descargado: ${buffer.length} bytes`);
    
    // Verificar que no sea HTML (buscar tags HTML comunes)
    const contentString = buffer.toString('utf8', 0, Math.min(1000, buffer.length));
    const htmlIndicators = ['<!DOCTYPE html>', '<html', '<head', '<body', '<title', '<meta'];
    const isHtml = htmlIndicators.some(indicator => contentString.toLowerCase().includes(indicator.toLowerCase()));
    
    if (isHtml) {
      console.error(`❌ El contenido descargado parece ser HTML, no PDF`);
      console.error(`❌ Primeros 500 caracteres:`, contentString.substring(0, 500));
      return;
    }

    // Verificar que sea un PDF válido (debe empezar con %PDF)
    const pdfHeader = buffer.toString('ascii', 0, 4);
    console.log(`📄 Header del archivo: "${pdfHeader}"`);
    
    if (pdfHeader !== '%PDF') {
      console.error(`❌ El archivo no es un PDF válido. Header: "${pdfHeader}"`);
      console.error(`❌ Primeros 100 bytes como hex:`, buffer.slice(0, 100).toString('hex'));
      return;
    }

    console.log(`✅ PDF válido detectado!`);
    
    // Guardar el archivo para inspección
    const fs = require('fs');
    fs.writeFileSync('downloaded-content.pdf', buffer);
    console.log(`💾 Archivo guardado como 'downloaded-content.pdf'`);
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

// URL de prueba - PDF directo del gobierno argentino
const testUrl = 'https://www.argentina.gob.ar/sites/default/files/2024/06/2024-08_instructivo_inscripcion_recetarios_electronicos_1482024.pdf';
testLinkDownload(testUrl);
