var GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxSKXlZNI0W3Za52LoETxSRZzGVPoHyqHU1ovTPkcxTovBOLdmkHLMAXwVqPNhn4a5X/exec';

async function lerBancoGitHub() {
    var response = await fetch(GOOGLE_SCRIPT_URL + '?t=' + Date.now());
    if (!response.ok) {
        throw new Error('Erro ao ler dados do Google Sheets');
    }
    var dados = await response.json();
    return {
        dados: dados,
        sha: 'sheets-ok'
    };
}

async function salvarBancoGitHub(novosDados, sha, mensagemCommit) {
    console.log('Salvando no Google Sheets:', mensagemCommit);
    
    // Usa text/plain para evitar bloqueio de preflight CORS do navegador com Apps Script
    var response = await fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(novosDados)
    });

    if (!response.ok) {
        throw new Error('Erro ao gravar dados no Google Sheets');
    }
    return await response.json();
}

async function gerarHash(texto) {
    var encoder = new TextEncoder();
    var data = encoder.encode(texto);
    var hashBuffer = await crypto.subtle.digest('SHA-256', data);
    var hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(function(b) {
        return b.toString(16).padStart(2, '0');
    }).join('');
}