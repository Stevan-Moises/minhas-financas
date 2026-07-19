/* ===================================================================
   MODAIS.JS
   ---------------------------------------------------------------
   Sistema genérico de modais: abrir, fechar, prender o foco dentro
   do modal (acessibilidade) e bloquear o restante da página enquanto
   um modal está aberto. Também expõe App.Modais.confirmar(), usado
   por todo o app sempre que uma ação precisa de "tem certeza?".
   =================================================================== */

window.App = window.App || {};

App.Modais = (function () {

  // Quantos modais estão abertos ao mesmo tempo (normalmente 0 ou 1)
  let contadorModaisAbertos = 0;

  // Elemento que estava focado antes de abrir o modal, para devolver o foco depois
  let elementoComFocoAnterior = null;

  // Função guardada temporariamente para ser chamada se o usuário confirmar
  let aoConfirmarAtual = null;

  // Bloqueia (ou libera) header, main e footer enquanto um modal está aberto,
  // usando o atributo "inert" para que teclado e leitor de tela também os ignorem
  function aplicarBloqueioDeFundo(bloquear) {
    const areasDeFundo = document.querySelectorAll(".barra-lateral, .cabecalho-topo, .conteudo-principal, .rodape-site");
    areasDeFundo.forEach((elemento) => {
      if (bloquear) {
        elemento.setAttribute("inert", "");
        elemento.classList.add("inerte-por-modal");
      } else {
        elemento.removeAttribute("inert");
        elemento.classList.remove("inerte-por-modal");
      }
    });
  }

  // Lista os elementos focáveis e visíveis dentro de um container
  function listarFocaveis(container) {
    const seletor = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.from(container.querySelectorAll(seletor)).filter((el) => el.offsetParent !== null);
  }

  // Mantém o Tab preso dentro da caixa do modal (armadilha de foco)
  function prenderFoco(evento, caixa) {
    if (evento.key !== "Tab") return;
    const focaveis = listarFocaveis(caixa);
    if (focaveis.length === 0) {
      evento.preventDefault();
      return;
    }
    const primeiro = focaveis[0];
    const ultimo = focaveis[focaveis.length - 1];

    if (evento.shiftKey && document.activeElement === primeiro) {
      evento.preventDefault();
      ultimo.focus();
    } else if (!evento.shiftKey && document.activeElement === ultimo) {
      evento.preventDefault();
      primeiro.focus();
    }
  }

  // Abre um modal pelo id. Se opcoes.bloqueante for true, o modal não fecha
  // com ESC nem clicando fora — só programaticamente (usado no lembrete de backup)
  function abrir(idModal, opcoes = {}) {
    const bloqueante = Boolean(opcoes.bloqueante);
    const sobreposicao = document.getElementById(idModal);
    if (!sobreposicao) return;

    elementoComFocoAnterior = document.activeElement;
    sobreposicao.hidden = false;

    if (contadorModaisAbertos === 0) {
      aplicarBloqueioDeFundo(true);
      document.body.style.overflow = "hidden";
    }
    contadorModaisAbertos += 1;

    const caixa = sobreposicao.querySelector(".caixa-modal");

    // Foca o primeiro campo do modal assim que ele aparece na tela
    requestAnimationFrame(() => {
      const focaveis = listarFocaveis(caixa);
      (focaveis[0] || caixa).focus();
    });

    function aoTeclar(evento) {
      if (evento.key === "Escape" && !bloqueante) {
        fechar(idModal);
      }
      prenderFoco(evento, caixa);
    }
    sobreposicao._aoTeclar = aoTeclar;
    document.addEventListener("keydown", aoTeclar);

    // Clicar fora da caixa (na área escura) fecha o modal, exceto se for bloqueante
    function aoClicarFora(evento) {
      if (evento.target === sobreposicao && !bloqueante) {
        fechar(idModal);
      }
    }
    sobreposicao._aoClicarFora = aoClicarFora;
    sobreposicao.addEventListener("mousedown", aoClicarFora);
  }

  // Fecha um modal pelo id e devolve o foco para onde estava antes de abrir
  function fechar(idModal) {
    const sobreposicao = document.getElementById(idModal);
    if (!sobreposicao || sobreposicao.hidden) return;

    sobreposicao.hidden = true;
    contadorModaisAbertos = Math.max(0, contadorModaisAbertos - 1);

    if (sobreposicao._aoTeclar) {
      document.removeEventListener("keydown", sobreposicao._aoTeclar);
      delete sobreposicao._aoTeclar;
    }
    if (sobreposicao._aoClicarFora) {
      sobreposicao.removeEventListener("mousedown", sobreposicao._aoClicarFora);
      delete sobreposicao._aoClicarFora;
    }

    if (contadorModaisAbertos === 0) {
      aplicarBloqueioDeFundo(false);
      document.body.style.overflow = "";
    }

    if (elementoComFocoAnterior && typeof elementoComFocoAnterior.focus === "function") {
      elementoComFocoAnterior.focus();
    }
  }

  // Abre o modal de confirmação genérico, reaproveitado por todo o app.
  // "opcoes.variante" controla a cor do botão de confirmar: "primario" ou "perigo".
  function confirmar(opcoes, callback) {
    const {
      titulo = "Confirmar ação",
      mensagem = "Tem certeza que deseja continuar?",
      textoConfirmar = "Confirmar",
      textoCancelar = "Cancelar",
      variante = "primario"
    } = opcoes;

    document.getElementById("titulo-modal-confirmacao").textContent = titulo;
    document.getElementById("mensagem-modal-confirmacao").textContent = mensagem;

    const botaoConfirmar = document.getElementById("botao-confirmar-confirmacao");
    botaoConfirmar.textContent = textoConfirmar;
    botaoConfirmar.className = `botao botao--${variante}`;

    document.getElementById("botao-cancelar-confirmacao").textContent = textoCancelar;

    aoConfirmarAtual = callback;
    abrir("modal-confirmacao");
  }

  // Liga os botões fixos do modal de confirmação genérico. Chamado uma vez, na inicialização.
  function inicializar() {
    document.getElementById("botao-confirmar-confirmacao").addEventListener("click", () => {
      const callback = aoConfirmarAtual;
      aoConfirmarAtual = null;
      fechar("modal-confirmacao");
      if (typeof callback === "function") callback();
    });

    document.getElementById("botao-cancelar-confirmacao").addEventListener("click", () => {
      aoConfirmarAtual = null;
      fechar("modal-confirmacao");
    });
  }

  return { abrir, fechar, confirmar, inicializar };

})();
