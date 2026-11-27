import { supabase } from './supabase-config.js';
import './notificacao.js'; // Inicializa os ouvintes de notificação centralizados

let todosOsPets = [];
let latitudeSelecionada = null;
let longitudeSelecionada = null;
let petEmAcao = null;
let petsFavoritadosHomeIds = [];

// --- GERENCIAMENTO DE TELAS INTERNAS ---
function switchPage(pageName) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const btnFlutuante = document.getElementById('btn-abrir-cadastro');
    
    if (pageName === 'home') {
        document.getElementById('page-home').classList.add('active');
        if (btnFlutuante) btnFlutuante.style.display = 'flex';
    } else if (pageName === 'cadastro') {
        document.getElementById('page-cadastro').classList.add('active');
        if (btnFlutuante) btnFlutuante.style.display = 'none';
    } else if (pageName === 'editar') {
        document.getElementById('page-editar').classList.add('active');
        if (btnFlutuante) btnFlutuante.style.display = 'none';
    }
}

// --- FUNÇÃO DE EXCLUIR PET ---
export async function excluirPet(petId, nomePet) {
    if (!petId) return;

    try {
        const { error } = await supabase
            .from('pets')
            .delete()
            .eq('id', petId);

        if (error) {
            console.error("Erro Supabase:", error);
            throw error;
        }

        // Fecha o modal de opções se estiver aberto
        document.getElementById('modal-opcoes-pet')?.classList.remove('show');
        
        // Recarrega o feed e volta para a home
        switchPage('home');
        await carregarFeed();
        mostrarToast(`Pet "${nomePet || ''}" excluído com sucesso!`, 'sucesso');

    } catch (err) {
        console.error("Erro ao excluir pet:", err);
        mostrarToast("Erro ao excluir pet: " + (err.message || err), 'erro');
    }
}

// --- ABRIR MODAL COM AS OPÇÕES ---
export async function abrirEdicaoPet(pet) {
    petEmAcao = pet;
    
    const modal = document.getElementById('modal-opcoes-pet');
    const titulo = document.getElementById('modal-pet-titulo');
    const subtituloModal = document.getElementById('modal-pet-subtitulo');
    const btnOpcaoEditar = document.getElementById('btn-opcao-editar');
    const btnOpcaoExcluir = document.getElementById('btn-opcao-excluir');

    const { data: { user } } = await supabase.auth.getUser();
    const donoId = pet.user_id || pet.usuario_id;
    const ehDono = user && donoId && user.id === donoId;

    if (ehDono) {
        if (btnOpcaoEditar) btnOpcaoEditar.style.display = 'flex';
        if (btnOpcaoExcluir) btnOpcaoExcluir.style.display = 'flex';
        if (subtituloModal) subtituloModal.innerText = "O que deseja fazer com este anúncio?";
    } else {
        if (btnOpcaoEditar) btnOpcaoEditar.style.display = 'none';
        if (btnOpcaoExcluir) btnOpcaoExcluir.style.display = 'none';
        if (subtituloModal) subtituloModal.innerText = "Opções do anúncio";
    }

    if (titulo) titulo.innerText = pet.nome ? `Gerenciar ${pet.nome}` : "Gerenciar Pet";
    if (modal) modal.classList.add('show');
}

// --- IR PARA TELA DE EDIÇÃO ---
function irParaTelaEdicao(pet) {
    document.getElementById('editPetId').value = pet.id;
    document.getElementById('editPetDonoId').value = pet.user_id || pet.usuario_id || '';
    document.getElementById('editPetNome').value = pet.nome || '';
    document.getElementById('editPetEspecie').value = pet.especie || 'cao';
    document.getElementById('editPetSituacao').value = pet.situacao || 'perdido';
    document.getElementById('editPetIdade').value = pet.idade || 'Adulto';
    document.getElementById('editPetLocalizacao').value = pet.localizacao || '';
    document.getElementById('editPetSexo').value = pet.sexo || '';
    document.getElementById('editPetPorte').value = pet.porte || '';
    document.getElementById('editPetCastrado').value = pet.castrado || '';
    document.getElementById('editPetDescricao').value = pet.descricao || '';

    // Pré-visualização da foto atual
    const preview = document.getElementById('edit-photo-preview');
    if (preview) {
        if (pet.foto) {
            preview.src = pet.foto;
            preview.style.display = 'block';
        } else {
            preview.style.display = 'none';
        }
    }

    switchPage('editar');
}

async function salvarEdicaoPet(event) {
    event.preventDefault();

    const btnSubmit = event.target.querySelector('.btn-submit');
    if (btnSubmit) {
        btnSubmit.innerText = "SALVANDO...";
        btnSubmit.disabled = true;
    }

    const petIdRaw = document.getElementById('editPetId').value;
    const petId = !isNaN(petIdRaw) && petIdRaw.trim() !== '' ? Number(petIdRaw) : petIdRaw;

    const donoId = document.getElementById('editPetDonoId').value;
    const nome = document.getElementById('editPetNome').value;
    const especie = document.getElementById('editPetEspecie').value;
    const situacao = document.getElementById('editPetSituacao').value;
    const idade = document.getElementById('editPetIdade').value;
    const localizacao = document.getElementById('editPetLocalizacao').value;
    const sexo = document.getElementById('editPetSexo').value || null;
    const porte = document.getElementById('editPetPorte').value || null;
    const castrado = document.getElementById('editPetCastrado').value || null;
    const descricao = document.getElementById('editPetDescricao').value;
    const novoArquivoFoto = document.getElementById('editPetFotoArquivo')?.files[0];

    try {
        const { data: { user } } = await supabase.auth.getUser();
        const editorId = user ? user.id : null;

        // Objeto base com as alterações textuais
        let dadosAtualizados = {
            nome,
            especie,
            situacao,
            idade,
            localizacao,
            sexo,
            porte,
            castrado,
            descricao
        };

        // Se o usuário selecionou uma nova foto, faz o upload no Supabase Storage
        if (novoArquivoFoto) {
            const nomeArquivo = `${Date.now()}_${novoArquivoFoto.name}`;

            const { error: uploadError } = await supabase
                .storage
                .from('fotos-pets')
                .upload(nomeArquivo, novoArquivoFoto);

            if (uploadError) throw uploadError;

            // Obtém a URL pública do novo arquivo
            const { data: urlData } = supabase
                .storage
                .from('fotos-pets')
                .getPublicUrl(nomeArquivo);

            dadosAtualizados.foto = urlData.publicUrl;
        }

        // Atualiza a tabela 'pets' no Supabase
        const { error: updateError } = await supabase
            .from('pets')
            .update(dadosAtualizados)
            .eq('id', petId);

        if (updateError) throw updateError;

        if (editorId && donoId && editorId !== donoId) {
            const { data: perfilEditor } = await supabase
                .from('profiles')
                .select('nome')
                .eq('id', editorId)
                .maybeSingle();

            const nomeEditor = perfilEditor?.nome || "Outro usuário";

            await supabase
                .from('notificacoes')
                .insert([{
                    user_id: donoId,
                    titulo: "Pet Atualizado",
                    mensagem: `${nomeEditor} atualizou as informações do pet "${nome}".`,
                    tipo: "edicao_pet",
                    lida: false
                }]);
        }

        mostrarToast("Informações do pet atualizadas com sucesso!", "sucesso");
        await carregarFeed();
        switchPage('home');

    } catch (err) {
        console.error("Erro ao editar pet:", err);
        mostrarToast("Erro ao salvar alterações: " + (err.message || err), "erro");
    } finally {
        if (btnSubmit) {
            btnSubmit.innerText = "SALVAR ALTERAÇÕES";
            btnSubmit.disabled = false;
        }
    }
}

async function buscarCoordenadasPorTexto(endereco) {
    try {
        const buscaTermo = `${endereco}, Brasil`;
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(buscaTermo)}&limit=1`;
        
        const response = await fetch(url, {
            headers: { 'User-Agent': 'PetTraceApp/1.0' }
        });
        const dados = await response.json();

        if (dados && dados.length > 0) {
            latitudeSelecionada = parseFloat(dados[0].lat);
            longitudeSelecionada = parseFloat(dados[0].lon);
            return true;
        }
        return false;
    } catch (error) {
        console.error("Erro ao converter endereço:", error);
        return false;
    }
}

async function carregarFeed() {
    const feedContainer = document.getElementById('feed-pets');
    if (!feedContainer) return;

    feedContainer.innerHTML = '<p style="text-align: center; padding: 20px; color: #757575;">Carregando pets...</p>';

    try {
        const { data: pets, error } = await supabase
            .from('pets')
            .select('*, profiles:user_id(nome, foto)')
            .order('created_at', { ascending: false });

        if (error) throw error;

        todosOsPets = pets || [];
        renderizarCards(todosOsPets);

    } catch (error) {
        console.error('Erro ao carregar o feed do Supabase:', error);
        feedContainer.innerHTML = '<p style="text-align: center; padding: 20px; color: #EC407A;">Não foi possível carregar os dados. Verifique a conexão.</p>';
    }
}

async function renderizarCards(listaDePets) {
    const feedContainer = document.getElementById('feed-pets');
    if (!feedContainer) return;

    feedContainer.innerHTML = '';

    if (!listaDePets || listaDePets.length === 0) {
        feedContainer.innerHTML = '<p style="text-align: center; padding: 20px; color: #757575;">Nenhum pet encontrado nesta categoria.</p>';
        return;
    }

    let user = null;
    try {
        const { data } = await supabase.auth.getUser();
        user = data?.user || null;
    } catch (err) {
        console.log("Usuário não logado");
    }

    petsFavoritadosHomeIds = [];
    if (user) {
        const { data: favs } = await supabase
            .from('favoritos')
            .select('pet_id')
            .eq('user_id', user.id);
        if (favs) {
            petsFavoritadosHomeIds = favs.map(f => f.pet_id);
        }
    }

    listaDePets.forEach(pet => {
        const card = document.createElement('div');
        card.className = 'pet-card';
        
        const situacaoNorm = (pet.situacao || '').toLowerCase();
        const isPerdido = situacaoNorm.includes('perdido');
        const jaFavoritado = petsFavoritadosHomeIds.includes(pet.id);
    
        let badgeClass = 'badge-adocao';
        if (isPerdido) badgeClass = 'badge-perdido';
        if (situacaoNorm.includes('encontrado')) badgeClass = 'badge-encontrado';
    
        const alertaBadgeHTML = isPerdido 
            ? `<span class="badge badge-alerta-emergencia">🚨 ALERTA</span>` 
            : '';
    
        const fotoPet = (pet.foto && pet.foto.trim() !== '') 
            ? pet.foto 
            : 'https://urysciyjkceriadtjomn.supabase.co/storage/v1/object/public/foto-animal/download%20(1).jpg';
    
        const fotoUsuarioCriador = (pet.profiles?.foto && pet.profiles.foto.trim() !== '') 
            ? pet.profiles.foto 
            : 'https://urysciyjkceriadtjomn.supabase.co/storage/v1/object/public/foto%20perfil/Starter%20pfp.jpg';
    
        const nomeUsuarioCriador = pet.profiles?.nome || 'Usuário';
        
        // Pega o id do criador (tenta pet.user_id, depois pet.usuario_id ou no profile)
        const idDono = pet.user_id || pet.usuario_id || pet.profiles?.id;

        card.innerHTML = `
            <div class="card-image" style="background-image: url('${fotoPet}'); position: relative;">
                <div class="badges-wrapper">
                    <span class="badge ${badgeClass}">${pet.situacao}</span>
                    ${alertaBadgeHTML}
                </div>
                <button class="fav-btn ${jaFavoritado ? 'favoritado' : ''}">
                    <i class="ph ph-heart ${jaFavoritado ? 'ph-fill' : ''}"></i>
                </button>
            </div>
            <div class="card-body">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <h3 style="margin: 0;">${pet.nome}</h3>
                    <span class="time-tag" style="position: static;">${pet.idade || ''}</span>
                </div>
                <p><i class="ph ph-map-pin"></i> ${pet.localizacao || ''}</p>
                
                <!-- ÁREA DO TUTOR -->
                <div class="dono-container" data-userid="${idDono || ''}" style="display: flex; align-items: center; gap: 8px; margin-top: 12px; padding-top: 8px; border-top: 1px solid var(--border-color, #eee); cursor: pointer; position: relative; z-index: 2;">
                    <img src="${fotoUsuarioCriador}" alt="${nomeUsuarioCriador}" style="width: 28px; height: 28px; border-radius: 50%; object-fit: cover; pointer-events: none;">
                    <span style="font-size: 0.78rem; color: var(--cinza-texto, #666); pointer-events: none;">Publicado por <strong style="color: var(--rosa-accent, #EC407A); pointer-events: none;">${nomeUsuarioCriador}</strong></span>
                </div>
            </div>
        `;

        // 1. EVENTO DO BOTÃO FAVORITAR
        const btnFav = card.querySelector('.fav-btn');
        btnFav.addEventListener('click', async (event) => {
            event.stopPropagation();
            if (!user) {
                mostrarToast('Você precisa estar logado para favoritar um pet!', 'erro');
                return;
            }

            const icone = btnFav.querySelector('i');
            const estaFavoritado = btnFav.classList.contains('favoritado');

            if (estaFavoritado) {
                icone.classList.remove('ph-fill');
                btnFav.classList.remove('favoritado');
                petsFavoritadosHomeIds = petsFavoritadosHomeIds.filter(id => id !== pet.id);
            } else {
                icone.classList.add('ph-fill');
                btnFav.classList.add('favoritado');
                petsFavoritadosHomeIds.push(pet.id);
            }

            try {
                if (estaFavoritado) {
                    await supabase
                        .from('favoritos')
                        .delete()
                        .eq('user_id', user.id)
                        .eq('pet_id', pet.id);
                } else {
                    await supabase
                        .from('favoritos')
                        .insert([{ user_id: user.id, pet_id: pet.id }]);
                }
            } catch (err) {
                console.error('Erro ao salvar no banco:', err);
                btnFav.classList.toggle('favoritado', estaFavoritado);
                icone.classList.toggle('ph-fill', estaFavoritado);
                mostrarToast('Não foi possível salvar o favorito.', 'erro');
            }
        });

        // 2. EVENTO DE CLIQUE NO PERFIL DO TUTOR (FOTO OU NOME)
        const btnDono = card.querySelector('.dono-container');
        btnDono.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation(); // Impede de abrir os detalhes do pet!
            
            const idDoDono = btnDono.getAttribute('data-userid');
            console.log("ID do tutor clicado:", idDoDono); // Para debugar no console

            if (idDoDono && idDoDono !== 'null' && idDoDono !== 'undefined' && idDoDono !== '') {
                window.location.href = `usuario.html?id=${idDoDono}`;
            } else {
                mostrarToast('Perfil do tutor indisponível.', 'erro');
            }
        });

        // 3. EVENTO DE CLIQUE NO CARD DO PET
        card.addEventListener('click', () => {
            localStorage.setItem('petSelecionado', JSON.stringify(pet));
            window.location.href = 'animal.html';
        });

        feedContainer.appendChild(card);
    });
}

function configurarFiltros() {
    const abas = document.querySelectorAll('#filtros-feed .tab-item');
    abas.forEach(aba => {
        aba.addEventListener('click', async () => {
            abas.forEach(a => a.classList.remove('active'));
            aba.classList.add('active');

            const categoria = aba.getAttribute('data-filter');
            
            if (categoria === 'todos') {
                renderizarCards(todosOsPets);
            } else if (categoria === 'favoritos') {
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) {
                    const feedContainer = document.getElementById('feed-pets');
                    if (feedContainer) feedContainer.innerHTML = '<p style="text-align: center; padding: 20px; color: #757575;">Faça login para ver seus favoritos.</p>';
                    return;
                }
                const petsFavoritos = todosOsPets.filter(p => petsFavoritadosHomeIds.includes(p.id));
                renderizarCards(petsFavoritos);
            } else {
                const petsFiltrados = todosOsPets.filter(p => (p.situacao || '').toLowerCase() === categoria.toLowerCase());
                renderizarCards(petsFiltrados);
            }
        });
    });
}

async function cadastrarPet(event) {
    event.preventDefault();

    const btnSubmit = event.target.querySelector('.btn-submit');
    if (btnSubmit) {
        btnSubmit.innerText = "PUBLICANDO...";
        btnSubmit.disabled = true;
    }

    const nome = document.getElementById('petNome').value;
    const especie = document.getElementById('petEspecie').value;
    const situacao = document.getElementById('petSituacao').value;
    const idade = document.getElementById('petIdade').value;
    const localizacao = document.getElementById('petLocalizacao').value;
    const descricao = document.getElementById('petDescricao').value;
    const arquivoFoto = document.getElementById('petFotoArquivo').files[0];

    if (!arquivoFoto) {
        mostrarToast("Por favor, selecione uma foto do pet!", "erro");
        if (btnSubmit) { btnSubmit.innerText = "PUBLICAR PET"; btnSubmit.disabled = false; }
        return;
    }

    if (localizacao.trim() !== "") {
        const encontrou = await buscarCoordenadasPorTexto(localizacao);
        if (!encontrou) {
            mostrarToast("Não conseguimos localizar as coordenadas desse endereço. Tente digitar de forma mais simples (Ex: Rua Augusta, São Paulo).", "erro");
            if (btnSubmit) { btnSubmit.innerText = "PUBLICAR PET"; btnSubmit.disabled = false; }
            return;
        }
    }

    try {
        const { data: { user } } = await supabase.auth.getUser();
        const nomeArquivo = `${Date.now()}_${arquivoFoto.name}`;

        const { error: uploadError } = await supabase
            .storage
            .from('fotos-pets')
            .upload(nomeArquivo, arquivoFoto);

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase
            .storage
            .from('fotos-pets')
            .getPublicUrl(nomeArquivo);

        const { error: insertError } = await supabase
            .from('pets')
            .insert([{
                user_id: user ? user.id : null,
                nome,
                especie,
                situacao,
                idade,
                localizacao,
                descricao,
                foto: urlData.publicUrl,
                latitude: latitudeSelecionada,
                longitude: longitudeSelecionada
            }]);

        if (insertError) throw insertError;

        mostrarToast("Sucesso! O pet foi cadastrado com sucesso.", "sucesso");
        document.getElementById('petForm').reset();
        document.getElementById('photo-preview').style.display = 'none'; 
        
        latitudeSelecionada = null;
        longitudeSelecionada = null;

        switchPage('home');
        carregarFeed(); 

    } catch (e) {
        console.error("Erro no processo:", e);
        mostrarToast("Erro ao salvar: " + (e.message || e), "erro");
    } finally {
        if (btnSubmit) {
            btnSubmit.innerText = "PUBLICAR PET";
            btnSubmit.disabled = false;
        }
    }
}

// --- HELPER DE CONFIRMAÇÃO CUSTOMIZADO ---
export function confirmarAcao(titulo, mensagem) {
    return new Promise((resolve) => {
        const modal = document.getElementById('modal-confirmacao');
        const elTitulo = document.getElementById('confirm-titulo');
        const elMensagem = document.getElementById('confirm-mensagem');
        const btnCancelar = document.getElementById('btn-confirm-cancelar');
        const btnDeletar = document.getElementById('btn-confirm-deletar');

        if (elTitulo) elTitulo.innerText = titulo;
        if (elMensagem) elMensagem.innerText = mensagem;

        modal?.classList.add('show');

        const fechar = (resposta) => {
            modal?.classList.remove('show');
            btnCancelar?.removeEventListener('click', onCancelar);
            btnDeletar?.removeEventListener('click', onDeletar);
            resolve(resposta);
        };

        const onCancelar = () => fechar(false);
        const onDeletar = () => fechar(true);

        btnCancelar?.addEventListener('click', onCancelar);
        btnDeletar?.addEventListener('click', onDeletar);
    });
}

// --- INICIALIZAÇÃO ---
document.addEventListener('DOMContentLoaded', () => {
    carregarFeed();
    configurarFiltros();

    const formEdit = document.getElementById('petEditForm');
    if (formEdit) formEdit.addEventListener('submit', salvarEdicaoPet);

    const petForm = document.getElementById('petForm');
    if (petForm) petForm.addEventListener('submit', cadastrarPet);

    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('acao') === 'editar') {
        const petParaEditar = JSON.parse(localStorage.getItem('petParaEditar'));
        if (petParaEditar) {
            abrirEdicaoPet(petParaEditar);
            localStorage.removeItem('petParaEditar');
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    }

    // Modal Opções
    const modalOpcoes = document.getElementById('modal-opcoes-pet');
    const fecharModalOpcoes = () => modalOpcoes?.classList.remove('show');

    document.getElementById('btn-fechar-modal-pet')?.addEventListener('click', fecharModalOpcoes);
    document.getElementById('btn-opcao-voltar')?.addEventListener('click', () => {
        fecharModalOpcoes();
        if (localStorage.getItem('petSelecionado')) window.location.href = 'animal.html';
    });

    document.getElementById('btn-opcao-editar')?.addEventListener('click', () => {
        fecharModalOpcoes();
        if (petEmAcao) irParaTelaEdicao(petEmAcao);
    });

    document.getElementById('editPetFotoArquivo')?.addEventListener('change', function() {
        const preview = document.getElementById('edit-photo-preview');
        const arquivo = this.files[0];
        if (arquivo) {
            const reader = new FileReader();
            reader.onload = (e) => {
                preview.src = e.target.result;
                preview.style.display = 'block'; 
            };
            reader.readAsDataURL(arquivo);
        }
    });

    // EXCLUIR PET USANDO O MODAL CUSTOMIZADO
    document.getElementById('btn-opcao-excluir')?.addEventListener('click', async () => {
        if (!petEmAcao || !petEmAcao.id) return;
        
        fecharModalOpcoes();

        const confirmou = await confirmarAcao(
            `Excluir ${petEmAcao.nome || 'Pet'}?`,
            `Tem certeza de que deseja excluir "${petEmAcao.nome || 'este pet'}"? Esta ação não poderá ser desfeita.`
        );

        if (confirmou) {
            await excluirPet(petEmAcao.id, petEmAcao.nome);
        }
    });

    document.getElementById('petFotoArquivo')?.addEventListener('change', function() {
        const preview = document.getElementById('photo-preview');
        const arquivo = this.files[0];
        if (arquivo) {
            const reader = new FileReader();
            reader.onload = (e) => {
                preview.src = e.target.result;
                preview.style.display = 'block'; 
            };
            reader.readAsDataURL(arquivo);
        }
    });

    document.getElementById('btn-ir-home')?.addEventListener('click', (e) => {
        e.preventDefault();
        switchPage('home');
    });

    document.getElementById('btn-abrir-cadastro')?.addEventListener('click', () => switchPage('cadastro'));
    document.querySelectorAll('.btn-voltar-home').forEach(btn => {
        btn.addEventListener('click', () => switchPage('home'));
    });
});

// --- NOTIFICAÇÃO ESTILO TOAST ---
export function mostrarToast(mensagem, tipo = 'sucesso') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 9999;
            display: flex;
            flex-direction: column;
            gap: 10px;
            pointer-events: none;
        `;
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.style.cssText = `
        background: #1e1e1e;
        color: #ffffff;
        padding: 12px 20px;
        border-radius: 12px;
        font-size: 0.9rem;
        font-weight: 600;
        box-shadow: 0 10px 25px rgba(0,0,0,0.2);
        display: flex;
        align-items: center;
        gap: 10px;
        transform: translateY(-20px);
        opacity: 0;
        transition: all 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
        border-left: 4px solid ${tipo === 'sucesso' ? '#4caf50' : '#f44336'};
    `;

    const icone = tipo === 'sucesso' ? '<i class="ph ph-check-circle" style="color: #4caf50; font-size: 1.3rem;"></i>' : '<i class="ph ph-warning-circle" style="color: #f44336; font-size: 1.3rem;"></i>';
    toast.innerHTML = `${icone} <span>${mensagem}</span>`;

    container.appendChild(toast);

    requestAnimationFrame(() => {
        toast.style.transform = 'translateY(0)';
        toast.style.opacity = '1';
    });

    setTimeout(() => {
        toast.style.transform = 'translateY(-20px)';
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}