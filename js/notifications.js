/* ===================================================================
   NOTIFICACOES.JS
   ---------------------------------------------------------------
   Pequenas mensagens temporárias (toasts) que aparecem no canto da
   tela para confirmar que uma ação deu certo, sem precisar de modal.
   =================================================================== */

window.App = window.App || {};

App.Notificacoes = (function () {

  const TEMPO_EXIBICAO_MS = 4000;
  const DURACAO_SAIDA_MS = 220;

  // Mostra uma notificação. tipo pode ser "sucesso", "erro" ou "info"
  function exibir(mensagem, tipo = "sucesso") {
    const regiao = document.getElementById("regiao-notificacoes");
    if (!regiao) return;

    const toast = document.createElement("div");
    toast.className = `toast toast--${tipo}`;
    toast.textContent = mensagem;

    regiao.appendChild(toast);

    // Depois de alguns segundos, toca uma pequena animação de saída antes de remover
    // o elemento — evita o toast sumir de forma abrupta e brusca
    setTimeout(() => {
      toast.classList.add("toast--saindo");
      toast.addEventListener("animationend", () => toast.remove(), { once: true });
      // Garante que o toast some mesmo se o evento de animação não disparar por algum motivo
      setTimeout(() => toast.remove(), DURACAO_SAIDA_MS + 100);
    }, TEMPO_EXIBICAO_MS);
  }

  return { exibir };

})();
