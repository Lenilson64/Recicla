var modoAtual = '';
var modal = document.getElementById('modal');
var titulo = document.getElementById('modal-titulo');
var subtitulo = document.getElementById('modal-subtitulo');
var boxSelectTipo = document.getElementById('box-select-tipo');
var selectTipo = document.getElementById('select-tipo-cadastro');
var formAcesso = document.getElementById('form-acesso');
var formRecuperar = document.getElementById('form-recuperar');
var nomeInput = document.getElementById('nome');
var boxNome = document.getElementById('box-nome');
var whatsappInput = document.getElementById('whatsapp');
var camposSeguranca = document.getElementById('campos-seguranca');
var perguntaInput = document.getElementById('pergunta-secreta');
var respostaInput = document.getElementById('resposta-secreta');
var btnAbrirRecuperar = document.getElementById('btn-abrir-recuperar');
var boxRespostaSecreta = document.getElementById('box-resposta-secreta');

var usuarioJaLogado = JSON.parse(localStorage.getItem('usuarioLogado'));
if (usuarioJaLogado) {
    redirecionarParaPainel(usuarioJaLogado);
}

function redirecionarParaPainel(usuario) {
    if (usuario.tipo === 'recolher') {
        window.location.href = 'recolher.html';
    } else {
        window.location.href = 'descartar.html';
    }
}

function abrirModal(acao) {
    formAcesso.reset();
    formRecuperar.reset();
    formRecuperar.classList.add('hidden');
    modal.classList.remove('hidden');

    if (acao === 'login') {
        boxNome.classList.add('hidden');
        nomeInput.required = false;
        modoAtual = 'login';
        titulo.innerText = 'Entrar na Conta';
        subtitulo.innerText = 'Acesse com seu WhatsApp e senha cadastrados.';
        boxSelectTipo.classList.add('hidden');
        formAcesso.classList.remove('hidden');
        nomeInput.classList.add('hidden');
        nomeInput.required = false;

        camposSeguranca.classList.add('hidden');
        camposSeguranca.style.display = 'none';
        perguntaInput.required = false;
        respostaInput.required = false;

        btnAbrirRecuperar.classList.remove('hidden');
    } else {
        titulo.innerText = 'Criar Conta';
        boxSelectTipo.classList.remove('hidden');
        selectTipo.value = '';
        btnAbrirRecuperar.classList.add('hidden');
        aoSelecionarTipo('');
    }
}

function aoSelecionarTipo(tipo) {
    modoAtual = tipo;

    if (!tipo) {
        subtitulo.innerText = 'Selecione o tipo de acesso para liberar o formulário.';
        formAcesso.classList.add('hidden');
        return;
    }

    formAcesso.classList.remove('hidden');
    boxNome.classList.remove('hidden');
    nomeInput.required = true;
    atualizarContadorNome();

    camposSeguranca.classList.remove('hidden');
    camposSeguranca.style.display = 'flex';
    perguntaInput.required = true;
    aoSelecionarPergunta(perguntaInput.value);
    atualizarContadorResposta();

    if (tipo === 'descartar') {
        subtitulo.innerText = 'Preencha seus dados para anunciar objetos para descarte.';
    } else if (tipo === 'recolher') {
        subtitulo.innerText = 'Preencha seus dados para ver os itens disponíveis para coleta.';
    }
}

function fecharModal() {
    modal.classList.add('hidden');
}

function aplicarMascaraWhatsApp(input) {
    var valor = input.value.replace(/\D/g, '');
    if (valor.length > 11) {
        valor = valor.slice(0, 11);
    }

    if (valor.length > 6) {
        input.value = '(' + valor.slice(0, 2) + ') ' + valor.slice(2, valor.length - 4) + '-' + valor.slice(-4);
    } else if (valor.length > 2) {
        input.value = '(' + valor.slice(0, 2) + ') ' + valor.slice(2);
    } else if (valor.length > 0) {
        input.value = '(' + valor;
    } else {
        input.value = '';
    }
}

async function processarAcesso(event) {
    event.preventDefault();
    if (!modoAtual) return;

    var btn = document.getElementById('btn-submit');
    btn.disabled = true;
    btn.innerText = 'Aguarde...';

    var whatsappDigitado = whatsappInput.value.trim();
    var telefoneLimpo = whatsappDigitado.replace(/\D/g, '');
    var senha = document.getElementById('senha').value;

    if (modoAtual !== 'login') {
        var senhaValida = /^[A-Za-z0-9]{8,}$/.test(senha);
        if (!senhaValida) {
            alert('A senha deve ter no mínimo 8 caracteres e conter apenas letras e números (sem símbolos).');
            btn.disabled = false;
            btn.innerText = 'Continuar';
            return;
        }
    }

    try {
        var res = await lerBancoGitHub();
        var dados = res.dados;
        var sha = res.sha;
        var senhaHash = await gerarHash(senha);

        if (modoAtual === 'login') {
            var usuario = dados.usuarios.find(function (u) {
                var telSalvo = u.whatsapp ? u.whatsapp.replace(/\D/g, '') : '';
                return telSalvo === telefoneLimpo && u.senha === senhaHash;
            });
            if (!usuario) {
                alert('WhatsApp ou senha incorretos.');
                return;
            }

            var agora = new Date();
            var dataHoraFormatada = agora.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });

            if (!dados.acessos) dados.acessos = [];
            dados.acessos.unshift({
                id: Date.now(),
                usuarioId: usuario.id,
                nome: usuario.nome,
                whatsapp: usuario.whatsapp,
                perfil: usuario.tipo === 'descartar' ? 'Descartante' : 'Coletor',
                dataHoraISO: agora.toISOString(),
                dataHoraFormatada: dataHoraFormatada
            });

            var idxUser = dados.usuarios.findIndex(function (u) { return u.id === usuario.id; });
            if (idxUser !== -1) {
                dados.usuarios[idxUser].ultimoAcesso = dataHoraFormatada;
            }

            await salvarBancoGitHub(dados, sha, 'Login realizado: ' + usuario.nome);

            localStorage.setItem('usuarioLogado', JSON.stringify(usuario));
            redirecionarParaPainel(usuario);
            return;
        }

        var jaExiste = dados.usuarios.some(function (u) {
            var telSalvo = u.whatsapp ? u.whatsapp.replace(/\D/g, '') : '';
            return telSalvo === telefoneLimpo;
        });
        if (jaExiste) {
            alert('Este número de WhatsApp já está cadastrado. Clique em "Login".');
            return;
        }

        var respostaHash = await gerarHash(respostaInput.value.trim().toLowerCase().slice(0, 40));

        var novoUsuario = {
            id: Date.now(),
            tipo: modoAtual,
            nome: nomeInput.value.trim().slice(0, 40),
            whatsapp: whatsappDigitado,
            senha: senhaHash,
            perguntaSecreta: perguntaInput.value,
            respostaSecreta: respostaHash,
            dataCadastro: new Date().toISOString()
        };

        dados.usuarios.push(novoUsuario);
        await salvarBancoGitHub(dados, sha, 'Novo cadastro (' + modoAtual + '): ' + novoUsuario.nome);

        localStorage.setItem('usuarioLogado', JSON.stringify(novoUsuario));
        redirecionarParaPainel(novoUsuario);

    } catch (erro) {
        alert('Erro ao salvar cadastro. Verifique o console.');
        console.error(erro);
    } finally {
        btn.disabled = false;
        btn.innerText = 'Continuar';
    }
}

function abrirRecuperacaoSenha() {
    formAcesso.classList.add('hidden');
    formRecuperar.reset();
    formRecuperar.classList.remove('hidden');

    var etapaResposta = document.getElementById('etapa-resposta-recuperacao');
    etapaResposta.classList.add('hidden');
    etapaResposta.style.display = 'none';

    document.getElementById('rec-resposta').required = false;
    document.getElementById('rec-nova-senha').required = false;
    document.getElementById('rec-whatsapp').readOnly = false;
    document.getElementById('btn-buscar-pergunta').classList.remove('hidden');

    titulo.innerText = 'Recuperar Senha';
    subtitulo.innerText = 'Informe seu WhatsApp para exibir sua pergunta secreta.';
}

async function buscarPerguntaSecreta() {
    var telDigitado = document.getElementById('rec-whatsapp').value.replace(/\D/g, '');
    if (telDigitado.length < 10) {
        alert('Digite um número de WhatsApp válido com DDD.');
        return;
    }

    var btnBuscar = document.getElementById('btn-buscar-pergunta');
    btnBuscar.disabled = true;
    btnBuscar.innerText = 'Buscando...';

    try {
        var res = await lerBancoGitHub();
        var usuario = res.dados.usuarios.find(function (u) {
            var telSalvo = u.whatsapp ? u.whatsapp.replace(/\D/g, '') : '';
            return telSalvo === telDigitado;
        });

        if (!usuario) {
            alert('Nenhuma conta encontrada com este número de WhatsApp.');
            return;
        }

        if (!usuario.perguntaSecreta) {
            alert('Esta conta foi criada antes da pergunta secreta e não possui recuperação configurada.');
            return;
        }

        document.getElementById('texto-pergunta-cadastrada').innerText = usuario.perguntaSecreta;
        document.getElementById('rec-whatsapp').readOnly = true;
        btnBuscar.classList.add('hidden');

        var etapaResposta = document.getElementById('etapa-resposta-recuperacao');
        etapaResposta.classList.remove('hidden');
        etapaResposta.style.display = 'flex';

        document.getElementById('rec-resposta').required = true;
        document.getElementById('rec-nova-senha').required = true;
        subtitulo.innerText = 'Responda corretamente para cadastrar uma nova senha.';

    } catch (e) {
        console.error(e);
        alert('Erro ao buscar dados. Tente novamente.');
    } finally {
        btnBuscar.disabled = false;
        btnBuscar.innerText = 'Avançar';
    }
}

async function processarRecuperacao(event) {
    event.preventDefault();

    var telDigitado = document.getElementById('rec-whatsapp').value.replace(/\D/g, '');
    var respostaDigitada = document.getElementById('rec-resposta').value.trim().toLowerCase().slice(0, 40);
    var novaSenha = document.getElementById('rec-nova-senha').value;
    var senhaValida = /^[A-Za-z0-9]{8,40}$/.test(novaSenha);
    if (!senhaValida) {
        alert('A nova senha deve ter entre 8 e 40 caracteres e conter apenas letras e números (sem símbolos).');
        return;
    }
    var btnSalvar = document.getElementById('btn-salvar-nova-senha');
    btnSalvar.disabled = true;
    btnSalvar.innerText = 'Salvando...';
    try {
        var res = await lerBancoGitHub();
        var dados = res.dados;
        var sha = res.sha;
        var index = dados.usuarios.findIndex(function (u) {
            var telSalvo = u.whatsapp ? u.whatsapp.replace(/\D/g, '') : '';
            return telSalvo === telDigitado;
        });
        if (index === -1) {
            alert('Usuário não encontrado.');
            return;
        }
        var respostaHash = await gerarHash(respostaDigitada);
        if (dados.usuarios[index].respostaSecreta !== respostaHash) {
            alert('Resposta secreta incorreta. Tente novamente.');
            return;


        }
        dados.usuarios[index].senha = await gerarHash(novaSenha);
        await salvarBancoGitHub(dados, sha, 'Senha redefinida: ' + dados.usuarios[index].nome);
        alert('Senha alterada com sucesso! Faça login com a nova senha.');
        abrirModal('login');
    } catch (e) {
        console.error(e);
        alert('Erro ao redefinir senha.');
    } finally {
        btnSalvar.disabled = false;
        btnSalvar.innerText = 'Redefinir Senha';
    }
}

// Carregar Últimos 3 Feedbacks na Página Principal
async function carregarUltimosFeedbacks() {
    var containerEl = document.getElementById('lista-feedbacks');
    if (!containerEl) return;

    try {
        var res = await lerBancoGitHub();
        var comentarios = (res.dados && res.dados.comentarios) ? res.dados.comentarios : [];
        var ultimosTres = comentarios.slice(0, 3);

        if (ultimosTres.length === 0) {
            containerEl.innerHTML = '<p class="vazio" style="padding: 1rem 0;">Ainda não há comentários registrados.</p>';
            return;
        }

        containerEl.innerHTML = '';

        ultimosTres.forEach(function (item) {
            var card = document.createElement('div');
            card.className = 'feedback-item-home';

            var divAutor = document.createElement('div');
            divAutor.className = 'fb-autor';
            divAutor.innerText = 'Por: ' + (item.autor || 'Usuário');

            var divTipo = document.createElement('div');
            divTipo.className = 'fb-tipo';
            divTipo.innerText = item.tipo || 'Comentário';

            var divCaixa = document.createElement('div');
            divCaixa.className = 'fb-caixa-texto';
            divCaixa.innerText = item.mensagem || '';

            card.appendChild(divAutor);
            card.appendChild(divTipo);
            card.appendChild(divCaixa);

            containerEl.appendChild(card);
        });
    } catch (e) {
        console.error(e);
        containerEl.innerHTML = '<p class="erro" style="padding: 1rem 0;">Não foi possível carregar os comentários.</p>';
    }
}

function atualizarContadorNome() {
    document.getElementById('cont-nome').innerText = nomeInput.value.length + ' / 40 caracteres';
}

function atualizarContadorResposta() {
    document.getElementById('cont-resposta').innerText = respostaInput.value.length + ' / 40 caracteres';
}

function aoSelecionarPergunta(pergunta) {
    if (pergunta) {
        boxRespostaSecreta.classList.remove('hidden');
        respostaInput.required = true;
    } else {
        boxRespostaSecreta.classList.add('hidden');
        respostaInput.required = false;
        respostaInput.value = '';
        atualizarContadorResposta();
    }
}

carregarUltimosFeedbacks();