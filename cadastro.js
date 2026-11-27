import { supabase } from './supabase-config.js';

let latitudeSelecionada = null;
let longitudeSelecionada = null;

// Array para armazenar as fotos selecionadas (máximo 5)
let listaFotos = [];
const MAX_FOTOS = 5;

const FOTOS_PADRAO = {
    cao: 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=600',
    gato: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=600',
    ave: 'https://images.unsplash.com/photo-1552728089-57bdde30beb3?w=600',
    outros: 'https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?w=600'
};

function exibirModalCustomizado(titulo, mensagem, eSucesso = true) {
    const modal = document.getElementById('custom-toast');
    const btnFechar = document.getElementById('toast-close-btn');
    const tituloEl = modal?.querySelector('h2');
    const mensagemEl = modal?.querySelector('p');
    const iconeEl = modal?.querySelector('.toast-icon');

    if (modal) {
        if (tituloEl) tituloEl.innerText = titulo;
        if (mensagemEl) mensagemEl.innerText = mensagem;
        
        if (iconeEl) {
            iconeEl.innerHTML = eSucesso 
                ? '<i class="ph ph-check-circle"></i>' 
                : '<i class="ph ph-warning-circle" style="color: #FF5252;"></i>';
        }

        modal.classList.add('active');

        // Garante que o clique no botão fecha o modal e redireciona
        const novoBtnFechar = btnFechar.cloneNode(true);
        btnFechar.parentNode.replaceChild(novoBtnFechar, btnFechar);

        novoBtnFechar.addEventListener('click', () => {
            modal.classList.remove('active');
            if (eSucesso) {
                document.getElementById('petForm')?.reset();
                listaFotos = [];
                renderizarFotos();
                window.location.href = "index.html";
            }
        });
    }
}

// --- GERENCIAMENTO DA GALERIA DE FOTOS ---
const photosGrid = document.getElementById('photosGrid');
const fotoInput = document.getElementById('fotoInput');

function renderizarFotos() {
    if (!photosGrid) return;
    photosGrid.innerHTML = '';

    // Renderiza cada foto selecionada na grade
    listaFotos.forEach((file, index) => {
        const box = document.createElement('div');
        box.className = 'photo-box';

        const img = document.createElement('img');
        img.src = URL.createObjectURL(file);

        const btnRemove = document.createElement('button');
        btnRemove.className = 'btn-remove';
        btnRemove.type = 'button';
        btnRemove.innerHTML = '✕';
        btnRemove.onclick = (e) => {
            e.stopPropagation();
            listaFotos.splice(index, 1);
            renderizarFotos();
        };

        box.appendChild(img);
        box.appendChild(btnRemove);
        photosGrid.appendChild(box);
    });

    // Se ainda não atingiu 5 fotos, exibe o quadrado com o botão "+"
    if (listaFotos.length < MAX_FOTOS) {
        const addBox = document.createElement('div');
        addBox.className = 'photo-box';
        addBox.innerHTML = '<span class="add-photo-btn">+</span>';
        addBox.onclick = () => fotoInput.click();
        photosGrid.appendChild(addBox);
    }
}

fotoInput?.addEventListener('change', function(e) {
    if (e.target.files && e.target.files[0]) {
        if (listaFotos.length < MAX_FOTOS) {
            listaFotos.push(e.target.files[0]);
            renderizarFotos();
        }
    }
    fotoInput.value = ''; // Permite escolher a mesma imagem se quiser
});

// Inicializa a grade exibindo o botão "+"
renderizarFotos();

function capturarLocalizacaoGPS() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                latitudeSelecionada = position.coords.latitude;
                longitudeSelecionada = position.coords.longitude;
                
                const inputLocal = document.getElementById('petLocalizacao');
                if (inputLocal) {
                    inputLocal.placeholder = "📍 GPS ativo! Ou digite outro endereço...";
                }
            },
            () => console.log("GPS recusado.")
        );
    }
}

async function buscarCoordenadasPorTexto(endereco) {
    try {
        const buscaTermo = `${endereco}, Brasil`;
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(buscaTermo)}&limit=1`;
        
        const response = await fetch(url, { headers: { 'User-Agent': 'PetTraceApp/1.0' } });
        const dados = await response.json();

        if (dados && dados.length > 0) {
            latitudeSelecionada = parseFloat(dados[0].lat);
            longitudeSelecionada = parseFloat(dados[0].lon);
            return true;
        }
        return false;
    } catch (error) {
        return false;
    }
}

const converterParaBase64 = (file) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = (error) => reject(error);
    });
};

document.getElementById('petForm').addEventListener('submit', async function(event) {
    event.preventDefault();

    // VALIDAÇÃO: Obriga a enviar pelo menos 1 foto
    if (listaFotos.length === 0) {
        exibirModalCustomizado(
            "Foto Obrigatória",
            "Por favor, adicione pelo menos 1 foto do pet para continuar.",
            false
        );
        return;
    }

    const btnSubmit = event.target.querySelector('.btn-submit');
    if (btnSubmit) {
        btnSubmit.innerText = "PUBLICANDO...";
        btnSubmit.disabled = true;
    }

    try {
        const especieSelecionada = document.getElementById('petEspecie').value;

        // Converte todas as fotos selecionadas para Base64
        const fotosBase64 = await Promise.all(listaFotos.map(file => converterParaBase64(file)));

        const localizacaoTexto = document.getElementById('petLocalizacao').value;
        if (localizacaoTexto.trim() !== "") {
            await buscarCoordenadasPorTexto(localizacaoTexto);
        }

        const descricaoTexto = document.getElementById('petDescricao').value.trim();

        let situacaoValor = document.getElementById('petSituacao').value;
        if (situacaoValor.toLowerCase() === 'normal' || situacaoValor.toLowerCase() === 'encontrado') {
            situacaoValor = 'Encontrado';
        } else if (situacaoValor.toLowerCase() === 'perdido') {
            situacaoValor = 'Perdido';
        } else if (situacaoValor.toLowerCase() === 'adocao') {
            situacaoValor = 'Adoção';
        }

        const petData = {
            nome: document.getElementById('petNome').value,
            especie: especieSelecionada,
            situacao: situacaoValor,
            idade: document.getElementById('petIdade').value,
            localizacao: localizacaoTexto,
            sexo: document.getElementById('petSexo')?.value || null,
            porte: document.getElementById('petPorte')?.value || null,
            castrado: document.getElementById('petCastrado')?.value || null,
            descricao: descricaoTexto !== "" ? descricaoTexto : "Pet cadastrado para adoção/busca no PetTrace.",
            foto: fotosBase64[0], // Foto principal (mantém compatibilidade com a coluna antiga)
            fotos: fotosBase64,   // Array contendo de 1 a 5 fotos
            latitude: latitudeSelecionada,
            longitude: longitudeSelecionada
        };

        const { error } = await supabase.from('pets').insert([petData]);

        if (error) throw error;

        exibirModalCustomizado(
            "Pet cadastrado!",
            "O pet foi publicado com sucesso no PetTrace.",
            true
        );
        
    } catch (e) {
        console.error("Erro ao salvar no Supabase:", e);
        exibirModalCustomizado(
            "Ops, algo deu errado!",
            e.message || "Não foi possível cadastrar o pet.",
            false
        );
    } finally {
        if (btnSubmit) {
            btnSubmit.innerText = "PUBLICAR PET";
            btnSubmit.disabled = false;
        }
    }
});

capturarLocalizacaoGPS();