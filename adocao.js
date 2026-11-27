// adocao.js
import { supabase } from './supabase-config.js';

let petsFavoritadosIds = [];
let filtrosExtras = {};

// 1. FUNÇÃO PRINCIPAL PARA CARREGAR OS ANIMAIS
async function carregarAnimaisParaAdocao(especieSelecionada = null, apenasFavoritos = false) {
    const gridContainer = document.getElementById('feed-adocao');
    if (!gridContainer) return;

    gridContainer.innerHTML = '<p style="text-align: center; grid-column: 1/-1; padding: 20px; color: #757575;">Carregando...</p>';

    try {
        let user = null;
        try {
            const { data } = await supabase.auth.getUser();
            user = data?.user || null;
        } catch (authError) {
            console.log('Usuário não autenticado:', authError);
        }

        petsFavoritadosIds = [];
        if (user) {
            const { data: favs } = await supabase
                .from('favoritos')
                .select('pet_id')
                .eq('user_id', user.id);
            
            if (favs) {
                petsFavoritadosIds = favs.map(f => f.pet_id);
            }
        }

        let pets = [];

        if (apenasFavoritos) {
            if (!user) {
                gridContainer.innerHTML = '<p style="text-align: center; grid-column: 1/-1; padding: 20px; color: #757575;">Faça login para ver seus favoritos.</p>';
                return;
            }
            if (petsFavoritadosIds.length === 0) {
                gridContainer.innerHTML = '<p style="text-align: center; grid-column: 1/-1; padding: 20px; color: #757575;">Você ainda não tem nenhum pet favoritado.</p>';
                return;
            }

            const { data, error } = await supabase
                .from('pets')
                .select('*')
                .eq('situacao', 'adocao')
                .in('id', petsFavoritadosIds)
                .order('created_at', { ascending: false });

            if (error) throw error;
            pets = data;

                } else {
            let query = supabase.from('pets').select('*').eq('situacao', 'adocao');
            
            if (especieSelecionada) {
                query = query.eq('especie', especieSelecionada);
            }

            // Aplica os filtros APENAS se o usuário selecionou algo no modal
            if (filtrosExtras.idade && filtrosExtras.idade !== "") {
                query = query.eq('idade', filtrosExtras.idade); // <--- NOVO
            }
            if (filtrosExtras.sexo && filtrosExtras.sexo !== "") {
                query = query.eq('sexo', filtrosExtras.sexo);
            }
            if (filtrosExtras.porte && filtrosExtras.porte !== "") {
                query = query.eq('porte', filtrosExtras.porte);
            }
            if (filtrosExtras.castrado && filtrosExtras.castrado !== "") {
                query = query.eq('castrado', filtrosExtras.castrado);
            }
            
            const { data, error } = await query.order('created_at', { ascending: false });
            if (error) throw error;
            pets = data;
        }

        if (pets.length === 0) {
            gridContainer.innerHTML = '<p style="text-align: center; grid-column: 1/-1; padding: 20px; color: #757575;">Nenhum pet encontrado.</p>';
            return;
        }

        gridContainer.innerHTML = '';

        pets.forEach(pet => {
            const card = document.createElement('div');
            card.className = 'adoption-card';

            const jaFavoritado = petsFavoritadosIds.includes(pet.id);

            card.innerHTML = `
                <div class="pet-photo" style="background-image: url('${pet.foto}')">
                    <button class="fav-btn ${jaFavoritado ? 'favoritado' : ''}">
                        <i class="ph ph-heart ${jaFavoritado ? 'ph-fill' : ''}"></i>
                    </button>
                </div>
                <div class="pet-details">
                    <div class="name-age">
                        <h3>${pet.nome}</h3>
                        <span class="age">${pet.idade}</span>
                    </div>
                    <p class="location"><i class="ph ph-map-pin"></i> ${pet.localizacao}</p>
                    <div class="tags">
                        <span class="tag">Para Adoção</span>
                        <span class="tag">${pet.porte ? 'Porte ' + pet.porte : 'Dócil'}</span>
                        ${pet.castrado === 'sim' ? '<span class="tag">Castrado</span>' : ''}
                    </div>
                    <button class="btn-adopt">Quero Conhecer</button>
                </div>
            `;

            const btnFav = card.querySelector('.fav-btn');
            btnFav.addEventListener('click', async (event) => {
                event.stopPropagation();
                
                if (!user) {
                    alert('Você precisa estar logado para favoritar um pet!');
                    return;
                }

                const icone = btnFav.querySelector('i');
                const estaFavoritado = btnFav.classList.contains('favoritado');

                try {
                    if (estaFavoritado) {
                        const { error } = await supabase
                            .from('favoritos')
                            .delete()
                            .eq('user_id', user.id)
                            .eq('pet_id', pet.id);

                        if (error) throw error;

                        icone.classList.remove('ph-fill');
                        btnFav.classList.remove('favoritado');
                        
                        if (apenasFavoritos) card.remove();
                    } else {
                        const { error } = await supabase
                            .from('favoritos')
                            .insert([{ user_id: user.id, pet_id: pet.id }]);

                        if (error) throw error;

                        icone.classList.add('ph-fill');
                        btnFav.classList.add('favoritado');
                    }
                } catch (err) {
                    console.error('Erro ao atualizar favorito:', err);
                }
            });

            card.querySelector('.btn-adopt').addEventListener('click', () => {
                localStorage.setItem('petSelecionado', JSON.stringify(pet));
                window.location.href = 'animal.html';
            });

            gridContainer.appendChild(card);
        });

    } catch (error) {
        console.error('Erro geral ao carregar pets:', error);
        gridContainer.innerHTML = '<p style="text-align: center; grid-column: 1/-1; padding: 20px; color: #F06292;">Erro ao carregar os pets.</p>';
    }
}

// 2. CONFIGURAÇÃO DOS CLIQUES NOS FILTROS E NO MODAL
function inicializarFiltros() {
    const filtrosEspecies = document.querySelectorAll('.specie-item:not(#btn-filtro-favoritos)');
    const btnFavoritos = document.getElementById('btn-filtro-favoritos');

    filtrosEspecies.forEach(botao => {
        botao.addEventListener('click', () => {
            document.querySelectorAll('.specie-item').forEach(b => b.classList.remove('active'));
            botao.classList.add('active');
            
            const especie = botao.dataset.especie;
            carregarAnimaisParaAdocao(especie, false);
        });
    });

    if (btnFavoritos) {
        btnFavoritos.addEventListener('click', () => {
            document.querySelectorAll('.specie-item').forEach(b => b.classList.remove('active'));
            btnFavoritos.classList.add('active');
            
            carregarAnimaisParaAdocao(null, true);
        });
    }

    // --- LÓGICA DO MODAL DE FILTROS ---
    const btnAbrirModal = document.getElementById('btnAbrirFiltro');
    const btnFecharModal = document.getElementById('closeFilterModal');
    const modal = document.getElementById('filterModal');
    const btnAplicar = document.getElementById('btnAplicarFiltros');
    const btnLimpar = document.getElementById('btnLimparFiltros');

    if (btnAbrirModal && modal) {
        btnAbrirModal.addEventListener('click', () => modal.classList.add('active'));
        btnFecharModal.addEventListener('click', () => modal.classList.remove('active'));

        // Fecha se clicar na parte escura fora da caixa
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.classList.remove('active');
        });

                // Aplicar Filtros
        btnAplicar.addEventListener('click', () => {
            filtrosExtras = {
                idade: document.getElementById('filter-idade')?.value || '', // <--- NOVO
                sexo: document.getElementById('filter-sexo')?.value || '',
                porte: document.getElementById('filter-porte')?.value || '',
                castrado: document.getElementById('filter-castrado')?.value || ''
            };

            const especieAtiva = document.querySelector('.specie-item.active')?.dataset.especie || null;
            carregarAnimaisParaAdocao(especieAtiva, false);
            modal.classList.remove('active');
        });

        // Limpar Filtros
        btnLimpar.addEventListener('click', () => {
            if (document.getElementById('filter-idade')) document.getElementById('filter-idade').value = ''; // <--- NOVO
            if (document.getElementById('filter-sexo')) document.getElementById('filter-sexo').value = '';
            if (document.getElementById('filter-porte')) document.getElementById('filter-porte').value = '';
            if (document.getElementById('filter-castrado')) document.getElementById('filter-castrado').value = '';
            
            filtrosExtras = {};
            const especieAtiva = document.querySelector('.specie-item.active')?.dataset.especie || null;
            carregarAnimaisParaAdocao(especieAtiva, false);
            modal.classList.remove('active');
        });

    }
}

// 3. INICIALIZAÇÃO DA PÁGINA
document.addEventListener('DOMContentLoaded', () => {
    const primeiraEspecie = document.querySelector('.specie-item.active')?.dataset.especie || 'cao';
    carregarAnimaisParaAdocao(primeiraEspecie, false); 
    inicializarFiltros();
});