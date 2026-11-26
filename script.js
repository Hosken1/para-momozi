/* ============================================================
   Mensagem diária
   - 1 mensagem por dia (controlado com localStorage)
   - cronômetro até a meia-noite
   - não repete frases até todas terem sido usadas
   ============================================================ */

// ✏️ Personalize aqui
const NOME = "Érica";                 // ex.: "Maria" (deixe vazio para só "Para você")
const ASSINATURA = "com amor, Vitor";   // aparece no fim do bilhete

// As frases ficam no arquivo mensagens.js (const MENSAGENS)

const CHAVE = "mensagem-diaria:v2";

/* ---------- Elementos ---------- */
const $titulo = document.getElementById("titulo");
const $bilhete = document.getElementById("bilhete");
const $mensagem = document.getElementById("mensagem");
const $assinatura = document.getElementById("assinatura");
const $botao = document.getElementById("botao");
const $status = document.getElementById("status");
const $contador = document.getElementById("contador");
const $tempo = document.getElementById("tempo");

/* ---------- Armazenamento (com proteção) ---------- */
function lerEstado() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return vazio();
    const e = JSON.parse(bruto);
    if (!e || !Array.isArray(e.usadas)) return vazio();
    return e;
  } catch {
    return vazio();
  }
}

function salvarEstado(estado) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(estado));
    return true;
  } catch {
    return false;
  }
}

function vazio() {
  return { data: null, indice: null, usadas: [] };
}

/* ---------- Datas ---------- */
// "AAAA-MM-DD" no fuso do aparelho
function hojeChave() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${dia}`;
}

function proximaMeiaNoite() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0);
}

function formatar(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(total / 3600)).padStart(2, "0");
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

/* ---------- Sorteio sem repetir ---------- */
function sortear(estado) {
  let disponiveis = MENSAGENS.map((_, i) => i).filter(i => !estado.usadas.includes(i));

  // Todas já foram usadas: começa um novo ciclo (sem repetir a última de ontem)
  if (disponiveis.length === 0) {
    const ultima = estado.indice;
    estado.usadas = [];
    disponiveis = MENSAGENS.map((_, i) => i).filter(i => i !== ultima);
  }

  const escolhida = disponiveis[Math.floor(Math.random() * disponiveis.length)];
  estado.usadas.push(escolhida);
  estado.indice = escolhida;
  estado.data = hojeChave();
  return estado;
}

/* ---------- Interface ---------- */
let estado = lerEstado();
let timer = null;

function jaAbriuHoje() {
  return estado.data === hojeChave() && estado.indice !== null;
}

function mostrarMensagem(animar) {
  $mensagem.textContent = MENSAGENS[estado.indice];
  $assinatura.textContent = ASSINATURA;
  $assinatura.hidden = false;
  $bilhete.classList.add("aberto");

  if (animar) {
    $bilhete.classList.remove("revelando");
    void $bilhete.offsetWidth; // reinicia a animação
    $bilhete.classList.add("revelando");
  }
}

function mostrarFechado() {
  $mensagem.textContent = "A mensagem de hoje ainda está fechada.";
  $assinatura.hidden = true;
  $bilhete.classList.remove("aberto", "revelando");
}

function atualizarTela() {
  if (jaAbriuHoje()) {
    mostrarMensagem(false);
    $botao.disabled = true;
    $botao.textContent = "Volte amanhã";
    $status.textContent = `Mensagem ${estado.usadas.length} de ${MENSAGENS.length} neste ciclo.`;
    $contador.hidden = false;
    iniciarCronometro();
  } else {
    mostrarFechado();
    $botao.disabled = false;
    $botao.textContent = "Abrir a mensagem de hoje";
    $status.textContent = "";
    $contador.hidden = true;
    pararCronometro();
  }
}

function abrir() {
  if (jaAbriuHoje()) return;

  estado = sortear(estado);
  const salvou = salvarEstado(estado);

  mostrarMensagem(true);
  $botao.disabled = true;
  $botao.textContent = "Volte amanhã";
  $contador.hidden = false;
  $status.textContent = salvou
    ? `Mensagem ${estado.usadas.length} de ${MENSAGENS.length} neste ciclo.`
    : "Seu navegador não permitiu salvar. A mensagem pode mudar se a página for recarregada.";
  iniciarCronometro();
}

/* ---------- Cronômetro ---------- */
function tick() {
  // Virou o dia (ou o aparelho ficou em repouso): libera de novo
  if (!jaAbriuHoje()) {
    atualizarTela();
    return;
  }
  $tempo.textContent = formatar(proximaMeiaNoite() - new Date());
}

function iniciarCronometro() {
  pararCronometro();
  tick();
  timer = setInterval(tick, 1000);
}

function pararCronometro() {
  if (timer) clearInterval(timer);
  timer = null;
}

/* ---------- Início ---------- */
if (NOME.trim()) {
  $titulo.textContent = `Para você, ${NOME.trim()}`;
  document.title = `Para você, ${NOME.trim()}`;
}

$botao.addEventListener("click", abrir);

// Se ela deixar a aba aberta e voltar depois, confere a data de novo
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) tick();
});

atualizarTela();
