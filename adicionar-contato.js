import { supabase } from "./supabase-config.js";

const campo = document.getElementById("inputUsername");
const botao = document.getElementById("btnBuscar");
const btnIrParaGrupo = document.getElementById("btnIrParaGrupo");
const voltar = document.getElementById("btnVoltar");
const resultado = document.getElementById("resultado");

// Referências ao Modal de Aviso
const modalAviso = document.getElementById("modalAviso");
const tituloAviso = document.getElementById("tituloAviso");
const mensagemAviso = document.getElementById("mensagemAviso");
const btnCloseAviso = document.getElementById("btnCloseAviso");
const btnOkAviso = document.getElementById("btnOkAviso");

function exibirAviso(titulo, mensagem) {
    if (tituloAviso) tituloAviso.textContent = titulo;
    if (mensagemAviso) mensagemAviso.textContent = mensagem;
    if (modalAviso) modalAviso.style.display = "flex";
}

function fecharAviso() {
    if (modalAviso) modalAviso.style.display = "none";
}

[btnCloseAviso, btnOkAviso].forEach(btn => btn?.addEventListener("click", fecharAviso));

if (voltar) {
    voltar.addEventListener("click", () => {
        window.location.href = "chat.html";
    });
}

if (btnIrParaGrupo) {
    btnIrParaGrupo.addEventListener("click", () => {
        window.location.href = "criar-grupo.html";
    });
}

async function executarBusca() {
    if (!campo) return;
    const username = campo.value.trim().toLowerCase().replace("@", "");

    if (!username) {
        resultado.innerHTML = `
            <div style="text-align:center; padding:20px; color:var(--cinza-texto);">
                <i class="ph ph-user-focus" style="font-size:32px;"></i>
                <p style="margin-top:8px;">Digite um username para buscar</p>
            </div>
        `;
        return;
    }

    const { data: usuario, error } = await supabase
        .from("profiles")
        .select("id, nome, username, foto")
        .ilike("username", username)
        .maybeSingle();

    if (error || !usuario) {
        resultado.innerHTML = `
            <div style="text-align:center; padding:20px; color:var(--cinza-texto);">
                <i class="ph ph-user-x" style="font-size:32px;"></i>
                <p style="margin-top:8px;">Usuário não encontrado</p>
            </div>
        `;
        return;
    }

    resultado.innerHTML = `
<div class="usuario-card" id="cardUsuarioEncontrado" style="
    display: flex; 
    align-items: center; 
    gap: 15px; 
    padding: 15px; 
    background: var(--card-bg, #2a2a2a); /* Usa a cor de card do tema escuro ou um tom escuro neutro */
    border-radius: 18px; 
    margin-top: 20px;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.2);
    border: 1px solid var(--border-color, rgba(255, 255, 255, 0.08));
    cursor: pointer;
">
    <img src="${usuario.foto || 'https://urysciyjkceriadtjomn.supabase.co/storage/v1/object/public/foto%20perfil/Starter%20pfp.jpg'}" 
         alt="Foto" 
         style="width: 56px; height: 56px; border-radius: 50%; object-fit: cover; flex-shrink: 0;">
    
    <div style="flex: 1; min-width: 0;">
        <h3 style="margin: 0; font-size: 15px; color: var(--texto-principal, #FFFFFF); font-weight: 700;">
            ${usuario.nome || 'Usuário'}
        </h3>
        <p style="margin: 2px 0 0 0; font-size: 13px; color: var(--cinza-texto, #A0A0A0);">
            @${usuario.username}
        </p>
    </div>

    <button id="criarChat" class="btn-open-chat" style="
        padding: 10px 16px; 
        width: auto; 
        background: var(--rosa, #E91E63); 
        color: #fff; 
        border: none; 
        border-radius: 50px; 
        cursor: pointer; 
        display: flex; 
        align-items: center; 
        justify-content: center;
    ">
        <i class="ph ph-plus" style="font-size: 20px;"></i>
    </button>
</div>
`;

    // CONFIGURAÇÃO DO CLIQUE NO CARD DO USUÁRIO
    const cardUsuario = document.getElementById("cardUsuarioEncontrado");
    if (cardUsuario) {
        cardUsuario.addEventListener("click", (e) => {
            // Se o clique foi exatamente no botão "Conversar", cancela a navegação pro perfil
            if (e.target.closest("#criarChat")) {
                return;
            }
            // Redireciona para o perfil do tutor
            window.location.href = `usuario.html?id=${usuario.id}`;
        });
    }

    // BOTÃO CONVERSAR
    document.getElementById("criarChat")?.addEventListener("click", async () => {
        const { data: userData } = await supabase.auth.getUser();

        if (!userData || !userData.user) {
            exibirAviso("Atenção", "Você precisa estar logado para iniciar uma conversa.");
            return;
        }

        const meuId = userData.user.id;
        const outroId = usuario.id;
        
        if (meuId === outroId) {
            exibirAviso("Aviso", "Você não pode iniciar um chat com você mesmo.");
            return;
        }

        const { data: minhasConversas } = await supabase
            .from("participantes_conversa")
            .select("conversa_id")
            .eq("usuario_id", meuId);

        let conversaIdExistente = null;

        if (minhasConversas && minhasConversas.length > 0) {
            for (const item of minhasConversas) {
                const { data: participantes } = await supabase
                    .from("participantes_conversa")
                    .select("usuario_id")
                    .eq("conversa_id", item.conversa_id);

                const temOutro = participantes?.some(p => p.usuario_id === outroId);
                if (temOutro) {
                    conversaIdExistente = item.conversa_id;
                    break;
                }
            }
        }

        if (conversaIdExistente) {
            window.location.href = `conversa.html?id=${conversaIdExistente}`;
            return;
        }

        const { data: conversa, error: erroConversa } = await supabase
            .from("conversas")
            .insert({})
            .select("id")
            .single();

        if (erroConversa) {
            exibirAviso("Erro", "Erro ao criar conversa: " + erroConversa.message);
            return;
        }

        const { error: erroParticipantes } = await supabase
            .from("participantes_conversa")
            .insert([
                { conversa_id: conversa.id, usuario_id: meuId },
                { conversa_id: conversa.id, usuario_id: outroId }
            ]);

        if (erroParticipantes) {
            exibirAviso("Erro", "Erro ao vincular participantes: " + erroParticipantes.message);
            return;
        }

        window.location.href = `conversa.html?id=${conversa.id}`;
    });
}

if (botao) {
    botao.addEventListener("click", executarBusca);
}

document.addEventListener("DOMContentLoaded", () => {
    const params = new URLSearchParams(window.location.search);
    const usernameURL = params.get("username");

    if (usernameURL && campo) {
        campo.value = usernameURL;
        executarBusca();
    }
});