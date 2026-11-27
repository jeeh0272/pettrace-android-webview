import { supabase } from "./supabase-config.js";

// --- SENSACIONAL: SISTEMA DE MODAL BONITO PARA ALERT E CONFIRM ---
function mostrarAlerta({ titulo = "Aviso", mensagem, tipo = "sucesso" }) {
    return new Promise((resolve) => {
        const modal = document.getElementById("customDialogModal");
        const titleEl = document.getElementById("dialogTitle");
        const msgEl = document.getElementById("dialogMessage");
        const iconEl = document.getElementById("dialogIcon");
        const btnCancel = document.getElementById("btnDialogCancel");
        const btnConfirm = document.getElementById("btnDialogConfirm");

        titleEl.textContent = titulo;
        msgEl.textContent = mensagem;
        btnCancel.style.display = "none";
        btnConfirm.textContent = "OK";

        // Ícone e Cor baseados no tipo
        iconEl.className = "dialog-icon";
        if (tipo === "erro" || tipo === "danger") {
            iconEl.classList.add("danger");
            iconEl.innerHTML = `<i class="ph ph-x-circle"></i>`;
        } else if (tipo === "alerta" || tipo === "warning") {
            iconEl.classList.add("warning");
            iconEl.innerHTML = `<i class="ph ph-warning-octagon"></i>`;
        } else {
            iconEl.innerHTML = `<i class="ph ph-check-circle"></i>`;
        }

        modal.style.display = "flex";

        const handleConfirm = () => {
            modal.style.display = "none";
            btnConfirm.removeEventListener("click", handleConfirm);
            resolve(true);
        };

        btnConfirm.onclick = handleConfirm;
    });
}

function mostrarConfirmacao({ titulo = "Confirmação", mensagem, textoBotao = "Confirmar", tipo = "alerta" }) {
    return new Promise((resolve) => {
        const modal = document.getElementById("customDialogModal");
        const titleEl = document.getElementById("dialogTitle");
        const msgEl = document.getElementById("dialogMessage");
        const iconEl = document.getElementById("dialogIcon");
        const btnCancel = document.getElementById("btnDialogCancel");
        const btnConfirm = document.getElementById("btnDialogConfirm");

        titleEl.textContent = titulo;
        msgEl.textContent = mensagem;
        btnCancel.style.display = "block";
        btnCancel.textContent = "Cancelar";
        btnConfirm.textContent = textoBotao;

        // Estilização do ícone
        iconEl.className = "dialog-icon";
        if (tipo === "danger" || tipo === "erro") {
            iconEl.classList.add("danger");
            iconEl.innerHTML = `<i class="ph ph-trash"></i>`;
        } else {
            iconEl.classList.add("warning");
            iconEl.innerHTML = `<i class="ph ph-question"></i>`;
        }

        modal.style.display = "flex";

        const handleConfirm = () => {
            modal.style.display = "none";
            cleanup();
            resolve(true);
        };

        const handleCancel = () => {
            modal.style.display = "none";
            cleanup();
            resolve(false);
        };

        const cleanup = () => {
            btnConfirm.removeEventListener("click", handleConfirm);
            btnCancel.removeEventListener("click", handleCancel);
        };

        btnConfirm.onclick = handleConfirm;
        btnCancel.onclick = handleCancel;
    });
}


document.addEventListener("DOMContentLoaded", async () => {
    let userId = null;

    const modal = document.getElementById("editModal");
    const inputUsername = document.getElementById("editUsername");
    const inputLocation = document.getElementById("editLocation");
    const inputBio = document.getElementById("editBio"); // Pega o elemento da bio

    try {
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        if (authError || !user) {
            window.location.href = "index.html";
            return;
        }

        userId = user.id;

    } catch (e) {
        window.location.href = "index.html";
        return;
    }

    document.getElementById("btnEditarPerfil")?.addEventListener("click", () => {
        const nomeElemento = document.getElementById("nomePerfil");
        if (inputUsername) inputUsername.value = nomeElemento ? nomeElemento.innerText : "";

        const bioElemento = document.getElementById("biografiaPerfil");
        if (inputBio) inputBio.value = bioElemento ? bioElemento.innerText.replace("Sua biografia aparecerá aqui...", "").trim() : "";

        const localElemento = document.getElementById("enderecoPerfil");
        if (inputLocation) inputLocation.value = localElemento ? localElemento.innerText.replace(/📍/g, '').trim() : "";

        if (modal) modal.style.display = "flex";
    });

    await carregarPerfil(userId);
    await carregarMeusPets(userId);

    // --- CONFIGURAÇÕES & MODAIS ---
    const settingsBtn = document.querySelector(".settings-btn");
    const settingsModal = document.getElementById("settingsModal");
    const btnCloseSettings = document.getElementById("btnCloseSettings");
    const toggleChat = document.getElementById("toggleChat");

    if (settingsBtn && settingsModal) {
        settingsBtn.addEventListener("click", () => {
            carregarConfiguracoes(userId);
            settingsModal.style.display = "flex";
        });
    }

    if (btnCloseSettings && settingsModal) {
        btnCloseSettings.addEventListener("click", () => {
            settingsModal.style.display = "none";
        });
    }

    if (toggleChat) {
        toggleChat.addEventListener("change", async (e) => {
            const novoValor = e.target.checked;
            if (novoValor && "Notification" in window) {
                await Notification.requestPermission();
            }

            await supabase
                .from("profiles")
                .update({ notificacao_chat: novoValor })
                .eq("id", userId);
        });
    }

    // --- TEMA ESCURO ---
    const toggleTheme = document.getElementById("toggleTheme");
    if (toggleTheme) {
        const temaAtual = localStorage.getItem("pettrace_theme");
        toggleTheme.checked = (temaAtual === "dark");

        toggleTheme.addEventListener("change", (e) => {
            if (e.target.checked) {
                document.documentElement.setAttribute("data-theme", "dark");
                localStorage.setItem("pettrace_theme", "dark");
            } else {
                document.documentElement.removeAttribute("data-theme");
                localStorage.setItem("pettrace_theme", "light");
            }
        });
    }

    // --- SUPORTE ---
    document.getElementById("btnHelp")?.addEventListener("click", () => {
        document.getElementById("helpModal").style.display = "flex";
    });
    document.getElementById("btnCloseHelp")?.addEventListener("click", () => {
        document.getElementById("helpModal").style.display = "none";
    });
    document.getElementById("btnPrivacy")?.addEventListener("click", () => {
        document.getElementById("privacyModal").style.display = "flex";
    });
    document.getElementById("btnClosePrivacy")?.addEventListener("click", () => {
        document.getElementById("privacyModal").style.display = "none";
    });

    // --- EDITAR PERFIL ---
    document.getElementById("btnEditarPerfil")?.addEventListener("click", () => {
        const nomeElemento = document.getElementById("nomePerfil");
        if (inputUsername) inputUsername.value = nomeElemento ? nomeElemento.innerText : "";

        const localElemento = document.getElementById("enderecoPerfil");
        if (inputLocation) inputLocation.value = localElemento ? localElemento.innerText.replace(/📍/g, '').trim() : "";

        if (modal) modal.style.display = "flex";
    });

    document.getElementById("btnCancelarModal")?.addEventListener("click", () => {
        if (modal) modal.style.display = "none";
    });

    document.getElementById("btnSalvarModal")?.addEventListener("click", async () => {
        const btnSalvar = document.getElementById("btnSalvarModal");
        const novoNome = inputUsername.value.trim();
        const novaBio = inputBio ? inputBio.value.trim() : "";
        const novaLocalizacao = inputLocation.value.trim();

        btnSalvar.innerText = "Salvando...";
        btnSalvar.disabled = true;

        const { error } = await supabase
            .from("profiles")
            .update({ 
                nome: novoNome, 
                biografia: novaBio, 
                endereco: novaLocalizacao 
            })
            .eq("id", userId);

        if (error) {
            await mostrarAlerta({
                titulo: "Ops!",
                mensagem: "Erro ao salvar perfil: " + error.message,
                tipo: "erro"
            });
            btnSalvar.innerText = "Salvar Alterações";
            btnSalvar.disabled = false;
            return;
        }

        if (modal) modal.style.display = "none";
        await mostrarAlerta({
            titulo: "Perfil Atualizado!",
            mensagem: "Suas informações foram salvas com sucesso.",
            tipo: "sucesso"
        });
        window.location.reload();
    });

    // --- FOTO DE PERFIL ---
    const avatarImg = document.querySelector(".user-avatar");
    if (avatarImg) {
        avatarImg.style.cursor = "pointer";
        avatarImg.addEventListener("click", () => {
            const fileInput = document.createElement("input");
            fileInput.type = "file";
            fileInput.accept = "image/*";

            fileInput.onchange = async (e) => {
                const file = e.target.files[0];
                if (file) await uploadAvatar(userId, file);
            };

            fileInput.click();
        });
    }

    // --- LOGOUT ---
    document.querySelector('.logout')?.addEventListener('click', async () => {
        const confirmou = await mostrarConfirmacao({
            titulo: "Encerrar Sessão",
            mensagem: "Deseja realmente sair da sua conta?",
            textoBotao: "Sair",
            tipo: "danger"
        });

        if (confirmou) {
            await supabase.auth.signOut();
            window.location.href = "petrace.html";
        }
    });

    // --- MODAIS DE GESTÃO ---
    const modalAnuncios = document.getElementById("modalAnuncios");
    const modalAlertas = document.getElementById("modalAlertas");
    const modalSalvos = document.getElementById("modalSalvos");

    document.getElementById("btnMeusAnuncios")?.addEventListener("click", () => {
        if (modalAnuncios) {
            modalAnuncios.style.display = "flex";
            carregarMeusAnuncios(userId);
        }
    });
    document.getElementById("btnCloseAnuncios")?.addEventListener("click", () => {
        if (modalAnuncios) modalAnuncios.style.display = "none";
    });

    document.getElementById("btnAlertasPerdidos")?.addEventListener("click", async () => {
        if (modalAlertas) {
            modalAlertas.style.display = "flex";
            carregarOpcoesPetsAlerta(userId);
            carregarAlertasPerdidos(userId);
        }
    });
    document.getElementById("btnCloseAlertas")?.addEventListener("click", () => {
        if (modalAlertas) modalAlertas.style.display = "none";
    });

    // --- MODAL PETS SALVOS E ABAS ---
    let abaSalvosAtiva = 'home';

    document.getElementById("btnPetsSalvos")?.addEventListener("click", () => {
        if (modalSalvos) {
            modalSalvos.style.display = "flex";
            carregarPetsFavoritos(userId, abaSalvosAtiva);
        }
    });

    const btnTabHome = document.getElementById("tabSalvosHome");
    const btnTabAdocao = document.getElementById("tabSalvosAdocao");

    btnTabHome?.addEventListener("click", () => {
        abaSalvosAtiva = 'home';
        
        btnTabHome.style.background = "var(--marrom, #6D4C41)";
        btnTabHome.style.color = "#FFF";
        btnTabAdocao.style.background = "transparent";
        btnTabAdocao.style.color = "#666";

        carregarPetsFavoritos(userId, 'home');
    });

    btnTabAdocao?.addEventListener("click", () => {
        abaSalvosAtiva = 'adocao';

        btnTabAdocao.style.background = "var(--marrom, #6D4C41)";
        btnTabAdocao.style.color = "#FFF";
        btnTabHome.style.background = "transparent";
        btnTabHome.style.color = "#666";

        carregarPetsFavoritos(userId, 'adocao');
    });

    // Evento de Alternar Alerta
    document.getElementById("btnAlternarAlerta")?.addEventListener("click", async () => {
        const select = document.getElementById("selectPetAlerta");
        const petId = select?.value;

        if (!petId) {
            await mostrarAlerta({
                titulo: "Atenção",
                mensagem: "Por favor, selecione um pet primeiro!",
                tipo: "alerta"
            });
            return;
        }

        const optionSelecionada = select.options[select.selectedIndex];
        const situacaoAtual = optionSelecionada.getAttribute("data-situacao") || "";
        const isPerdido = situacaoAtual.toLowerCase().includes("perdido");

        const novaSituacao = isPerdido ? "Encontrado" : "Perdido";
        const mensagemConfirmacao = isPerdido 
            ? "Deseja desativar o alerta e marcar o animal como encontrado?" 
            : "Deseja ativar o alerta de Pet Perdido para este animal?";

        const confirmou = await mostrarConfirmacao({
            titulo: isPerdido ? "Desativar Alerta" : "Ativar Alerta de Emergência",
            mensagem: mensagemConfirmacao,
            textoBotao: isPerdido ? "Desativar" : "Ativar Alerta",
            tipo: isPerdido ? "alerta" : "danger"
        });

        if (!confirmou) return;

        try {
            const { error } = await supabase
                .from("pets")
                .update({ situacao: novaSituacao })
                .eq("id", petId);

            if (error) throw error;

            await mostrarAlerta({
                titulo: isPerdido ? "Alerta Concluído" : "Alerta Disparado!",
                mensagem: isPerdido ? "Status atualizado para Encontrado." : "O alerta de busca foi ativado com sucesso.",
                tipo: "sucesso"
            });

            carregarMeusPets(userId);
            carregarAlertasPerdidos(userId);
            carregarOpcoesPetsAlerta(userId);

        } catch (err) {
            console.error("Erro ao atualizar alerta:", err.message);
            await mostrarAlerta({
                titulo: "Erro",
                mensagem: "Erro ao atualizar: " + err.message,
                tipo: "erro"
            });
        }
    });
    
    // FECHAR MODAL DE PETS SALVOS
    const btnCloseSalvos = document.getElementById("btnCloseSalvos");
    if (btnCloseSalvos && modalSalvos) {
        btnCloseSalvos.addEventListener("click", () => {
            modalSalvos.style.display = "none";
        });
    }

    // Fechar ao clicar fora
    window.addEventListener("click", (event) => {
        if (event.target === document.getElementById("settingsModal")) document.getElementById("settingsModal").style.display = "none";
        if (event.target === document.getElementById("helpModal")) document.getElementById("helpModal").style.display = "none";
        if (event.target === document.getElementById("privacyModal")) document.getElementById("privacyModal").style.display = "none";
        if (event.target === modal) modal.style.display = "none";
        if (event.target === modalAnuncios) modalAnuncios.style.display = "none";
        if (event.target === modalAlertas) modalAlertas.style.display = "none";
        if (event.target === modalSalvos) modalSalvos.style.display = "none";
    });
});

// --- FUNÇÕES AUXILIARES ---

// 1. Atualizar a função carregarPerfil para puxar a bio:
async function carregarPerfil(userId) {
    const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

    if (!data) return;

    const FOTO_PADRAO = "https://urysciyjkceriadtjomn.supabase.co/storage/v1/object/public/foto%20perfil/Starter%20pfp.jpg";

    const nomePerfil = document.getElementById("nomePerfil");
    const biografiaPerfil = document.getElementById("biografiaPerfil");
    const enderecoPerfil = document.getElementById("enderecoPerfil");
    const fotoPerfil = document.getElementById("fotoPerfil");

    if (nomePerfil) nomePerfil.textContent = data.nome || "Usuário";
    if (biografiaPerfil) biografiaPerfil.textContent = data.biografia || "Sem biografia cadastrada.";
    if (enderecoPerfil) enderecoPerfil.innerHTML = `<i class="ph ph-map-pin"></i> ${data.endereco || "Adicionar endereço"}`;
    
    if (fotoPerfil) {
        fotoPerfil.src = data.foto || FOTO_PADRAO;
    }
}

// 2. No evento de abrir o modal de edição (btnEditarPerfil):
document.getElementById("btnEditarPerfil")?.addEventListener("click", async () => {
    const inputUsername = document.getElementById("editUsername");
    const inputLocation = document.getElementById("editLocation");
    const inputBio = document.getElementById("editBio");

    // Puxa do banco ou do DOM
    const { data } = await supabase.from("profiles").select("*").eq("id", userId).single();

    if (data) {
        if (inputUsername) inputUsername.value = data.nome || "";
        if (inputLocation) inputLocation.value = data.endereco || "";
        if (inputBio) inputBio.value = data.bio || "";
    }

    if (modal) modal.style.display = "flex";
});

// 3. No evento de salvar o modal (btnSalvarModal):
document.getElementById("btnSalvarModal")?.addEventListener("click", async () => {
    const btnSalvar = document.getElementById("btnSalvarModal");
    const inputUsername = document.getElementById("editUsername");
    const inputLocation = document.getElementById("editLocation");
    const inputBio = document.getElementById("editBio");

    const novoNome = inputUsername.value.trim();
    const novaLocalizacao = inputLocation.value.trim();
    const novaBio = inputBio.value.trim();

    btnSalvar.innerText = "Salvando...";
    btnSalvar.disabled = true;

    const { error } = await supabase
        .from("profiles")
        .update({ 
            nome: novoNome, 
            endereco: novaLocalizacao,
            bio: novaBio
        })
        .eq("id", userId);

    if (error) {
        await mostrarAlerta({
            titulo: "Ops!",
            mensagem: "Erro ao salvar perfil: " + error.message,
            tipo: "erro"
        });
        btnSalvar.innerText = "Salvar Alterações";
        btnSalvar.disabled = false;
        return;
    }

    if (modal) modal.style.display = "none";
    await mostrarAlerta({
        titulo: "Perfil Atualizado!",
        mensagem: "Suas informações foram salvas com sucesso.",
        tipo: "sucesso"
    });
    window.location.reload();
});

async function carregarConfiguracoes(userId) {
    const toggleChat = document.getElementById("toggleChat");
    const { data } = await supabase
        .from("profiles")
        .select("notificacao_chat")
        .eq("id", userId)
        .single();

    if (data && toggleChat) {
        toggleChat.checked = data.notificacao_chat ?? true;
    }
}

async function uploadAvatar(userId, file) {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
        const base64String = reader.result;
        const { error } = await supabase
            .from("profiles")
            .update({ foto: base64String })
            .eq("id", userId);

        if (!error) {
            document.getElementById("fotoPerfil").src = base64String;
            await mostrarAlerta({
                titulo: "Foto Atualizada!",
                mensagem: "Sua foto de perfil foi alterada com sucesso.",
                tipo: "sucesso"
            });
        }
    };
}

async function carregarMeusPets(userId) {
    const container = document.getElementById("meus-pets-container");
    if (!container) return;

    const { data: pets } = await supabase
        .from("pets")
        .select("*")
        .eq("user_id", userId);

    if (!pets || pets.length === 0) {
        container.innerHTML = `<span style="color: #888; font-size: 0.85rem; padding: 10px;">Não há animais cadastrados.</span>`;
        return;
    }

    container.innerHTML = "";
    pets.forEach(pet => {
        const petCard = document.createElement("div");
        petCard.className = "pet-card-item";
        
        const situacaoNorm = (pet.situacao || '').toLowerCase();
        const isPerdido = situacaoNorm.includes("perdido");

        let dotColor = "#4CAF50"; 
        if (isPerdido) dotColor = "#E53935"; 

        const badgeAlerta = isPerdido 
    ? `<div style="margin: 6px 0;">
         <span style="background-color: #E53935; color: #FFFFFF !important; font-weight: 800; padding: 4px 10px; border-radius: 6px; font-size: 0.7rem; display: inline-block; letter-spacing: 0.5px; box-shadow: 0 2px 4px rgba(229,57,53,0.3);">
            ALERTA
         </span>
       </div>`
    : '';

        petCard.innerHTML = `
            <img src="${pet.foto || 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=150'}" alt="${pet.nome}" style="width: 80px; height: 80px; object-fit: cover; border-radius: 12px;">
            <div style="flex: 1; padding-left: 10px; display: flex; flex-direction: column; justify-content: center; overflow: hidden;">
                <h4 style="margin: 0 0 2px 0; font-size: 0.9rem; font-weight: 700; color: #212121; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${pet.nome}</h4>
                <p style="margin: 0; display: flex; align-items: center; gap: 4px; font-size: 0.78rem; color: #555;">
                    <span style="height: 7px; width: 7px; background-color: ${dotColor}; border-radius: 50%; display: inline-block; flex-shrink: 0;"></span>
                    ${pet.situacao || 'Disponível'}
                </p>
                ${badgeAlerta}
                <span style="display: block; margin-top: 4px; font-size: 0.72rem; color: #888; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">📍 ${pet.localizacao || ''}</span>
            </div>
        `;
        
        petCard.addEventListener("click", () => {
            window.location.href = `animal.html?id=${pet.id}`;
        });
        container.appendChild(petCard);
    });
}

async function carregarMeusAnuncios(userId) {
    const containerAnuncios = document.getElementById("containerMeusAnuncios");
    if (!containerAnuncios) return;

    containerAnuncios.innerHTML = `<p style="text-align:center; font-size:0.8rem; color:#888;">Carregando seus anúncios...</p>`;

    try {
        const { data: pets, error } = await supabase
            .from("pets")
            .select("*")
            .eq("user_id", userId);

        if (error) throw error;

        if (!pets || pets.length === 0) {
            containerAnuncios.innerHTML = `
                <div style="text-align: center; padding: 20px 0; color: #888;">
                    <i class="ph ph-paw-print" style="font-size: 2rem; color: #ccc;"></i>
                    <p style="font-size: 0.8rem; margin-top: 5px;">Você ainda não cadastrou nenhum pet.</p>
                </div>`;
            return;
        }

        containerAnuncios.innerHTML = "";
        pets.forEach(pet => {
            const cardHTML = `
                <div class="manage-card-item" id="pet-card-${pet.id}">
                    <div class="manage-card-info">
                        <strong>${pet.nome} (${pet.especie || 'Pet'})</strong>
                        <small>Status: <span class="badge-active">${pet.situacao || 'Para Adoção'}</span></small>
                    </div>
                    <div class="manage-card-actions">
                        <button class="btn-sub-action" onclick="editarAnuncio('${pet.id}')">
                            <i class="ph ph-pencil-simple"></i> Editar
                        </button>
                        <button class="btn-sub-action danger" onclick="concluirAnuncio('${pet.id}')">
                            <i class="ph ph-check-circle"></i> Concluído
                        </button>
                    </div>
                </div>
            `;
            containerAnuncios.insertAdjacentHTML("beforeend", cardHTML);
        });

    } catch (error) {
        console.error("Erro ao carregar anúncios:", error);
        containerAnuncios.innerHTML = `<p style="text-align:center; font-size:0.8rem; color:#D32F2F;">Erro ao carregar dados do banco.</p>`;
    }
}

// Complete o final da função carregarOpcoesPetsAlerta no perfil.js:
async function carregarOpcoesPetsAlerta(userId) {
    const select = document.getElementById("selectPetAlerta");
    if (!select) return;

    const { data: pets } = await supabase
        .from("pets")
        .select("id, nome, situacao")
        .eq("user_id", userId);

    select.innerHTML = `<option value="">Selecione um pet...</option>`;

    if (pets) {
        pets.forEach(pet => {
            const isPerdido = pet.situacao && pet.situacao.toLowerCase().includes("perdido");
            const tag = isPerdido ? " (EM ALERTA)" : "";
            select.innerHTML += `<option value="${pet.id}" data-situacao="${pet.situacao}">${pet.nome}${tag}</option>`;
        });
    }
}

async function carregarAlertasPerdidos(userId) {
    const container = document.getElementById("containerAlertasPerdidos");
    if (!container) return;

    container.innerHTML = `<p style="font-size: 0.78rem; color: #888; text-align: center; margin-top: 15px;">Carregando alertas...</p>`;

    try {
        const { data: alertas, error } = await supabase
            .from("pets")
            .select("*")
            .eq("user_id", userId)
            .ilike("situacao", "%perdido%");

        if (error) throw error;

        if (!alertas || alertas.length === 0) {
            container.innerHTML = `
                <p style="font-size: 0.78rem; color: #888; text-align: center; margin-top: 15px;">
                    Nenhum alerta de emergência ativo no momento. 🥰
                </p>`;
            return;
        }

        container.innerHTML = "";
        alertas.forEach(pet => {
            const alertaHTML = `
                <div class="manage-card-item" id="alerta-card-${pet.id}" style="border-left: 4px solid #ff4d4d; margin-top: 10px;">
                    <div class="manage-card-info">
                        <strong style="color: #d32f2f;"><i class="ph ph-warning-octagon"></i> ${pet.nome}</strong>
                        <small>Visto em: ${pet.localizacao || 'Local não informado'}</small>
                    </div>
                    <div class="manage-card-actions">
                        <button class="btn-sub-action danger" onclick="resolverAlertaPerdido('${pet.id}')">
                            <i class="ph ph-check-circle"></i> Encontrado!
                        </button>
                    </div>
                </div>
            `;
            container.insertAdjacentHTML("beforeend", alertaHTML);
        });

    } catch (err) {
        console.error("Erro ao carregar alertas:", err);
        container.innerHTML = `<p style="font-size: 0.78rem; color: #ff4d4d; text-align: center; margin-top: 15px;">Erro ao carregar alertas do banco.</p>`;
    }
}

async function carregarPetsFavoritos(userId, tipoAba = 'home') {
    const container = document.getElementById("containerPetsSalvos");
    if (!container) return;

    container.innerHTML = `<p style="text-align:center; font-size:0.8rem; color:#888;">Carregando seus favoritos...</p>`;

    try {
        const { data: favoritos, error } = await supabase
            .from("favoritos")
            .select(`
                id,
                pet_id,
                pets (
                    id,
                    nome,
                    especie,
                    situacao,
                    localizacao,
                    foto
                )
            `)
            .eq("user_id", userId);

        if (error) throw error;

        const listaFiltrada = (favoritos || []).filter(fav => {
            const pet = fav.pets;
            if (!pet) return false;
            
            const situacaoNorm = (pet.situacao || '').toLowerCase();
            if (tipoAba === 'adocao') {
                return situacaoNorm.includes('adoção') || situacaoNorm.includes('adocao');
            } else {
                return !situacaoNorm.includes('adoção') && !situacaoNorm.includes('adocao');
            }
        });

        if (listaFiltrada.length === 0) {
            const mensagemVazia = tipoAba === 'adocao' 
                ? 'Nenhum pet para adoção favoritado.' 
                : 'Nenhum alerta da home favoritado.';

            container.innerHTML = `
                <div style="text-align: center; padding: 25px 0; color: #888;">
                    <i class="ph ph-heart-break" style="font-size: 2rem; color: #ccc;"></i>
                    <p style="font-size: 0.8rem; margin-top: 6px;">${mensagemVazia}</p>
                </div>
            `;
            return;
        }

        container.innerHTML = "";
        listaFiltrada.forEach(fav => {
            const pet = fav.pets;

            const itemHTML = `
                <div class="manage-card-item" id="fav-item-${pet.id}">
                    <div style="display: flex; align-items: center; gap: 10px; flex: 1; cursor: pointer;" onclick="window.location.href='animal.html?id=${pet.id}'">
                        <img src="${pet.foto || 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=150'}" 
                             alt="${pet.nome}" 
                             style="width: 48px; height: 48px; border-radius: 8px; object-fit: cover;">
                        <div class="manage-card-info">
                            <strong>${pet.nome}</strong>
                            <small>${pet.situacao || 'Status N/A'} • ${pet.localizacao || 'Local N/A'}</small>
                        </div>
                    </div>
                    <button class="btn-icon-only" title="Remover dos favoritos" onclick="removerFavoritoPerfil('${pet.id}', '${userId}', '${tipoAba}')">
                        <i class="ph ph-trash" style="color: #FF4D4D;"></i>
                    </button>
                </div>
            `;
            container.insertAdjacentHTML("beforeend", itemHTML);
        });

    } catch (err) {
        console.error("Erro ao carregar favoritos:", err);
        container.innerHTML = `<p style="text-align:center; font-size:0.8rem; color:#D32F2F;">Erro ao carregar lista de salvos.</p>`;
    }
}

window.removerFavoritoPerfil = async function(petId, userId, tipoAba) {
    const itemElemento = document.getElementById(`fav-item-${petId}`);
    if (itemElemento) itemElemento.style.opacity = "0.3";

    try {
        const { error } = await supabase
            .from("favoritos")
            .delete()
            .eq("user_id", userId)
            .eq("pet_id", petId);

        if (error) throw error;

        if (itemElemento) itemElemento.remove();

        const container = document.getElementById("containerPetsSalvos");
        if (container && container.children.length === 0) {
            carregarPetsFavoritos(userId, tipoAba);
        }

    } catch (err) {
        console.error("Erro ao remover favorito:", err);
        if (itemElemento) itemElemento.style.opacity = "1";
        await mostrarAlerta({
            titulo: "Erro",
            mensagem: "Não foi possível remover dos favoritos.",
            tipo: "erro"
        });
    }
};

// Global actions
window.editarAnuncio = function(petId) {
    window.location.href = `index.html?acao=editar&id=${petId}`;
};

window.concluirAnuncio = async function(petId) {
    const confirmou = await mostrarConfirmacao({
        titulo: "Concluir Anúncio",
        mensagem: "Deseja marcar este pet como adotado/concluído? Ele será removido dos anúncios.",
        textoBotao: "Concluir",
        tipo: "alerta"
    });

    if (!confirmou) return;

    try {
        const { error } = await supabase.from("pets").delete().eq("id", petId);
        if (error) throw error;

        const cardEl = document.getElementById(`pet-card-${petId}`);
        if (cardEl) cardEl.remove();

        await mostrarAlerta({
            titulo: "Parabéns! 🎉",
            mensagem: "Anúncio concluído com sucesso!",
            tipo: "sucesso"
        });

    } catch (error) {
        await mostrarAlerta({
            titulo: "Erro",
            mensagem: "Erro ao excluir: " + error.message,
            tipo: "erro"
        });
    }
};

window.resolverAlertaPerdido = async function(petId) {
    const confirmou = await mostrarConfirmacao({
        titulo: "Pet Encontrado",
        mensagem: "Deseja marcar este pet como encontrado e encerrar o alerta?",
        textoBotao: "Marcar como Encontrado",
        tipo: "alerta"
    });

    if (!confirmou) return;

    try {
        const { data: { user } } = await supabase.auth.getUser();

        // 1. Busca os dados do pet para usar o nome na mensagem
        const { data: pet } = await supabase
            .from("pets")
            .select("nome")
            .eq("id", petId)
            .single();

        // 2. Atualiza a situação na tabela 'pets'
        const { error } = await supabase
            .from("pets")
            .update({ situacao: "Encontrado" }) 
            .eq("id", petId);

        if (error) throw error;

        // 3. INSERE A NOTIFICAÇÃO NA TABELA 'notificacoes'
        if (user) {
            await supabase.from("notificacoes").insert({
                user_id: user.id,
                titulo: "Pet Encontrado! 🎉",
                mensagem: `O alerta do pet ${pet?.nome || ''} foi encerrado e ele foi marcado como encontrado.`,
                tipo: "encontrado",
                lida: false
            });
        }

        const cardEl = document.getElementById(`alerta-card-${petId}`);
        if (cardEl) cardEl.remove();

        await mostrarAlerta({
            titulo: "Excelente Notícia!",
            mensagem: "Alerta finalizado com sucesso!",
            tipo: "sucesso"
        });

        if (user) {
            await carregarMeusPets(user.id);
            await carregarAlertasPerdidos(user.id);
            await carregarOpcoesPetsAlerta(user.id);
        }

    } catch (err) {
        await mostrarAlerta({
            titulo: "Erro",
            mensagem: "Erro ao atualizar status: " + err.message,
            tipo: "erro"
        });
    }
};