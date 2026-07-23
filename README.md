<div align="center">

<img src="assets/favicon.svg" alt="Logo do MinhasFinanças" width="64" height="64">

# MinhasFinanças

**Controle financeiro pessoal, direto no navegador — sem servidor, sem cadastro, sem mensalidade.**

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![No Framework](https://img.shields.io/badge/Framework-nenhum-2E7D32?style=for-the-badge)
![Responsivo](https://img.shields.io/badge/Design-Responsivo-6C5CE7?style=for-the-badge)

</div>

<br>

<img src="assets/preview.png" alt="Tela de Resumo do MinhasFinanças, mostrando cartões de recebido, investido, gasto e saldo do mês" width="100%">

<br>

## 📖 Sobre o projeto

**MinhasFinanças** é um aplicativo para organizar a vida financeira do dia a dia: você anota quanto recebeu, quanto gastou e quanto investiu, cria metas (como uma reserva de emergência ou uma viagem) e acompanha tudo em gráficos simples de entender. Ele fecha o mês como um talão de cheques — cada mês vira uma página guardada no histórico — e sempre lembra você de fazer backup dos seus dados.

Não é preciso instalar nada, criar conta ou pagar assinatura: o site roda inteiro no seu navegador e nenhum dado financeiro sai do seu aparelho. Tudo o que você registra fica salvo só ali, e pode ser exportado a qualquer momento em um arquivo próprio (JSON) ou em uma planilha do Excel.

Este é um projeto pessoal, construído do zero com **HTML, CSS e JavaScript puro** — de propósito, sem nenhum framework — como exercício de engenharia de front-end: pensar a estrutura de dados, a interface, a acessibilidade e o desempenho sem a rede de segurança de um React, Vue ou similar.

## ✨ Funcionalidades

### 💰 Controle financeiro
- Registro de **transações** — recebido, investido e gasto, cada uma com sua categoria.
- **Fechamento de mês**, como um talão de cheques: o mês em edição é "fechado" (podendo escolher a que mês aquele fechamento se refere) e o app abre o mês seguinte automaticamente. Meses fechados podem ser reabertos a qualquer momento.
- **Histórico por mês e por ano**, com um alternador na mesma tela: veja os totais de cada mês fechado ou o resultado somado de cada ano, com a lista de meses dentro dele.

### 🎯 Metas inteligentes
- Quatro tipos de meta, cada um com uma explicação de para que serve exibida no próprio formulário: **limite de gasto**, **meta de receita**, **meta de investimento** e **objetivo acumulado** (ex: "juntar R$ 10.000 para uma viagem").
- Limite de gasto e meta de receita são automáticos: somam tudo o que se encaixa na categoria e no período.
- Meta de investimento e objetivo acumulado funcionam por **vínculo explícito**: ao registrar uma transação de investimento, você escolhe a qual meta aquele dinheiro pertence. Isso evita que duas metas diferentes contem o mesmo dinheiro só porque ele está "sobrando" no saldo.
- Metas podem ser **recorrentes** (avaliadas todo mês automaticamente, sem precisar recriá-las) ou fixas a um mês específico.

### 📊 Visualização de dados
- Página de **Percentuais**: que fatia do que você recebeu no mês foi investida, gasta ou sobrou de saldo, com detalhamento por categoria.
- **Gráficos** de distribuição do mês, evolução mensal e evolução anual — combinando barras (recebido / investido / gasto) com uma linha de saldo sobreposta, pensados para entender "o que aconteceu" num único olhar.

### 💾 Backup e portabilidade
- **Exportação para Excel** (.xlsx) com transações, resumo mensal e metas.
- **Backup completo em JSON** — exporta e importa todos os dados do app em um único arquivo.
- **Lembrete automático de backup**: depois de 7 dias sem exportar os dados, um aviso bloqueia o uso do app até que o backup seja feito, para ninguém perder o histórico sem perceber.

### 💬 Feedback
- Formulário de feedback com categoria (elogio, ideia, sugestão ou problema) e avaliação por estrelas, enviado direto para o e-mail de quem mantém o projeto — sem precisar de servidor próprio.

### 🖱️ Experiência e acessibilidade
- **Confirmação em toda ação sensível**: criar, editar, excluir ou importar dados sempre pede "tem certeza?" antes de executar.
- **Tema claro e escuro**, com preferência salva entre visitas.
- **Micro-interações discretas** — leve elevação, escala ou destaque em botões, cartões e links ao passar o mouse ou clicar, sem exagero e sem animar listas que mudam o tempo todo.
- **Totalmente responsivo**: o menu lateral vira uma gaveta deslizante no celular e as tabelas viram cartões empilhados.
- Navegação por teclado, leitores de tela e boas práticas de SEO (veja as seções abaixo).

## 🧠 O que este projeto demonstra

Além de "funcionar", este projeto foi construído prestando atenção em coisas que costumam separar um site amador de um profissional:

- **Lógica de negócio de verdade** — o motor de metas com vínculo explícito de transações não é um CRUD simples: existe uma regra de domínio (dinheiro não pertence a uma meta só porque "sobrou") implementada de propósito.
- **Arquitetura sem framework** — módulos isolados (padrão IIFE), um único ponto de re-renderização (`App.Principal.renderizarTudo()`) e nenhuma dependência de build, mostrando fundamentos sólidos de JavaScript puro.
- **Acessibilidade tratada como requisito**, não como detalhe: `aria-label`, `role`, navegação por teclado, foco preso em modais (`inert`), textos alternativos e uma hierarquia de headings coerente.
- **SEO técnico**: metadados completos, Open Graph, dados estruturados (schema.org) e HTML que já nasce com todo o conteúdo — nada depende de JavaScript para ser indexado.
- **Sistema de design autoral**, com tokens de cor, tipografia e espaçamento consistentes nos dois temas, em vez de um framework de UI pronto.
- **Atenção a detalhes que não aparecem à primeira vista**: durante o desenvolvimento, cada funcionalidade foi validada com testes automatizados de ponta a ponta (Playwright) — criação e exclusão de transações e metas, vínculo entre elas, fechamento de mês, importação de backup, responsividade em várias larguras de tela e nos dois temas — além de auditorias específicas para bugs sutis de CSS (como elementos que deveriam ficar escondidos e não ficavam).

## 🛠️ Tecnologias

| Camada | Tecnologia |
|---|---|
| Estrutura | HTML5 semântico |
| Estilo | CSS3 (variáveis nativas, Grid, Flexbox — sem pré-processador) |
| Comportamento | JavaScript (ES6+), sem frameworks |
| Gráficos | [Chart.js](https://www.chartjs.org/) |
| Planilhas | [SheetJS (xlsx)](https://sheetjs.com/) |
| Envio de feedback | [FormSubmit](https://formsubmit.co/) |
| Tipografia | Space Grotesk, Inter e IBM Plex Mono (Google Fonts) |
| Armazenamento | `localStorage` do navegador |

## 🗂️ Estrutura do projeto

```
minhas-financas/
├── index.html              # Estrutura semântica: menu lateral + todas as páginas + modais
├── css/
│   └── styles.css          # Design tokens, layout do menu lateral e responsividade
├── js/
│   ├── utils.js            # Funções puras (formatação de moeda/data/percentual, ids, etc.)
│   ├── storage.js          # Toda a leitura/escrita no localStorage
│   ├── notifications.js    # Sistema de notificações (toasts)
│   ├── modals.js           # Sistema genérico de modais e confirmação
│   ├── charts.js           # Configuração dos gráficos (Chart.js)
│   ├── transactions.js     # CRUD de transações, fechamento/reabertura de mês
│   ├── goals.js            # CRUD de metas e cálculo de progresso
│   ├── percentages.js      # Cálculo e renderização da página de Percentuais
│   ├── backup.js           # Exportar/importar JSON, planilha e lembrete semanal
│   ├── feedback.js         # Formulário de feedback, enviado direto por e-mail
│   └── main.js             # Inicialização geral, tema, menu lateral e roteador de páginas
└── assets/
    ├── favicon.svg
    └── preview.png
```

> Os **nomes dos arquivos** seguem a convenção do mercado, em inglês. Comentários, nomes de classes, ids, variáveis e funções ficam em português — o código é para ser lido e mantido em português, mas a estrutura de arquivos segue o padrão esperado por quem avalia o repositório.

## 🏗️ Arquitetura

O app não usa build step: os arquivos são carregados direto no navegador via `<script defer>`, na ordem em que aparecem no `index.html`. Cada arquivo JS é um módulo isolado (padrão *IIFE — Immediately Invoked Function Expression*), pendurado em um único objeto global `window.App` (`App.Transacoes`, `App.Metas`, `App.Graficos`, e assim por diante), evitando poluir o escopo global com variáveis soltas.

Existe um único ponto de re-renderização, `App.Principal.renderizarTudo()`, chamado por `transactions.js`, `goals.js` e `backup.js` sempre que algo é criado, editado, excluído ou importado — ele redesenha resumo, tabela, histórico, gráficos, metas e percentuais de uma vez, mantendo a tela inteira sincronizada com o estado dos dados sem precisar de um framework reativo.

A navegação entre as páginas (Resumo, Metas, Percentuais, Gráficos, Transações, Histórico, Backup e Feedback) usa o **hash da URL** (`#metas`, `#graficos`...), então cada página tem um link direto, funciona com os botões de voltar/avançar do navegador, e todo o conteúdo já nasce presente no HTML — sem depender de nenhuma requisição extra.

## 🎨 Sistema de design

O visual é inspirado em livro-caixa / talão financeiro:

- Números sempre em fonte monoespaçada (**IBM Plex Mono**) com alinhamento tabular, como um extrato de verdade.
- Títulos e rótulos em **Space Grotesk**; texto corrido em **Inter**.
- Cada mês tem um "carimbo" (selo rotacionado) indicando se está **Aberto** ou **Fechado**.
- Linhas de transação com régua horizontal, lembrando um registro de talão.
- Paleta funcional consistente em cartões, gráficos, selos e barras de progresso:

  | Cor | Uso |
  |---|---|
  | 🟢 Verde `#1E7A52` | Recebido |
  | 🔵 Azul `#2C5C97` | Investido |
  | 🟠 Terracota `#B23F2C` | Gasto |
  | 🟡 Dourado `#B8862A` | Saldo / destaque |

- **Tema escuro em cinza neutro** (grafite `#19191B`, sem tingimento verde ou azul), com as mesmas cores funcionais em tons mais vivos para manter o contraste.

## ▶️ Como rodar o projeto

Não é preciso instalar nada: o app é 100% estático.

**Opção 1 — abrir direto:**
Baixe (ou clone) a pasta e dê duplo clique no `index.html`. Ele abre em qualquer navegador moderno (Chrome, Firefox, Edge, Safari).

**Opção 2 — servidor local** (evita eventuais bloqueios de segurança do navegador para arquivos abertos como `file://`):

```bash
# dentro da pasta do projeto
python3 -m http.server 8080
# depois acesse http://localhost:8080
```

**Publicando o site**, já que ele não tem backend, qualquer serviço de hospedagem estática funciona sem configuração extra — por exemplo [GitHub Pages](https://pages.github.com/), [Vercel](https://vercel.com/) ou [Netlify](https://www.netlify.com/): basta apontar para a raiz do projeto.

## 📬 Configurar o Feedback

A página de Feedback usa o [FormSubmit](https://formsubmit.co/) para encaminhar as mensagens por e-mail sem precisar de backend. O e-mail de destino fica na constante `EMAIL_DESTINO_FEEDBACK`, no topo de `js/feedback.js`. Para ativar o envio:

1. Publique o site e envie um feedback de teste pela própria página.
2. O FormSubmit manda um e-mail de **confirmação** para o endereço configurado na primeira vez — é só clicar no link de ativação dentro dele. A partir daí, todo feedback novo cai direto na caixa de entrada.

Se o envio online falhar por qualquer motivo (sem internet, e-mail ainda não confirmado, etc.), o formulário mostra uma mensagem de erro e deixa a pessoa tentar de novo — nada fica salvo no navegador nem é enviado por outro canal.

## 🔍 SEO

- `<title>` e `<meta name="description">` únicos e descritivos.
- `<meta name="keywords">`, `<meta name="author">`, `<meta name="robots" content="index, follow">` e `<link rel="canonical">`.
- Open Graph e Twitter Card (`og:title`, `og:description`, `og:locale`, `twitter:card`).
- Dados estruturados **schema.org/WebApplication** em JSON-LD.
- HTML semântico (`header`, `nav`, `main`, `section`, `footer`), hierarquia de headings única por documento (`h1` dinâmico na barra superior, `h2`/`h3` organizando cada página) e `lang="pt-BR"`.
- Como o menu lateral navega por hash e não por JavaScript assíncrono, todo o conteúdo de todas as páginas já está presente no HTML carregado — nada depende de uma requisição extra para ser indexado.

## 🔒 Privacidade e dados

Todos os **dados financeiros** (transações, metas, mês em edição) são salvos **apenas no navegador de quem está usando o site**, no próprio aparelho. Limpar os dados de navegação, trocar de navegador ou de dispositivo apaga o histórico — por isso o app cobra backups regulares. Use os botões de **Exportar backup (JSON)** para guardar uma cópia fora do navegador.

A única exceção é a página de **Feedback**: ao enviar uma mensagem por lá, ela é encaminhada para o e-mail de quem mantém o projeto através do FormSubmit — é a única informação que sai do navegador, e só quando a pessoa decide enviá-la.

## 🔭 Possíveis melhorias futuras

- Exportação dos relatórios em PDF.
- Transformar em PWA (instalável, com uso offline garantido).
- Sincronização opcional entre dispositivos (ex: Google Drive).
- Testes automatizados versionados no próprio repositório (CI).
- Suporte a múltiplas moedas.

## 👨‍💻 Autor

Feito por **Stevan Moises**.

[![Portfólio](https://img.shields.io/badge/Portfólio-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://portifolio-stevan-moises.vercel.app)

---

<div align="center">

Desenvolvido com muito ☕ por **Stevan Moises**

</div>
