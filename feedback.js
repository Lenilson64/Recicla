(function () {
    // Só exibe o rodapé de comentário se houver um usuário logado
    var usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado'));
    if (!usuarioLogado) return;

    var containerHTML =
        '<footer class="feedback-rodape">' +
        '<p>Este projeto está sendo útil? Ajude-nos a melhorar e mostre sua opinião.</p> <p>Deixe um comentário, crítica ou sugestão, clicando no botão abaixo.</p>' +
        '<button type="button" class="btn-feedback" onclick="abrirModalFeedback()">Escrever comentário</button>' +
        '</footer>' +
        '<div id="modal-feedback" class="modal oculto">' +
        '<div class="modal-conteudo">' +
        '<span class="btn-fechar" onclick="fecharModalFeedback()">&times;</span>' +
        '<h3>Deixe seu Comentário</h3>' +
        '<p>Sua opinião ajuda a melhorar o Recicla+.</p>' +
        '<form id="form-feedback" onsubmit="salvarFeedback(event)">' +
        '<select id="fb-tipo" required>' +
        '<option value="">Selecione o tipo...</option>' +
        '<option value="Elogio">Elogio</option>' +
        '<option value="Crítica">Crítica</option>' +
        '<option value="Sugestão">Sugestão</option>' +
        '</select>' +
        '<textarea id="fb-texto" rows="4" maxlength="250" placeholder="Escreva aqui seu comentário (máx. 250 caracteres)..." oninput="atualizarContadorFeedback(this)" required></textarea>' +
        '<small id="fb-contador" style="text-align: right; color: var(--text-muted); font-size: 0.8rem;">0 / 250 caracteres</small>' +
        '<button type="submit" id="btn-enviar-feedback" class="btn-submit">Enviar Comentário</button>' +
        '</form>' +
        '</div>' +
        '</div>';

    document.body.insertAdjacentHTML('beforeend', containerHTML);
})();

function abrirModalFeedback() {
    document.getElementById('form-feedback').reset();
    document.getElementById('fb-contador').innerText = '0 / 250 caracteres';
    document.getElementById('modal-feedback').classList.remove('oculto');
}

function fecharModalFeedback() {
    document.getElementById('modal-feedback').classList.add('oculto');
}

function atualizarContadorFeedback(textarea) {
    document.getElementById('fb-contador').innerText = textarea.value.length + ' / 250 caracteres';
}

async function salvarFeedback(event) {
    event.preventDefault();
    var btn = document.getElementById('btn-enviar-feedback');
    btn.disabled = true;
    btn.innerText = 'Enviando...';

    var tipo = document.getElementById('fb-tipo').value;
    var texto = document.getElementById('fb-texto').value.trim();
    var usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado'));

    if (!usuarioLogado) return;

    try {
        var res = await lerBancoGitHub();
        var dados = res.dados;
        var sha = res.sha;

        if (!dados.comentarios) {
            dados.comentarios = [];
        }

        var novoComentario = {
            id: Date.now(),
            tipo: tipo,
            mensagem: texto,
            autor: usuarioLogado.nome,
            perfil: usuarioLogado.tipo === 'descartar' ? 'Descartante' : 'Coletor',
            whatsapp: usuarioLogado.whatsapp,
            data: new Date().toISOString()
        };

        dados.comentarios.unshift(novoComentario);
        await salvarBancoGitHub(dados, sha, 'Novo comentário (' + tipo + ') por ' + usuarioLogado.nome);

        alert('Obrigado! Seu comentário foi registrado com sucesso.');
        fecharModalFeedback();
    } catch (e) {
        console.error(e);
        alert('Erro ao enviar comentário. Tente novamente.');
    } finally {
        btn.disabled = false;
        btn.innerText = 'Enviar Comentário';
    }
}
