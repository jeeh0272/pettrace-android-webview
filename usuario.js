import { supabase } from "./supabase-config.js";

document.addEventListener("DOMContentLoaded", async () => {
    // Pega o id do perfil recebido via URL: usuario.html?id=UUID_DO_USUARIO
    const params = new URLSearchParams(window.location.search);
    const perfilId = params.get("id");

    // Verifica se veio um ID válido (evita id="undefined" ou "null")
    if (!perfilId || perfilId === "undefined" || perfilId === "null") {
        alert("Perfil inválido ou tutor não especificado.");
        window.location.href = "index.html";
        return;
    }

    await carregarPerfilPublico(perfilId);
    await carregarPetsPublicos(perfilId);
    configurarZoomFoto();
});

async function carregarPerfilPublico(perfilId) {
    try {
        const { data, error } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", perfilId)
            .single();

        if (error || !data) {
            console.error("Erro ao buscar perfil:", error);
            alert("Usuário não encontrado.");
            window.location.href = "index.html";
            return;
        }

        const FOTO_PADRAO = "https://urysciyjkceriadtjomn.supabase.co/storage/v1/object/public/foto%20perfil/Starter%20pfp.jpg";

        document.getElementById("nomePublico").textContent = data.nome || "Tutor";
        
        // CORRIGIDO: Busca da coluna 'localizacao' da tabela profiles (com fallback para endereco caso exista)
        const localizacaoExibir = data.localizacao || data.endereco || "Localização não informada";
        document.getElementById("enderecoPublico").innerHTML = `<i class="ph ph-map-pin"></i> ${localizacaoExibir}`;
        
        document.getElementById("bioPublica").textContent = data.biografia || "Este tutor ainda não possui biografia.";
        
        const fotoUrl = data.foto || FOTO_PADRAO;
        document.getElementById("fotoPublica").src = fotoUrl;

    } catch (err) {
        console.error("Erro inesperado ao carregar perfil:", err);
    }
}

async function carregarPetsPublicos(perfilId) {
    const container = document.getElementById("petsPublicosContainer");
    if (!container) return;

    container.innerHTML = `<span style="color: #888; font-size: 0.85rem; padding: 10px;">Carregando pets...</span>`;

    try {
        // Busca pets garantindo checagem limpa em user_id e usuario_id
        const { data: petsUserId, error: err1 } = await supabase
            .from("pets")
            .select("*")
            .eq("user_id", perfilId);

        const { data: petsUsuarioId, error: err2 } = await supabase
            .from("pets")
            .select("*")
            .eq("usuario_id", perfilId);

        // Junta os dois resultados e remove duplicatas caso existam
        const todosPets = [...(petsUserId || []), ...(petsUsuarioId || [])];
        const petsUnicos = Array.from(new Set(todosPets.map(p => p.id)))
            .map(id => todosPets.find(p => p.id === id));

        if (petsUnicos.length === 0) {
            container.innerHTML = `<span style="color: #888; font-size: 0.85rem; padding: 10px;">Nenhum pet cadastrado.</span>`;
            return;
        }

        container.innerHTML = "";
        petsUnicos.forEach(pet => {
            const petCard = document.createElement("div");
            petCard.className = "pet-card-perfil";
            petCard.style.cursor = "pointer";

            petCard.innerHTML = `
                <img src="${pet.foto || 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=150'}" alt="${pet.nome}">
                <h4>${pet.nome}</h4>
                <span>${pet.situacao || 'Encontrado'}</span>
            `;

            petCard.addEventListener("click", () => {
                // Salva o pet no localStorage antes de ir para animal.html
                localStorage.setItem("petSelecionado", JSON.stringify(pet));
                window.location.href = `animal.html?id=${pet.id}`;
            });

            container.appendChild(petCard);
        });

    } catch (err) {
        console.error("Erro ao carregar pets do tutor:", err);
        container.innerHTML = `<span style="color: #888; font-size: 0.85rem; padding: 10px;">Erro ao carregar pets.</span>`;
    }
}

// FUNCIONALIDADE DE ZOOM NA FOTO DO TUTOR
function configurarZoomFoto() {
    const fotoPerfil = document.getElementById("fotoPublica");
    const modalZoom = document.getElementById("modalZoomFoto");
    const imgZoom = document.getElementById("imgZoomExpandida");
    const btnFechar = document.getElementById("btnFecharZoom");

    if (fotoPerfil && modalZoom && imgZoom) {
        fotoPerfil.addEventListener("click", () => {
            imgZoom.src = fotoPerfil.src;
            modalZoom.classList.add("show");
        });

        const fecharModal = () => modalZoom.classList.remove("show");

        btnFechar?.addEventListener("click", fecharModal);
        modalZoom.addEventListener("click", (e) => {
            if (e.target === modalZoom) fecharModal();
        });
    }
}