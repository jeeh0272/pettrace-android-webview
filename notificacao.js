import { supabase } from './supabase-config.js';
import { confirmarAcao } from './index.js'; // Importa o modal customizado

let notificacoesAtuais = [];
let filtroAtivo = 'todos';

// --- ATUALIZAR CONTADOR / BADGE DO SINO ---
export async function atualizarBadgeSino() {
    const badge = document.querySelector('.notification-btn .dot') || document.getElementById('notificationBadge');
    if (!badge) return;

    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            badge.style.display = 'none';
            return;
        }

        // Busca apenas quantas notificações não lidas existem
        const { count, error } = await supabase
            .from('notificacoes')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .eq('lida', false);

        if (error) throw error;

        // Exibe a bolinha apenas se houver não lidas (> 0)
        if (count && count > 0) {
            badge.style.display = 'block';
            if (badge.tagName === 'SPAN' && badge.classList.contains('notification-badge')) {
                badge.innerText = count > 99 ? '99+' : count;
            }
        } else {
            badge.style.display = 'none';
        }
    } catch (err) {
        console.error("Erro ao verificar badge de notificações:", err);
    }
}

// --- BUSCAR NOTIFICAÇÕES NO SUPABASE ---
export async function carregarNotificacoes() {
    const listaContainer = document.getElementById('listaNotificacoes');
    if (!listaContainer) return;

    listaContainer.innerHTML = '<p class="notification-empty" style="text-align:center; padding:15px; color:#757575;">Carregando...</p>';

    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            listaContainer.innerHTML = '<p class="notification-empty" style="text-align:center; padding:15px; color:#757575;">Faça login para ver suas notificações.</p>';
            atualizarBadgeSino();
            return;
        }

        // Busca todas as notificações do usuário logado
        const { data: notificacoes, error } = await supabase
            .from('notificacoes')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

        if (error) throw error;

        notificacoesAtuais = notificacoes || [];
        
        // Atualiza a bolinha indicadora do sino
        await atualizarBadgeSino();

        // Renderiza com base no filtro selecionado
        renderizarListaComFiltro();

    } catch (err) {
        console.error("Erro ao carregar notificações:", err);
        listaContainer.innerHTML = '<p class="notification-empty" style="text-align:center; color:#e53935; padding:15px;">Erro ao carregar notificações.</p>';
    }
}

// --- RENDERIZAR LISTA DE NOTIFICAÇÕES (COM EVENTOS DE CLIQUE CORRIGIDOS) ---
function renderizarListaComFiltro() {
    const listaContainer = document.getElementById('listaNotificacoes');
    if (!listaContainer) return;

    let listaFiltrada = notificacoesAtuais;

    if (filtroAtivo === 'pets') {
        listaFiltrada = notificacoesAtuais.filter(item => 
            item.tipo === 'perdido' || 
            item.tipo === 'adocao' || 
            item.tipo === 'edicao_pet' || 
            item.tipo === 'encontrado'
        );
    } else if (filtroAtivo === 'mensagens') {
        listaFiltrada = notificacoesAtuais.filter(item => 
            item.tipo === 'mensagem' || item.tipo === 'chat'
        );
    }

    if (listaFiltrada.length === 0) {
        listaContainer.innerHTML = '<p class="notification-empty" style="text-align:center; padding:20px; color:#757575;">Nenhuma notificação nesta categoria.</p>';
        return;
    }

    listaContainer.innerHTML = '';

    listaFiltrada.forEach(item => {
        const div = document.createElement('div');
        div.className = `notif-item ${item.lida ? 'lida' : 'nao-lida'}`;
        
        // Estilização do card da notificação
        div.style.cssText = `
            padding: 12px;
            border-radius: 14px;
            margin-bottom: 8px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 10px;
            cursor: pointer;
            transition: background-color 0.2s ease;
            background-color: ${item.lida ? 'var(--bg-notif-item, #f9f9f9)' : 'var(--rosa-fundo, #fce4ec)'};
            border-left: 4px solid ${item.lida ? 'transparent' : 'var(--rosa-accent, #f06292)'};
        `;

        // Define ícone dinâmico baseado no tipo
        let icone = 'ph-bell';
        if (item.tipo === 'perdido') icone = 'ph-warning';
        if (item.tipo === 'adocao') icone = 'ph-heart';
        if (item.tipo === 'encontrado') icone = 'ph-check-circle';
        if (item.tipo === 'mensagem' || item.tipo === 'chat') icone = 'ph-chat-circle-dots';

        div.innerHTML = `
            <div style="display: flex; align-items: flex-start; gap: 10px; flex: 1;">
                <i class="ph ${icone}" style="font-size: 1.3rem; color: var(--rosa-accent, #f06292); margin-top: 2px;"></i>
                <div style="flex: 1;">
                    <h4 style="margin: 0 0 4px 0; font-size: 0.9rem; font-weight: ${item.lida ? '600' : '800'}; color: var(--preto, #212121);">
                        ${item.titulo || 'Notificação'}
                    </h4>
                    <p style="margin: 0; font-size: 0.82rem; color: var(--cinza-texto, #666); line-height: 1.3;">
                        ${item.mensagem || ''}
                    </p>
                </div>
            </div>
            <button class="btn-deletar-notif" data-id="${item.id}" title="Apagar" 
                style="background: none; border: none; color: #e53935; cursor: pointer; padding: 6px; font-size: 1.1rem; display: flex; align-items: center;">
                <i class="ph ph-trash"></i>
            </button>
        `;

        // CORREÇÃO: Escutador de clique no card para marcar como LIDA
        div.addEventListener('click', (e) => {
            // Se o clique NÃO foi no botão da lixeira, marca como lida
            if (!e.target.closest('.btn-deletar-notif')) {
                if (!item.lida) {
                    marcarComoLida(item.id);
                }
            }
        });

        // CORREÇÃO: Escutador de clique no botão de DELETAR
        const btnDeletar = div.querySelector('.btn-deletar-notif');
        btnDeletar?.addEventListener('click', (e) => {
            e.stopPropagation(); // Impede de acionar a marcação de lida do card pai
            apagarUmaNotificacao(item.id);
        });

        listaContainer.appendChild(div);
    });
}

// --- MARCAR UMA NOTIFICAÇÃO COMO LIDA ---
async function marcarComoLida(notifId) {
    try {
        const { error } = await supabase
            .from('notificacoes')
            .update({ lida: true })
            .eq('id', notifId);

        if (error) throw error;

        // Atualiza estado local
        const notif = notificacoesAtuais.find(n => n.id === notifId);
        if (notif) notif.lida = true;

        renderizarListaComFiltro();
        await atualizarBadgeSino();
    } catch (err) {
        console.error("Erro ao marcar como lida:", err);
    }
}

// --- APAGAR UMA NOTIFICAÇÃO ---
async function apagarUmaNotificacao(notifId) {
    try {
        const { error } = await supabase
            .from('notificacoes')
            .delete()
            .eq('id', notifId);

        if (error) throw error;

        notificacoesAtuais = notificacoesAtuais.filter(n => n.id !== notifId);
        renderizarListaComFiltro();
        await atualizarBadgeSino();
    } catch (err) {
        console.error("Erro ao apagar notificação:", err);
    }
}

// --- MARCAR TODAS COMO LIDAS ---
async function marcarTodasComoLidas() {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { error } = await supabase
            .from('notificacoes')
            .update({ lida: true })
            .eq('user_id', user.id)
            .eq('lida', false);

        if (error) throw error;

        notificacoesAtuais.forEach(n => n.lida = true);
        renderizarListaComFiltro();
        await atualizarBadgeSino();
    } catch (err) {
        console.error("Erro ao marcar todas como lidas:", err);
    }
}

// --- APAGAR TODAS AS NOTIFICAÇÕES ---
async function apagarTodasNotificacoes() {
    try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Pergunta com o modal bonito em vez do confirm() nativo
        const confirmou = await confirmarAcao(
            "Apagar Tudo?",
            "Tem certeza de que deseja apagar TODAS as suas notificações? Isso não poderá ser desfeito."
        );

        if (!confirmou) return;

        const { error } = await supabase
            .from('notificacoes')
            .delete()
            .eq('user_id', user.id);

        if (error) throw error;

        notificacoesAtuais = [];
        renderizarListaComFiltro();
        await atualizarBadgeSino();

        exibirMensagemSucesso("Todas as notificações foram apagadas com sucesso!");

    } catch (err) {
        console.error("Erro ao limpar notificações:", err);
    }
}

// --- CONFIGURAR SUPABASE REALTIME (ALERTAS INSTANTÂNEOS) ---
let canalNotificacoes = null;

async function escutarNovasNotificacoes() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    if (canalNotificacoes) {
        supabase.removeChannel(canalNotificacoes);
    }

    canalNotificacoes = supabase
        .channel(`notificacoes_user_${user.id}`)
        .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'notificacoes', filter: `user_id=eq.${user.id}` },
            (payload) => {
                notificacoesAtuais.unshift(payload.new);
                renderizarListaComFiltro();
                atualizarBadgeSino();
            }
        )
        .subscribe();
}

// --- INICIALIZAÇÃO DE EVENTOS ---
document.addEventListener('DOMContentLoaded', () => {
    // 1. Atualiza badge inicial e escuta notificações em tempo real
    atualizarBadgeSino();
    escutarNovasNotificacoes();

    // 2. Controles do Modal de Notificações
    const modal = document.getElementById('notif-modal');
    const btnAbrir = document.getElementById('btnNotificacoes');
    const btnFechar = document.getElementById('btn-fechar-notif');

    const abrirModal = () => {
        if (modal) {
            modal.classList.add('show');
            modal.classList.add('active');
            carregarNotificacoes();
        }
    };

    const fecharModal = () => {
        if (modal) {
            modal.classList.remove('show');
            modal.classList.remove('active');
        }
    };

    btnAbrir?.addEventListener('click', abrirModal);
    btnFechar?.addEventListener('click', fecharModal);

    modal?.addEventListener('click', (e) => {
        if (e.target === modal) fecharModal();
    });

    // 3. Filtros por Abas (Todas / Pets / Mensagens)
    const filtroTabs = document.querySelectorAll('.notif-filter-tab');
    filtroTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            filtroTabs.forEach(t => {
                t.classList.remove('active');
                t.style.color = 'var(--cinza-texto, #666)';
            });
            tab.classList.add('active');
            tab.style.color = 'var(--rosa-accent, #f06292)';
            
            filtroAtivo = tab.getAttribute('data-filter');
            renderizarListaComFiltro();
        });
    });

    // 4. Botões de Ações Gerais
    document.getElementById('btnMarcarLidas')?.addEventListener('click', marcarTodasComoLidas);
    document.getElementById('btnApagarTodasNotif')?.addEventListener('click', apagarTodasNotificacoes);
});

// --- MENSAGEM TEMPORÁRIA BONITA DENTRO DO MODAL ---
function exibirMensagemSucesso(texto) {
    const listaContainer = document.getElementById('listaNotificacoes');
    if (!listaContainer) return;

    listaContainer.innerHTML = `
        <div style="
            text-align: center; 
            padding: 16px; 
            background: rgba(76, 175, 80, 0.15); 
            border: 1px solid #4caf50; 
            color: #81c784; 
            border-radius: 12px; 
            margin: 10px 0;
            font-size: 0.9rem;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;">
            <i class="ph ph-check-circle" style="font-size: 1.2rem;"></i>
            <span>${texto}</span>
        </div>
    `;

    setTimeout(() => {
        renderizarListaComFiltro();
    }, 3000);
}