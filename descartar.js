var usuario = JSON.parse(localStorage.getItem('usuarioLogado'));

if (!usuario || usuario.tipo !== 'descartar') {
    window.location.href = 'index.html';
}

document.getElementById('nome-usuario').innerText = usuario ? usuario.nome : '';

var modalItem = document.getElementById('modal-item');
var listaCache = [];
var statusAtualDescarte = 'ativas';
var ICONE_PIN_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="flex-shrink:0;"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>';

function atualizarContadoresItem() {
    var nomeEl = document.getElementById('item-nome');
    var bairroEl = document.getElementById('item-bairro');
    var obsEl = document.getElementById('item-obs');

    document.getElementById('cont-item-nome').innerText = nomeEl.value.length + ' / 40 caracteres';
    document.getElementById('cont-item-bairro').innerText = bairroEl.value.length + ' / 20 caracteres';
    document.getElementById('cont-item-obs').innerText = obsEl.value.length + ' / 255 caracteres';

    obsEl.style.height = 'auto';
    obsEl.style.height = Math.max(48, obsEl.scrollHeight) + 'px';
}

function abrirModalNovoItem() {
    document.getElementById('form-item').reset();
    document.getElementById('item-id-edicao').value = '';
    document.getElementById('modal-item-titulo').innerText = 'Cadastrar Objeto';
    document.getElementById('modal-item-subtitulo').innerText = 'Informe o que você precisa descartar e o bairro.';
    document.getElementById('btn-salvar-item').innerText = 'Disponibilizar para Coleta';
    limparTodasFotos();
    atualizarContadoresItem();
    modalItem.classList.remove('oculto');
}

function abrirModalEditarItem(idItem) {
    var item = listaCache.find(function (i) { return i.id === idItem; });
    if (!item) return;

    document.getElementById('item-id-edicao').value = item.id;
    document.getElementById('item-nome').value = item.item;
    document.getElementById('item-bairro').value = item.bairro;
    document.getElementById('item-obs').value = item.observacao || '';

    if (item.fotos && item.fotos.length > 0) {
        fotosAtuais = item.fotos.slice(0, 3);
    } else if (item.foto) {
        fotosAtuais = [item.foto];
    } else {
        fotosAtuais = [];
    }
    renderizarPreviewFotos();

    document.getElementById('modal-item-titulo').innerText = 'Editar Objeto';
    document.getElementById('modal-item-subtitulo').innerText = 'Altere as informações do objeto cadastrado.';
    document.getElementById('btn-salvar-item').innerText = 'Salvar Alterações';
    atualizarContadoresItem();
    modalItem.classList.remove('oculto');
}

function fecharModalItem() {
    modalItem.classList.add('oculto');
    document.getElementById('form-item').reset();
    document.getElementById('item-id-edicao').value = '';
    limparTodasFotos();
    atualizarContadoresItem();
}

function filtrarStatusDescarte(status, btn) {
    statusAtualDescarte = status;
    document.querySelectorAll('.filtro-btn').forEach(function (b) {
        b.classList.remove('ativo');
    });
    btn.classList.add('ativo');
    renderizarMeusItens();
}

async function carregarMeusItens() {
    var listaEl = document.getElementById('lista-meus-descartes');
    listaEl.innerHTML = '<p class="loading">Carregando seus itens...</p>';
    var meuTel = usuario.whatsapp.replace(/\D/g, '');

    try {
        var res = await lerBancoGitHub();
        var dados = res.dados;
        listaCache = dados.descartes.filter(function (item) {
            var telItem = item.whatsapp ? item.whatsapp.replace(/\D/g, '') : '';
            return telItem === meuTel && item.status !== 'cancelado_descartante';
        });

        renderizarMeusItens();
    } catch (e) {
        console.error(e);
        listaEl.innerHTML = '<p class="erro">Erro ao carregar seus itens.</p>';
    }
}

function renderizarMeusItens() {
    var listaEl = document.getElementById('lista-meus-descartes');
    listaEl.innerHTML = '';

    var itensFiltrados = listaCache.filter(function (item) {
        if (statusAtualDescarte === 'ativas') {
            return item.status === 'disponivel' || item.status === 'reservado';
        }
        if (statusAtualDescarte === 'finalizadas') {
            return item.status === 'concluido';
        }
        return false;
    });

    if (itensFiltrados.length === 0) {
        var msgVazio = statusAtualDescarte === 'ativas'
            ? 'Você não possui descartes ativos no momento. Clique em "+ Novo Descarte" acima.'
            : 'Nenhum descarte finalizado ainda.';
        listaEl.innerHTML = '<p class="vazio">' + msgVazio + '</p>';
        return;
    }

    itensFiltrados.forEach(function (item) {
        var textoStatus = 'Aguardando Coletor';
        if (item.status === 'reservado') {
            textoStatus = 'Coleta aceita por ' + (item.nomeColetor || 'Coletor');
        } else if (item.status === 'concluido') {
            textoStatus = 'Coletado por ' + (item.nomeColetor || 'Coletor');
        }

        var obsHtml = item.observacao
            ? '<p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:12px;">Obs: ' + item.observacao + '</p>'
            : '';

        var listaFotos = (item.fotos && item.fotos.length > 0) ? item.fotos : (item.foto ? [item.foto] : []);
        var fotoHtml = '';
        if (listaFotos.length > 0) {
            var imgs = listaFotos.map(function (src) {
                return '<img src="' + src + '" alt="Foto do objeto" class="foto-galeria-item" onclick="abrirZoomFoto(this.src)">';
            }).join('');
            fotoHtml = '<div class="galeria-card-fotos qtd-' + listaFotos.length + '">' + imgs + '</div>';
        }

        var avisoColetorHtml = '';
        if (item.status === 'disponivel' && item.canceladoPeloColetor) {
            var nomeEx = item.exColetorNome ? ' (' + item.exColetorNome + ')' : '';
            avisoColetorHtml =
                '<div style="background: #fff3e0; color: #e65100; padding: 10px 12px; border-radius: 10px; font-size: 0.85rem; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; gap: 8px;">' +
                '<span>⚠️ Coleta cancelada pelo coletor' + nomeEx + '. O item voltou para a fila.</span>' +
                '<button onclick="dispensarAvisoColetor(' + item.id + ')" style="background: #e65100; color: #fff; border: none; padding: 5px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 600; cursor: pointer; white-space: nowrap;">Ok</button>' +
                '</div>';
        }

        var botoesHtml = '';
        if (item.status === 'disponivel') {
            botoesHtml =
                '<div class="acoes-duplas">' +
                '<button class="btn-editar" onclick="abrirModalEditarItem(' + item.id + ')">Editar</button>' +
                '<button class="btn-excluir" onclick="removerItem(' + item.id + ')">Excluir</button>' +
                '</div>';
        } else if (item.status === 'reservado') {
            var telColetorLimpo = item.coletor ? item.coletor.replace(/\D/g, '') : '';
            var btnWhatsColetor = telColetorLimpo
                ? '<a href="https://wa.me/' + telColetorLimpo + '" target="_blank" class="btn-whats">Chamar Coletor no WhatsApp</a>'
                : '';

            botoesHtml =
                '<div style="display: flex; flex-direction: column; gap: 8px;">' +
                btnWhatsColetor +
                '<button class="btn-excluir" onclick="removerItem(' + item.id + ')">Cancelar / Excluir Item</button>' +
                '</div>';
        } else if (item.status === 'concluido' && item.dataConclusao) {
            var dataFormatada = new Date(item.dataConclusao).toLocaleDateString('pt-BR');
            botoesHtml = '<small style="color: var(--primary); font-weight: 600;">✓ Recolhido em ' + dataFormatada + '</small>';
        }

        var card = document.createElement('div');
        card.className = 'item-card';
        card.innerHTML =
            '<div class="item-header">' +
            '<span class="local" style="margin:0;">' + ICONE_PIN_SVG + ' ' + item.bairro + '</span>' +
            '<span class="status-tag ' + item.status + '">' + textoStatus + '</span>' +
            '</div>' +
            '<h3 style="margin-top:8px;">' + item.item + '</h3>' +
            obsHtml +
            fotoHtml +
            avisoColetorHtml +
            botoesHtml;

        listaEl.appendChild(card);
    });
}

async function dispensarAvisoColetor(idItem) {
    try {
        var res = await lerBancoGitHub();
        var dados = res.dados;
        var sha = res.sha;

        var index = dados.descartes.findIndex(function (i) { return i.id === idItem; });
        if (index !== -1) {
            dados.descartes[index].canceladoPeloColetor = false;
            dados.descartes[index].exColetorNome = null;
        }

        await salvarBancoGitHub(dados, sha, 'Aviso de cancelamento do coletor lido: #' + idItem);
        carregarMeusItens();
    } catch (e) {
        console.error(e);
    }
}

async function salvarDescarte(event) {
    event.preventDefault();
    var nomeObj = document.getElementById('item-nome').value.trim().slice(0, 40);
    var bairroObj = document.getElementById('item-bairro').value.trim().toUpperCase().slice(0, 20);
    var obsObj = document.getElementById('item-obs').value.trim().slice(0, 120);

    if (!nomeObj) return;

    var btn = document.getElementById('btn-salvar-item');
    btn.disabled = true;
    btn.innerText = 'Salvando...';

    var idEdicao = document.getElementById('item-id-edicao').value;

    try {
        var res = await lerBancoGitHub();
        var dados = res.dados;
        var sha = res.sha;

        if (idEdicao) {
            var index = dados.descartes.findIndex(function (i) { return i.id === Number(idEdicao); });
            if (index !== -1) {
                dados.descartes[index].item = nomeObj;
                dados.descartes[index].bairro = bairroObj;
                dados.descartes[index].observacao = obsObj;
                dados.descartes[index].fotos = fotosAtuais;
                dados.descartes[index].foto = null;
                dados.descartes[index].dataEdicao = new Date().toISOString();
            }
            await salvarBancoGitHub(dados, sha, 'Item editado: #' + idEdicao);
        } else {
            var novoDescarte = {
                id: Date.now(),
                item: nomeObj,
                bairro: bairroObj,
                observacao: obsObj,
                fotos: fotosAtuais,
                whatsapp: usuario.whatsapp,
                nomeCriador: usuario.nome,
                status: 'disponivel',
                coletor: null,
                dataCriacao: new Date().toISOString()
            };
            dados.descartes.unshift(novoDescarte);
            await salvarBancoGitHub(dados, sha, 'Novo item para descarte: ' + novoDescarte.item);
        }

        fecharModalItem();
        carregarMeusItens();
    } catch (e) {
        console.error(e);
        alert('Erro ao salvar item. Tente novamente.');
    } finally {
        btn.disabled = false;
    }
}

async function removerItem(idItem) {
    if (!confirm('Deseja realmente excluir este item?')) return;
    try {
        var res = await lerBancoGitHub();
        var dados = res.dados;
        var sha = res.sha;
        var index = dados.descartes.findIndex(function (i) { return i.id === idItem; });
        if (index !== -1) {
            if (dados.descartes[index].status === 'reservado') {
                dados.descartes[index].status = 'cancelado_descartante';
                dados.descartes[index].dataCancelamento = new Date().toISOString();
            } else {
                dados.descartes.splice(index, 1);
            }
        }
        await salvarBancoGitHub(dados, sha, 'Item excluído pelo descartante: #' + idItem);
        carregarMeusItens();
    } catch (e) {
        console.error(e);
        alert('Erro ao remover item.');
    }
}

function abrirModalExcluirConta() {
    document.getElementById('form-excluir-conta').reset();
    document.getElementById('modal-excluir-conta').classList.remove('oculto');
}

function fecharModalExcluirConta() {
    document.getElementById('modal-excluir-conta').classList.add('oculto');
    document.getElementById('form-excluir-conta').reset();
}

async function confirmarExclusaoConta(event) {
    event.preventDefault();
    var senhaDigitada = document.getElementById('senha-confirmacao-exclusao').value;
    var meuTel = usuario.whatsapp.replace(/\D/g, '');
    var btn = document.getElementById('btn-confirmar-exclusao');
    btn.disabled = true;
    btn.innerText = 'Excluindo...';
    try {
        var res = await lerBancoGitHub();
        var dados = res.dados;
        var sha = res.sha;
        var senhaHash = await gerarHash(senhaDigitada);
        var userBanco = dados.usuarios.find(function (u) {
            var telSalvo = u.whatsapp ? u.whatsapp.replace(/\D/g, '') : '';
            return telSalvo === meuTel;
        });
        if (!userBanco || userBanco.senha !== senhaHash) {
            alert('Senha incorreta. A exclusão foi bloqueada.');
            return;
        }
        dados.usuarios = dados.usuarios.filter(function (u) {
            var telSalvo = u.whatsapp ? u.whatsapp.replace(/\D/g, '') : '';
            return telSalvo !== meuTel;
        });
        var novaListaDescartes = [];
        dados.descartes.forEach(function (item) {
            var telItem = item.whatsapp ? item.whatsapp.replace(/\D/g, '') : '';
            if (telItem === meuTel) {
                if (item.status === 'reservado') {
                    item.status = 'cancelado_descartante';
                    item.dataCancelamento = new Date().toISOString();
                    novaListaDescartes.push(item);
                } else if (item.status === 'concluido') {
                    novaListaDescartes.push(item);
                }
            } else {
                novaListaDescartes.push(item);
            }
        });
        dados.descartes = novaListaDescartes;
        await salvarBancoGitHub(dados, sha, 'Conta de descartante excluída: ' + usuario.nome);
        localStorage.removeItem('usuarioLogado');
        alert('Seu cadastro foi excluído com sucesso.');
        window.location.href = 'index.html';
    } catch (e) {
        console.error(e);
        alert('Erro ao excluir cadastro. Tente novamente.');
    } finally {
        btn.disabled = false;
        btn.innerText = 'Confirmar Exclusão Definitiva';
    }
}

function sair() {
    localStorage.removeItem('usuarioLogado');
    window.location.href = 'index.html';
}

var params = new URLSearchParams(window.location.search);
if (params.get('acao') === 'novo') {
    abrirModalNovoItem();
}

var fotosAtuais = [];

function processarFotosSelecionadas(input) {
    if (!input.files || input.files.length === 0) return;

    var espacoRestante = 3 - fotosAtuais.length;
    if (espacoRestante <= 0) {
        alert('Você já atingiu o limite máximo de 3 fotos por item.');
        input.value = '';
        return;
    }

    var arquivos = Array.from(input.files).slice(0, espacoRestante);
    if (input.files.length > espacoRestante) {
        alert('Apenas ' + espacoRestante + ' foto(s) foi(ram) adicionada(s) para respeitar o limite de 3 imagens.');
    }

    arquivos.forEach(function (arquivo) {
        var reader = new FileReader();
        reader.onload = function (e) {
            var img = new Image();
            img.onload = function () {
                var canvas = document.createElement('canvas');
                var maxLargura = 380; // Tamanho otimizado para caber até 3 fotos leves no banco
                var escala = maxLargura / img.width;
                if (escala > 1) escala = 1;

                canvas.width = img.width * escala;
                canvas.height = img.height * escala;

                var ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

                var base64Comprimida = canvas.toDataURL('image/jpeg', 0.6);
                if (fotosAtuais.length < 3) {
                    fotosAtuais.push(base64Comprimida);
                    renderizarPreviewFotos();
                }
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(arquivo);
    });

    input.value = '';
}

function renderizarPreviewFotos() {
    var grid = document.getElementById('preview-fotos-grid');
    var label = document.getElementById('label-upload-foto');

    label.innerText = '📷 Adicionar Fotos (' + fotosAtuais.length + ' / 3)';
    label.style.display = fotosAtuais.length >= 3 ? 'none' : 'flex';

    if (fotosAtuais.length === 0) {
        grid.innerHTML = '';
        grid.classList.add('oculto');
        return;
    }

    grid.classList.remove('oculto');
    grid.innerHTML = '';

    fotosAtuais.forEach(function (src, index) {
        var itemDiv = document.createElement('div');
        itemDiv.className = 'preview-foto-item';
        itemDiv.innerHTML =
            '<img src="' + src + '" alt="Foto ' + (index + 1) + '">' +
            '<button type="button" class="btn-remover-mini-foto" onclick="removerFotoUnica(' + index + ')" title="Remover foto">&times;</button>';
        grid.appendChild(itemDiv);
    });
}

function removerFotoUnica(index) {
    fotosAtuais.splice(index, 1);
    renderizarPreviewFotos();
}

function limparTodasFotos() {
    fotosAtuais = [];
    var inputFoto = document.getElementById('item-foto');
    if (inputFoto) inputFoto.value = '';
    renderizarPreviewFotos();
}

carregarMeusItens();