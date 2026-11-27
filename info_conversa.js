import { supabase } from "./supabase-config.js";

const params = new URLSearchParams(window.location.search);
const conversaId = params.get("id");

const infoFoto = document.getElementById("infoFoto");
const infoNome = document.getElementById("infoNome");
const infoSubtitulo = document.getElementById("infoSubtitulo");
const containerParticipantes = document.getElementById("containerParticipantes");
const btnVoltarChat = document.getElementById("btnVoltarChat");

const btnTrocarFoto = document.getElementById("btnTrocarFoto");
const inputFotoGrupo = document.getElementById("inputFotoGrupo");
const boxDescricao = document.getElementById("boxDescricao");
const textoDescricao = document.getElementById("textoDescricao");
const btnEditarDescricao = document.getElementById("btnEditarDescricao");

// Modais e Controles
const btnAbrirPermissoes = document.getElementById("btnAbrirPermissoes");
const modalPermissoes = document.getElementById("modalPermissoes");
const btnCloseModalPermissoes = document.getElementById("btnCloseModalPermissoes");
const listaAdminsModal = document.getElementById("listaAdminsModal");
const boxRestricaoToggle = document.getElementById("boxRestricaoToggle");
const chkRestritoAdmin = document.getElementById("chkRestritoAdmin");

const modalEditarDesc = document.getElementById("modalEditarDesc");
const btnCloseModalDesc = document.getElementById("btnCloseModalDesc");
const inputNovaDescricao = document.getElementById("inputNovaDescricao");
const btnSalvarDescricao = document.getElementById("btnSalvarDescricao");

const modalConfirmarExpulsar = document.getElementById("modalConfirmarExpulsar");
const btnCancelarExpulsar = document.getElementById("btnCancelarExpulsar");
const btnConfirmarExpulsar = document.getElementById("btnConfirmarExpulsar");
const txtConfirmarExpulsar = document.getElementById("txtConfirmarExpulsar");

let meuId = null;
let conversaAtual = null;
let souAdmin = false;
let podeEditar = false;
let idParaExpulsar = null;

let perfisGlobais = [];
let participantesGlobais = [];

btnVoltarChat?.addEventListener("click", () => {
    if (conversaId) window.location.href = `conversa.html?id=${conversaId}`;
    else history.back();
});

async function carregarDetalhes() {
    if (!conversaId) return;

    const { data: userData } = await supabase.auth.getUser();
    meuId = userData?.user?.id;

    const { data: conversa } = await supabase
        .from("conversas")
        .select("*")
        .eq("id", conversaId)
        .single();

    if (!conversa) return;
    conversaAtual = conversa;

    let { data: participantes } = await supabase
        .from("participantes_conversa")
        .select("*")
        .eq("conversa_id", conversaId);

    if (conversa.is_grupo && participantes && !participantes.some(p => p.is_admin)) {
        const idAdminInicial = conversa.criado_por || participantes[0]?.usuario_id;
        if (idAdminInicial) {
            await supabase
                .from("participantes_conversa")
                .update({ is_admin: true })
                .eq("conversa_id", conversaId)
                .eq("usuario_id", idAdminInicial);
            
            participantes = participantes.map(p => p.usuario_id === idAdminInicial ? { ...p, is_admin: true } : p);
        }
    }

    const meuRegistro = participantes?.find(p => p.usuario_id === meuId);
    souAdmin = !!meuRegistro?.is_admin || conversa.criado_por === meuId;
    podeEditar = !conversa.restrito_admin || souAdmin;

    const idsUsuarios = participantes?.map(p => p.usuario_id) || [];
    const { data: perfis } = await supabase
        .from("profiles")
        .select("id, nome, username, foto")
        .in("id", idsUsuarios);

    perfisGlobais = perfis || [];
    participantesGlobais = participantes || [];

    if (conversa.is_grupo) {
        infoNome.textContent = conversa.nome_grupo || "Grupo";
        infoSubtitulo.textContent = `${perfis?.length || 0} participantes`;
        infoFoto.src = conversa.foto_grupo || "https://urysciyjkceriadtjomn.supabase.co/storage/v1/object/public/foto%20perfil/Starter%20pfp.jpg";

        boxDescricao.style.display = "block";
        textoDescricao.textContent = conversa.descricao || "Sem descrição no momento.";

        btnAbrirPermissoes.style.display = "flex";
        btnTrocarFoto.style.display = podeEditar ? "flex" : "none";
        btnEditarDescricao.style.display = podeEditar ? "inline-block" : "none";

        renderizarAdminsModal();
    } else {
        const outroPerfil = perfis?.find(p => p.id !== meuId) || perfis?.[0];
        if (outroPerfil) {
            infoNome.textContent = outroPerfil.nome || "Usuário";
            infoSubtitulo.textContent = "@" + (outroPerfil.username || "");
            infoFoto.src = outroPerfil.foto || "https://urysciyjkceriadtjomn.supabase.co/storage/v1/object/public/foto%20perfil/Starter%20pfp.jpg";
        }
    }

    renderizarMembros(perfisGlobais, participantesGlobais);
}

function renderizarAdminsModal() {
    if (!listaAdminsModal) return;
    listaAdminsModal.innerHTML = "";

    const criadorId = conversaAtual?.criado_por;

    perfisGlobais.forEach(perfil => {
        const registro = participantesGlobais.find(p => p.usuario_id === perfil.id);
        const ehDono = perfil.id === criadorId;
        const ehAdmin = registro?.is_admin || ehDono;
        const ehEu = perfil.id === meuId;

        let badge = "";
        if (ehDono) {
            badge = `<span class="badge-dono">Criador</span>`;
        } else if (ehAdmin) {
            badge = `<span class="badge-admin">Admin</span>`;
        }

        let btnAcaoAdmin = "";
        if (souAdmin && !ehDono && !ehEu) {
            if (ehAdmin) {
                btnAcaoAdmin = `
                    <button class="btn-acao-admin remover btn-toggle-admin" data-id="${perfil.id}" data-action="remover">
                        Remover Admin
                    </button>`;
            } else {
                btnAcaoAdmin = `
                    <button class="btn-acao-admin btn-toggle-admin" data-id="${perfil.id}" data-action="promover">
                        Tornar Admin
                    </button>`;
            }
        }

        listaAdminsModal.innerHTML += `
            <div class="membro-item">
                <div style="display: flex; align-items: center; gap: 12px; min-width: 0;">
                    <img class="membro-avatar" src="${perfil.foto || 'https://urysciyjkceriadtjomn.supabase.co/storage/v1/object/public/foto%20perfil/Starter%20pfp.jpg'}">
                    <div style="overflow: hidden;">
                        <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                            <strong>${perfil.nome || 'Usuário'}</strong>
                            ${badge}
                        </div>
                        <span>@${perfil.username || ''}</span>
                    </div>
                </div>
                ${btnAcaoAdmin}
            </div>
        `;
    });

    document.querySelectorAll(".btn-toggle-admin").forEach(btn => {
        btn.addEventListener("click", async (e) => {
            const userId = e.currentTarget.dataset.id;
            const action = e.currentTarget.dataset.action;
            const novoStatus = action === "promover";

            await supabase
                .from("participantes_conversa")
                .update({ is_admin: novoStatus })
                .eq("conversa_id", conversaId)
                .eq("usuario_id", userId);

            carregarDetalhes();
        });
    });

    if (boxRestricaoToggle) {
        if (souAdmin) {
            boxRestricaoToggle.style.display = "flex";
            if (chkRestritoAdmin) chkRestritoAdmin.checked = !!conversaAtual?.restrito_admin;
        } else {
            boxRestricaoToggle.style.display = "none";
        }
    }
}

function renderizarMembros(perfis, participantes) {
    if (!containerParticipantes) return;
    containerParticipantes.innerHTML = "";

    const criadorId = conversaAtual?.criado_por;

    perfis?.forEach(perfil => {
        const registro = participantes.find(p => p.usuario_id === perfil.id);
        const ehDono = perfil.id === criadorId;
        const ehAdmin = registro?.is_admin || ehDono;
        const ehEu = perfil.id === meuId;

        let badge = "";
        if (ehDono) {
            badge = `<span class="badge-dono" style="font-size: 0.65rem; margin-left: 5px;">Criador</span>`;
        } else if (ehAdmin) {
            badge = `<span class="badge-admin" style="font-size: 0.65rem; margin-left: 5px;">Admin</span>`;
        }

        let btnRemover = "";
        if (conversaAtual?.is_grupo && podeEditar && !ehEu && !ehDono) {
            btnRemover = `
                <button class="btn-remover-membro" data-id="${perfil.id}" data-nome="${perfil.nome || 'Usuário'}" title="Remover participante">
                    <i class="ph ph-user-minus"></i>
                </button>
            `;
        }

        containerParticipantes.innerHTML += `
            <div class="participante-card">
                <div class="participante-info">
                    <img src="${perfil.foto || 'https://urysciyjkceriadtjomn.supabase.co/storage/v1/object/public/foto%20perfil/Starter%20pfp.jpg'}">
                    <div>
                        <strong>
                            ${perfil.nome || 'Usuário'}${ehEu ? ' (Você)' : ''}
                            ${badge}
                        </strong>
                        <span>@${perfil.username || ''}</span>
                    </div>
                </div>
                ${btnRemover}
            </div>
        `;
    });

    document.querySelectorAll(".btn-remover-membro").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const target = e.currentTarget;
            idParaExpulsar = target.dataset.id;
            const nome = target.dataset.nome;
            txtConfirmarExpulsar.textContent = `Tem certeza que deseja remover ${nome} do grupo?`;
            modalConfirmarExpulsar.style.display = "flex";
        });
    });
}

// Trocar Foto
btnTrocarFoto?.addEventListener("click", () => inputFotoGrupo?.click());
inputFotoGrupo?.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
        const base64 = reader.result;
        
        // Atualiza temporariamente no DOM para feedback visual imediato
        infoFoto.src = base64;

        // Atualiza no banco de dados e verifica se houve erro
        const { error } = await supabase
            .from("conversas")
            .update({ foto_grupo: base64 })
            .eq("id", conversaId);

        if (error) {
            console.error("Erro ao salvar foto no banco:", error.message);
            alert("Não foi possível salvar a imagem no banco: " + error.message);
        } else {
            // Recarrega o estado interno da página
            carregarDetalhes();
        }
    };
});

// Editar Descrição
btnEditarDescricao?.addEventListener("click", () => {
    inputNovaDescricao.value = conversaAtual?.descricao || "";
    modalEditarDesc.style.display = "flex";
});
btnCloseModalDesc?.addEventListener("click", () => modalEditarDesc.style.display = "none");
btnSalvarDescricao?.addEventListener("click", async () => {
    const novaDesc = inputNovaDescricao.value.trim();
    textoDescricao.textContent = novaDesc || "Sem descrição no momento.";
    modalEditarDesc.style.display = "none";
    await supabase.from("conversas").update({ descricao: novaDesc }).eq("id", conversaId);
});

// Modais e Restrição
btnAbrirPermissoes?.addEventListener("click", () => modalPermissoes.style.display = "flex");
btnCloseModalPermissoes?.addEventListener("click", () => modalPermissoes.style.display = "none");

chkRestritoAdmin?.addEventListener("change", async (e) => {
    const estaRestrito = e.target.checked;
    await supabase.from("conversas").update({ restrito_admin: estaRestrito }).eq("id", conversaId);
    carregarDetalhes();
});

// Expulsar participante
btnCancelarExpulsar?.addEventListener("click", () => {
    modalConfirmarExpulsar.style.display = "none";
    idParaExpulsar = null;
});

btnConfirmarExpulsar?.addEventListener("click", async () => {
    if (!idParaExpulsar) return;
    modalConfirmarExpulsar.style.display = "none";
    await supabase.from("participantes_conversa").delete().eq("conversa_id", conversaId).eq("usuario_id", idParaExpulsar);
    carregarDetalhes();
    idParaExpulsar = null;
});

carregarDetalhes();