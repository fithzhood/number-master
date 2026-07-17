/*==================================================
 SEZIONE 1: STATO DEL GIOCO E INIZIALIZZAZIONE
===================================================*/
let gameState = {
    points: null,
    cards: [],
    currentTotal: 0,
    targetNumber: 0,
    hand: [],
    deck: [],
    cardImages: {},
    originalGifs: {},
    availableCardIds: [],
    movesPlayed: 0,
    isCollectionVisible: false,
    pullCounts: {} // Quante volte ogni ID è stato estratto
};

let pressTimer;

function isCapacitorNative() {
    return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
}

document.addEventListener('DOMContentLoaded', () => {
    if (isCapacitorNative()) document.body.classList.add('capacitor');
    loadGameState();
    updateUI();
    setupEventListeners();
    setupGachaModeHoldListener();
    setupEasterEgg();
});

// Setup del listener per il press and hold su Gacha Mode (upload ZIP)
function setupGachaModeHoldListener() {
    const gachaModeBtn = document.getElementById('gachaModeSwitch');

    let zipUpload = document.getElementById('zipUpload');
    if (!zipUpload) {
        zipUpload = document.createElement('input');
        zipUpload.type = 'file';
        zipUpload.id = 'zipUpload';
        zipUpload.accept = '.zip';
        zipUpload.style.display = 'none';
        document.body.appendChild(zipUpload);
    }

    function handlePressStart(e) {
        if (e.type === 'touchstart') {
            e.preventDefault();
        }
        pressTimer = setTimeout(() => {
            zipUpload.click();
            gachaModeBtn.classList.remove('uploading');
        }, 3000);
        gachaModeBtn.classList.add('uploading');
    }

    function handlePressEnd(e) {
        if (e.type === 'touchend' || e.type === 'touchcancel') {
            e.preventDefault();
        }
        clearTimeout(pressTimer);
        pressTimer = null;
        gachaModeBtn.classList.remove('uploading');

        if (e.type !== 'mouseleave') {
            switchMode('gacha');
        }
    }

    gachaModeBtn.addEventListener('mousedown', handlePressStart);
    gachaModeBtn.addEventListener('mouseup', handlePressEnd);
    gachaModeBtn.addEventListener('mouseleave', handlePressEnd);
    gachaModeBtn.addEventListener('touchstart', handlePressStart, { passive: false });
    gachaModeBtn.addEventListener('touchend', handlePressEnd, { passive: false });
    gachaModeBtn.addEventListener('touchcancel', handlePressEnd, { passive: false });

    zipUpload.addEventListener('change', handleZipUpload);
}

/*==================================================
 SEZIONE 1b: EASTER EGG (+100 punti)
 Triplo tap sul titolo dell'app — nessun indizio visivo
===================================================*/
function setupEasterEgg() {
    const title = document.getElementById('appTitle');
    let tapCount = 0;
    let tapTimer = null;

    title.addEventListener('click', () => {
        tapCount++;
        clearTimeout(tapTimer);

        if (tapCount >= 3) {
            tapCount = 0;
            gameState.points += 100;
            saveGameState();
            updateUI();

            const pill = document.getElementById('pointsDisplayContainer');
            pill.classList.remove('bump');
            void pill.offsetWidth; // restart dell'animazione
            pill.classList.add('bump');
            showToast('✨ Secret bonus! +100 points');
        } else {
            tapTimer = setTimeout(() => { tapCount = 0; }, 600);
        }
    });
}

/*==================================================
 SEZIONE 1c: TOAST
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
    const savedState = localStorage.getItem('numberMasterState');

    if (savedState) {
        try {
            const loadedState = JSON.parse(savedState);
            const points = loadedState.points ?? 80;

            // Preserva le immagini già caricate in memoria
            const existingImages = gameState.cardImages || {};
            const existingIds = gameState.availableCardIds || [];
            const existingGifs = gameState.originalGifs || {};

            gameState = {
                points: points,
                cards: loadedState.cards || [],
                currentTotal: loadedState.currentTotal || 0,
                targetNumber: loadedState.targetNumber || 0,
                hand: loadedState.hand || [],
                deck: loadedState.deck || [],
                cardImages: existingImages,
                availableCardIds: existingIds,
                movesPlayed: loadedState.movesPlayed || 0,
                originalGifs: existingGifs,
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
        cardImages: {}, // Non salvare le immagini (blob URL non persistibili)
        availableCardIds: gameState.availableCardIds,
        movesPlayed: gameState.movesPlayed,
        isCollectionVisible: gameState.isCollectionVisible,
        pullCounts: gameState.pullCounts
    };

    localStorage.setItem('numberMasterState', JSON.stringify(stateToSave));
}

function initializeNewGameState() {
    // Preserva le immagini già caricate in memoria
    const existingImages = gameState.cardImages || {};
    const existingIds = gameState.availableCardIds || [];
    const existingGifs = gameState.originalGifs || {};

    gameState = {
        points: 80,
        cards: [],
        currentTotal: 0,
        targetNumber: 0,
        hand: [],
        deck: [],
        cardImages: existingImages,
        availableCardIds: existingIds,
        movesPlayed: 0,
        originalGifs: existingGifs,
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
        localStorage.removeItem('numberMasterState');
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

    // Formato: (mazzo + mano)/totale carte/totale GIF caricate
    const cardsInPlay = gameState.deck.length + gameState.hand.length;
    const totalCards = gameState.cards.length;
    const totalGifs = Object.keys(gameState.originalGifs || {}).length;

    document.getElementById('deckCount').textContent = `${cardsInPlay}/${totalCards}/${totalGifs}`;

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
    div.innerHTML = `
        ${gameState.cardImages[card.id] ? `<img src="${gameState.cardImages[card.id]}" class="card-image" alt="Card ${card.id}">` : ''}
        <div class="card-level">${card.level}</div>
        <div class="card-id">#${card.id}</div>
    `;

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

// Estrae il primo frame di una GIF come immagine statica (PNG)
async function makeStaticFrame(blob) {
    let bitmap;
    try {
        bitmap = await createImageBitmap(blob);
    } catch (e) {
        // Fallback per browser senza createImageBitmap
        return await makeStaticFrameLegacy(blob);
    }

    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext('2d').drawImage(bitmap, 0, 0);
    bitmap.close();

    return await new Promise((resolve, reject) => {
        canvas.toBlob(staticBlob => {
            if (staticBlob) resolve(URL.createObjectURL(staticBlob));
            else reject(new Error('Canvas toBlob failed'));
        }, 'image/png');
    });
}

async function makeStaticFrameLegacy(blob) {
    const tempUrl = URL.createObjectURL(blob);
    try {
        return await new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                canvas.getContext('2d').drawImage(img, 0, 0);
                canvas.toBlob(staticBlob => {
                    if (staticBlob) resolve(URL.createObjectURL(staticBlob));
                    else reject(new Error('Canvas toBlob failed'));
                }, 'image/png');
            };
            img.onerror = () => reject(new Error('Failed to load image'));
            img.src = tempUrl;
        });
    } finally {
        URL.revokeObjectURL(tempUrl);
    }
}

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
        const validImageExtensions = ['jpg', 'jpeg', 'png', 'gif'];
        const imageFiles = [];
        zipContent.forEach((relativePath, zipEntry) => {
            const extension = zipEntry.name.split('.').pop().toLowerCase();
            if (!zipEntry.dir && validImageExtensions.includes(extension)) {
                imageFiles.push({
                    entry: zipEntry,
                    name: zipEntry.name,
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

        // Libera la memoria delle immagini precedenti
        [...Object.values(gameState.cardImages), ...Object.values(gameState.originalGifs || {})].forEach(url => {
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

        await runWithConcurrency(processOrder, 6, async (item) => {
            try {
                const blob = await item.entry.async('blob');

                if (item.isGif) {
                    const gifUrl = URL.createObjectURL(blob);
                    gameState.originalGifs[item.id] = gifUrl;
                    gameState.cardImages[item.id] = await makeStaticFrame(blob);
                    carouselAddCandidate(gifUrl);
                } else {
                    gameState.cardImages[item.id] = URL.createObjectURL(blob);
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

/*==================================================
 SEZIONE 6: LOGICA DEL GACHA
===================================================*/
async function pullCard() {
    if (gameState.points < 10) {
        alert('Not enough points!');
        return;
    }

    if (gameState.availableCardIds.length === 0) {
        alert('No cards available to pull! Please load some cards first.');
        return;
    }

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
        level: determineCardLevel(),
        imageUrl: gameState.cardImages[id]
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

    // Se la carta è una GIF, avvia l'animazione a tutto schermo
    if (gameState.originalGifs[newCard.id]) {
        await playFullscreenAnimation(newCard.id, finalLevel, pullCount);
    }
}

/*==================================================
 SEZIONE 7: LOGICA DEL GIOCO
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
 SEZIONE 8: GESTIONE DEL GIOCO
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
 SEZIONE 9: GESTIONE EVENTI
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

    // Tap sull'overlay fullscreen = salta l'animazione
    const overlay = document.querySelector('.fullscreen-overlay');
    overlay.addEventListener('click', skipCurrentAnimation);
    overlay.addEventListener('touchend', (e) => {
        e.preventDefault();
        skipCurrentAnimation();
    });
}
