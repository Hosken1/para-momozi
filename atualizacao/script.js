/* ============================================================
   Mensagem diária
   - 1 mensagem por dia (controlado com localStorage)
   - cronômetro até a meia-noite
   - não repete frases até todas terem sido usadas
   - mensagens especiais em datas importantes (ver mensagens.js)
   - foto surpresa de vez em quando + galeria "Nossas lembranças"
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
const $fotoBox = document.getElementById("fotoBox");
const $foto = document.getElementById("foto");
const $legenda = document.getElementById("legenda");

const temFotos = typeof FOTOS !== "undefined" && FOTOS.length > 0;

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
  return { data: null, indice: null, usadas: [], especial: null, foto: null };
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

/* ---------- Datas especiais ---------- */
// Se o dia informado (padrão: hoje) for especial, devolve a mensagem; senão, null
function buscarEspecial(d = new Date()) {
  if (typeof DATAS_ESPECIAIS === "undefined") return null;
  for (const e of DATAS_ESPECIAIS) {
    if (e.dia === d.getDate() && e.mes === d.getMonth() + 1) {
      const anos = d.getFullYear() - e.ano;
      if (anos >= 1) return e.mensagem(anos);
    }
  }
  return null;
}

/* ---------- Interface ---------- */
let estado = lerEstado();
let timer = null;

function jaAbriuHoje() {
  return estado.data === hojeChave() && (estado.indice !== null || !!estado.especial);
}

function textoDeHoje() {
  return estado.especial || MENSAGENS[estado.indice];
}

function textoStatus() {
  return estado.especial
    ? "Hoje é um dia especial 💌"
    : `Mensagem ${estado.usadas.length} de ${MENSAGENS.length} neste ciclo.`;
}

function ocultarFoto() {
  $fotoBox.hidden = true;
}

function mostrarFoto() {
  const f = temFotos && estado.foto != null ? FOTOS[estado.foto] : null;
  if (!f) return ocultarFoto();
  $foto.src = f.arquivo;
  $legenda.textContent = f.legenda || "";
  $legenda.hidden = !f.legenda;
  $fotoBox.hidden = false;
}

// Se a imagem não existir (arquivo esquecido no GitHub), esconde em vez de mostrar um ícone quebrado
$foto.addEventListener("error", ocultarFoto);

// Foto deitada (paisagem) ganha uma polaroid mais larga
$foto.addEventListener("load", () => {
  $fotoBox.classList.toggle("paisagem", $foto.naturalWidth > $foto.naturalHeight);
});

function mostrarMensagem(animar) {
  mostrarFoto();
  $mensagem.textContent = textoDeHoje();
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
  ocultarFoto();
  $mensagem.textContent = "A mensagem de hoje ainda está fechada.";
  $assinatura.hidden = true;
  $bilhete.classList.remove("aberto", "revelando");
}

function atualizarTela() {
  if (jaAbriuHoje()) {
    mostrarMensagem(false);
    $botao.disabled = true;
    $botao.textContent = "Volte amanhã";
    $status.textContent = textoStatus();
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

  const especial = buscarEspecial();
  if (especial) {
    // Dia especial: mostra a mensagem da data e não gasta uma frase do sorteio
    estado.data = hojeChave();
    estado.especial = especial;
    estado.foto = null;
  } else {
    estado = sortear(estado);
    estado.especial = null;
    // Foto surpresa: a cada FOTO_A_CADA mensagens, seguindo a ordem da lista
    const cada = typeof FOTO_A_CADA === "number" ? FOTO_A_CADA : 0;
    estado.foto =
      temFotos && cada > 0 && estado.usadas.length % cada === 0
        ? (estado.usadas.length / cada - 1) % FOTOS.length
        : null;
  }
  const salvou = salvarEstado(estado);

  mostrarMensagem(true);
  $botao.disabled = true;
  $botao.textContent = "Volte amanhã";
  $contador.hidden = false;
  $status.textContent = salvou
    ? textoStatus()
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

/* ---------- Galeria "Nossas lembranças" ---------- */
const $abrirGaleria = document.getElementById("abrirGaleria");
const $galeria = document.getElementById("galeria");
const $grade = document.getElementById("grade");
const $fecharGaleria = document.getElementById("fecharGaleria");
const $lightbox = document.getElementById("lightbox");
const $lbImg = document.getElementById("lbImg");
const $lbLegenda = document.getElementById("lbLegenda");
const $lbFechar = document.getElementById("lbFechar");
const $lbAnterior = document.getElementById("lbAnterior");
const $lbProxima = document.getElementById("lbProxima");
let fotoAberta = 0;

function montarGrade() {
  $grade.textContent = "";
  FOTOS.forEach((f, i) => {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "miniatura";
    botao.setAttribute("aria-label", `Abrir foto ${i + 1}`);
    const img = document.createElement("img");
    img.src = f.arquivo;
    img.alt = f.legenda || `Foto ${i + 1}`;
    img.loading = "lazy";
    botao.appendChild(img);
    botao.addEventListener("click", () => abrirFoto(i));
    $grade.appendChild(botao);
  });
}

function abrirFoto(i) {
  const n = FOTOS.length;
  fotoAberta = (i + n) % n;
  const f = FOTOS[fotoAberta];
  $lbImg.src = f.arquivo;
  $lbImg.alt = f.legenda || `Foto ${fotoAberta + 1} de ${n}`;
  $lbLegenda.textContent = f.legenda || "";
  $lbLegenda.hidden = !f.legenda;
  $lightbox.hidden = false;
  $lbFechar.focus();
}

function fecharFoto() {
  $lightbox.hidden = true;
}

function abrirGaleria() {
  if (!$grade.children.length) montarGrade();
  if (typeof $galeria.showModal === "function") $galeria.showModal();
  else $galeria.setAttribute("open", "");
}

if (temFotos) {
  $abrirGaleria.hidden = false;
  $abrirGaleria.addEventListener("click", abrirGaleria);
  $fecharGaleria.addEventListener("click", () => $galeria.close());
  $galeria.addEventListener("click", (e) => {
    if (e.target === $galeria) $galeria.close(); // clique fora da caixa
  });
  $galeria.addEventListener("cancel", (e) => {
    // Esc: primeiro fecha a foto grande, depois a galeria
    if (!$lightbox.hidden) {
      e.preventDefault();
      fecharFoto();
    }
  });
  $galeria.addEventListener("close", fecharFoto);
  $lbFechar.addEventListener("click", fecharFoto);
  $lbAnterior.addEventListener("click", () => abrirFoto(fotoAberta - 1));
  $lbProxima.addEventListener("click", () => abrirFoto(fotoAberta + 1));
  document.addEventListener("keydown", (e) => {
    if ($lightbox.hidden) return;
    if (e.key === "ArrowLeft") abrirFoto(fotoAberta - 1);
    if (e.key === "ArrowRight") abrirFoto(fotoAberta + 1);
  });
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
