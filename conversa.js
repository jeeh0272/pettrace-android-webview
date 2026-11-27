import { supabase } from "./supabase-config.js";

const params = new URLSearchParams(window.location.search);
const conversaId = params.get("id");

const fotoUsuario = document.getElementById("fotoUsuario");
const nomeUsuario = document.getElementById("nomeUsuario");
const usernameUsuario = document.getElementById("usernameUsuario");
const mensagens = document.getElementById("mensagens");
const input = document.getElementById("mensagemInput");
const enviarBtn = document.getElementById("enviarBtn");
const btnMaisInfo = document.getElementById("btnMaisInfo");

// Elementos de Anexo de Imagem
const btnAnexo = document.getElementById("btnAnexo");
const imagemInput = document.getElementById("imagemInput");

let meuId;
let conversaData = null;
let realtimeChannel = null;

// Armazena a mensagem selecionada
let mensagemSelecionada = null; // { id, texto }

// Referência aos Modais de Edição e Exclusão
const modalEditarMsg = document.getElementById("modalEditarMsg");
const modalConfirmarExclusao = document.getElementById("modalConfirmarExclusao");

// Botões dos Modais de Edição e Exclusão
const btnCloseEditar = document.getElementById("btnCloseEditar");
const btnCloseConfirmar = document.getElementById("btnCloseConfirmar");

const btnCancelarEdicao = document.getElementById("btnCancelarEdicao");
const btnSalvarEdicao = document.getElementById("btnSalvarEdicao");
const inputEditarTexto = document.getElementById("inputEditarTexto");

const btnIrParaExcluir = document.getElementById("btnIrParaExcluir");
const btnCancelarExclusao = document.getElementById("btnCancelarExclusao");
const btnConfirmarExclusao = document.getElementById("btnConfirmarExclusao");

// Referências ao Modal de Aviso/Erro
const modalAvisoChat = document.getElementById("modalAvisoChat");
const tituloAvisoChat = document.getElementById("tituloAvisoChat");
const mensagemAvisoChat = document.getElementById("mensagemAvisoChat");
const btnCloseAvisoChat = document.getElementById("btnCloseAvisoChat");
const btnOkAvisoChat = document.getElementById("btnOkAvisoChat");

function exibirAvisoChat(titulo, mensagem) {
    if (tituloAvisoChat) tituloAvisoChat.textContent = titulo;
    if (mensagemAvisoChat) mensagemAvisoChat.textContent = mensagem;
    if (modalAvisoChat) modalAvisoChat.style.display = "flex";
}

function fecharAvisoChat() {
    if (modalAvisoChat) modalAvisoChat.style.display = "none";
}

[btnCloseAvisoChat, btnOkAvisoChat].forEach(btn => {
    btn?.addEventListener("click", fecharAvisoChat);
});

// Ação do Botão + para abrir tela de informações da conversa
btnMaisInfo?.addEventListener("click", () => {
    if (conversaId) {
        window.location.href = `info_conversa.html?id=${conversaId}`;
    }
});

async function carregarUsuario() {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) return;
    meuId = userData.user.id;

    if (!conversaId) return;

    const { data: dataObtida } = await supabase
        .from("conversas")
        .select("*")
        .eq("id", conversaId)
        .single();

    conversaData = dataObtida;
    if (!conversaData) return;

    if (conversaData.is_grupo) {
        if (nomeUsuario) nomeUsuario.textContent = conversaData.nome_grupo || "Grupo";
        if (usernameUsuario) usernameUsuario.textContent = "Grupo de bate-papo";
        if (fotoUsuario) fotoUsuario.src = conversaData.foto_grupo || "https://urysciyjkceriadtjomn.supabase.co/storage/v1/object/public/foto%20perfil/Starter%20pfp.jpg";
    } else {
        const { data: participantes } = await supabase
            .from("participantes_conversa")
            .select("usuario_id")
            .eq("conversa_id", conversaId);

        const outroUsuario = participantes?.find(p => p.usuario_id !== meuId);
        if (outroUsuario) {
            const { data: perfil } = await supabase
                .from("profiles")
                .select("nome, username, foto")
                .eq("id", outroUsuario.usuario_id)
                .single();

            if (perfil) {
                if (nomeUsuario) nomeUsuario.textContent = perfil.nome || "Usuário";
                if (usernameUsuario) usernameUsuario.textContent = "@" + (perfil.username || "");
                if (fotoUsuario) fotoUsuario.src = perfil.foto || "https://urysciyjkceriadtjomn.supabase.co/storage/v1/object/public/foto%20perfil/Starter%20pfp.jpg";
            }
        }
    }
}

async function carregarMensagens() {
    if (!conversaId) return;

    try {
        const { data, error } = await supabase
            .from("mensagens")
            .select("*")
            .eq("conversa_id", conversaId)
            .order("created_at", { ascending: true });

        if (error) {
            console.error("Erro ao carregar mensagens:", error.message);
            return;
        }

        if (!mensagens) return;
        mensagens.innerHTML = "";

        if (!data || data.length === 0) {
            mensagens.innerHTML = "<p style='text-align:center; color:#999; margin-top:20px;'>Nenhuma mensagem ainda. Mande um oi! 👋</p>";
            return;
        }

        for (const msg of data) {
            const horario = new Date(msg.created_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
            });

            const textoExibicao = msg.texto || msg.mensagem || "";
            const ehMinha = msg.usuario_id === meuId;
            const foiEditada = msg.editada ? '<span class="editado-label">(editada)</span>' : '';

            let nomeRemetente = "";
            if (!ehMinha && conversaData?.is_grupo) {
                const { data: perfilAutor } = await supabase
                    .from("profiles")
                    .select("nome")
                    .eq("id", msg.usuario_id)
                    .single();
                if (perfilAutor) {
                    nomeRemetente = `<strong style="display:block; font-size:0.75rem; color:#f0a500; margin-bottom:2px;">${perfilAutor.nome}</strong>`;
                }
            }

            let htmlImagem = "";
            if (msg.imagem_url) {
                htmlImagem = `<div class="msg-imagem-container">
                    <img src="${msg.imagem_url}" alt="Imagem enviada" style="max-width: 100%; max-height: 250px; border-radius: 8px; margin-bottom: 5px; display: block;" />
                </div>`;
            }

            let htmlTexto = textoExibicao ? `<span>${textoExibicao}</span>` : "";

            mensagens.innerHTML += `
                <div class="${ehMinha ? "minha" : "outra"}" 
                     ${ehMinha ? `data-id="${msg.id}" data-texto="${encodeURIComponent(textoExibicao)}" style="cursor: pointer;" title="Clique para editar"` : ""}>
                    ${nomeRemetente}
                    ${htmlImagem}
                    ${htmlTexto}
                    <small>${horario} ${foiEditada}</small>
                </div>
            `;
        }

        mensagens.scrollTop = mensagens.scrollHeight;
    } catch (err) {
        console.error("Erro em carregarMensagens:", err);
    }
}

// Clique na mensagem para edição
mensagens?.addEventListener("click", (e) => {
    const balaoMinha = e.target.closest(".minha[data-id]");
    if (balaoMinha) {
        mensagemSelecionada = {
            id: balaoMinha.dataset.id,
            texto: decodeURIComponent(balaoMinha.dataset.texto)
        };
        
        if (inputEditarTexto) inputEditarTexto.value = mensagemSelecionada.texto;
        if (modalEditarMsg) modalEditarMsg.style.display = "flex";
        setTimeout(() => inputEditarTexto?.focus(), 100);
    }
});

function fecharTodosModais() {
    if (modalEditarMsg) modalEditarMsg.style.display = "none";
    if (modalConfirmarExclusao) modalConfirmarExclusao.style.display = "none";
    if (modalAvisoChat) modalAvisoChat.style.display = "none";
    mensagemSelecionada = null;
}

[btnCloseEditar, btnCloseConfirmar, btnCancelarEdicao, btnCancelarExclusao].forEach(btn => {
    btn?.addEventListener("click", fecharTodosModais);
});

btnIrParaExcluir?.addEventListener("click", () => {
    if (modalEditarMsg) modalEditarMsg.style.display = "none";
    if (modalConfirmarExclusao) modalConfirmarExclusao.style.display = "flex";
});

btnSalvarEdicao?.addEventListener("click", async () => {
    if (!mensagemSelecionada || !inputEditarTexto) return;

    const novoTexto = inputEditarTexto.value.trim();
    if (!novoTexto) return;

    try {
        const { error } = await supabase
            .from("mensagens")
            .update({
                texto: novoTexto,
                editada: true
            })
            .eq("id", mensagemSelecionada.id);

        if (error) throw error;

        fecharTodosModais();
        await carregarMensagens();
    } catch (err) {
        console.error("Erro ao editar mensagem:", err);
        exibirAvisoChat("Erro ao Editar", "Não foi possível editar a mensagem.");
    }
});

btnConfirmarExclusao?.addEventListener("click", async () => {
    if (!mensagemSelecionada) return;

    try {
        const { error } = await supabase
            .from("mensagens")
            .delete()
            .eq("id", mensagemSelecionada.id);

        if (error) throw error;

        fecharTodosModais();
        await carregarMensagens();
    } catch (err) {
        console.error("Erro ao excluir mensagem:", err);
        exibirAvisoChat("Erro ao Excluir", "Não foi possível excluir a mensagem.");
    }
});

async function marcarComoLidas() {
    if (!conversaId || !meuId) return;

    try {
        await supabase
            .from("mensagens")
            .update({ lida: true })
            .eq("conversa_id", conversaId)
            .neq("usuario_id", meuId)
            .eq("lida", false);
    } catch (err) {
        console.error("Aviso: Não foi possível atualizar status 'lida':", err);
    }
}

function escutarMensagensAoVivo() {
    if (!conversaId) return;

    if (realtimeChannel) {
        supabase.removeChannel(realtimeChannel);
    }

    realtimeChannel = supabase
        .channel(`chat_${conversaId}`)
        .on(
            "postgres_changes",
            {
                event: "*",
                schema: "public",
                table: "mensagens",
                filter: `conversa_id=eq.${conversaId}`
            },
            async (payload) => {
                await carregarMensagens();
                await marcarComoLidas();
            }
        )
        .subscribe((status) => {
            if (status === "SUBSCRIBED") {
                console.log("Conectado ao chat em tempo real!");
            }
        });
}

async function iniciar() {
    await carregarUsuario();
    await marcarComoLidas();
    await carregarMensagens();
    escutarMensagensAoVivo();
}

iniciar();

document.querySelector(".btn-voltar")?.addEventListener("click", () => {
    // Redireciona diretamente para a lista principal de conversas/chats
    window.location.href = "chat.html"; // Altere para "index.html" se a sua lista de chats estiver no index
});

btnAnexo?.addEventListener("click", () => {
    imagemInput?.click();
});

// Função auxiliar para converter o arquivo selecionado para base64
function converterParaBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = (error) => reject(error);
    });
}

// Evento disparado quando o usuário escolhe uma imagem
imagemInput?.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
        btnAnexo.disabled = true;

        // Converter imagem para Base64
        const base64Image = await converterParaBase64(file);

        // Inserir diretamente no banco de dados
        const { error: insertError } = await supabase
            .from("mensagens")
            .insert({
                conversa_id: conversaId,
                usuario_id: meuId,
                texto: "",
                imagem_url: base64Image,
                lida: false
            });

        if (insertError) throw insertError;

        imagemInput.value = "";
        await carregarMensagens();
    } catch (err) {
        console.error("Erro ao enviar imagem:", err);
        exibirAvisoChat("Erro no envio", "Erro ao enviar a imagem. Verifique se a coluna 'imagem_url' existe na tabela 'mensagens'.");
    } finally {
        btnAnexo.disabled = false;
    }
});

enviarBtn?.addEventListener("click", enviarMensagem);

input?.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
        enviarMensagem();
    }
});

async function enviarMensagem() {
    const texto = input.value.trim();
    if (!texto || !conversaId || !meuId) return;

    input.value = "";

    const { error } = await supabase
        .from("mensagens")
        .insert({
            conversa_id: conversaId,
            usuario_id: meuId,
            texto: texto,
            lida: false
        });

    if (error) {
        exibirAvisoChat("Erro ao Enviar", "Erro ao enviar mensagem: " + error.message);
        return;
    }

    await carregarMensagens();
}