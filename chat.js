import { supabase } from "./supabase-config.js";

let todasConversas = [];
let meuId = null;
let lista = null;
let conversaParaExcluir = null;

let filtrosAtivos = {
    busca: "",
    naoLidas: false,
    fixadas: false
};

document.addEventListener("DOMContentLoaded", async () => {
    // Pedir permissão para notificações nativas
    if ("Notification" in window && Notification.permission === "default") {
        await Notification.requestPermission();
    }

    // Adicione esta linha dentro do DOMContentLoaded:
solicitarPermissaoNotificacao();

    lista = document.querySelector("#chat-list");
    inicializarElementos();
    inicializarModalExcluir();
    await carregarConversas();
    escutarNovasMensagensLista();
});

window.addEventListener("pageshow", async () => {
    await carregarConversas();
});

function inicializarElementos() {
    const addContato = document.querySelector(".btn-add-contact");
    const inputBusca = document.querySelector("#inputBuscaUsuario");

    const btnAbrirFiltro = document.querySelector("#btnAbrirFiltro");
    const btnFecharFiltro = document.querySelector("#btnFecharFiltro");
    const modalFiltro = document.querySelector("#modalFiltroChat");
    const chkNaoLidas = document.querySelector("#chkNaoLidas");
    const chkFixadas = document.querySelector("#chkFixadas");
    const btnAplicarFiltros = document.querySelector("#btnAplicarFiltros");
    const btnLimparFiltros = document.querySelector("#btnLimparFiltros");

    const filtrosSalvos = JSON.parse(localStorage.getItem("pettrace_filtros_chat")) || {
        naoLidas: false,
        fixadas: false
    };

    filtrosAtivos.naoLidas = filtrosSalvos.naoLidas;
    filtrosAtivos.fixadas = filtrosSalvos.fixadas;

    if (chkNaoLidas) chkNaoLidas.checked = filtrosAtivos.naoLidas;
    if (chkFixadas) chkFixadas.checked = filtrosAtivos.fixadas;

    addContato?.addEventListener("click", () => {
        window.location.href = "adicionar-contato.html";
    });

    btnAbrirFiltro?.addEventListener("click", () => modalFiltro?.classList.add("active"));
    btnFecharFiltro?.addEventListener("click", () => modalFiltro?.classList.remove("active"));

    inputBusca?.addEventListener("input", (e) => {
        filtrosAtivos.busca = e.target.value.toLowerCase().trim();
        renderizarConversas();
    });

    btnAplicarFiltros?.addEventListener("click", () => {
        filtrosAtivos.naoLidas = !!chkNaoLidas?.checked;
        filtrosAtivos.fixadas = !!chkFixadas?.checked;

        localStorage.setItem("pettrace_filtros_chat", JSON.stringify({
            naoLidas: filtrosAtivos.naoLidas,
            fixadas: filtrosAtivos.fixadas
        }));

        modalFiltro?.classList.remove("active");
        renderizarConversas();
    });

    btnLimparFiltros?.addEventListener("click", () => {
        if (chkNaoLidas) chkNaoLidas.checked = false;
        if (chkFixadas) chkFixadas.checked = false;

        filtrosAtivos.naoLidas = false;
        filtrosAtivos.fixadas = false;

        localStorage.removeItem("pettrace_filtros_chat");

        modalFiltro?.classList.remove("active");
        renderizarConversas();
    });
}

function inicializarModalExcluir() {
    const modalExcluir = document.getElementById("modalExcluirConversa");
    const btnFechar = document.getElementById("btnCloseModalConversa");
    const btnCancelar = document.getElementById("btnCancelarExcluirConversa");
    const btnConfirmar = document.getElementById("btnConfirmarExcluirConversa");

    const fecharModal = () => {
        if (modalExcluir) modalExcluir.classList.remove("active");
        conversaParaExcluir = null;
    };

    btnFechar?.addEventListener("click", fecharModal);
    btnCancelar?.addEventListener("click", fecharModal);

    btnConfirmar?.addEventListener("click", async () => {
        if (!conversaParaExcluir) return;

        try {
            // 1. Excluir mensagens da conversa
            const { error: errMsg } = await supabase
                .from("mensagens")
                .delete()
                .eq("conversa_id", conversaParaExcluir);

            if (errMsg) throw errMsg;

            // 2. Excluir vínculo de participantes
            const { error: errPart } = await supabase
                .from("participantes_conversa")
                .delete()
                .eq("conversa_id", conversaParaExcluir);

            if (errPart) throw errPart;

            // 3. Excluir a conversa pai
            const { error: errConv } = await supabase
                .from("conversas")
                .delete()
                .eq("id", conversaParaExcluir);

            if (errConv) throw errConv;

            fecharModal();
            await carregarConversas();
        } catch (err) {
            console.error("Erro ao excluir conversa no banco:", err);
            alert("Não foi possível excluir a conversa no banco. Verifique se as permissões de DELETE (RLS) estão ativas no Supabase.");
        }
    });
}

async function carregarConversas() {
    todasConversas = [];

    const { data: userData } = await supabase.auth.getUser();

    if (!userData?.user) {
        window.location.href = "petrace.html";
        return;
    }

    meuId = userData.user.id;

    const { data: participacoes, error } = await supabase
        .from("participantes_conversa")
        .select("conversa_id, fixada")
        .eq("usuario_id", meuId);

    if (error) {
        console.error("Erro ao carregar participações:", error);
        if (lista) lista.innerHTML = "<p style='text-align:center; padding:20px; color:#999;'>Erro ao carregar conversas</p>";
        return;
    }

    if (!participacoes || participacoes.length === 0) {
        exibirSemConversas();
        return;
    }

    const promessasConversas = participacoes.map(async (participacao) => {
        const conversaId = participacao.conversa_id;

        const { data: conversaInfo } = await supabase
            .from("conversas")
            .select("*")
            .eq("id", conversaId)
            .single();

        if (!conversaInfo) return null;

        let nomeExibicao = "";
        let fotoExibicao = "";
        let outroId = null;

        if (conversaInfo.is_grupo) {
            nomeExibicao = conversaInfo.nome_grupo || "Grupo sem nome";
            fotoExibicao = conversaInfo.foto_grupo || "https://urysciyjkceriadtjomn.supabase.co/storage/v1/object/public/foto%20perfil/Starter%20pfp.jpg";
        } else {
            const { data: participantes } = await supabase
                .from("participantes_conversa")
                .select("usuario_id")
                .eq("conversa_id", conversaId);

            const outro = participantes?.find(p => p.usuario_id !== meuId);
            if (!outro) return null;
            outroId = outro.usuario_id;

            const { data: perfil } = await supabase
                .from("profiles")
                .select("nome, foto")
                .eq("id", outroId)
                .single();

            nomeExibicao = perfil?.nome || "Usuário";
            fotoExibicao = perfil?.foto || "https://urysciyjkceriadtjomn.supabase.co/storage/v1/object/public/foto%20perfil/Starter%20pfp.jpg";
        }

        const { data: naoLidas } = await supabase
            .from("mensagens")
            .select("id")
            .eq("conversa_id", conversaId)
            .neq("usuario_id", meuId)
            .eq("lida", false);

        const { data: mensagensData } = await supabase
            .from("mensagens")
            .select("*")
            .eq("conversa_id", conversaId)
            .order("created_at", { ascending: false })
            .limit(1);

        const ultimaMensagem = (mensagensData && mensagensData.length > 0) ? mensagensData[0] : null;
        let textoPreview = "Comece uma conversa 💬";

if (conversaInfo.is_grupo) {
    textoPreview = "Grupo criado 💬";
}

if (ultimaMensagem) {
    const textoMsg = ultimaMensagem.texto || ultimaMensagem.mensagem;
    
    if (textoMsg) {
        textoPreview = textoMsg;
    } else if (ultimaMensagem.imagem_url) {
        textoPreview = "📷 Imagem";
    }
}

        return {
            id: conversaId,
            outroId: outroId,
            nome: nomeExibicao,
            foto: fotoExibicao,
            mensagem: textoPreview,
            horario: ultimaMensagem?.created_at || null,
            naoLida: naoLidas && naoLidas.length > 0,
            fixada: !!participacao.fixada,
            isGrupo: !!conversaInfo.is_grupo
        };
    });

    const resultados = await Promise.all(promessasConversas);
    todasConversas = resultados.filter(c => c !== null);

    ordenarConversas();
    renderizarConversas();
}

function ordenarConversas() {
    todasConversas.sort((a, b) => {
        if (a.fixada !== b.fixada) return b.fixada ? -1 : 1;
        if (!a.horario) return 1;
        if (!b.horario) return -1;
        return new Date(b.horario) - new Date(a.horario);
    });
}

function escutarNovasMensagensLista() {
    supabase
        .channel("lista_chats_realtime")
        .on(
            "postgres_changes",
            { event: "INSERT", schema: "public", table: "mensagens" },
            async (payload) => {
                const novaMsg = payload.new;

                if (novaMsg.usuario_id !== meuId && Notification.permission === "granted") {
                    
                    const { data: perfil } = await supabase
                        .from("profiles")
                        .select("nome")
                        .eq("id", novaMsg.usuario_id)
                        .single();

                    const nomeRemetente = perfil?.nome || "Nova Mensagem";
                    const conteudoMensagem = novaMsg.texto || novaMsg.mensagem || (novaMsg.imagem_url ? "📷 Imagem" : "Nova mensagem");

                    // A tag substitui notificações antigas da mesma conversa no sistema
                    const notificacao = new Notification(nomeRemetente, {
                        body: conteudoMensagem,
                        icon: "https://urysciyjkceriadtjomn.supabase.co/storage/v1/object/public/foto%20perfil/Starter%20pfp.jpg",
                        tag: `conversa-${novaMsg.conversa_id}`
                    });

                    notificacao.onclick = () => {
                        notificacao.close();
                        window.focus();
                        window.location.href = `conversa.html?id=${novaMsg.conversa_id}`;
                    };
                }

                await carregarConversas();
            }
        )
        .on("postgres_changes", { event: "*", schema: "public", table: "participantes_conversa" }, () => carregarConversas())
        .on("postgres_changes", { event: "*", schema: "public", table: "conversas" }, () => carregarConversas())
        .subscribe();
}

function renderizarConversas() {
    if (!lista) return;
    lista.innerHTML = "";

    const conversasFiltradas = todasConversas.filter(chat => {
        if (filtrosAtivos.busca && !chat.nome.toLowerCase().includes(filtrosAtivos.busca)) return false;
        if (filtrosAtivos.naoLidas && !chat.naoLida) return false;
        if (filtrosAtivos.fixadas && !chat.fixada) return false;
        return true;
    });

    if (conversasFiltradas.length === 0) {
        lista.innerHTML = `
            <div style="text-align:center; color:#999; margin-top:40px">
                <i class="ph ph-chat-circle-slash" style="font-size:40px"></i>
                <p style="margin-top:10px;">Nenhuma conversa encontrada</p>
            </div>
        `;
        return;
    }

    conversasFiltradas.forEach(chat => {
        const data = chat.horario
            ? new Date(chat.horario).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
            : "";

        lista.innerHTML += `
            <div class="chat-item ${chat.fixada ? 'pinned' : ''}" data-id="${chat.id}">
                <img src="${chat.foto}" alt="${chat.nome}">
                <div class="chat-info">
                    <div class="chat-top">
                        <h3>
                            ${chat.nome}
                            ${chat.fixada ? '<i class="ph ph-push-pin pin-icon"></i>' : ''}
                        </h3>
                        <span class="chat-time">${data}</span>
                    </div>
                    <div class="chat-preview">
                        <p>${chat.mensagem}</p>
                        ${chat.naoLida ? '<div class="unread"></div>' : ''}
                    </div>
                </div>

                <div style="display: flex; align-items: center; gap: 4px;">
                    <button class="btn-pin ${chat.fixada ? 'active' : ''}" data-id="${chat.id}" title="${chat.fixada ? 'Desafixar conversa' : 'Fixar conversa'}">
                        <i class="ph ${chat.fixada ? 'ph-push-pin-slash' : 'ph-push-pin'}"></i>
                    </button>
                    <button class="btn-delete-chat" data-id="${chat.id}" title="Excluir conversa" style="background: transparent; border: none; color: #aaa; cursor: pointer; padding: 6px; font-size: 1.1rem;">
                        <i class="ph ph-trash"></i>
                    </button>
                </div>
            </div>
        `;
    });

    document.querySelectorAll(".chat-item").forEach(item => {
        item.addEventListener("click", async (e) => {
            if (e.target.closest(".btn-pin") || e.target.closest(".btn-delete-chat")) return;

            const id = item.dataset.id;
            const unreadBadge = item.querySelector(".unread");
            if (unreadBadge) unreadBadge.remove();

            const chatObj = todasConversas.find(c => c.id == id);
            if (chatObj) chatObj.naoLida = false;

            try {
                await supabase
                    .from("mensagens")
                    .update({ lida: true })
                    .eq("conversa_id", id)
                    .neq("usuario_id", meuId)
                    .eq("lida", false);
            } catch (err) {
                console.error("Erro ao marcar mensagens como lidas:", err);
            }

            window.location.href = `conversa.html?id=${id}`;
        });
    });

    document.querySelectorAll(".btn-pin").forEach(btn => {
        btn.addEventListener("click", async (e) => {
            e.stopPropagation();
            const conversaId = btn.dataset.id;
            const chatObj = todasConversas.find(c => c.id == conversaId);
            if (!chatObj) return;

            const novoStatusFixado = !chatObj.fixada;

            const { data: dataUpdate, error } = await supabase
                .from("participantes_conversa")
                .update({ fixada: novoStatusFixado })
                .eq("conversa_id", conversaId)
                .eq("usuario_id", meuId)
                .select();

            if (error || !dataUpdate || dataUpdate.length === 0) {
                alert("Não foi possível salvar o status no banco.");
                return;
            }

            chatObj.fixada = novoStatusFixado;
            ordenarConversas();
            renderizarConversas();
        });
    });

    document.querySelectorAll(".btn-delete-chat").forEach(btn => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            conversaParaExcluir = btn.dataset.id;
            const modalExcluir = document.getElementById("modalExcluirConversa");
            if (modalExcluir) {
                modalExcluir.classList.add("active");
            }
        });
    });
}

function exibirSemConversas() {
    if (!lista) return;
    lista.innerHTML = `
        <div style="text-align:center; color:#999; margin-top:40px">
            <i class="ph ph-chat-circle-dots" style="font-size:40px"></i>
            <p style="margin-top:10px;">Você ainda não possui conversas 💬</p>
        </div>
    `;
}

function solicitarPermissaoNotificacao() {
    if ("Notification" in window && Notification.permission === "default") {
        Notification.requestPermission();
    }
}