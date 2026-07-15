// Настройка: укажи здесь адрес твоего сервера (на локалке это 8000)
const API_URL = "http://localhost:8000"; 

// Инициализация Web App
const tg = window.Telegram.WebApp;
tg.ready();

// Получаем параметры из ссылки (нам нужен chat_id, переданный ботом)
const urlParams = new URLSearchParams(window.location.search);
const chatId = urlParams.get('chat_id') || 0;

let currentBet = 0;

// Функция отправки запросов на сервер
async function apiRequest(endpoint, data = {}) {
    data.initData = tg.initData;
    data.chat_id = parseInt(chatId);
    
    const response = await fetch(`${API_URL}/api/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    return await response.json();
}

// Рендер карт
function renderCard(card, containerId) {
    const cardEl = document.createElement('div');
    const suit = card.slice(-1); // Последний символ (H, D, C, S)
    const value = card.slice(0, -1);
    cardEl.className = `card ${suit === 'H' || suit === 'D' ? 'red' : 'black'}`;
    cardEl.innerHTML = `<span>${value}</span><span>${suit}</span>`;
    document.getElementById(containerId).appendChild(cardEl);
}

// Загрузка баланса при открытии
async function initGame() {
    const data = await apiRequest('get_profile');
    document.getElementById('balance').innerText = data.balance;
}

// Начало игры
document.querySelectorAll('.chip').forEach(button => {
    button.addEventListener('click', async () => {
        currentBet = parseInt(button.dataset.bet);
        const res = await apiRequest('start_game', { bet: currentBet });
        
        document.getElementById('betting-controls').classList.add('hidden');
        document.getElementById('action-controls').classList.remove('hidden');
        document.getElementById('player-score-badge').style.display = 'block';
        document.getElementById('dealer-score-badge').style.display = 'block';

        res.player_hand.forEach(c => renderCard(c, 'player-cards'));
        renderCard(res.dealer_show_card, 'dealer-cards'); // Первая карта дилера
        
        document.getElementById('player-score').innerText = res.player_score;
        document.getElementById('balance').innerText = res.new_balance;
    });
});

// Кнопка "ЕЩЁ"
document.getElementById('btn-hit').addEventListener('click', async () => {
    const res = await apiRequest('hit');
    renderCard(res.card_drawn, 'player-cards');
    document.getElementById('player-score').innerText = res.player_score;
    
    if (res.status === 'lose_bust') endGame(res);
});

// Кнопка "ХВАТИТ"
document.getElementById('btn-stand').addEventListener('click', async () => {
    const res = await apiRequest('stand');
    endGame(res);
});

// Финал игры
function endGame(res) {
    document.getElementById('action-controls').classList.add('hidden');
    document.getElementById('restart-controls').classList.remove('hidden');
    
    const msgDiv = document.getElementById('game-message');
    msgDiv.innerText = res.message;
    msgDiv.className = res.status === 'win' ? 'win-text' : (res.status === 'lose' ? 'lose-text' : 'push-text');
    msgDiv.classList.remove('hidden');
    
    document.getElementById('balance').innerText = res.balance;
    // Можно добавить дораздачу карт дилера здесь (по желанию)
}

// Рестарт
document.getElementById('btn-restart').addEventListener('click', () => location.reload());

initGame();