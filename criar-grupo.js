import { supabase } from "./supabase-config.js";

let membrosAdicionados = [];

const inputBusca = document.getElementById("inputBuscaMembro");
const btnBuscar = document.getElementById("btnBuscarMembro");
const containerResultado = document.getElementById("resultadoBusca");
const containerSelecionados = document.getElementById("listaSelecionados");
const btnFinalizar = document.getElementById("btnFinalizarGrupo");

// 1. Buscar usuário
btnBuscar?.addEventListener("click", async () => {
    const username = inputBusca.value.trim().replace("@", "");
    if (!username) return;

    const { data: perfil, error } = await supabase
        .from("profiles")
        .select("id, nome, username, foto")
        .eq("username", username)
        .single();

    if (error || !perfil) {
        containerResultado.innerHTML = `<p style="color: #e53935; font-size: 0.85rem;">Usuário não encontrado.</p>`;
        return;
    }

    // Exibe o card com o botão de +
    containerResultado.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; background: #252525; padding: 12px 16px; border-radius: 16px; border: 1px solid rgba(255, 255, 255, 0.1);">
            <div style="display: flex; align-items: center; gap: 12px;">
                <img src="${perfil.foto || 'https://urysciyjkceriadtjomn.supabase.co/storage/v1/object/public/foto%20perfil/Starter%20pfp.jpg'}" style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover;">
                <div>
                    <strong style="display: block; font-size: 0.95rem; color: #FFFFFF !important;">${perfil.nome}</strong>
                    <small style="color: #A0A0A0 !important;">@${perfil.username}</small>
                </div>
            </div>
            <button id="btnAddMembro" style="background: var(--rosa-accent, #ff4081); color: #fff; border: none; width: 36px; height: 36px; border-radius: 50%; font-size: 1.2rem; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">+</button>
        </div>
    `;

    document.getElementById("btnAddMembro")?.addEventListener("click", () => {
        if (!membrosAdicionados.some(m => m.id === perfil.id)) {
            membrosAdicionados.push(perfil);
            atualizarListaSelecionados();
        }
        containerResultado.innerHTML = "";
        inputBusca.value = "";
    });
});

// 2. Renderizar lista de selecionados
function atualizarListaSelecionados() {
    containerSelecionados.innerHTML = "";
    membrosAdicionados.forEach(membro => {
        containerSelecionados.innerHTML += `
            <div style="display: flex; align-items: center; justify-content: space-between; background: #2a2a2a; padding: 10px 14px; border-radius: 12px; border: 1px solid rgba(255, 255, 255, 0.08);">
                <span style="font-size: 0.88rem; font-weight: 500; color: #FFFFFF !important;">${membro.nome} <span style="color: #A0A0A0 !important; font-size: 0.8rem;">(@${membro.username})</span></span>
                <button onclick="removerMembro('${membro.id}')" style="background: none; border: none; color: #ff5252; cursor: pointer; padding: 4px; display: flex; align-items: center;">
                    <i class="ph ph-trash" style="font-size: 1.1rem;"></i>
                </button>
            </div>
        `;
    });
}

window.removerMembro = (id) => {
    membrosAdicionados = membrosAdicionados.filter(m => m.id !== id);
    atualizarListaSelecionados();
};

// 3. Salvar grupo no Supabase
btnFinalizar?.addEventListener("click", async () => {
    const nome = document.getElementById("nomeGrupo").value.trim();
    if (!nome) return alert("Digite o nome do grupo!");
    if (membrosAdicionados.length === 0) return alert("Adicione pelo menos um participante!");

    const { data: userData } = await supabase.auth.getUser();
    const meuId = userData.user.id;

    // Criar a conversa
    const { data: conversa, error: errConversa } = await supabase
        .from("conversas")
        .insert({ is_grupo: true, nome_grupo: nome })
        .select()
        .single();

    if (errConversa) return alert("Erro ao criar grupo.");

    // Monta a lista de participantes (você + adicionados)
    const participantes = [
        { conversa_id: conversa.id, usuario_id: meuId },
        ...membrosAdicionados.map(m => ({ conversa_id: conversa.id, usuario_id: m.id }))
    ];

    await supabase.from("participantes_conversa").insert(participantes);
    window.location.href = `conversa.html?id=${conversa.id}`;
});