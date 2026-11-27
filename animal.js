import { supabase } from "./supabase-config.js";

// Captura o ID do pet diretamente da URL
const urlParams = new URLSearchParams(window.location.search);
const petIdUrl = urlParams.get("id");

// Mudamos de const para let para permitir atualização do objeto pet
let pet = JSON.parse(
    localStorage.getItem("petSelecionado")
);

async function carregarAnimal() {
    // 1. Se existir um ID na URL, busca as informações diretamente do Supabase
    if (petIdUrl) {
        const { data: petBanco, error } = await supabase
            .from("pets")
            .select("*")
            .eq("id", petIdUrl)
            .single();

        if (petBanco && !error) {
            pet = petBanco; // Atualiza com os dados vindos do banco
            localStorage.setItem("petSelecionado", JSON.stringify(pet)); // Atualiza o localStorage
        }
    }

    // 2. Se nem na URL nem no localStorage existir pet, aborta
    if (!pet) {
        document.getElementById("nome-pet").innerText = "Pet não encontrado";
        return;
    }

    // Dados do animal
    document.querySelector(".animal-hero").style.backgroundImage = `url('${pet.foto}')`;
    document.getElementById("nome-pet").innerText = pet.nome;
    document.getElementById("status-pet").innerText = pet.situacao;
    document.getElementById("local-pet").innerHTML = `<i class="ph ph-map-pin"></i> ${pet.localizacao}`;
    document.getElementById("desc-pet").innerText = pet.descricao;

    const status = document.getElementById("status-pet");
    status.style.background =
        pet.situacao === "perdido" ? "#F06292" :
        pet.situacao === "encontrado" ? "#795548" : "#4CAF50";
    status.style.color = "white";

    // --- SEGURANÇA DO BOTÃO EDITAR ---
    const { data: userData } = await supabase.auth.getUser();
    const btnEditar = document.getElementById("btn-editar-pet");

    const usuarioLogadoId = userData?.user?.id;
    const donoId = pet.user_id || pet.usuario_id;

    // Se a pessoa for a dona legítima do pet, exibe o botão. Caso contrário, esconde.
    const ehDono = usuarioLogadoId && donoId && (usuarioLogadoId === donoId);

    if (btnEditar) {
        if (ehDono) {
            btnEditar.style.display = "inline-flex";
        } else {
            btnEditar.style.display = "none";
        }
    }

    // --- CONFIGURAÇÃO DO CARD DO TUTOR ---
    const ownerCard = document.querySelector(".owner-card");
    if (ownerCard) {
        ownerCard.style.cursor = "pointer"; // Adiciona cursor de clique

        ownerCard.addEventListener("click", (e) => {
            // Se o usuário clicar especificamente no botão de conversa, não redireciona para o perfil
            if (e.target.closest("#btn-conversar")) {
                return;
            }

            if (donoId) {
                window.location.href = `usuario.html?id=${donoId}`;
            } else {
                alert("Perfil do tutor indisponível.");
            }
        });
    }

    // Buscar tutor no Supabase
    if (donoId) {
        const { data: tutor } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", donoId)
            .single();

        console.log("Tutor retornado:", tutor);

        if (tutor) {
            // Preenche Nome
            document.getElementById("nome-tutor").innerText = 
                tutor.nome || tutor.nome_completo || tutor.full_name || "Usuário";

            // Preenche Username
            const userHandle = tutor.username || tutor.user_name || tutor.handle;
            const elemUsername = document.getElementById("username-tutor");
            if (elemUsername) {
                elemUsername.innerText = userHandle ? `@${userHandle.replace('@', '')}` : "Dono do Pet";
            }

            // Preenche Foto
            document.getElementById("foto-tutor").src = 
                tutor.foto || tutor.foto_url || tutor.avatar_url || "https://i.imgur.com/6VBx3io.png";
                
            // Salva o username no próprio tutor para usar no clique do botão de chat
            pet.tutorUsername = userHandle;
        }
    }
}

async function abrirConversa() {
    const donoId = pet?.user_id || pet?.usuario_id;
    if (!pet || !donoId) {
        alert("Tutor não encontrado para este pet.");
        return;
    }

    const { data: userData } = await supabase.auth.getUser();

    if (!userData || !userData.user) {
        alert("Você precisa estar logado para iniciar uma conversa.");
        window.location.href = "petrace.html";
        return;
    }

    // --- TRAVA DE SEGURANÇA DO CHAT ---
    if (userData.user.id === donoId) {
        alert("Este anúncio foi criado por você! Não é possível iniciar um chat com seu próprio perfil.");
        return;
    }

    const username = pet.tutorUsername || "";
    window.location.href = `adicionar-contato.html?username=${encodeURIComponent(username)}`;
}

// Evento de abrir tela de edição no index.html
document.getElementById("btn-editar-pet")?.addEventListener("click", () => {
    if (!pet) return;
    localStorage.setItem("petParaEditar", JSON.stringify(pet));
    window.location.href = "index.html?acao=editar";
});

document.getElementById("btn-conversar")?.addEventListener("click", abrirConversa);

carregarAnimal();

// Listener para a seta de voltar
document.getElementById("btn-voltar-animal")?.addEventListener("click", () => {
    if (window.history.length > 1) {
        window.history.back();
    } else {
        window.location.href = "index.html";
    }
});