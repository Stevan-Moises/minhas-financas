/* ===================================================================
   FEEDBACK.JS
   ---------------------------------------------------------------
   Formulário de feedback dos usuários. Como o app não tem backend
   próprio, o envio usa o FormSubmit (serviço gratuito que recebe
   submissões de formulários estáticos e encaminha por e-mail) — a
   mensagem vai direto para o e-mail configurado abaixo, sem passar
   por nenhum armazenamento local.
   =================================================================== */

window.App = window.App || {};

App.Feedback = (function () {

  // ⚠️ CONFIGURAÇÃO NECESSÁRIA ANTES DE PUBLICAR O SITE ⚠️
  // Troque pelo e-mail de quem vai receber os feedbacks. Na primeira mensagem
  // recebida, o FormSubmit manda um e-mail de confirmação para este endereço —
  // clique no link de ativação uma única vez para começar a receber as próximas
  // mensagens automaticamente. Veja o README para o passo a passo completo.
  const EMAIL_DESTINO_FEEDBACK = "stevanmoises67@gmail.com";

  const ROTULOS_CATEGORIA = {
    elogio: "Elogio",
    ideia: "Ideia",
    sugestao: "Sugestão",
    problema: "Problema"
  };

  function obterRotuloCategoria(categoria) {
    return ROTULOS_CATEGORIA[categoria] || categoria;
  }

  // ---------- VALIDAÇÃO E LEITURA DO FORMULÁRIO ----------

  function esconderErroFormulario() {
    const elemento = document.getElementById("mensagem-erro-formulario-feedback");
    elemento.hidden = true;
    elemento.textContent = "";
  }

  function mostrarErroFormulario(mensagem) {
    const elemento = document.getElementById("mensagem-erro-formulario-feedback");
    elemento.hidden = false;
    elemento.textContent = mensagem;
  }

  function obterValorRadioSelecionado(nome) {
    const selecionado = document.querySelector(`input[name="${nome}"]:checked`);
    return selecionado ? selecionado.value : null;
  }

  function validarEObterDadosFormulario() {
    const categoria = obterValorRadioSelecionado("categoria-feedback");
    const avaliacao = obterValorRadioSelecionado("avaliacao-feedback");
    const nome = document.getElementById("campo-nome-feedback").value.trim();
    const email = document.getElementById("campo-email-feedback").value.trim();
    const mensagem = document.getElementById("campo-mensagem-feedback").value.trim();

    if (!categoria) { mostrarErroFormulario("Escolha uma categoria para o seu feedback."); return null; }
    if (!avaliacao) { mostrarErroFormulario("Dê uma nota de 1 a 5 estrelas para sua experiência."); return null; }
    if (mensagem.length < 10) { mostrarErroFormulario("Escreva uma mensagem com pelo menos 10 caracteres."); return null; }
    esconderErroFormulario();

    return { categoria, avaliacao: Number(avaliacao), nome, email, mensagem };
  }

  // ---------- CONTADOR DE CARACTERES ----------

  function atualizarContadorCaracteres() {
    const campo = document.getElementById("campo-mensagem-feedback");
    const contador = document.getElementById("contador-caracteres-feedback");
    contador.textContent = `${campo.value.length} / ${campo.maxLength}`;
  }

  // ---------- ENVIO ----------

  // Envia via FormSubmit (AJAX) direto para o e-mail configurado. Lança um erro
  // se algo sair errado — inclusive quando o serviço responde com HTML em vez de
  // JSON, o que costuma acontecer quando o e-mail de destino ainda não foi confirmado.
  async function enviarParaServicoExterno(dados) {
    const resposta = await fetch(`https://formsubmit.co/ajax/${EMAIL_DESTINO_FEEDBACK}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({
        _subject: `[MinhasFinanças] Novo feedback: ${obterRotuloCategoria(dados.categoria)}`,
        categoria: obterRotuloCategoria(dados.categoria),
        avaliacao: `${dados.avaliacao} de 5 estrelas`,
        nome: dados.nome || "Não informado",
        email: dados.email || "Não informado",
        mensagem: dados.mensagem
      })
    });

    if (!resposta.ok) throw new Error(`Falha no envio (HTTP ${resposta.status})`);

    const textoResposta = await resposta.text();
    try {
      JSON.parse(textoResposta);
    } catch (erro) {
      // O FormSubmit às vezes devolve uma página HTML de erro com status 200
      throw new Error("Resposta inesperada do serviço de envio");
    }
  }

  function alternarCarregamentoBotao(carregando) {
    const botao = document.getElementById("botao-enviar-feedback");
    botao.disabled = carregando;
    botao.textContent = carregando ? "Enviando..." : "Enviar feedback";
  }

  function mostrarEstadoSucesso() {
    document.getElementById("formulario-feedback").hidden = true;
    document.getElementById("estado-sucesso-feedback").hidden = false;
  }

  function resetarParaNovoFeedback() {
    document.getElementById("formulario-feedback").reset();
    document.getElementById("formulario-feedback").hidden = false;
    document.getElementById("estado-sucesso-feedback").hidden = true;
    atualizarContadorCaracteres();
    esconderErroFormulario();
  }

  async function aoSubmeterFormulario(evento) {
    evento.preventDefault();

    const dados = validarEObterDadosFormulario();
    if (!dados) return;

    alternarCarregamentoBotao(true);

    try {
      await enviarParaServicoExterno(dados);
      alternarCarregamentoBotao(false);
      mostrarEstadoSucesso();
      App.Notificacoes.exibir("Feedback enviado com sucesso!", "sucesso");
    } catch (erro) {
      alternarCarregamentoBotao(false);
      mostrarErroFormulario("Não foi possível enviar seu feedback agora. Verifique sua conexão e tente novamente em instantes.");
      App.Notificacoes.exibir("Não foi possível enviar o feedback.", "erro");
    }
  }

  // ---------- INICIALIZAÇÃO ----------

  function inicializar() {
    document.getElementById("formulario-feedback").addEventListener("submit", aoSubmeterFormulario);
    document.getElementById("campo-mensagem-feedback").addEventListener("input", atualizarContadorCaracteres);
    document.getElementById("botao-novo-feedback").addEventListener("click", resetarParaNovoFeedback);
    atualizarContadorCaracteres();
  }

  return { inicializar };

})();
