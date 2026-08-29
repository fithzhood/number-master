/*==================================================
 SEZIONE 1: STATO DEL GIOCO E INIZIALIZZAZIONE
===================================================*/
//[metti] /* Le figure delle carte stanno in carte\1.png ... carte\61.png (libreria
//[metti]    `assets\00-fantasy-pixel-hd`). Ogni carta ha la sua, sempre la stessa,
//[metti]    ricavata dal suo id. */
/* Le figure di riserva stanno in carte\1.png ... carte\61.png (libreria [riga]
   `assets\00-fantasy-pixel-hd`). Una carta senza immagine caricata mostra [riga]
   sempre la stessa figura, ricavata dal suo id: cosi' il gioco si puo' fare [riga]
   anche senza aver caricato niente, e dopo un ricaricamento le carte gia' [riga]
   collezionate non restano vuote. [riga] */
const FIGURE = 61;
const MAZZO_BASE = Array.from({ length: FIGURE }, (_, i) => i + 1);
const figuraDi = id => ((id - 1) % FIGURE + FIGURE) % FIGURE + 1;

let gameState = {
    points: null,
    cards: [],
    currentTotal: 0,
    targetNumber: 0,
    hand: [],
    deck: [],
    cardImages: {}, /*[riga]*/
    originalGifs: {}, /*[riga]*/
    availableCardIds: MAZZO_BASE.slice(),
    movesPlayed: 0,
    isCollectionVisible: false,
    pullCounts: {} // Quante volte ogni ID è stato estratto
};

function isCapacitorNative() {
    return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
}

document.addEventListener('DOMContentLoaded', () => {
    if (isCapacitorNative()) document.body.classList.add('capacitor');
    loadGameState();
    updateUI();
    setupEventListeners();
    setupEasterEggs(); /*[riga]*/
});

/*[via]*/
/*==================================================
 SEZIONE 1b: EASTER EGG — nessun indizio visivo
 Triplo tap su "Number" = upload ZIP di carte
 Triplo tap su "Master" = +100 punti
===================================================*/
function onTripleClick(element, callback) {
    let tapCount = 0;
    let tapTimer = null;

    element.addEventListener('click', (e) => {
        e.stopPropagation();
        tapCount++;
        clearTimeout(tapTimer);

        if (tapCount >= 3) {
            tapCount = 0;
            callback();
        } else {
            tapTimer = setTimeout(() => { tapCount = 0; }, 600);
        }
    });
}

function setupEasterEggs() {
    let zipUpload = document.getElementById('zipUpload');
    if (!zipUpload) {
        zipUpload = document.createElement('input');
        zipUpload.type = 'file';
        zipUpload.id = 'zipUpload';
        zipUpload.accept = '.zip';
        zipUpload.style.display = 'none';
        document.body.appendChild(zipUpload);
    }
    zipUpload.addEventListener('change', handleZipUpload);

    // "Number" → selettore ZIP per caricare le carte
    onTripleClick(document.getElementById('titleNumber'), () => {
        zipUpload.click();
    });

    // "Master" → bonus punti segreto
    onTripleClick(document.getElementById('titleMaster'), () => {
        gameState.points += 100;
        saveGameState();
        updateUI();

        const pill = document.getElementById('pointsDisplayContainer');
        pill.classList.remove('bump');
        void pill.offsetWidth; // restart dell'animazione
        pill.classList.add('bump');
        showToast('✨ Secret bonus! +100 points');
    });
}

/*[fine]*/
/*==================================================
 SEZIONE 1c: TOAST [riga]
//[metti]  SEZIONE 1b: TOAST
===================================================*/
let toastTimer = null;

function showToast(message, duration = 2400) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), duration);
}

/*==================================================
 SEZIONE 2: GESTIONE DEL SALVATAGGIO
===================================================*/
function loadGameState() {
    //[metti] const savedState = localStorage.getItem('numberMasterClearState');
    const savedState = localStorage.getItem('numberMasterState'); /*[riga]*/

    if (savedState) {
        try {
            const loadedState = JSON.parse(savedState);
            const points = loadedState.points ?? 80;

            //[metti] // Il mazzo resta quello che c'è già in memoria
            // Preserva le immagini già caricate in memoria [riga]
            const existingImages = gameState.cardImages || {}; /*[riga]*/
            const existingIds = gameState.availableCardIds || [];
            const existingGifs = gameState.originalGifs || {}; /*[riga]*/

            gameState = {
                points: points,
                cards: loadedState.cards || [],
                currentTotal: loadedState.currentTotal || 0,
                targetNumber: loadedState.targetNumber || 0,
                hand: loadedState.hand || [],
                deck: loadedState.deck || [],
                cardImages: existingImages, /*[riga]*/
                availableCardIds: existingIds,
                movesPlayed: loadedState.movesPlayed || 0,
                originalGifs: existingGifs, /*[riga]*/
                isCollectionVisible: loadedState.isCollectionVisible || false,
                pullCounts: loadedState.pullCounts || {}
            };
        } catch (error) {
            console.error("Error loading saved state:", error);
            initializeNewGameState();
        }
    } else {
        initializeNewGameState();
    }
}

function saveGameState() {
    const stateToSave = {
        points: gameState.points,
        cards: gameState.cards,
        currentTotal: gameState.currentTotal,
        targetNumber: gameState.targetNumber,
        hand: gameState.hand,
        deck: gameState.deck,
        cardImages: {}, // Non salvare le immagini (blob URL non persistibili) [riga]
        availableCardIds: gameState.availableCardIds,
        movesPlayed: gameState.movesPlayed,
        isCollectionVisible: gameState.isCollectionVisible,
        pullCounts: gameState.pullCounts
    };

    //[metti] localStorage.setItem('numberMasterClearState', JSON.stringify(stateToSave));
    localStorage.setItem('numberMasterState', JSON.stringify(stateToSave)); /*[riga]*/
}

function initializeNewGameState() {
    //[metti] // Il mazzo resta quello che c'è già in memoria
    // Preserva le immagini già caricate in memoria [riga]
    const existingImages = gameState.cardImages || {}; /*[riga]*/
    const existingIds = gameState.availableCardIds || [];
    const existingGifs = gameState.originalGifs || {}; /*[riga]*/

    gameState = {
        points: 80,
        cards: [],
        currentTotal: 0,
        targetNumber: 0,
        hand: [],
        deck: [],
        cardImages: existingImages, /*[riga]*/
        availableCardIds: existingIds,
        movesPlayed: 0,
        originalGifs: existingGifs, /*[riga]*/
        isCollectionVisible: false,
        pullCounts: {}
    };

    saveGameState();
}

function resetGameState() {
    const confirmReset = confirm('⚠️ Warning: This will reset your game!\n\n' +
                                '- All your cards will be lost\n' +
                                '- Points will be reset to 80\n' +
                                '- All progress will be erased\n\n' +
                                'Are you sure you want to continue?');

    if (confirmReset) {
        //[metti] localStorage.removeItem('numberMasterClearState');
        localStorage.removeItem('numberMasterState'); /*[riga]*/
        initializeNewGameState();
        updateUI();
        switchMode('gacha');
        showToast('Game has been reset');
    }
}

/*==================================================
 SEZIONE 3: GESTIONE DELLA UI
===================================================*/
function updateUI() {
    document.getElementById('pointsBalance').textContent = gameState.points;
    updateCardCollection();
    updateGameModeUI();
}

function updateCardCollection() {
    const collection = document.getElementById('cardCollection');
    collection.innerHTML = '';

    // Ordina le carte per livello decrescente
    const sortedCards = [...gameState.cards].sort((a, b) => b.level - a.level);

    sortedCards.forEach(card => {
        const cardElement = createCardElement(card);
        collection.appendChild(cardElement);
    });
    updateCardVisibility();
}

// Gestisce TUTTA la visibilità della collezione in un unico punto
function updateCardVisibility() {
    const collection = document.getElementById('cardCollection');
    const showButton = document.getElementById('showCardsButton');
    const bottomHideButton = document.getElementById('bottomHideCardsButton');
    const hasCards = gameState.cards.length > 0;

    if (!hasCards) {
        collection.classList.add('hidden');
        showButton.classList.add('hidden');
        bottomHideButton.style.display = 'none';
        return;
    }

    if (gameState.isCollectionVisible) {
        collection.classList.remove('hidden');
        bottomHideButton.style.display = 'block';
        showButton.textContent = 'Hide Cards';
    } else {
        collection.classList.add('hidden');
        bottomHideButton.style.display = 'none';
        showButton.textContent = 'Show Cards';
    }

    showButton.classList.remove('hidden');
}

function updateGameModeUI() {
    document.getElementById('targetNumber').textContent = gameState.targetNumber;
    document.getElementById('currentTotal').textContent = gameState.currentTotal;

    //[metti] // Formato: (mazzo + mano)/totale carte
    // Formato: (mazzo + mano)/totale carte/totale GIF caricate [riga]
    const cardsInPlay = gameState.deck.length + gameState.hand.length;
    const totalCards = gameState.cards.length;
    const totalGifs = Object.keys(gameState.originalGifs || {}).length; /*[riga]*/

    //[metti] document.getElementById('deckCount').textContent = `${cardsInPlay}/${totalCards}`;
    document.getElementById('deckCount').textContent = `${cardsInPlay}/${totalCards}/${totalGifs}`; /*[riga]*/

    updateHandCards();
}

function toggleCardCollection() {
    gameState.isCollectionVisible = !gameState.isCollectionVisible;
    updateCardVisibility();
    saveGameState();
}

/*==================================================
 SEZIONE 4: GESTIONE DELLE CARTE
===================================================*/
function createCardElement(card) {
    const div = document.createElement('div');
    div.className = 'card';
    //[metti] // la figura della carta e la sua tinta: due carte diverse non si
    //[metti] // somigliano nemmeno da lontano
    // la figura di riserva e la sua tinta: se poi c'e' un'immagine caricata, [riga]
    // l'<img> qui sotto le copre e non si vedono [riga]
    div.style.setProperty('--figura', `url("carte/${figuraDi(card.id)}.png")`);
    div.style.setProperty('--tinta', (card.id * 47) % 360);
    div.innerHTML = `
        ${gameState.cardImages[card.id] ? `<img src="${gameState.cardImages[card.id]}" class="card-image" alt="Card ${card.id}">` : ''}<!--[riga]-->
        <div class="card-level">${card.level}</div>
        <div class="card-id">#${card.id}</div>
    `;

    /*[via]*/
    const isGameMode = document.getElementById('gameMode').classList.contains('active');

    // In modalità gacha il tap sulla carta rigioca l'animazione GIF
    if (!isGameMode) {
        const handleCardTap = (e) => {
            e.preventDefault();
            if (gameState.originalGifs[card.id]) {
                const pullCount = gameState.pullCounts[card.id] || 1;
                playFullscreenAnimation(card.id, card.level, pullCount);
            }
        };

        div.addEventListener('click', handleCardTap);
        div.addEventListener('touchend', handleCardTap);
    }
    /*[fine]*/

    return div;
}

function updateHandCards() {
    const handContainer = document.getElementById('handCards');
    handContainer.innerHTML = '';

    gameState.hand.forEach(card => {
        const cardElement = createCardElement(card);

        cardElement.addEventListener('click', () => handleCardPlay(card));
        cardElement.addEventListener('touchend', (e) => {
            e.preventDefault();
            handleCardPlay(card);
        });

        handContainer.appendChild(cardElement);
    });
}

/*[via]*/
// Coda delle animazioni GIF da mostrare
let gifAnimationQueue = [];
let isProcessingQueue = false;

async function playFullscreenAnimation(cardId, duration, pullCount) {
    gifAnimationQueue.push({ cardId, duration, pullCount });

    if (!isProcessingQueue) {
        isProcessingQueue = true;
        await processAnimationQueue();
    }
}

async function processAnimationQueue() {
    while (gifAnimationQueue.length > 0) {
        await playSingleAnimation(gifAnimationQueue[0]);
        gifAnimationQueue.shift();
    }
    isProcessingQueue = false;
}

function playSingleAnimation({ cardId, duration, pullCount }) {
    return new Promise(resolve => {
        const overlay = document.querySelector('.fullscreen-overlay');
        const container = document.createElement('div');
        container.className = 'fullscreen-gif-container';

        const gifImage = document.createElement('img');
        gifImage.className = 'fullscreen-gif';

        const pullIndicator = document.createElement('div');
        pullIndicator.className = 'pull-indicator';
        pullIndicator.textContent = pullCount === 1 ? '⭐' : pullCount;

        const levelIndicator = document.createElement('div');
        levelIndicator.className = 'level-indicator';
        levelIndicator.textContent = duration;

        if (gifAnimationQueue.length === 1) {
            overlay.classList.add('active');
        }

        overlay.innerHTML = '';
        overlay.appendChild(container);
        container.appendChild(gifImage);
        container.appendChild(pullIndicator);
        container.appendChild(levelIndicator);

        const endTime = Date.now() + (duration * 1000);

        gifImage.onload = () => {
            const checkInterval = setInterval(() => {
                if (Date.now() >= endTime) {
                    clearInterval(checkInterval);
                    if (gifAnimationQueue.length === 1) {
                        overlay.classList.remove('active');
                    }
                    resolve();
                }
            }, 100);
        };

        gifImage.onerror = () => {
            console.error('Failed to load GIF animation');
            if (gifAnimationQueue.length === 1) {
                overlay.classList.remove('active');
            }
            resolve();
        };

        if (gameState.originalGifs[cardId]) {
            gifImage.src = gameState.originalGifs[cardId];
        } else {
            if (gifAnimationQueue.length === 1) {
                overlay.classList.remove('active');
            }
            resolve();
        }
    });
}

function skipCurrentAnimation() {
    const overlay = document.querySelector('.fullscreen-overlay');

    if (overlay && overlay.classList.contains('active')) {
        gifAnimationQueue = [];
        isProcessingQueue = false;

        overlay.classList.remove('active');
        const gifImage = overlay.querySelector('.fullscreen-gif');
        if (gifImage) {
            gifImage.src = '';
        }
    }
}

/*==================================================
 SEZIONE 5: UPLOAD ZIP CON PROGRESSO E CAROSELLO
===================================================*/

// --- Carosello GIF durante il caricamento ---
const CAROUSEL_GIF_DURATION = 5000; // 5 secondi per GIF

let carousel = {
    candidates: [],   // ID delle GIF già processate, disponibili per il carosello
    bag: [],          // Sacchetto mescolato per evitare ripetizioni ravvicinate
    timer: null,
    active: false,
    showing: false
};

function shuffleArray(array) {
    // Fisher-Yates: mescolamento uniforme, diverso a ogni upload
    const a = [...array];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function carouselStart() {
    carousel = { candidates: [], bag: [], timer: null, active: true, showing: false };
    const img = document.getElementById('carouselGif');
    img.classList.remove('visible');
    img.removeAttribute('src');
}

function carouselAddCandidate(gifUrl) {
    if (!carousel.active) return;
    carousel.candidates.push(gifUrl);
    // Appena arriva la prima GIF, parte subito il carosello
    if (!carousel.showing) {
        carouselShowNext();
    }
}

function carouselShowNext() {
    if (!carousel.active || carousel.candidates.length === 0) return;
    carousel.showing = true;

    // Riempi il sacchetto con tutte le GIF disponibili, mescolate
    if (carousel.bag.length === 0) {
        carousel.bag = shuffleArray(carousel.candidates);
    }
    const gifUrl = carousel.bag.pop();

    const img = document.getElementById('carouselGif');
    img.classList.remove('visible');
    img.onload = () => img.classList.add('visible');
    img.src = gifUrl;

    carousel.timer = setTimeout(carouselShowNext, CAROUSEL_GIF_DURATION);
}

function carouselStop() {
    carousel.active = false;
    carousel.showing = false;
    clearTimeout(carousel.timer);
    carousel.timer = null;
}

// --- Overlay e barra di progresso ---
function showLoadingOverlay() {
    updateLoadingProgress(0, 0);
    document.getElementById('loadingOverlay').classList.add('active');
    carouselStart();
}

function hideLoadingOverlay() {
    carouselStop();
    document.getElementById('loadingOverlay').classList.remove('active');
}

function updateLoadingProgress(done, total) {
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    document.getElementById('progressFill').style.width = `${pct}%`;
    document.getElementById('progressText').textContent = total > 0 ? `${done} / ${total}` : '…';
}

// --- Elaborazione parallela con limite di concorrenza ---
async function runWithConcurrency(items, limit, worker) {
    let index = 0;
    const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
        while (index < items.length) {
            const item = items[index++];
            await worker(item);
        }
    });
    await Promise.all(runners);
}

const MIME_BY_EXT = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif' };

async function handleZipUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    try {
        if (!file.name.toLowerCase().endsWith('.zip') && !file.type.includes('zip')) {
            throw new Error('File must be a ZIP archive');
        }

        showLoadingOverlay();

        const zip = new JSZip();
        const zipContent = await zip.loadAsync(file);

        // Filtra i file immagine validi
        const imageFiles = [];
        zipContent.forEach((relativePath, zipEntry) => {
            const extension = zipEntry.name.split('.').pop().toLowerCase();
            if (!zipEntry.dir && MIME_BY_EXT[extension]) {
                imageFiles.push({
                    entry: zipEntry,
                    name: zipEntry.name,
                    mime: MIME_BY_EXT[extension],
                    isGif: extension === 'gif'
                });
            }
        });

        if (imageFiles.length === 0) {
            throw new Error('No valid image files found in ZIP');
        }

        // Ordina per nome: l'ID di ogni carta è l'indice nell'ordine alfabetico,
        // così ricaricando lo stesso ZIP gli ID restano stabili
        imageFiles.sort((a, b) => a.name.localeCompare(b.name));
        imageFiles.forEach((f, i) => { f.id = i; });

        // Libera la memoria delle immagini precedenti (Set: gli URL possono essere condivisi)
        new Set([...Object.values(gameState.cardImages), ...Object.values(gameState.originalGifs || {})]).forEach(url => {
            try { URL.revokeObjectURL(url); } catch (e) { /* ignora */ }
        });

        gameState.cardImages = {};
        gameState.availableCardIds = [];
        gameState.originalGifs = {};
        gameState.pullCounts = {};

        // Elabora in ORDINE CASUALE: così le GIF del carosello cambiano a ogni upload
        const processOrder = shuffleArray(imageFiles);
        const total = processOrder.length;
        let done = 0;
        updateLoadingProgress(0, total);

        // Come nelle altre app: objectURL diretto sul blob, nessuna rielaborazione canvas
        await runWithConcurrency(processOrder, 6, async (item) => {
            try {
                const blob = await item.entry.async('blob');
                const url = URL.createObjectURL(new Blob([blob], { type: item.mime }));

                gameState.cardImages[item.id] = url;
                if (item.isGif) {
                    gameState.originalGifs[item.id] = url;
                    carouselAddCandidate(url);
                }

                gameState.availableCardIds.push(item.id);
            } catch (e) {
                console.error(`Error processing image ${item.name}:`, e);
            } finally {
                done++;
                updateLoadingProgress(done, total);
            }
        });

        if (gameState.availableCardIds.length === 0) {
            throw new Error('Failed to load any images');
        }

        event.target.value = '';
        saveGameState();
        hideLoadingOverlay();
        showToast(`Loaded ${gameState.availableCardIds.length} card images!`);
        updateUI();

    } catch (error) {
        console.error('Error processing zip:', error);
        hideLoadingOverlay();
        alert(`Error loading cards: ${error.message}`);
        event.target.value = '';
    }
}

/*[fine]*/
/*==================================================
 SEZIONE 6: LOGICA DEL GACHA [riga]
//[metti]  SEZIONE 5: LOGICA DEL GACHA
===================================================*/
async function pullCard() {
    if (gameState.points < 10) {
        alert('Not enough points!');
        return;
    }

    /*[via]*/
    if (gameState.availableCardIds.length === 0) {
        alert('No cards available to pull! Please load some cards first.');
        return;
    }
    /*[fine]*/

    gameState.points -= 10;

    const newCard = generateCard();

    if (!gameState.pullCounts[newCard.id]) {
        gameState.pullCounts[newCard.id] = 1;
    } else {
        gameState.pullCounts[newCard.id]++;
    }

    const currentPullCount = gameState.pullCounts[newCard.id];

    await addCardToCollection(newCard, currentPullCount);

    saveGameState();
    updateUI();

    return newCard;
}

async function autoPullCards() {
    const pullCount = Math.floor(gameState.points / 10);

    for (let i = 0; i < pullCount; i++) {
        await pullCard();
    }
}

function generateCard() {
    const randomIndex = Math.floor(Math.random() * gameState.availableCardIds.length);
    const id = gameState.availableCardIds[randomIndex];

    return {
        id: id,
        //[metti] level: determineCardLevel()
        level: determineCardLevel(), /*[riga]*/
        imageUrl: gameState.cardImages[id] /*[riga]*/
    };
}

function determineCardLevel() {
    const rand = Math.random() * 100;
    if (rand < 5) return 1;  // 5% chance
    if (rand < 30) return 2; // 25% chance
    if (rand < 70) return 3; // 40% chance
    if (rand < 95) return 4; // 25% chance
    return 5;                // 5% chance
}

async function addCardToCollection(newCard, pullCount) {
    const existingCard = gameState.cards.find(card => card.id === newCard.id);

    let finalLevel;
    if (existingCard) {
        const levelIncrease = Math.min(determineCardLevel(), 5);
        existingCard.level = Math.min(existingCard.level + levelIncrease, 99);
        finalLevel = existingCard.level;
    } else {
        gameState.cards.push(newCard);
        finalLevel = newCard.level;
    }

    /*[via]*/
    // Se la carta è una GIF, avvia l'animazione a tutto schermo
    if (gameState.originalGifs[newCard.id]) {
        await playFullscreenAnimation(newCard.id, finalLevel, pullCount);
    }
    /*[fine]*/
}

/*==================================================
 SEZIONE 7: LOGICA DEL GIOCO [riga]
//[metti]  SEZIONE 6: LOGICA DEL GIOCO
===================================================*/
function startNewGame() {
    if (gameState.cards.length < 2) {
        alert('You need at least 2 cards to play!');
        return;
    }

    resetGameRound();
    dealInitialHand();
    generateTargetNumber();
    updateUI();
}

function resetGameRound() {
    gameState.currentTotal = 0;
    gameState.hand = [];
    gameState.deck = [...gameState.cards];
    gameState.movesPlayed = 0;
}

function generateTargetNumber() {
    const totalLevels = gameState.cards.reduce((sum, card) => sum + card.level, 0);
    gameState.targetNumber = Math.floor(Math.random() * totalLevels) + 1;
}

function dealInitialHand() {
    for (let i = 0; i < 2; i++) {
        if (gameState.deck.length > 0) {
            drawCard();
        }
    }
}

function drawCard() {
    if (gameState.deck.length === 0) {
        return;
    }

    const randomIndex = Math.floor(Math.random() * gameState.deck.length);
    const card = gameState.deck.splice(randomIndex, 1)[0];
    gameState.hand.push(card);
}

async function checkWinCondition() {
    if (gameState.currentTotal === gameState.targetNumber) {
        const totalCards = gameState.cards.length;
        if (gameState.movesPlayed === totalCards) {
            // Bonus per vittoria perfetta
            const perfectWinBonus = gameState.cards.length;
            gameState.points += perfectWinBonus;
            alert(`Perfect finish! You won using exactly all your cards! Bonus: ${perfectWinBonus} points!`);
        } else {
            const pointsEarned = gameState.deck.length + gameState.hand.length;
            gameState.points += pointsEarned;
            alert(`You won! Earned ${pointsEarned} points!`);
        }

        // Effettua automaticamente le estrazioni possibili
        await autoPullCards();

        startNewGame();
        return true;
    } else {
        // Tutte le carte usate senza raggiungere il target
        if (gameState.movesPlayed === gameState.cards.length) {
            const oldPoints = gameState.points;
            gameState.points = Math.floor(gameState.points / 2);
            const lostPoints = oldPoints - gameState.points;
            alert(`Game Over! You lost ${lostPoints} points!`);
            startNewGame();
            return false;
        }
    }
    return false;
}

/*==================================================
 SEZIONE 8: GESTIONE DEL GIOCO [riga]
//[metti]  SEZIONE 7: GESTIONE DEL GIOCO
===================================================*/
let selectedOperation = null;

function handleCardPlay(card) {
    if (selectedOperation) {
        performOperation(selectedOperation, card);
    }
}

function selectOperation(operation) {
    if (selectedOperation === operation) {
        deselectOperation();
        return;
    }

    deselectOperation();

    selectedOperation = operation;
    const button = document.querySelector(`#${operation}Button`);
    button.classList.add('selected');
}

function deselectOperation() {
    if (selectedOperation) {
        const button = document.querySelector(`#${selectedOperation}Button`);
        button.classList.remove('selected');
        selectedOperation = null;
    }
}

function switchMode(mode) {
    document.querySelectorAll('.mode').forEach(el => {
        el.classList.remove('active');
    });

    if (mode === 'gacha') {
        document.getElementById('gachaMode').classList.add('active');
        document.getElementById('gachaModeSwitch').classList.add('active');
        document.getElementById('gameModeSwitch').classList.remove('active');
        updateUI();
    } else if (mode === 'game') {
        document.getElementById('gameMode').classList.add('active');
        document.getElementById('gachaModeSwitch').classList.remove('active');
        document.getElementById('gameModeSwitch').classList.add('active');
        startNewGame();
    }
}

function performOperation(operation, card) {
    let newTotal;
    let isValid = true;

    switch(operation) {
        case 'add':
            newTotal = gameState.currentTotal + card.level;
            break;
        case 'subtract':
            newTotal = gameState.currentTotal - card.level;
            break;
        case 'multiply':
            newTotal = gameState.currentTotal * card.level;
            break;
        case 'divide':
            if (gameState.currentTotal % card.level !== 0) {
                alert('Division must result in a whole number!');
                isValid = false;
            } else {
                newTotal = gameState.currentTotal / card.level;
            }
            break;
    }

    if (isValid && newTotal >= 0) {
        const cardIndex = gameState.hand.indexOf(card);

        gameState.hand.splice(cardIndex, 1);

        // Pesca una nuova carta nella stessa posizione se disponibile
        if (gameState.deck.length > 0) {
            const randomIndex = Math.floor(Math.random() * gameState.deck.length);
            const newCard = gameState.deck.splice(randomIndex, 1)[0];
            gameState.hand.splice(cardIndex, 0, newCard);
        }

        gameState.currentTotal = newTotal;
        gameState.movesPlayed++;

        deselectOperation();
        updateUI();
        saveGameState();

        if (gameState.deck.length === 0 && gameState.hand.length === 0) {
            checkWinCondition();
        }
    } else if (newTotal < 0) {
        alert('Total cannot be negative!');
    }
}

/*==================================================
 SEZIONE 9: GESTIONE EVENTI [riga]
//[metti]  SEZIONE 8: GESTIONE EVENTI
===================================================*/
function setupEventListeners() {
    // Pull card
    const pullButton = document.getElementById('pullButton');
    pullButton.addEventListener('click', pullCard);
    pullButton.addEventListener('touchend', (e) => {
        e.preventDefault();
        pullCard();
    });

    // Show/Hide Cards (superiore)
    const showCardsButton = document.getElementById('showCardsButton');
    showCardsButton.addEventListener('click', toggleCardCollection);
    showCardsButton.addEventListener('touchend', (e) => {
        e.preventDefault();
        toggleCardCollection();
    });

    // Hide Cards (inferiore)
    const bottomHideButton = document.getElementById('bottomHideCardsButton');
    bottomHideButton.addEventListener('click', toggleCardCollection);
    bottomHideButton.addEventListener('touchend', (e) => {
        e.preventDefault();
        toggleCardCollection();
    });

    // Check Win
    const checkWinButton = document.getElementById('checkWinButton');
    checkWinButton.addEventListener('click', checkWinCondition);
    checkWinButton.addEventListener('touchend', (e) => {
        e.preventDefault();
        checkWinCondition();
    });

    // Reset
    const resetButton = document.getElementById('resetButton');
    resetButton.addEventListener('click', resetGameState);
    resetButton.addEventListener('touchend', (e) => {
        e.preventDefault();
        resetGameState();
    });

    // Switch modalità (il touch del gacha switch è gestito dal press-and-hold)
    const gachaModeSwitch = document.getElementById('gachaModeSwitch');
    const gameModeSwitch = document.getElementById('gameModeSwitch');

    gachaModeSwitch.addEventListener('click', () => switchMode('gacha'));

    gameModeSwitch.addEventListener('click', () => switchMode('game'));
    gameModeSwitch.addEventListener('touchend', (e) => {
        e.preventDefault();
        switchMode('game');
    });

    // Operatori
    const operations = {
        'addButton': 'add',
        'subtractButton': 'subtract',
        'multiplyButton': 'multiply',
        'divideButton': 'divide'
    };

    Object.entries(operations).forEach(([buttonId, operation]) => {
        const button = document.getElementById(buttonId);

        button.addEventListener('click', (e) => {
            e.stopPropagation();
            selectOperation(operation);
        });
        button.addEventListener('touchend', (e) => {
            e.preventDefault();
            e.stopPropagation();
            selectOperation(operation);
        });
    });

    /*[via]*/
    // Tap sull'overlay fullscreen = salta l'animazione
    const overlay = document.querySelector('.fullscreen-overlay');
    overlay.addEventListener('click', skipCurrentAnimation);
    overlay.addEventListener('touchend', (e) => {
        e.preventDefault();
        skipCurrentAnimation();
    });
    /*[fine]*/
}
