var GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzBVTG01vVI-DrrccNcY9IpzVeMD_THxa-9D2AnxWlGMzLjxLZP9qXtr2baBkzAsjBg/exec';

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
    return hashArray.map(function (b) {
        return b.toString(16).padStart(2, '0');
    }).join('');
}

function abrirZoomFoto(src) {
    var modalZoom = document.getElementById('modal-zoom-foto');
    if (!modalZoom) {
        var htmlZoom =
            '<div id="modal-zoom-foto" class="modal-zoom hidden" onclick="fecharZoomFoto()">' +
            '<span class="fechar-zoom" onclick="fecharZoomFoto()">&times;</span>' +
            '<img id="img-zoom-ampliada" src="" alt="Foto ampliada" onclick="event.stopPropagation()">' +
            '</div>';
        document.body.insertAdjacentHTML('beforeend', htmlZoom);
        modalZoom = document.getElementById('modal-zoom-foto');
    }
    document.getElementById('img-zoom-ampliada').src = src;
    modalZoom.classList.remove('hidden');
}

function fecharZoomFoto() {
    var modalZoom = document.getElementById('modal-zoom-foto');
    if (modalZoom) {
        modalZoom.classList.add('hidden');
    }
}