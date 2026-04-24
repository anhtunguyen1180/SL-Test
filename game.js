// ===== PERFORMANCE OPTIMIZATION UTILITIES =====
// Throttle function to limit function execution frequency
function throttle(func, limit) {
    let inThrottle;
    return function(...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// Debounce function to delay function execution
function debounce(func, delay) {
    let timeoutId;
    return function(...args) {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => func.apply(this, args), delay);
    };
}

// ===== END PERFORMANCE UTILITIES =====

// Custom popup-based alert (thay thế alert() mặc định)
function showCustomAlert(message, duration = 2200) {
    let container = document.getElementById('custom-alert-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'custom-alert-container';
        container.style.position = 'fixed';
        container.style.bottom = '20px';
        container.style.left = '50%';
        container.style.transform = 'translateX(-50%)';
        container.style.zIndex = '100000';
        container.style.display = 'flex';
        container.style.flexDirection = 'column';
        container.style.alignItems = 'center';
        container.style.gap = '8px';
        document.body.appendChild(container);
    }

    const alertEl = document.createElement('div');
    alertEl.className = 'custom-popup-alert';
    alertEl.innerHTML = String(message).replace(/\n/g, '<br>');

    container.appendChild(alertEl);
    setTimeout(() => {
        alertEl.style.opacity = '0';
        setTimeout(() => alertEl.remove(), 300);
    }, duration);
}

// replace global alert with our custom popup
window.alert = showCustomAlert;

// helper to create combat entities (players, enemies, commanders)
function createEntity(name, STR, PER, ATK, hp, EnemyDefense=0) {
    return { name, STR, PER, ATK, hp, EnemyDefense };
}

// ========== DAILY QUESTS SYSTEM ==========

// Get current date in GMT+7 (YYYY-MM-DD)
function getCurrentDateGMT7() {
    const now = new Date();
    const gmt7 = new Date(now.getTime() + (7 * 60 * 60 * 1000));
    return gmt7.toISOString().split('T')[0];
}

// Check and reset daily quests if needed
function checkAndResetDailyQuests() {
    const today = getCurrentDateGMT7();
    if (gameState.dailyQuests.lastResetDate !== today) {
        gameState.dailyQuests.lastResetDate = today;
        gameState.dailyQuests.progress = {
            pushups: 0,
            situps: 0,
            squats: 0
        };
        gameState.dailyQuests.completed = false;
        gameState.dailyQuests.rewardClaimed = false;
        // Re-enable the button
        enableDailyQuestButton();
    }
}

// Increment progress for a quest
function incrementQuestProgress(questType) {
    if (gameState.dailyQuests.progress[questType] < 25) {
        gameState.dailyQuests.progress[questType]++;
        
        // Check if all quests are completed
        const allCompleted = Object.values(gameState.dailyQuests.progress).every(p => p >= 25);
        if (allCompleted && !gameState.dailyQuests.completed) {
            gameState.dailyQuests.completed = true;
            completeDailyQuest();
        } else {
            updateDailyQuestModal();
        }
    }
}

// Complete daily quest and show reward selection
function completeDailyQuest() {
    // Ensure quest UI reflects completion, then hide it before showing rewards.
    updateDailyQuestModal();
    closeDailyQuestModal();

    // Show reward selection modal directly (no victory modal for quests)
    showRewardSelectionModal();
}

// Select a quest
function selectDailyQuest(questType) {
    if (gameState.dailyQuests.selectedQuest === null) {
        gameState.dailyQuests.selectedQuest = questType;
        updateDailyQuestModal();
    }
}

// Select reward for daily quest completion
function selectDailyQuestReward(rewardType) {
    gameState.battle.pendingReward = {
        type: 'exp', // dummy
        expReward: 0,
        goldReward: 0,
        shadowFragments: 0,
        isQuest: true,
        selectedReward: rewardType // 'recovery', 'ability', 'lootbox'
    };
    
    // Close selection modal and show reward confirmation modal
    closeRewardSelectionModal();
    showRewardModal();
}

// Create reward selection modal
function createRewardSelectionModal() {
    const modal = document.createElement('div');
    modal.id = 'reward-selection-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="battle-panel reward-panel">
            <button class="status-close" id="close-reward-selection-panel">×</button>
            <div class="status-title">CHỌN PHẦN THƯỞNG</div>
            <div class="reward-subtitle">Bạn đã hoàn thành tất cả nhiệm vụ hàng ngày!</div>
            <div class="reward-options" id="reward-options">
                <div class="reward-option" onclick="selectDailyQuestReward('recovery')">
                    <div class="reward-icon">❤️</div>
                    <div class="reward-name">Full Recovery</div>
                    <div class="reward-desc">HP/MP đầy</div>
                </div>
                <div class="reward-option" onclick="selectDailyQuestReward('ability')">
                    <div class="reward-icon">⚡</div>
                    <div class="reward-name">+3 Ability Points</div>
                    <div class="reward-desc">Tăng điểm kỹ năng</div>
                </div>
                <div class="reward-option" onclick="selectDailyQuestReward('lootbox')">
                    <div class="reward-icon">🎁</div>
                    <div class="reward-name">Random Loot Box</div>
                    <div class="reward-desc">Hộp quà ngẫu nhiên</div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    
    document.getElementById('close-reward-selection-panel').addEventListener('click', closeRewardSelectionModal);
    
    const panel = modal.querySelector('.battle-panel');
    panel.addEventListener('click', e => e.stopPropagation());
    
    return modal;
}

function showRewardSelectionModal() {
    let modal = document.getElementById('reward-selection-modal');
    if (!modal) modal = createRewardSelectionModal();
    
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeRewardSelectionModal() {
    const modal = document.getElementById('reward-selection-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// Create daily quest modal
function createDailyQuestModal() {
    const modal = document.createElement('div');
    modal.id = 'daily-quest-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="battle-panel daily-quest-panel">
            <button class="status-close" id="close-daily-quest-panel">×</button>
            <div class="status-title">DAILY QUESTS</div>
            <div class="daily-quests-list" id="daily-quests-list"></div>
        </div>
    `;
    document.body.appendChild(modal);
    
    document.getElementById('close-daily-quest-panel').addEventListener('click', closeDailyQuestModal);
    
    const panel = modal.querySelector('.battle-panel');
    panel.addEventListener('click', e => e.stopPropagation());
    
    return modal;
}

// Open daily quest modal
function openDailyQuestModal() {
    checkAndResetDailyQuests();
    
    // Only lock if reward has been claimed
    if (gameState.dailyQuests.rewardClaimed) {
        alert('Bạn đã nhận thưởng hôm nay!');
        return;
    }
    
    // If quest is completed but reward not claimed, show reward selection
    if (gameState.dailyQuests.completed) {
        showRewardSelectionModal();
        return;
    }
    
    let modal = document.getElementById('daily-quest-modal');
    if (!modal) modal = createDailyQuestModal();
    
    updateDailyQuestModal();
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

// Close daily quest modal
function closeDailyQuestModal() {
    const modal = document.getElementById('daily-quest-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// Update daily quest modal display
function updateDailyQuestModal() {
    const container = document.getElementById('daily-quests-list');
    if (!container) return;
    
    const quests = [
        { key: 'pushups', name: 'Push-ups', icon: '💪' },
        { key: 'situps', name: 'Sit-ups', icon: '🏃' },
        { key: 'squats', name: 'Squats', icon: '🧘' }
    ];
    
    let html = '';
    quests.forEach(quest => {
        const progress = gameState.dailyQuests.progress[quest.key];
        const isCompleted = progress >= 25;
        const progressPercent = Math.min(100, Math.round((progress / 25) * 100));
        
        html += `
            <div class="quest-item ${isCompleted ? 'completed' : 'active'}">
                <div class="quest-icon">${quest.icon}</div>
                <div class="quest-info">
                    <div class="quest-name">${quest.name}</div>
                    <div class="quest-progress-bar">
                        <div class="quest-progress-fill" style="width: ${progressPercent}%"></div>
                    </div>
                    <div class="quest-progress">${progress}/25</div>
                </div>
                <button class="quest-increment" onclick="incrementQuestProgress('${quest.key}')" ${isCompleted ? 'disabled' : ''}>+</button>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// Disable daily quest button after completion
function disableDailyQuestButton() {
    const questTile = document.querySelector('.dungeon-tile.dungeon-quest');
    if (questTile) {
        questTile.classList.add('disabled');
        questTile.style.pointerEvents = 'none';
        questTile.style.opacity = '0.5';
        // Update the description
        const desc = questTile.querySelector('.dungeon-desc');
        if (desc) desc.textContent = 'Đã hoàn thành hôm nay';
    }
}

// Start countdown timer for daily quest reset
function startDailyQuestCountdown() {
    const questTile = document.querySelector('.dungeon-tile.dungeon-quest');
    if (!questTile) return;

    const countdownEl = document.createElement('div');
    countdownEl.id = 'daily-quest-countdown';
    countdownEl.style.fontSize = '10px';
    countdownEl.style.color = '#b8def8';
    countdownEl.style.textAlign = 'center';
    countdownEl.style.marginTop = '5px';

    // Insert after the desc
    const desc = questTile.querySelector('.dungeon-desc');
    if (desc) desc.insertAdjacentElement('afterend', countdownEl);

    function updateCountdown() {
        const now = new Date();
        const gmt7 = new Date(now.getTime() + (7 * 60 * 60 * 1000));
        const tomorrow = new Date(gmt7);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);

        const timeLeft = tomorrow - gmt7;
        if (timeLeft <= 0) {
            // Reset happened
            enableDailyQuestButton();
            return;
        }

        const hours = Math.floor(timeLeft / (1000 * 60 * 60));
        const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

        countdownEl.textContent = `Reset: ${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

        setTimeout(updateCountdown, 1000);
    }

    updateCountdown();
}

// Enable daily quest button (called on reset)
function enableDailyQuestButton() {
    const questTile = document.querySelector('.dungeon-tile.dungeon-quest');
    if (questTile) {
        questTile.classList.remove('disabled');
        questTile.style.pointerEvents = 'auto';
        questTile.style.opacity = '1';
        // Update the description
        const desc = questTile.querySelector('.dungeon-desc');
        if (desc) desc.textContent = 'Daily Missions';
    }

    // Remove countdown
    const countdownEl = document.getElementById('daily-quest-countdown');
    if (countdownEl) countdownEl.remove();
}
// System to evaluate hunter/monster power levels based on game progression

// Rank and Level mapping
const rankTable = {
    'E': { minLv: 1, maxLv: 10, rankName: 'E-Rank' },
    'D': { minLv: 11, maxLv: 20, rankName: 'D-Rank' },
    'C': { minLv: 21, maxLv: 30, rankName: 'C-Rank' },
    'B': { minLv: 31, maxLv: 40, rankName: 'B-Rank' },
    'A-Low': { minLv: 41, maxLv: 50, rankName: 'Low A-Rank' },
    'A-Mid': { minLv: 51, maxLv: 60, rankName: 'Mid A-Rank' },
    'A-High': { minLv: 61, maxLv: 70, rankName: 'High A-Rank' },
    'S-Low': { minLv: 71, maxLv: 80, rankName: 'Low S-Rank' },
    'S-Mid': { minLv: 81, maxLv: 90, rankName: 'Mid S-Rank' },
    'S-High': { minLv: 91, maxLv: 100, rankName: 'High S-Rank' },
    'S-Top10': { minLv: 101, maxLv: 110, rankName: 'Top 10 S-Rank' },
    'National': { minLv: 111, maxLv: 150, rankName: 'National-level' }
};

// Base stats for each level (STR, AGI, PER, VIT, INT)
const baseLevelStats = {
    // E-Rank (Lv 1-10)
    1: { str: 10, agi: 10, per: 10, vit: 10, int: 10 },
    2: { str: 12, agi: 11, per: 11, vit: 11, int: 11 },
    3: { str: 14, agi: 12, per: 12, vit: 12, int: 12 },
    4: { str: 16, agi: 13, per: 13, vit: 13, int: 13 },
    5: { str: 18, agi: 14, per: 14, vit: 14, int: 14 },
    6: { str: 20, agi: 15, per: 15, vit: 15, int: 15 },
    7: { str: 22, agi: 16, per: 16, vit: 16, int: 16 },
    8: { str: 24, agi: 17, per: 17, vit: 17, int: 17 },
    9: { str: 26, agi: 18, per: 18, vit: 18, int: 18 },
    10: { str: 28, agi: 19, per: 19, vit: 19, int: 19 },
    // D-Rank (Lv 11-20)
    11: { str: 30, agi: 20, per: 20, vit: 20, int: 20 },
    12: { str: 32, agi: 21, per: 21, vit: 21, int: 21 },
    13: { str: 34, agi: 22, per: 22, vit: 22, int: 22 },
    14: { str: 36, agi: 23, per: 23, vit: 23, int: 23 },
    15: { str: 38, agi: 24, per: 24, vit: 24, int: 24 },
    16: { str: 40, agi: 25, per: 25, vit: 25, int: 25 },
    17: { str: 42, agi: 26, per: 26, vit: 26, int: 26 },
    18: { str: 44, agi: 27, per: 27, vit: 27, int: 27 },
    19: { str: 46, agi: 28, per: 28, vit: 28, int: 28 },
    20: { str: 48, agi: 29, per: 29, vit: 29, int: 29 },
    // C-Rank (Lv 21-30)
    21: { str: 50, agi: 30, per: 30, vit: 30, int: 30 },
    22: { str: 52, agi: 31, per: 31, vit: 31, int: 31 },
    23: { str: 54, agi: 32, per: 32, vit: 32, int: 32 },
    24: { str: 56, agi: 33, per: 33, vit: 33, int: 33 },
    25: { str: 58, agi: 34, per: 34, vit: 34, int: 34 },
    26: { str: 60, agi: 35, per: 35, vit: 35, int: 35 },
    27: { str: 62, agi: 36, per: 36, vit: 36, int: 36 },
    28: { str: 64, agi: 37, per: 37, vit: 37, int: 37 },
    29: { str: 66, agi: 38, per: 38, vit: 38, int: 38 },
    30: { str: 68, agi: 39, per: 39, vit: 39, int: 39 },
    // B-Rank (Lv 31-40)
    31: { str: 70, agi: 40, per: 40, vit: 40, int: 40 },
    32: { str: 72, agi: 41, per: 41, vit: 41, int: 41 },
    33: { str: 74, agi: 42, per: 42, vit: 42, int: 42 },
    34: { str: 76, agi: 43, per: 43, vit: 43, int: 43 },
    35: { str: 78, agi: 44, per: 44, vit: 44, int: 44 },
    36: { str: 80, agi: 45, per: 45, vit: 45, int: 45 },
    37: { str: 82, agi: 46, per: 46, vit: 46, int: 46 },
    38: { str: 84, agi: 47, per: 47, vit: 47, int: 47 },
    39: { str: 86, agi: 48, per: 48, vit: 48, int: 48 },
    40: { str: 88, agi: 49, per: 49, vit: 49, int: 49 },
    // Low A-Rank (Lv 41-50)
    41: { str: 90, agi: 50, per: 50, vit: 50, int: 50 },
    42: { str: 92, agi: 51, per: 51, vit: 51, int: 51 },
    43: { str: 94, agi: 52, per: 52, vit: 52, int: 52 },
    44: { str: 96, agi: 53, per: 53, vit: 53, int: 53 },
    45: { str: 98, agi: 54, per: 54, vit: 54, int: 54 },
    46: { str: 100, agi: 55, per: 55, vit: 55, int: 55 },
    47: { str: 102, agi: 56, per: 56, vit: 56, int: 56 },
    48: { str: 104, agi: 57, per: 57, vit: 57, int: 57 },
    49: { str: 106, agi: 58, per: 58, vit: 58, int: 58 },
    50: { str: 108, agi: 59, per: 59, vit: 59, int: 59 },
    // Mid A-Rank (Lv 51-60)
    51: { str: 110, agi: 60, per: 60, vit: 60, int: 60 },
    52: { str: 112, agi: 61, per: 61, vit: 61, int: 61 },
    53: { str: 114, agi: 62, per: 62, vit: 62, int: 62 },
    54: { str: 116, agi: 63, per: 63, vit: 63, int: 63 },
    55: { str: 118, agi: 64, per: 64, vit: 64, int: 64 },
    56: { str: 120, agi: 65, per: 65, vit: 65, int: 65 },
    57: { str: 122, agi: 66, per: 66, vit: 66, int: 66 },
    58: { str: 124, agi: 67, per: 67, vit: 67, int: 67 },
    59: { str: 126, agi: 68, per: 68, vit: 68, int: 68 },
    60: { str: 128, agi: 69, per: 69, vit: 69, int: 69 },
    // High A-Rank (Lv 61-70)
    61: { str: 130, agi: 70, per: 70, vit: 70, int: 70 },
    62: { str: 132, agi: 71, per: 71, vit: 71, int: 71 },
    63: { str: 134, agi: 72, per: 72, vit: 72, int: 72 },
    64: { str: 136, agi: 73, per: 73, vit: 73, int: 73 },
    65: { str: 138, agi: 74, per: 74, vit: 74, int: 74 },
    66: { str: 140, agi: 75, per: 75, vit: 75, int: 75 },
    67: { str: 142, agi: 76, per: 76, vit: 76, int: 76 },
    68: { str: 144, agi: 77, per: 77, vit: 77, int: 77 },
    69: { str: 146, agi: 78, per: 78, vit: 78, int: 78 },
    70: { str: 148, agi: 79, per: 79, vit: 79, int: 79 },
    // Low S-Rank (Lv 71-80)
    71: { str: 150, agi: 80, per: 80, vit: 80, int: 80 },
    72: { str: 152, agi: 81, per: 81, vit: 81, int: 81 },
    73: { str: 154, agi: 82, per: 82, vit: 82, int: 82 },
    74: { str: 156, agi: 83, per: 83, vit: 83, int: 83 },
    75: { str: 158, agi: 84, per: 84, vit: 84, int: 84 },
    76: { str: 160, agi: 85, per: 85, vit: 85, int: 85 },
    77: { str: 162, agi: 86, per: 86, vit: 86, int: 86 },
    78: { str: 164, agi: 87, per: 87, vit: 87, int: 87 },
    79: { str: 166, agi: 88, per: 88, vit: 88, int: 88 },
    80: { str: 168, agi: 89, per: 89, vit: 89, int: 89 },
    // Mid S-Rank (Lv 81-90)
    81: { str: 170, agi: 90, per: 90, vit: 90, int: 90 },
    82: { str: 172, agi: 91, per: 91, vit: 91, int: 91 },
    83: { str: 174, agi: 92, per: 92, vit: 92, int: 92 },
    84: { str: 176, agi: 93, per: 93, vit: 93, int: 93 },
    85: { str: 178, agi: 94, per: 94, vit: 94, int: 94 },
    86: { str: 180, agi: 95, per: 95, vit: 95, int: 95 },
    87: { str: 182, agi: 96, per: 96, vit: 96, int: 96 },
    88: { str: 184, agi: 97, per: 97, vit: 97, int: 97 },
    89: { str: 186, agi: 98, per: 98, vit: 98, int: 98 },
    90: { str: 188, agi: 99, per: 99, vit: 99, int: 99 },
    // High S-Rank (Lv 91-100)
    91: { str: 190, agi: 100, per: 100, vit: 100, int: 100 },
    92: { str: 192, agi: 101, per: 101, vit: 101, int: 101 },
    93: { str: 194, agi: 102, per: 102, vit: 102, int: 102 },
    94: { str: 196, agi: 103, per: 103, vit: 103, int: 103 },
    95: { str: 198, agi: 104, per: 104, vit: 104, int: 104 },
    96: { str: 200, agi: 105, per: 105, vit: 105, int: 105 },
    97: { str: 202, agi: 106, per: 106, vit: 106, int: 106 },
    98: { str: 204, agi: 107, per: 107, vit: 107, int: 107 },
    99: { str: 206, agi: 108, per: 108, vit: 108, int: 108 },
    100: { str: 208, agi: 109, per: 109, vit: 109, int: 109 },
    // Top 10 S-Rank (Lv 101-110)
    101: { str: 210, agi: 110, per: 110, vit: 110, int: 110 },
    102: { str: 212, agi: 111, per: 111, vit: 111, int: 111 },
    103: { str: 214, agi: 112, per: 112, vit: 112, int: 112 },
    104: { str: 216, agi: 113, per: 113, vit: 113, int: 113 },
    105: { str: 218, agi: 114, per: 114, vit: 114, int: 114 },
    106: { str: 220, agi: 115, per: 115, vit: 115, int: 115 },
    107: { str: 222, agi: 116, per: 116, vit: 116, int: 116 },
    108: { str: 224, agi: 117, per: 117, vit: 117, int: 117 },
    109: { str: 226, agi: 118, per: 118, vit: 118, int: 118 },
    110: { str: 228, agi: 119, per: 119, vit: 119, int: 119 },
    // National-level (Lv 111-130+)
    111: { str: 230, agi: 120, per: 120, vit: 120, int: 120 },
    112: { str: 232, agi: 121, per: 121, vit: 121, int: 121 },
    113: { str: 234, agi: 122, per: 122, vit: 122, int: 122 },
    114: { str: 236, agi: 123, per: 123, vit: 123, int: 123 },
    115: { str: 238, agi: 124, per: 124, vit: 124, int: 124 },
    116: { str: 240, agi: 125, per: 125, vit: 125, int: 125 },
    117: { str: 242, agi: 126, per: 126, vit: 126, int: 126 },
    118: { str: 244, agi: 127, per: 127, vit: 127, int: 127 },
    119: { str: 246, agi: 128, per: 128, vit: 128, int: 128 },
    120: { str: 248, agi: 129, per: 129, vit: 129, int: 129 },
    121: { str: 250, agi: 130, per: 130, vit: 130, int: 130 },
    122: { str: 252, agi: 131, per: 131, vit: 131, int: 131 },
    123: { str: 254, agi: 132, per: 132, vit: 132, int: 132 },
    124: { str: 256, agi: 133, per: 133, vit: 133, int: 133 },
    125: { str: 258, agi: 134, per: 134, vit: 134, int: 134 },
    126: { str: 260, agi: 135, per: 135, vit: 135, int: 135 },
    127: { str: 262, agi: 136, per: 136, vit: 136, int: 136 },
    128: { str: 264, agi: 137, per: 137, vit: 137, int: 137 },
    129: { str: 266, agi: 138, per: 138, vit: 138, int: 138 },
    130: { str: 268, agi: 139, per: 139, vit: 139, int: 139 },
    // National-level Lv.111-150 (Accelerated growth)
    131: { str: 272, agi: 152, per: 150, vit: 149, int: 152 },
    132: { str: 275, agi: 165, per: 161, vit: 159, int: 165 },
    133: { str: 279, agi: 178, per: 172, vit: 169, int: 178 },
    134: { str: 282, agi: 191, per: 183, vit: 179, int: 191 },
    135: { str: 286, agi: 204, per: 194, vit: 189, int: 204 },
    136: { str: 289, agi: 217, per: 205, vit: 199, int: 217 },
    137: { str: 293, agi: 230, per: 216, vit: 209, int: 230 },
    138: { str: 296, agi: 243, per: 227, vit: 219, int: 243 },
    139: { str: 300, agi: 256, per: 238, vit: 229, int: 256 },
    140: { str: 303, agi: 269, per: 249, vit: 239, int: 269 },
    141: { str: 307, agi: 282, per: 260, vit: 249, int: 282 },
    142: { str: 310, agi: 295, per: 271, vit: 259, int: 295 },
    143: { str: 314, agi: 308, per: 282, vit: 269, int: 308 },
    144: { str: 317, agi: 321, per: 293, vit: 279, int: 321 },
    145: { str: 321, agi: 334, per: 304, vit: 289, int: 334 },
    146: { str: 324, agi: 347, per: 315, vit: 299, int: 347 },
    147: { str: 328, agi: 360, per: 326, vit: 309, int: 360 },
    148: { str: 331, agi: 373, per: 337, vit: 319, int: 373 },
    149: { str: 335, agi: 386, per: 348, vit: 329, int: 386 },
    150: { str: 338, agi: 399, per: 359, vit: 339, int: 399 }
};

// Get rank by level
function getRankByLevel(level) {
    level = Math.max(1, Math.min(150, level)); // Clamp to valid range
    for (const key in rankTable) {
        const range = rankTable[key];
        if (level >= range.minLv && level <= range.maxLv) {
            return { key, ...range };
        }
    }
    return rankTable['National'];
}

// Get stats for a given level
function getStatsByLevel(level) {
    level = Math.max(1, Math.min(150, level));
    return baseLevelStats[level] || baseLevelStats[1];
}

// Calculate power index for a hunter based on their level
function getHunterPowerIndex(level) {
    const stats = getStatsByLevel(level);
    // Simple formula: average of all stats
    const avg = (stats.str + stats.agi + stats.per + stats.vit + stats.int) / 5;
    return Math.floor(avg);
}

// Create monster entity with appropriate stats based on rank and type
function createMonster(name, rank, type = 'normal') {
    const rankInfo = rankTable[rank];
    if (!rankInfo) {
        console.error('Invalid rank:', rank);
        return null;
    }
    
    // Use max level of rank for stats base
    const maxLvInRank = rankInfo.maxLv;
    const minLvInRank = rankInfo.minLv;
    
    let baseStat;
    if (type === 'boss') {
        // Boss uses max stats of rank x5
        baseStat = getHunterPowerIndex(maxLvInRank) * 5;
    } else {
        // Normal monster uses random level within rank range x1.5
        const randomLv = minLvInRank + Math.floor(Math.random() * (maxLvInRank - minLvInRank + 1));
        baseStat = getHunterPowerIndex(randomLv) * 1.5;
    }
    
    // Distribute stats
    const str = Math.floor(baseStat * 1.2);
    const per = Math.floor(baseStat * 0.8);
    const atk = Math.floor(baseStat * 0.5);
    const hp = Math.floor(baseStat * 10);
    const defense = Math.floor(baseStat * 0.6);
    
    return createEntity(name, str, per, atk, hp, defense);
}

// player combat stats
const playerCombat = createEntity('Sung Jinwoo', 10, 10, 5, 100, 0);

// Game State Management
const gameState = {
    player: {
        name: 'Sung Jinwoo',
        level: 1,
        maxLevel: 40, // Level cap based on story progression
        title: '',
        job: 'None',
        rank: 'E',
        hp: 100,
        maxHp: 100,
        mp: 100,
        maxMp: 100,
        fatigue: 0, // 0-100, displayed as circle
        stats: {
            str: 10,
            agi: 10,
            per: 10,
            vit: 10,
            int: 10,
            skillPoints: 0
        },
        // Skill system state
        promoted: false,
        skillsUnlocked: {
            passive: [],
            active: [],
            job: []
        },
        // equipment slots used by the bag interface
        equipment: {
            weapon: null,
            helmet: null,
            armor: null,
            gloves: null,
            boots: null,
            necklace: null,
            belt: null,
            ring: null,
            earring: null
        },
        // inventory starts empty; items will be added via gameplay/shop
        inventory: []
    },
    resources: {
        gold: 0,
        exp: 0,
        items: 0,
        crystalChunks: 0,
        shadowFragments: 0,
        runeStones: 0
    },
    commanders: [
        // Mẫu, sẽ được điền bởi player khi chơi
        // {
        //     id: 1,
        //     name: 'Tên Tướng',
        //     level: 1,
        //     rank: 'A',
        //     icon: '⚔️'
        // }
    ],
    activeCommanderId: null, // Track which commander is "selected" for Shadow Extraction summon
    // Storage for pending extraction prompts (e.g., Igris, Tank, Iron)
    pendingExtraction: null,
    dungeons: {
        gold: {
            dailyEntries: 0,
            lastEntryDate: null,
            completedDifficulties: [] // Track highest completed difficulty
        },
        exp: {
            dailyEntries: 0,
            lastEntryDate: null,
            completedDifficulties: []
        },
        shadow: {
            dailyEntries: 0,
            lastEntryDate: null,
            completedDifficulties: []
        },
        chunk: {
            lastEntryDate: null,
            completedDifficulties: []
        }
    },
    keystones: {
        // Keystone dungeons system
        available: [], // List of owned keystones
        dungeons: {
            // 'promotion': { name: 'Promotion Dungeon', level: 40, rewards: {gold: 1000, exp: 500} }
        }
    },
    demonCastle: {
        unlocked: false,
        currentFloor: 0,
        defeatedFloors: [], // Array of defeated floor numbers
        cerberusDefeated: false,
        vulcanBossDefeated: false,
        metusBossDefeated: false,
        baranBossDefeated: false,
        inCerberusBattle: false
    },
    dailyQuests: {
        lastResetDate: null, // YYYY-MM-DD in GMT+7
        progress: {
            pushups: 0,
            situps: 0,
            squats: 0
        },
        completed: false // true when all quests are done
    },
    battle: {
        // Battle system state
        isInBattle: false,
        currentEnemy: null,
        battleLog: [], // Log of battle events
        dungeonReward: null, // Reward info from dungeon attempt
        inPromotionDungeon: false,
        promotionEnemies: [],
        promotionIndex: 0
    },
    mainQuests: {
        currentArc: 1,
        completedQuests: [], // Array of completed quest IDs
        currentQuestId: 'MQ01', // Current main quest
        levelCap: 40, // Level cap based on arc
        inQuestBattle: false, // Currently in a quest battle
        currentBattleQuestId: null, // Which quest is being fought
        promotionDungeonCompleted: false, // Flag for promotion dungeon completion
        doubleDungeonCompleted: false, // Flag for double dungeon completion
        crimsonDragonUnlocked: false // Flag for Crimson Dragon Emperor unlock
    }
};

// ========== SAVE/LOAD SYSTEM ==========
// Create a deep copy of initial game state for reset
const initialGameState = JSON.parse(JSON.stringify(gameState));

// Sell mode flag
let sellMode = false;

// Save game to localStorage
function saveGame() {
    try {
        const saveData = JSON.stringify(gameState);
        localStorage.setItem('soloLevelingGameSave', saveData);
        alert('✅ Lưu thành công!');
    } catch (error) {
        alert('❌ Lỗi khi lưu game: ' + error.message);
        console.error('Save error:', error);
    }
}

// Auto-save without alert
function autoSave() {
    try {
        const saveData = JSON.stringify(gameState);
        localStorage.setItem('soloLevelingGameSave', saveData);
        console.log('Auto-saved at', new Date().toLocaleTimeString());
    } catch (error) {
        console.error('Auto-save error:', error);
    }
}

function normalizeGameState() {
    if (!gameState.resources) {
        gameState.resources = { gold: 0, exp: 0, items: 0, crystalChunks: 0, shadowFragments: 0, runeStones: 0 };
    }

    gameState.resources.gold = Number(gameState.resources.gold) || 0;
    gameState.resources.exp = Number(gameState.resources.exp) || 0;
    gameState.resources.items = Number(gameState.resources.items) || 0;
    gameState.resources.crystalChunks = Number(gameState.resources.crystalChunks) || 0;
    gameState.resources.shadowFragments = Number(gameState.resources.shadowFragments) || 0;
    gameState.resources.runeStones = Number(gameState.resources.runeStones) || 0;

    if (!gameState.dungeons) {
        gameState.dungeons = {};
    }
    getDungeonState('gold');
    getDungeonState('exp');
    getDungeonState('shadow');
    getDungeonState('chunk');

    if (!gameState.dailyQuests) {
        gameState.dailyQuests = {
            lastResetDate: null,
            progress: { pushups: 0, situps: 0, squats: 0 },
            completed: false,
            rewardClaimed: false,
            selectedQuest: null
        };
    }

    if (!gameState.player) {
        gameState.player = JSON.parse(JSON.stringify(initialGameState.player));
    }

    // Ensure essential player fields are valid after a load from old formats
    if (!gameState.player.stats) {
        gameState.player.stats = JSON.parse(JSON.stringify(initialGameState.player.stats));
    }
    if (!Array.isArray(gameState.player.inventory)) {
        gameState.player.inventory = [];
    }
    if (typeof gameState.player.hp !== 'number') {
        gameState.player.hp = Number(gameState.player.hp) || 0;
    }
    if (typeof gameState.player.maxHp !== 'number') {
        gameState.player.maxHp = Number(gameState.player.maxHp) || 0;
    }

    if (!gameState.battle) {
        gameState.battle = JSON.parse(JSON.stringify(initialGameState.battle));
    }

    // Normalize shadow soldiers to use new player-like formulas
    if (gameState.battle.shadowSoldiers && gameState.battle.shadowSoldiers.length > 0) {
        gameState.battle.shadowSoldiers.forEach(soldier => {
            // If soldier doesn't have stats object (old format), recreate with commander data
            if (!soldier.stats) {
                // Find the corresponding commander to get base stats
                const commander = gameState.commanders?.find(c => c.name === soldier.name);
                if (commander) {
                    const shadowRankMult = getShadowRankMultiplier(commander.shadowRank || 'Normal');
                    
                    // Recalculate HP using new formula
                    const baseHp = 100;
                    const vitBonus = (commander.vit || commander.VIT || 100) * 300;
                    soldier.maxHp = Math.floor((baseHp + vitBonus) * shadowRankMult);
                    soldier.hp = Math.min(soldier.hp, soldier.maxHp); // Don't exceed maxHp
                    
                    // Add stats object for damage calculation
                    soldier.stats = {
                        STR: commander.str || commander.STR || 100,
                        PER: commander.per || commander.PER || 50,
                        ATK: 5,
                        EnemyDefense: 0
                    };
                }
            }
        });
    }

    if (!gameState.mainQuests) {
        gameState.mainQuests = JSON.parse(JSON.stringify(initialGameState.mainQuests));
    }
    if (typeof gameState.mainQuests.doubleDungeonCompleted === 'undefined') {
        gameState.mainQuests.doubleDungeonCompleted = false;
    }

    // Normalize consumable stacking for legacy saves
    if (gameState.player?.inventory?.length > 0) {
        const merged = [];
        gameState.player.inventory.forEach(item => {
            if (item.type === 'consumable') {
                // Ensure legacy consumables have required properties
                if (!item.count) item.count = 1;
                if (!item.effect) {
                    // Try to infer effect from name for legacy items
                    if (item.name.toLowerCase().includes('health') || item.name.toLowerCase().includes('hp')) {
                        item.effect = 'heal';
                    } else if (item.name.toLowerCase().includes('mana') || item.name.toLowerCase().includes('mp')) {
                        item.effect = 'mana';
                    }
                }
                if (!item.value && item.effect) {
                    // Set default values for legacy potions
                    const rankValues = {
                        'E': 0.05, 'D': 0.10, 'C': 0.20, 'B': 0.40, 'A': 0.60, 'S': 0.80
                    };
                    item.value = rankValues[item.rank] || 0.10;
                }

                const key = getStackKey(item);
                const existing = merged.find(x => getStackKey(x) === key);
                if (existing) {
                    existing.count = (existing.count || 1) + item.count;
                } else {
                    merged.push({ ...item, count: item.count });
                }
            } else {
                merged.push(item);
            }
        });
        gameState.player.inventory = merged;
    }

    recalcInventoryItems();

    // Legacy save fix: nếu đã có Black Heart (phần thưởng Kandiaru), chắc chắn Double Dungeon đã hoàn thành.
    if (gameState.player && gameState.player.blackHeart) {
        gameState.mainQuests.doubleDungeonCompleted = true;
    }

    if (gameState.doubleDungeon && gameState.doubleDungeon.inProgress) {
        gameState.battle.jobSkillsLocked = true;
    } else if (gameState.battle.jobSkillsLocked) {
        // Keep true only when in Double Dungeon, otherwise restore to default false
        gameState.battle.jobSkillsLocked = false;
    }

    gameState.player.hp = Number(gameState.player.hp) || 0;
    gameState.player.mp = Number(gameState.player.mp) || 0;
    gameState.player.maxHp = Number(gameState.player.maxHp) || 0;
    gameState.player.maxMp = Number(gameState.player.maxMp) || 0;

    // Ensure battle state is valid
    if (gameState.battle.isInBattle) {
        if (!gameState.battle.currentEnemy && (!gameState.battle.currentEnemies || gameState.battle.currentEnemies.length === 0)) {
            gameState.battle.isInBattle = false;
        }
    }

    // TEMPORARY: Enable Crimson Dragon Emperor testing if hook exists
    if (typeof enableCrimsonDragonTesting === 'function') {
        enableCrimsonDragonTesting();
    }
}

// Load game from localStorage
function loadGame() {
    try {
        const saveData = localStorage.getItem('soloLevelingGameSave');
        if (!saveData) {
            alert('❌ Không tìm thấy dữ liệu lưu trữ!');
            return false;
        }
        
        const loadedState = JSON.parse(saveData);
        
        // Merge loaded state into current gameState (shallow top-level assignment)
        Object.assign(gameState, loadedState);

        normalizeGameState();

        // Clear any existing modals to prevent z-index issues
        const existingModals = document.querySelectorAll('.modal:not(#profile-modal)');
        existingModals.forEach(modal => modal.remove());
        
        // Force close any modal overlay that might be stuck open
        const overlay = document.getElementById('modal-overlay');
        if (overlay) {
            overlay.classList.add('hidden');
            overlay.style.zIndex = '99997';
        }
        
        // Recalculate display
        recalcPlayerAttributes();
        updateDisplay();
        updateProfileDisplay();

        // Handle player death on load
        if (gameState.player.hp <= 0) {
            alert('💀 Player was dead on load, resetting game.');
            resetGame();
            return true;
        }

        // Resume battle if in battle and player is alive
        if (gameState.battle.isInBattle && gameState.player.hp > 0) {
            let modal = document.getElementById('battle-modal');
            if (!modal) {
                modal = createBattleModal();
            }
            updateBattleDisplay();
            modal.classList.remove('hidden');
            document.getElementById('modal-overlay').classList.remove('hidden');
        }

        // Handle post-MQ216 quest progression on load
        if (gameState.mainQuests && gameState.mainQuests.completedQuests && gameState.mainQuests.completedQuests.includes('MQ216')) {
            // Ensure arc 8 is set if MQ216 is completed (as it triggers arc change)
            if (gameState.mainQuests.currentArc < 8) {
                gameState.mainQuests.currentArc = 8;
            }
            
            // If currentQuestId is not set, not valid in mainQuestData, or not in current arc, find next quest
            const currentQuestValid = gameState.mainQuests.currentQuestId && mainQuestData[gameState.mainQuests.currentQuestId] && mainQuestData[gameState.mainQuests.currentQuestId].arc === gameState.mainQuests.currentArc;
            
            if (!currentQuestValid) {
                // Find the next incomplete quest based on arc and completed quests
                const nextQuest = Object.entries(mainQuestData).find(
                    ([id, q]) => q.arc === gameState.mainQuests.currentArc && !gameState.mainQuests.completedQuests.includes(id)
                );
                if (nextQuest) {
                    gameState.mainQuests.currentQuestId = nextQuest[0];
                } else {
                    // Fallback: if all arc 8 quests complete or no quests found, show first quest of arc
                    gameState.mainQuests.currentQuestId = 'MQ217';
                }
            }
            updateMainQuestDisplay();
        }
        
        alert('✅ Tải game thành công!');
        return true;
    } catch (error) {
        alert('❌ Lỗi khi tải game: ' + error.message);
        console.error('Load error:', error);
        return false;
    }
}

// Reset game to initial state
function resetGame() {
    try {
        Object.assign(gameState, JSON.parse(JSON.stringify(initialGameState)));
        recalcPlayerAttributes();
        updateDisplay();
    } catch (error) {
        console.error('Reset error:', error);
    }
}

// Check if player died and handle death
function checkPlayerDeath() {
    if (gameState.player.hp <= 0) {
        // Check if this is a quest battle that allows defeat
        if (gameState.mainQuests.inQuestBattle && gameState.mainQuests.currentBattleQuestId) {
            const quest = mainQuestData[gameState.mainQuests.currentBattleQuestId];
            if (quest && quest.allowDefeat) {
                // Restore some HP (50%) and complete the quest
                gameState.player.hp = Math.max(1, Math.floor(gameState.player.maxHp * 0.5));
                // Close battle modal first
                const battleModal = document.getElementById('battle-modal');
                if (battleModal) battleModal.classList.add('hidden');
                document.getElementById('modal-overlay').classList.add('hidden');
                // Complete the quest even on defeat
                const questId = gameState.mainQuests.currentBattleQuestId;
                gameState.mainQuests.inQuestBattle = false;
                gameState.mainQuests.currentBattleQuestId = null;
                completeMainQuest(questId);
                // Show quest modal again
                const questModal = document.getElementById('main-quest-modal');
                if (questModal) {
                    questModal.classList.remove('hidden');
                    updateMainQuestDisplay();
                }
                return true;
            }
        }
        
        alert('💀 Người chơi đã chết!\n\n');
        resetGame();
        // Close battle modal if open
        const battleModal = document.getElementById('battle-modal');
        if (battleModal) battleModal.classList.add('hidden');
        document.getElementById('modal-overlay').classList.add('hidden');
        return true;
    }
    return false;
}

// Skill system definitions
const skillDefinitions = {
    passive: [
        {
            id: 'will_to_recover',
            name: 'Will To Recover',
            description: 'Tự hồi lại một phần HP khi HP thấp.',
            unlockLevel: 10
        },
        {
            id: 'longevity',
            name: 'Longevity',
            description: 'Miễn nhiễm trạng thái độc và bleed.',
            unlockLevel: 15
        },
        {
            id: 'detoxification',
            name: 'Detoxification',
            description: 'Tự loại bỏ trạng thái bất lợi khi nó xuất hiện.',
            unlockLevel: 20
        },
        {
            id: 'tenacity',
            name: 'Tenacity',
            description: 'Khi HP <= 30%, sát thương nhận vào giảm 50%.',
            unlockLevel: 25
        },
        {
            id: 'advanced_dagger_techniques',
            name: 'Advanced Dagger Techniques',
            description: 'Tất cả các đòn tấn công sử dụng dao găm tăng 33% sát thương.',
            unlockLevel: 30
        },
        {
            id: 'standard_strike_mastery',
            name: 'Standard Strike Mastery',
            description: 'Đòn đánh và kỹ năng gây sát thương thêm 10% sát thương chuẩn.',
            unlockLevel: 100
        }
    ],
    active: [
        {
            id: 'stealth',
            name: 'Stealth',
            description: 'Tránh hoàn toàn cú đánh tiếp theo của kẻ địch.',
            unlockType: 'rune',
            runeCost: 1,
            mpCost: 10
        },
        {
            id: 'bloodlust',
            name: 'Bloodlust',
            description: 'Tăng 50% sát thương đòn đánh kế tiếp.',
            unlockType: 'rune',
            runeCost: 1,
            mpCost: 15
        },
        {
            id: 'quicksilver',
            name: 'Quicksilver',
            description: 'Cho phép tấn công nhanh thêm một lần trong lượt này.',
            unlockType: 'rune',
            runeCost: 1,
            mpCost: 15
        },
        {
            id: 'mutilation',
            name: 'Mutilation',
            description: 'Đòn đánh mạnh gây 2.5× sát thương.',
            unlockType: 'rune',
            runeCost: 1,
            mpCost: 25
        },
        {
            id: 'dagger_rush',
            name: 'Dagger Rush',
            description: 'Tấn công nhanh 3 lần với 70% sát thương mỗi lần.',
            unlockType: 'rune',
            runeCost: 1,
            mpCost: 30
        },
        {
            id: 'rulers_authority',
            name: "Ruler's Authority",
            description: 'Gây thêm 20% sát thương lên kẻ địch.',
            unlockType: 'rune',
            runeCost: 1,
            mpCost: 30
        },
        {
            id: 'dragons_fear',
            name: "Dragon's Fear",
            description: 'Giảm sát thương kẻ địch gây ra và gây sợ trong vài lượt.',
            unlockType: 'rune',
            runeCost: 1,
            mpCost: 35
        },
        {
            id: 'void_strike',
            name: 'Void Strike',
            description: 'Đòn đánh bỏ qua phòng thủ của kẻ địch.',
            unlockType: 'rune',
            runeCost: 2,
            mpCost: 40
        }
    ],
    job: [
        {
            id: 'shadow_extraction',
            name: 'Shadow Extraction',
            description: 'Triệu hồi binh lính bóng tối gây sát thương phụ mỗi lượt.',
            unlockType: 'promotion',
            mpCost: 30
        },
        {
            id: 'shadow_preservation',
            name: 'Shadow Preservation',
            description: 'Thu hồi toàn bộ binh lính bóng tối trên sân.',
            unlockType: 'promotion',
            mpCost: 20
        },
        {
            id: 'shadow_exchange',
            name: 'Shadow Exchange',
            description: 'Hoàn đổi bóng tối gây sát thương.',
            unlockType: 'job',
            unlockLevel: 80
        },
        {
            id: 'monarchs_domain',
            name: "Monarch's Domain",
            description: 'Sát thương Lính bóng tối gây ra tăng 50%.',
            unlockType: 'job',
            unlockLevel: 60
        }
    ]
};

// ========== MAIN QUEST DATA SYSTEM ==========
const mainQuestData = {
    // ARC 1 - MQ
    'MQ01': { arc: 1, name: 'Thợ săn hạng E yếu nhất', desc: 'Jin-Woo được mệnh danh là thợ săn yếu nhất thế giới.', rewards: { exp: 250, gold: 50 }, unlockCondition: 'start' },
    'MQ02': { arc: 1, name: 'Gánh nặng gia đình', desc: 'Mẹ Jin-Woo rơi vào giấc ngủ vĩnh hằng, em gái đang đi học. Jin-Woo cần kiếm tiền.', rewards: { exp: 375 }, unlockCondition: 'MQ01' },
    'MQ03': { arc: 1, name: 'Lời mời tham gia cổng cấp C', desc: 'Hiệp hội thợ săn mời Jin-Woo tham gia một cổng cấp C.', rewards: { exp: 500 }, unlockCondition: 'MQ02' },
    'MQ04': { arc: 1, name: 'Tập hợp đội', desc: 'Jin-Woo đến điểm tập hợp, gặp các thợ săn khác.', rewards: { exp: 250 }, unlockCondition: 'MQ03' },
    'MQ05': { arc: 1, name: 'Vào cổng cấp C', desc: 'Cả đội tiến vào cổng.', rewards: { exp: 500 }, unlockCondition: 'MQ04' },
    'MQ06': { arc: 1, name: 'Đối đầu với Goblin', desc: 'Trong cổng, gặp bầy Goblin. Jin-Woo chất vật giết được 1 con.', rewards: { exp: 250, item: 'Mana Crystal' }, unlockCondition: 'MQ05', requiresBattle: true, enemy: { name: 'Goblin', str: 25, per: 10, atk: 12, hp: 80, def: 5 } },
    'MQ07': { arc: 1, name: 'Phát hiện đường hầm', desc: 'Sau khi tiêu diệt hết quái, đội phát hiện một đường hầm bí mật.', rewards: { exp: 375 }, unlockCondition: 'MQ06' },
    'MQ08': { arc: 1, name: 'Bỏ phiếu quyết định', desc: 'Cả đội bỏ phiếu và quyết định tiến vào đường hầm.', rewards: { exp: 250 }, unlockCondition: 'MQ07' },
    'MQ09': { arc: 1, name: 'Cánh cổng lớn', desc: 'Đi đến cuối đường hầm, thấy một cánh cổng lớn.', rewards: { exp: 375 }, unlockCondition: 'MQ08' },
    'MQ10': { arc: 1, name: 'Hầm ngục kép', desc: 'Mở cổng, bước vào căn phòng rộng với vô số tượng đá.', rewards: { exp: 500 }, unlockCondition: 'MQ09' },
    'MQ11': { arc: 1, name: 'Cửa phòng đóng lại', desc: 'Cánh cổng phía sau đột ngột đóng lại, giam hãm tất cả.', rewards: { exp: 250 }, unlockCondition: 'MQ10' },
    'MQ12': { arc: 1, name: 'Người đầu tiên hy sinh', desc: 'Một thợ săn hoảng loạn bị tượng đá canh cửa chém chết.', rewards: { exp: 375 }, unlockCondition: 'MQ11' },
    'MQ13': { arc: 1, name: 'Tượng đá lớn thức tỉnh', desc: 'Tượng đá lớn nhất trên ngai vàng đứng dậy và bắt đầu tàn sát.', rewards: { exp: 500 }, unlockCondition: 'MQ12', requiresBattle: true, allowDefeat: true, enemy: { name: 'Stone Statue', str: 60, per: 20, atk: 25, hp: 5000, def: 30 } },
    'MQ14': { arc: 1, name: 'Điều răn thứ nhất', desc: 'Jin-Woo đọc tấm bia: "Phải thờ phục thần linh". Anh hướng dẫn mọi người quỳ lạy.', rewards: { exp: 375 }, unlockCondition: 'MQ13' },
    'MQ15': { arc: 1, name: 'Điều răn thứ hai', desc: 'Tượng vẫn tàn sát. Jin-Woo nhớ điều 2: "Phải tôn thờ, ca ngợi thần linh".', rewards: { exp: 500 }, unlockCondition: 'MQ14' },
    'MQ16': { arc: 1, name: 'Tượng đá trở về', desc: 'Tượng đá lớn quay lại ngai vàng ngồi xuống.', rewards: { exp: 375 }, unlockCondition: 'MQ15' },
    'MQ17': { arc: 1, name: 'Tế đàn xuất hiện', desc: 'Một tế đàn xuất hiện ở trung tâm căn phòng.', rewards: { exp: 250 }, unlockCondition: 'MQ16' },
    'MQ18': { arc: 1, name: 'Điều răn thứ ba', desc: 'Jin-Woo cùng mọi người tiến lại quanh tế đàn. Cánh cổng mở ra.', rewards: { exp: 500 }, unlockCondition: 'MQ17' },
    'MQ19': { arc: 1, name: 'Chạy thoát', desc: 'Các tượng đá xung quanh bắt đầu di chuyển gần. Mọi người lần lượt chạy ra.', rewards: { exp: 750 }, unlockCondition: 'MQ18' },
    'MQ20': { arc: 1, name: 'Jin-Woo ở lại', desc: 'Cuối cùng chỉ còn Jin-Woo trên tế đàn, tưởng sắp chết khi cổng gần khép hết.', rewards: { exp: 1000 }, unlockCondition: 'MQ19' },
    'MQ21': { arc: 1, name: 'Tỉnh dậy trong bệnh viện', desc: 'Jin-Woo tỉnh dậy trong bệnh viện, trước mắt hiện ra cửa sổ Hệ thống kỳ lạ.', rewards: { exp: 2500 }, unlockCondition: 'MQ20', arcChange: 2 },
    
    // ARC 2 - MQ
    'MQ22': { arc: 2, name: 'Tỉnh dậy trong bệnh viện (Tiếp)', desc: 'Jin-Woo tỉnh dậy sau sự kiện hầm ngục kép, thấy cửa sổ Hệ thống.', rewards: { exp: 250 }, unlockCondition: 'MQ21' },
    'MQ23': { arc: 2, name: 'Điều tra từ hiệp hội', desc: 'Hai nhân viên hiệp hội thợ săn đến bệnh viện điều tra. Máy đo vẫn hiển thị cấp E.', rewards: { exp: 500 }, unlockCondition: 'MQ22' },
    'MQ24': { arc: 2, name: 'Nhiệm vụ hàng ngày đầu tiên', desc: 'Cửa sổ Hệ thống hiện ra nhiệm vụ hàng ngày, nhưng Jin-Woo quá mệt nên ngủ quên.', rewards: { exp: 0 }, unlockCondition: 'MQ23' },
    'MQ25': { arc: 2, name: 'Khu vực phạt', desc: 'Vì không hoàn thành nhiệm vụ hàng ngày, Jin-Woo bị đưa đến khu vực phạt.', rewards: { exp: 250 }, unlockCondition: 'MQ24' },
    'MQ26': { arc: 2, name: 'Sống sót 4 giờ', desc: 'Hệ thống yêu cầu Jin-Woo sống sót trong khu vực phạt 4 giờ.', rewards: { exp: 1250 }, unlockCondition: 'MQ25' },
    'MQ27': { arc: 2, name: 'Trở về từ khu vực phạt', desc: 'Jin-Woo sống sót sau 4 giờ và trở về hiện thực.', rewards: { exp: 750 }, unlockCondition: 'MQ26' },
    'MQ28': { arc: 2, name: 'Quyết tâm làm nhiệm vụ', desc: 'Jin-Woo quyết tâm không bỏ lỡ nhiệm vụ hàng ngày nữa.', rewards: { exp: 250 }, unlockCondition: 'MQ27' },
    'MQ29': { arc: 2, name: 'Nhiệm vụ hàng ngày đầu tiên (hoàn thành)', desc: 'Jin-Woo hoàn thành nhiệm vụ hàng ngày đầu tiên sau khi tỉnh dậy.', rewards: { exp: 500 }, unlockCondition: 'MQ28' },
    'MQ30': { arc: 2, name: 'Khám phá kho đồ', desc: 'Jin-Woo mở kho đồ của Hệ thống và phát hiện một chìa khóa bí ẩn.', rewards: { exp: 250 }, unlockCondition: 'MQ29' },
    'MQ31': { arc: 2, name: 'Chìa khóa hầm ngục', desc: 'Jin-Woo nhận ra đó là chìa khóa mở một hầm ngục đặc biệt.', rewards: { exp: 250 }, unlockCondition: 'MQ30' },
    'MQ32': { arc: 2, name: 'Quyết định sử dụng chìa khóa', desc: 'Jin-Woo quyết định sử dụng chìa khóa để mở hầm ngục.', rewards: { exp: 250 }, unlockCondition: 'MQ31' },
    'MQ33': { arc: 2, name: 'Vào hầm ngục', desc: 'Jin-Woo bước vào hầm ngục được mở bởi chìa khóa.', rewards: { exp: 500 }, unlockCondition: 'MQ32' },
    'MQ34': { arc: 2, name: 'Đối đầu với bầy sói', desc: 'Trong hầm ngục, Jin-Woo gặp bầy sói Silver Fang.', rewards: { exp: 500 }, unlockCondition: 'MQ33', requiresBattle: true, enemy: { name: 'Silver Fang', str: 35, per: 18, atk: 18, hp: 150, def: 8 } },
    'MQ35': { arc: 2, name: 'Đối đầu với Kasaka', desc: 'Sau khi tiêu diệt bầy sói, Jin-Woo tiến đến phòng boss và gặp Kasaka nhà vàng lạnh lùng.', rewards: { exp: 750 }, unlockCondition: 'MQ34', requiresBattle: true, enemy: { name: 'Blue Venom-Fanged Kasaka', str: 40, per: 28, atk: 20, hp: 2400, def: 20, isBoss: true } },
    'MQ36': { arc: 2, name: 'Chiến đấu với Kasaka', desc: 'Jin-Woo chiến đấu với boss Kasaka.', rewards: { exp: 1000 }, unlockCondition: 'MQ35', requiresBattle: true, enemy: { name: 'Blue Venom-Fanged Kasaka', str: 40, per: 28, atk: 20, hp: 2400, def: 20, isBoss: true } },
    'MQ37': { arc: 2, name: 'Đánh bại Kasaka', desc: 'Jin-Woo đánh bại Kasaka sau một trận chiến căng thẳng.', rewards: { exp: 2000 }, unlockCondition: 'MQ36', requiresBattle: true, enemy: { name: 'Blue Venom-Fanged Kasaka', str: 40, per: 28, atk: 20, hp: 2400, def: 20, isBoss: true } },
    'MQ38': { arc: 2, name: 'Nhận vũ khí mới', desc: 'Jin-Woo nhận được Kasaka\'s Venom Fang - dao găm C-Rank.', rewards: { exp: 500, item: 'Kasaka\'s Venom Fang' }, unlockCondition: 'MQ37' },
    'MQ39': { arc: 2, name: 'Rời khỏi hầm ngục', desc: 'Jin-Woo hoàn thành hầm ngục và rời khỏi.', rewards: { exp: 500 }, unlockCondition: 'MQ38' },
    'MQ40': { arc: 2, name: 'Đánh giá hành trình', desc: 'Jin-Woo nhìn lại những gì đã trải qua và cảm nhận sức mạnh của mình đang tăng lên.', rewards: { exp: 750 }, unlockCondition: 'MQ39', arcChange: 3 },
    
    // ARC 3: GẶP YOO JIN-HO VÀ SỰ KIỆN CỔNG CẤP C
    'MQ41': { arc: 3, name: 'Tìm kiếm cổng cấp C', desc: 'Jin-Woo đến hiệp hội thợ săn tìm cổng cấp C.', rewards: { exp: 1250 }, unlockCondition: 'MQ40' },
    'MQ42': { arc: 3, name: 'Được đội Kwang chiêu mộ', desc: 'Đội Hwang chiêu mộ Jin-Woo để đủ 8 người.', rewards: { exp: 1500 }, unlockCondition: 'MQ41' },
    'MQ43': { arc: 3, name: 'Gặp Yoo Jin-Ho lần đầu', desc: 'Jin-Woo gặp Jin-Ho tại điểm tập hợp.', rewards: { exp: 2000 }, unlockCondition: 'MQ42' },
    'MQ44': { arc: 3, name: 'Vào cổng cấp C', desc: 'Cả đội tiến vào cổng cấp C.', rewards: { exp: 2500 }, unlockCondition: 'MQ43' },
    'MQ45': { arc: 3, name: 'Tiêu diệt quái trong cổng', desc: 'Cùng đội tiêu diệt quái trên đường đến phòng boss.', rewards: { exp: 2000 }, unlockCondition: 'MQ44' },
    'MQ46': { arc: 3, name: 'Đến phòng boss', desc: 'Cả đội đến trước cửa phòng boss.', rewards: { exp: 1250 }, unlockCondition: 'MQ45' },
    'MQ47': { arc: 3, name: 'Bỏ rơi', desc: 'Kwang giả vờ quên đạo cụ, kéo cả đội ra ngoài. Jin-Woo và Jin-Ho bị bỏ lại.', rewards: { exp: 1500 }, unlockCondition: 'MQ46' },
    'MQ48': { arc: 3, name: 'Cửa bị san lấp', desc: 'Thành viên đội Hwang dùng chiêu thức san lấp cửa phòng boss.', rewards: { exp: 1750 }, unlockCondition: 'MQ47' },
    'MQ49': { arc: 3, name: 'Boss thức tỉnh', desc: 'Con boss thức tỉnh vì động tĩnh, tấn công Jin-Woo và Jin-Ho.', rewards: { exp: 2000 }, unlockCondition: 'MQ48' },
    'MQ50': { arc: 3, name: 'Solo boss cấp C', desc: 'Jin-Woo một mình đối đầu với con boss.', rewards: { exp: 5000, item: 'Magic Stone C-Rank' }, unlockCondition: 'MQ49', requiresBattle: true, enemy: { name: 'Giant Spider',  str: 68, per: 39, atk: 39, hp: 4700, def: 39, isBoss: true } },
    'MQ51': { arc: 3, name: 'Đội Hwang quay lại', desc: 'Sau khi boss chết, đội Hwang phá cửa vào tính giết người cướp của.', rewards: { exp: 2500 }, unlockCondition: 'MQ50' },
    'MQ52': { arc: 3, name: 'Lần đầu giết người', desc: 'Jin-Woo chiến đấu và giết toàn bộ 6 thành viên đội Hwang.', rewards: { exp: 7500 }, unlockCondition: 'MQ51', requiresBattle: true, enemy: { name: 'Hwang Dong-Suk ',  str: 50, per: 25, atk: 30, hp: 3500, def: 30 } },
    'MQ53': { arc: 3, name: 'Ra khỏi cổng', desc: 'Jin-Woo và Jin-Ho ra khỏi cổng, gặp đội điều tra hiệp hội.', rewards: { exp: 2500 }, unlockCondition: 'MQ52' },
    'MQ54': { arc: 3, name: 'Đối phó điều tra', desc: 'Jin-Ho thuyết phục đội điều tra bằng lý do vũ khí cấp cao.', rewards: { exp: 3750 }, unlockCondition: 'MQ53' },
    'MQ55': { arc: 3, name: 'Vượt qua điều tra', desc: 'Cuộc điều tra kết thúc, Jin-Woo không bị nghi ngờ.', rewards: { exp: 2500 }, unlockCondition: 'MQ54' },
    'MQ56': { arc: 3, name: 'Lời mời từ hiệp hội', desc: 'Hiệp hội gọi Jin-Woo tham gia cổng hạng D.', rewards: { exp: 500 }, unlockCondition: 'MQ55' },
    'MQ57': { arc: 3, name: 'Gặp lại đồng đội cũ', desc: 'Tại điểm tập hợp, gặp Joo-Hee, Kim, Song Chi-Yul.', rewards: { exp: 750 }, unlockCondition: 'MQ56' },
    'MQ58': { arc: 3, name: 'Vào cổng hạng D', desc: 'Cả đội tiến vào cổng hạng D.', rewards: { exp: 500 }, unlockCondition: 'MQ57' },
    'MQ59': { arc: 3, name: 'Gặp Kang Tae-Shik', desc: 'Cả đội được giới thiệu về Kang Tae-Shik - thợ săn hạng B.', rewards: { exp: 1250 }, unlockCondition: 'MQ58', requiresBattle: true, enemy: { name: 'Kang Tae-Shik', str: 80, per: 40, atk: 50, hp: 5800, def: 35 } },
    'MQ60': { arc: 3, name: 'Tiêu diệt boss', desc: 'Jin-Woo tiến đến phòng boss và tiêu diệt boss hầm ngục.', rewards: { exp: 2000, item: 'Magic Stone D-Rank' }, unlockCondition: 'MQ59' },
    'MQ61': { arc: 3, name: 'Điều tra từ hiệp hội', desc: 'Quản lý của Kang Tae-Shik đến hiện trường.', rewards: { exp: 750 }, unlockCondition: 'MQ60' },
    'MQ62': { arc: 3, name: 'Jin-Ho tìm gặp Jin-Woo', desc: 'Jin-Ho quay lại tìm Jin-Woo, bày tỏ lòng biết ơn và ngưỡng mộ.', rewards: { exp: 2500 }, unlockCondition: 'MQ61' },
    'MQ63': { arc: 3, name: 'Thiết lập quan hệ đối tác', desc: 'Jin-Woo và Jin-Ho chính thức hợp tác.', rewards: { exp: 3750 }, unlockCondition: 'MQ62' },
    'MQ64': { arc: 3, name: 'Bắt đầu càn quét', desc: 'Jin-Woo cùng Jin-Ho bắt đầu chuỗi càn quét 19 cổng cấp C.', rewards: { exp: 1250 }, unlockCondition: 'MQ63' },
    'MQ65': { arc: 3, name: 'Hoàn thành 19 cổng C', desc: 'Jin-Woo và Jin-Ho hoàn thành chuỗi 19 cổng cấp C.', rewards: { exp: 16400, gold: 6700 }, unlockCondition: 'MQ64' },
    'MQ66': { arc: 3, name: 'Trở về nhà', desc: 'Jin-Woo trở về nhà nghỉ ngơi sau chuỗi chinh phục.', rewards: { exp: 750 }, unlockCondition: 'MQ65' },
    'MQ67': { arc: 3, name: 'Bắt đầu càn quét', desc: 'Jin-Woo cùng Jin-Ho bắt đầu chuỗi càn quét 19 cổng cấp C.', rewards: { exp: 1250 }, unlockCondition: 'MQ66' },
    'MQ68': { arc: 3, name: 'Chuẩn bị cho thử thách mới', desc: 'Jin-Woo đạt Lv.40, cảm nhận đã đến lúc cho nhiệm vụ chuyển chức.', rewards: { exp: 1250 }, unlockCondition: 'MQ67', arcChange: 4, levelCapChange: 90 },

    // ARC 4 - MQ Milestones (Compressed)
    'MQ69': { arc: 4, name: 'Trở về nhà sau hành trình', desc: 'Jin-Woo trở về nhà nghỉ ngơi sau chuỗi ngày càn quét 19 cổng.', rewards: { exp: 200 }, unlockCondition: 'promotionDungeonCompleted' },
    'MQ70': { arc: 4, name: 'Buổi họp phụ huynh của Jin-Ah', desc: 'Jin-Woo suýt quên hôm nay có buổi họp phụ huynh ở trường của em gái.', rewards: { exp: 300 }, unlockCondition: 'MQ69' },
    'MQ71': { arc: 4, name: 'Gặp giáo viên chủ nhiệm', desc: 'Jin-Woo gặp cô giáo chủ nhiệm của Jin-Ah.', rewards: { exp: 200 }, unlockCondition: 'MQ70' },
    'MQ72': { arc: 4, name: 'Tìm Han Song-Yi', desc: 'Giáo viên nhờ tìm Han Song-Yi - bạn cũ của Jin-Ah đã bỏ học sau khi thức tỉnh thành thợ săn.', rewards: { exp: 300 }, unlockCondition: 'MQ71' },
    'MQ73': { arc: 4, name: 'Gặp lại Song-Yi', desc: 'Jin-Woo tìm đến nơi Song-Yi ở và gặp cô bé.', rewards: { exp: 400 }, unlockCondition: 'MQ72' },
    'MQ74': { arc: 4, name: 'Thuyết phục Song-Yi', desc: 'Song-Yi kiên quyết không chịu về học, muốn tiếp tục làm thợ săn.', rewards: { exp: 300 }, unlockCondition: 'MQ73' },
    'MQ75': { arc: 4, name: 'Dẫn Song-Yi vào cổng', desc: 'Jin-Woo đưa Song-Yi vào cổng C để cho thấy sự tàn khốc.', rewards: { exp: 500 }, unlockCondition: 'MQ74' },
    'MQ76': { arc: 4, name: 'Cổng Đỏ xuất hiện', desc: 'Vừa vào cổng, cổng đột ngột biến thành Cổng Đỏ, không thể thoát.', rewards: { exp: 500 }, unlockCondition: 'MQ75' },
    'MQ77': { arc: 4, name: 'Gặp đội Guild Bạch Hổ', desc: 'Đội do Kim Chul (A-Rank) dẫn đầu đối mặt Ice Elf.', rewards: { exp: 400 }, unlockCondition: 'MQ76', requiresBattle: true, enemy: { name: 'Ice Elf', str: 45, per: 35, atk: 30, hp: 2000, def: 12 } },
    'MQ78': { arc: 4, name: 'Hy sinh của các thợ săn', desc: 'Một thợ săn C-Rank trúng tên Ice Elf và chết.', rewards: { exp: 400 }, unlockCondition: 'MQ77' },
    'MQ79': { arc: 4, name: 'Jin-Woo bảo vệ Song-Yi', desc: 'Jin-Woo kịp thời bảo vệ Song-Yi khỏi mũi tên.', rewards: { exp: 500 }, unlockCondition: 'MQ78' },
    'MQ80': { arc: 4, name: 'Kim Chul bỏ đội', desc: 'Kim Chul tách đội, từ bỏ các thợ săn dưới B-Rank và Jin-Woo với Song-Yi.', rewards: { exp: 300 }, unlockCondition: 'MQ79' },
    'MQ81': { arc: 4, name: 'Park Heejin ở lại', desc: 'Park Heejin quyết định đi theo Jin-Woo vào rừng.', rewards: { exp: 400 }, unlockCondition: 'MQ80' },
    'MQ82': { arc: 4, name: 'Vào rừng băng', desc: 'Jin-Woo, Song-Yi và Park Heejin tiến vào rừng băng.', rewards: { exp: 300 }, unlockCondition: 'MQ81' },
    'MQ83': { arc: 4, name: 'Đối đầu Ice Bear', desc: 'Trong rừng, họ gặp bầy Ice Bear hung dữ.', rewards: { exp: 600 }, unlockCondition: 'MQ82' },
    'MQ84': { arc: 4, name: 'Thủ lĩnh Ice Bear', desc: 'Jin-Woo đối mặt thủ lĩnh bầy Ice Bear.', rewards: { exp: 800 }, unlockCondition: 'MQ83', requiresBattle: true, enemy: { name: 'Ice Bear Alpha', str: 70, per: 25, atk: 45, hp: 4600, def: 25 } },
    'MQ85': { arc: 4, name: 'Trích xuất Tank', desc: 'Jin-Woo triệu hồi Tank từ xác thủ lĩnh.', rewards: { exp: 400 }, unlockCondition: 'MQ84' },
    'MQ86': { arc: 4, name: 'Đội gấu bóng tối', desc: 'Jin-Woo trích xuất thêm Ice Bear tạo đội bóng tối.', rewards: { exp: 500 }, unlockCondition: 'MQ85' },
    'MQ87': { arc: 4, name: 'Kim Chul thất bại', desc: 'Kim Chul thất bại bị Ice Elf đuổi chạy về phía Jin-Woo.', rewards: { exp: 400 }, unlockCondition: 'MQ86' },
    'MQ88': { arc: 4, name: 'Kim Chul tra hỏi', desc: 'Kim Chul thấy Jin-Woo còn sống, rút kiếm định tra hỏi.', rewards: { exp: 500 }, unlockCondition: 'MQ87' },
    'MQ89': { arc: 4, name: 'Đánh ngất Kim Chul', desc: 'Jin-Woo dung Igris lấy mạng Kim Chul.', rewards: { exp: 600 }, unlockCondition: 'MQ88' },
    'MQ90': { arc: 4, name: 'Trích xuất Iron', desc: 'Jin-Woo triệu hồi Iron từ xác Kim Chul.', rewards: { exp: 500 }, unlockCondition: 'MQ89' },
    'MQ91': { arc: 4, name: 'Ice Elf tiến công', desc: 'Đám Ice Elf theo dấu Kim Chul tìm đến Jin-Woo.', rewards: { exp: 400 }, unlockCondition: 'MQ90' },
    'MQ92': { arc: 4, name: 'Baruka xuất hiện', desc: 'Baruka – thủ lĩnh Ice Elf xuất hiện, sẵn sàng chiến đấu.', rewards: { exp: 600 }, unlockCondition: 'MQ91', requiresBattle: true, enemy: { name: 'Baruka', str: 80, per: 40, vit: 50, atk: 50, hp: 8000, def: 35, isBoss: true } },
    'MQ93': { arc: 4, name: 'Trận chiến bắt đầu', desc: 'Jin-Woo cùng Igris đối đầu Baruka.', rewards: { exp: 500 }, unlockCondition: 'MQ92' },
    'MQ94': { arc: 4, name: 'Bất lợi trong chiến', desc: 'Baruka mạnh hơn, dù có Igris vẫn không thể thắng lúc đầu.', rewards: { exp: 600 }, unlockCondition: 'MQ93' },
    'MQ95': { arc: 4, name: 'Lính bóng thêm sự mạnh', desc: 'Với sự hỗ trợ của Tank và Iron, Jin-Woo tách toàn bộ lực.', rewards: { exp: 500 }, unlockCondition: 'MQ94' },
    'MQ96': { arc: 4, name: 'Phối hợp sát thương tập trung', desc: 'Igris, Tank, Iron phối hợp tấn công Baruka.', rewards: { exp: 600 }, unlockCondition: 'MQ95' },
    'MQ97': { arc: 4, name: 'Đánh bại Baruka', desc: 'Jin-Woo, Igris, Tank, Iron đánh bại Baruka.', rewards: { exp: 2000 }, unlockCondition: 'MQ96', arcChange: 5, requiresBattle: true, enemy: { name: 'Baruka', str: 80, per: 40, vit: 50, atk: 50, hp: 8000, def: 35, isBoss: true } },
    'MQ98': { arc: 4, name: 'Cổng mở ra', desc: 'Cổng mở ra, cho phép mọi người thoát.', rewards: { exp: 400 }, unlockCondition: 'MQ97' },
    'MQ99': { arc: 4, name: 'Trở về an toàn', desc: 'Jin-Woo, Song-Yi, Park Heejin trở về từ Cổng Đỏ.', rewards: { exp: 300 }, unlockCondition: 'MQ98' },
    'MQ100': { arc: 4, name: 'Song-Yi quy phục', desc: 'Song-Yi đã hiểu sự tàn khốc, đồng ý quay trường.', rewards: { exp: 300 }, unlockCondition: 'MQ99' },
    'MQ101': { arc: 4, name: 'Iron tham chiến', desc: 'Với sự trợ giúp của Iron, cục diện trận đấu thay đổi.', rewards: { exp: 500 }, unlockCondition: 'MQ100' },
    'MQ102': { arc: 4, name: 'Phối hợp Igris và Iron', desc: 'Igris và Iron phối hợp tấn công Baruka.', rewards: { exp: 600 }, unlockCondition: 'MQ101' },
    'MQ103': { arc: 4, name: 'Đánh bại Baruka', desc: 'Jin-Woo cùng Igris và Iron đánh bại Baruka.', rewards: { exp: 2000 }, unlockCondition: 'MQ102', requiresBattle: true, enemy: { name: 'Baruka', str: 80, per: 40, vit: 50, atk: 50, hp: 8000, def: 35, isBoss: true } },
    'MQ104': { arc: 4, name: 'Nhận Baruka\'s Dagger', desc: 'Jin-Woo nhận được vũ khí từ xác Baruka – Baruka\'s Dagger.', rewards: { exp: 400, item: 'Baruka\'s Dagger' }, unlockCondition: 'MQ103' },
    'MQ105': { arc: 4, name: 'Cổng đỏ mở ra', desc: 'Sau khi Baruka chết, cổng đỏ mở ra, cho phép mọi người thoát ra ngoài.', rewards: { exp: 400 }, unlockCondition: 'MQ104' },
    'MQ106': { arc: 4, name: 'Trở về hiện thực', desc: 'Jin-Woo, Song-Yi và Park Heejin trở về thế giới bên ngoài.', rewards: { exp: 260000 }, unlockCondition: 'MQ105', arcChange: 5 },
    
    // ARC 5 - MQ Milestones
    'MQ107': { arc: 5, name: 'Chờ đợi kết quả', desc: 'Jin-Woo chờ tái đánh giá để chính thức trở thành thợ săn S-Rank.', rewards: { exp: 7500 }, unlockCondition: 'metusBossDefeated' },
    'MQ108': { arc: 5, name: 'Nhu cầu phát triển', desc: 'Jin-Woo cảm thấy cần tham gia hầm ngục mạnh hơn.', rewards: { exp: 7500 }, unlockCondition: 'MQ107' },
    'MQ109': { arc: 5, name: 'Tìm kiếm cơ hội', desc: 'Jin-Woo tìm nơi tuyển người tham gia hầm A-Rank.', rewards: { exp: 7500 }, unlockCondition: 'MQ108' },
    'MQ110': { arc: 5, name: 'Lựa chọn đội khai thác', desc: 'Jin-Woo chọn đội khai thác để tránh phát hiện.', rewards: { exp: 22500 }, unlockCondition: 'MQ109' },
    'MQ111': { arc: 5, name: 'Hầm A-Rank đầu tiên', desc: 'Jin-Woo tham gia hầm A-Rank đầu tiên.', rewards: { exp: 15000, gold: 200 }, unlockCondition: 'MQ110' },
    'MQ112': { arc: 5, name: 'Hầm A-Rank thứ hai', desc: 'Hầm thứ hai cũng không có gì bất thường.', rewards: { exp: 15000, gold: 200 }, unlockCondition: 'MQ111' },
    'MQ113': { arc: 5, name: 'Lời mời từ Son Kihoon', desc: 'Son Kihoon (A-Rank) mời Jin-Woo tham gia hầm A-Rank.', rewards: { exp: 7500 }, unlockCondition: 'MQ112' },
    'MQ114': { arc: 5, name: 'Vào hầm A-Rank', desc: 'Cả đội tiến vào hầm A-Rank.', rewards: { exp: 7500 }, unlockCondition: 'MQ113' },
    'MQ115': { arc: 5, name: 'Sói nanh bạc xuất hiện', desc: 'Cả đội gặp sói nanh bạc - quái C-Rank.', rewards: { exp: 20000 }, unlockCondition: 'MQ114', requiresBattle: true, enemy: { name: 'Silver Fang', str: 40, per: 22, atk: 25, hp: 200, def: 12 } },
    'MQ116': { arc: 5, name: 'Dễ dàng đánh bại sói', desc: 'Cả đội dễ dàng đánh bại bầy sói.', rewards: { exp: 7500 }, unlockCondition: 'MQ115' },
    'MQ117': { arc: 5, name: '10 High Orc tấn công', desc: 'Đột nhiên 10 High Orc xuất hiện.', rewards: { exp: 20000 }, unlockCondition: 'MQ116', requiresBattle: true, enemy: { name: 'High Orc', str: 65, per: 30, atk: 40, hp: 1500, def: 20 } },
    'MQ118': { arc: 5, name: 'Trận chiến khó khăn', desc: 'Cả đội chật vật đánh bại 10 High Orc.', rewards: { exp: 15000 }, unlockCondition: 'MQ117' },
    'MQ119': { arc: 5, name: 'Đội 50 High Orc', desc: 'Khi quay về, 50 High Orc xuất hiện bao vây.', rewards: { exp: 7500 }, unlockCondition: 'MQ118' },
    'MQ120': { arc: 5, name: 'Bị bắt giải về phòng boss', desc: 'Cả đội bị bắt giải về phòng boss.', rewards: { exp: 7500 }, unlockCondition: 'MQ119' },
    'MQ121': { arc: 5, name: 'Phòng Kargalgan', desc: 'Arrive tại phòng: Kargalgan - Đại pháp sư High Orc đang chờ.', rewards: { exp: 7500 }, unlockCondition: 'MQ120' },
    'MQ122': { arc: 5, name: 'Sức mạnh Kargalgan', desc: 'Kargalgan thể hiện sức mạnh áp đảo.', rewards: { exp: 7500 }, unlockCondition: 'MQ121' },
    'MQ123': { arc: 5, name: 'Tình thế bắt buộc', desc: 'Trước tình thế, Jin-Woo buộc phải thể hiện sức mạnh.', rewards: { exp: 7500 }, unlockCondition: 'MQ122' },
    'MQ124': { arc: 5, name: 'Triệu hồi quân đoàn', desc: 'Jin-Woo triệu hồi Igris, Tank, Iron đối đầu.', rewards: { exp: 7500 }, unlockCondition: 'MQ123' },
    'MQ125': { arc: 5, name: 'Chiến đấu Kargalgan', desc: 'Jin-Woo cùng quân đoàn đối đầu Kargalgan.', rewards: { exp: 20000 }, unlockCondition: 'MQ124', requiresBattle: true, enemy: { name: 'Kargalgan', str: 100, per: 50, atk: 60, vit: 60, hp: 12000, def: 40, isBoss: true } },
    'MQ126': { arc: 5, name: 'Pháp thuật Kargalgan', desc: 'Kargalgan sử dụng pháp thuật mạnh mẽ.', rewards: { exp: 7500 }, unlockCondition: 'MQ125' },
    'MQ127': { arc: 5, name: 'Chiến thuật phối hợp', desc: 'Jin-Woo điều phối phối hợp tấn công lính bóng.', rewards: { exp: 7500 }, unlockCondition: 'MQ126' },
    'MQ128': { arc: 5, name: 'Áp đảo Kargalgan', desc: 'Jin-Woo bắt đầu áp đảo Kargalgan.', rewards: { exp: 7500 }, unlockCondition: 'MQ127' },
    'MQ129': { arc: 5, name: 'Đánh bại Kargalgan', desc: 'Jin-Woo đánh bại Kargalgan.', rewards: { exp: 20000 }, unlockCondition: 'MQ128', arcChange: 6, levelCapChange: 100, requiresBattle: true, enemy: { name: 'Kargalgan', str: 100, per: 50, atk: 60, vit: 60, hp: 12000, def: 40, isBoss: true } },
    'MQ130': { arc: 5, name: 'Trích xuất Tusk', desc: 'Jin-Woo triệu hồi Tusk từ xác Kargalgan.', rewards: { exp: 15000 }, unlockCondition: 'MQ129' },
    'MQ131': { arc: 5, name: 'Giải thoát đội', desc: 'Jin-Woo giải thoát các thợ săn.', rewards: { exp: 15000 }, unlockCondition: 'MQ130' },
    'MQ132': { arc: 5, name: 'Giải thích với Son Kihoon', desc: 'Jin-Woo giải thích với Son Kihoon.', rewards: { exp: 7500 }, unlockCondition: 'MQ131' },
    'MQ133': { arc: 5, name: 'Rời hầm an toàn', desc: 'Cả đội rời hầm an toàn.', rewards: { exp: 15000 }, unlockCondition: 'MQ132' },
    'MQ134': { arc: 5, name: 'Báo cáo Hunter Guild', desc: 'Son Kihoon báo cáo cho chủ Guild.', rewards: { exp: 7500 }, unlockCondition: 'MQ133' },
    'MQ135': { arc: 5, name: 'Trở về nhà nghỉ ngơi', desc: 'Jin-Woo trở về nhà nghỉ ngơi.', rewards: { exp: 7500 }, unlockCondition: 'MQ134' },
    'MQ136': { arc: 5, name: 'Nhìn lại quân đoàn', desc: 'Jin-Woo kiểm tra quân: Igris, Tank, Iron, Tusk.', rewards: { exp: 15000 }, unlockCondition: 'MQ135' },
    'MQ137': { arc: 5, name: 'Thông báo tái đánh giá', desc: 'Jin-Woo nhận thông báo tái đánh giá sắp tới.', rewards: { exp: 7500 }, unlockCondition: 'MQ136', arcChange: 6 },
    
    // ARC 6 - MQ Milestones
    'MQ138': { arc: 6, name: 'S-Rank thứ 10 Hàn Quốc', desc: 'Jin-Woo trở thành thợ săn S-Rank thứ 10 Hàn Quốc.', rewards: { exp: 15000 }, unlockCondition: 'baranBossDefeated' },
    'MQ139': { arc: 6, name: 'Sự chú ý của thế giới', desc: 'Sức mạnh Jin-Woo bắt đầu được chú ý quốc tế.', rewards: { exp: 15000 }, unlockCondition: 'MQ138' },
    'MQ140': { arc: 6, name: 'Thông báo về lần đột kích đảo Jeju lần thứ 4', desc: 'Chủ tịch hiệp hội thợ săn Hàn Quốc tuyên bố lần đột kích thứ 4.', rewards: { exp: 15000 }, unlockCondition: 'MQ139' },
    'MQ141': { arc: 6, name: 'Mối đe dọa mới', desc: 'Lũ kiến đã tiến hóa có thể bay sang đất liền.', rewards: { exp: 15000 }, unlockCondition: 'MQ140' },
    'MQ142': { arc: 6, name: 'Liên minh Hàn-Nhật', desc: 'Hàn Quốc nhờ Nhật Bản, thành lập đội đột kích.', rewards: { exp: 15000 }, unlockCondition: 'MQ141' },
    'MQ143': { arc: 6, name: 'Jin-Woo không tham gia chính thức', desc: 'Jin-Woo quyết định không tham gia chính thức.', rewards: { exp: 15000 }, unlockCondition: 'MQ142' },
    'MQ144': { arc: 6, name: 'Bắt đầu cuộc đột kích', desc: 'Đội đột kích Hàn-Nhật tiến vào Jeju.', rewards: { exp: 7500 }, unlockCondition: 'MQ143' },
    'MQ145': { arc: 6, name: 'Chiến dịch bắt đầu', desc: 'Đội đột kích bắt đầu giao tranh với hàng loạt kiến.', rewards: { exp: 7500 }, unlockCondition: 'MQ144' },
    'MQ146': { arc: 6, name: 'Tiến vào tổ kiến', desc: 'Đội Hàn Quốc thành công tiến sâu tới tổ kiến.', rewards: { exp: 7500 }, unlockCondition: 'MQ145' },
    'MQ147': { arc: 6, name: 'Kiến chúa bị tiêu diệt', desc: 'Đội Hàn Quốc tiêu diệt Kiến chúa.', rewards: { exp: 7500 }, unlockCondition: 'MQ146' },
    'MQ148': { arc: 6, name: 'Chiến thắng tạm thời', desc: 'Tưởng thành công, nhưng...', rewards: { exp: 7500 }, unlockCondition: 'MQ147' },
    'MQ149': { arc: 6, name: 'Vua kiến xuất hiện', desc: 'Vua kiến (S-Rank Boss) xuất hiện.', rewards: { exp: 20000 }, unlockCondition: 'MQ148', requiresBattle: true, enemy: { name: 'Ant King', str: 180, per: 95, atk: 120, vit: 95, hp: 50000, def: 100, isBoss: true } },
    'MQ150': { arc: 6, name: 'Vua kiến thảm sát', desc: 'Vua kiến tàn sát S-Rank Nhật Bản.', rewards: { exp: 7500 }, unlockCondition: 'MQ149' },
    'MQ151': { arc: 6, name: 'S-Rank Hàn nguy kịch', desc: 'Vua kiến đánh bại S-Rank Hàn Quốc.', rewards: { exp: 7500 }, unlockCondition: 'MQ150' },
    'MQ152': { arc: 6, name: 'Dịch chuyển tới Jeju', desc: 'Jin-Woo dịch chuyển tới Jeju.', rewards: { exp: 7500 }, unlockCondition: 'MQ151' },
    'MQ153': { arc: 6, name: 'Xuất hiện trên chiến trường', desc: 'Jin-Woo xuất hiện giữa chiến trường.', rewards: { exp: 7500 }, unlockCondition: 'MQ152' },
    'MQ154': { arc: 6, name: 'Tiêu diệt 40 kiến', desc: 'Jin-Woo tiêu diệt 40 kiến đang bao vây đội Hàn Quốc.', rewards: { exp: 20000 }, unlockCondition: 'MQ153', requiresBattle: true, enemy: { name: 'Warrior Ant', str: 85, per: 35, atk: 55, vit: 55, hp: 10000, def: 30 } },
    'MQ155': { arc: 6, name: 'Đối mặt Vua kiến', desc: 'Jin-Woo chính thức đối đầu với Vua kiến.', rewards: { exp: 20000 }, unlockCondition: 'MQ154', requiresBattle: true, enemy: { name: 'Ant King', str: 180, per: 95, atk: 120, vit: 95, hp: 50000, def: 100, isBoss: true } },
    'MQ156': { arc: 6, name: 'Trận chiến bắt đầu', desc: 'Jin-Woo chiến đấu với Vua kiến.', rewards: { exp: 7500 }, unlockCondition: 'MQ155' },
    'MQ157': { arc: 6, name: 'Sức mạnh Vua kiến', desc: 'Vua kiến thể hiện sức mạnh áp đảo.', rewards: { exp: 7500 }, unlockCondition: 'MQ156' },
    'MQ158': { arc: 6, name: 'Triệu hồi toàn quân', desc: 'Jin-Woo triệu hồi Igris, Tank, Iron, Tusk.', rewards: { exp: 7500 }, unlockCondition: 'MQ157' },
    'MQ159': { arc: 6, name: 'Phối hợp chiến đấu', desc: 'Quân đoàn phối hợp tấn công Vua kiến.', rewards: { exp: 7500 }, unlockCondition: 'MQ158' },
    'MQ160': { arc: 6, name: 'Áp đảo Vua kiến', desc: 'Jin-Woo áp đảo Vua kiến.', rewards: { exp: 7500 }, unlockCondition: 'MQ159' },
    'MQ161': { arc: 6, name: 'Đòn kết liễu', desc: 'Jin-Woo tung đòn kết liễu, đánh bại Vua kiến.', rewards: { exp: 20000, item: 'Ant King\'s Essence' }, unlockCondition: 'MQ160', requiresBattle: true, enemy: { name: 'Ant King', str: 180, per: 95, atk: 120, vit: 95, hp: 50000, def: 100, isBoss: true } },
    'MQ162': { arc: 6, name: 'Trích xuất Beru', desc: 'Jin-Woo triệu hồi Beru từ xác Vua kiến.', rewards: { exp: 7500 }, unlockCondition: 'MQ161' },
    'MQ163': { arc: 6, name: 'Dọn dẹp tàn dư', desc: 'Jin-Woo dọn dẹp kiến còn lại.', rewards: { exp: 7500 }, unlockCondition: 'MQ162' },
    'MQ164': { arc: 6, name: 'Các S-Rank tỉnh lại', desc: 'Các S-Rank tỉnh lại, thấy mình được cứu.', rewards: { exp: 7500 }, unlockCondition: 'MQ163' },
    'MQ165': { arc: 6, name: 'Kiến còn sót lại', desc: 'Jin-Woo tiếp tục dọn dẹp 20 con kiến còn lại trên đảo.', rewards: { exp: 20000 }, unlockCondition: 'MQ164', requiresBattle: true, enemy: { name: 'Soldier Ant', str: 75, per: 30, atk: 45, vit: 45, hp: 7000, def: 25 } },
    'MQ166': { arc: 6, name: 'Rời khỏi Jeju', desc: 'Jin-Woo cùng S-Rank rời đảo.', rewards: { exp: 7500 }, unlockCondition: 'MQ165' },
    'MQ167': { arc: 6, name: 'Báo cáo thành công', desc: 'Chiến dịch Jeju thành công nhờ Jin-Woo.', rewards: { exp: 15000 }, unlockCondition: 'MQ166' },
    'MQ168': { arc: 6, name: 'Sự chú ý của các thợ săn quốc tế', desc: 'Sức mạnh Jin-Woo được thế giới biết đến.', rewards: { exp: 15000 }, unlockCondition: 'MQ167' },
    'MQ169': { arc: 6, name: 'Anh hùng được công nhận', desc: 'Jin-Woo được công nhận là anh hùng. Kết thúc arc 6!', rewards: { exp: 20000 }, unlockCondition: 'MQ168', arcChange: 7 },

    // ARC 7 - MQ (Season 2)
    'MQ170': { arc: 7, name: 'Âm mưu toàn cầu', desc: 'Tin tức về chiến thắng Jeju lan rộng khắp thế giới. Jin-Woo được gọi tên tại một hội nghị quốc tế.', rewards: { exp: 7500 }, unlockCondition: 'MQ169' },
    'MQ171': { arc: 7, name: 'Lệnh triệu tập', desc: 'Hội thợ săn quốc tế đến Hàn Quốc để điều tra.', rewards: { exp: 7500 }, unlockCondition: 'MQ170' },
    'MQ172': { arc: 7, name: 'Cổng A-Rank bất thường', desc: 'Một cổng A-Rank mới xuất hiện, Hội Hiệp sĩ gặp khó khăn vì không có chủ lực S-Rank.', rewards: { exp: 7500 }, unlockCondition: 'MQ171' },
    'MQ173': { arc: 7, name: 'Danh tiếng vang xa', desc: 'Sau chiến thắng đảo Jeju, tin tức về Jin-Woo lan truyền khắp thế giới.', rewards: { exp: 7500 }, unlockCondition: 'MQ172' },
    'MQ174': { arc: 7, name: 'Các hiệp hội liên hệ', desc: 'Nhiều quốc gia phái người sang Hàn Quốc để tìm hiểu về Jin-Woo.', rewards: { exp: 7500 }, unlockCondition: 'MQ173' },
    'MQ175': { arc: 7, name: 'Áp lực từ hiệp hội', desc: 'Hiệp hội thợ săn Hàn Quốc phải đối mặt với vô số yêu cầu cung cấp thông tin.', rewards: { exp: 7500 }, unlockCondition: 'MQ174' },
    'MQ176': { arc: 7, name: 'Lời mời từ Mỹ', desc: 'Đại diện của Mỹ – quốc gia có lực lượng thợ săn mạnh nhất – đến gặp Jin-Woo.', rewards: { exp: 7500 }, unlockCondition: 'MQ175' },
    'MQ177': { arc: 7, name: 'Đề nghị chiêu mộ', desc: 'Phía Mỹ đưa ra lời đề nghị hấp dẫn, muốn Jin-Woo sang Mỹ đầu quân.', rewards: { exp: 7500 }, unlockCondition: 'MQ176' },
    'MQ178': { arc: 7, name: 'Jin-Woo từ chối', desc: 'Jin-Woo kiên quyết từ chối lời đề nghị, khẳng định sẽ ở lại Hàn Quốc.', rewards: { exp: 7500 }, unlockCondition: 'MQ177', arcChange: 7 },
    'MQ179': { arc: 7, name: 'Cảnh giác với Mỹ', desc: 'Jin-Woo nhận ra Mỹ không từ bỏ, chỉ đang tạm thời thu thập thêm thông tin.', rewards: { exp: 7500 }, unlockCondition: 'MQ178' },
    'MQ180': { arc: 7, name: 'Quyết định thành lập guild', desc: 'Jin-Woo quyết định thành lập công hội thợ săn của riêng mình.', rewards: { exp: 7500 }, unlockCondition: 'MQ179' },
    'MQ181': { arc: 7, name: 'Đặt tên Ahjin', desc: 'Jin-Woo đặt tên cho guild là "Ahjin" – ý nghĩa đặc biệt với anh.', rewards: { exp: 7500 }, unlockCondition: 'MQ180' },
    'MQ182': { arc: 7, name: 'Đăng ký với hiệp hội', desc: 'Jin-Woo đến hiệp hội thợ săn để đăng ký thành lập guild chính thức.', rewards: { exp: 7500 }, unlockCondition: 'MQ181' },
    'MQ183': { arc: 7, name: 'Thành viên đầu tiên', desc: 'Jin-Woo mời Yoo Jin-Ho tham gia Ahjin Guild.', rewards: { exp: 7500 }, unlockCondition: 'MQ182' },
    'MQ184': { arc: 7, name: 'Jin-Ho chấp nhận', desc: 'Jin-Ho vui vẻ chấp nhận và trở thành thành viên đầu tiên của Ahjin Guild.', rewards: { exp: 7500 }, unlockCondition: 'MQ183' },
    'MQ185': { arc: 7, name: 'Guild Hiệp sĩ gặp khó', desc: 'Guild Hiệp sĩ (Knights Guild) đang gặp khó khăn với một cánh cổng A-Rank.', rewards: { exp: 7500 }, unlockCondition: 'MQ184' },
    'MQ186': { arc: 7, name: 'Ma lực gần S-Rank', desc: 'Cánh cổng A-Rank có lượng ma lực đo được gần chạm ngưỡng S-Rank.', rewards: { exp: 7500 }, unlockCondition: 'MQ185' },
    'MQ187': { arc: 7, name: 'Thiếu S-Rank chủ lực', desc: 'Guild Hiệp sĩ không có thợ săn S-Rank nào, không thể tự xử lý cánh cổng này.', rewards: { exp: 7500 }, unlockCondition: 'MQ186' },
    'MQ188': { arc: 7, name: 'Lời nhờ trợ giúp', desc: 'Guild Hiệp sĩ đến Ahjin Guild để đàm phán nhờ Jin-Woo hỗ trợ.', rewards: { exp: 7500 }, unlockCondition: 'MQ187' },
    'MQ189': { arc: 7, name: 'Jin-Woo đồng ý', desc: 'Jin-Woo đồng ý giúp Guild Hiệp sĩ giải quyết cánh cổng.', rewards: { exp: 7500 }, unlockCondition: 'MQ188' },
    'MQ190': { arc: 7, name: 'Vào cánh cổng A-Rank', desc: 'Jin-Woo cùng đội của Guild Hiệp sĩ tiến vào cánh cổng A-Rank.', rewards: { exp: 7500 }, unlockCondition: 'MQ189' },
    'MQ191': { arc: 7, name: 'Hầm ngục bùng nổ tại trường', desc: 'Trong khi Jin-Woo đang trong cổng, một hầm ngục bất ngờ bùng nổ tại trường của Jin-Ah.', rewards: { exp: 7500 }, unlockCondition: 'MQ190' },
    'MQ192': { arc: 7, name: 'Đàn Orc tràn ra', desc: 'Một đàn Orc từ cánh cổng tràn ra, tấn công học sinh trong trường.', rewards: { exp: 7500 }, unlockCondition: 'MQ191' },
    'MQ193': { arc: 7, name: 'Thảm sát', desc: 'Lũ Orc tàn sát 50% số học sinh trong trường.', rewards: { exp: 7500 }, unlockCondition: 'MQ192' },
    'MQ194': { arc: 7, name: 'Jin-Ah gặp nguy hiểm', desc: 'Jin-Ah và các bạn của em đang bị Orc truy đuổi.', rewards: { exp: 7500 }, unlockCondition: 'MQ193' },
    'MQ195': { arc: 7, name: 'Lính bóng tối báo động', desc: 'Lính bóng tối được Jin-Woo cài cắm trong bóng của Jin-Ah gửi tín hiệu cấp cứu.', rewards: { exp: 7500 }, unlockCondition: 'MQ194' },
    'MQ196': { arc: 7, name: 'Tạm dừng nhiệm vụ', desc: 'Jin-Woo tạm thời rời khỏi cánh cổng A-Rank, để lại Beru trợ giúp Guild Hiệp sĩ.', rewards: { exp: 7500 }, unlockCondition: 'MQ195' },
    'MQ197': { arc: 7, name: 'Di chuyển đến trường', desc: 'Jin-Woo triệu hồi Kaisel, bay đến trường học.', rewards: { exp: 7500 }, unlockCondition: 'MQ196' },
    'MQ198': { arc: 7, name: 'Đánh bại Orc (1)', desc: 'Jin-Woo tiêu diệt 10 Orc đang truy đuổi học sinh.', rewards: { exp: 20000 }, unlockCondition: 'MQ197', requiresBattle: true, enemy: { name: 'Orc Group', str: 50, per: 15, atk: 30, hp: 2000, def: 10 } },
    'MQ199': { arc: 7, name: 'Đánh bại Orc (2)', desc: 'Jin-Woo tiếp tục tiêu diệt 20 Orc trong khuôn viên trường.', rewards: { exp: 20000 }, unlockCondition: 'MQ198', requiresBattle: true, enemy: { name: 'Orc Group', str: 50, per: 15, atk: 30, hp: 2000, def: 10 } },
    'MQ200': { arc: 7, name: 'Đánh bại Orc (3)', desc: 'Jin-Woo tiêu diệt 30 Orc còn lại, quét sạch lũ Orc khỏi trường.', rewards: { exp: 20000 }, unlockCondition: 'MQ199', requiresBattle: true, enemy: { name: 'Orc Group', str: 50, per: 15, atk: 30, hp: 2000, def: 10 } },
    'MQ201': { arc: 7, name: 'Jin-Ah an toàn', desc: 'Jin-Woo bảo vệ Jin-Ah, triệu hồi Igris để đảm bảo em gái anh an toàn.', rewards: { exp: 7500 }, unlockCondition: 'MQ200' },
    'MQ202': { arc: 7, name: 'Boss Groctar xuất hiện', desc: 'Boss của cánh cổng – Groctar – xuất hiện, sẵn sàng chiến đấu.', rewards: { exp: 7500 }, unlockCondition: 'MQ201' },
    'MQ203': { arc: 7, name: 'Sức mạnh của Groctar', desc: 'Groctar là một Orc khổng lồ với sức mạnh áp đảo.', rewards: { exp: 7500 }, unlockCondition: 'MQ202' },
    'MQ204': { arc: 7, name: 'Sự sợ hãi của Groctar', desc: 'Groctar cảm thấy sự sợ hãi khi thấy ma lực tỏa ra từ Jin-Woo.', rewards: { exp: 7500 }, unlockCondition: 'MQ203' },
    'MQ205': { arc: 7, name: 'Trận chiến với Groctar', desc: 'Jin-Woo áp đảo Groctar.', rewards: { exp: 7500 }, unlockCondition: 'MQ204' },
    'MQ206': { arc: 7, name: 'Beru thể hiện sức mạnh', desc: 'Beru đơn độc đối đầu với 1 con DeathKnight, thể hiện sức mạnh vượt trội cho Guild Hiệp sĩ.', rewards: { exp: 7500 }, unlockCondition: 'MQ205' },
    'MQ207': { arc: 7, name: 'Đánh bại Groctar', desc: 'Jin-Woo tung đòn kết liễu, đánh bại Groctar.', rewards: { exp: 20000 }, unlockCondition: 'MQ206', requiresBattle: true, enemy: { name: 'Groctar', str: 120, per: 60, atk: 80, vit: 70, hp: 150000, def: 60, isBoss: true } },
    'MQ208': { arc: 7, name: 'Giải cứu các con tin', desc: 'Jin-Woo tiến hành giải cứu các học sinh còn sót lại.', rewards: { exp: 7500 }, unlockCondition: 'MQ207' },
    'MQ209': { arc: 7, name: 'Tìm kiếm người sống sót', desc: 'Jin-Woo tiếp tục tìm kiếm và cứu những học sinh còn sống sót trong trường.', rewards: { exp: 7500 }, unlockCondition: 'MQ208' },
    'MQ210': { arc: 7, name: 'Liên hệ đội cứu hộ', desc: 'Jin-Woo liên hệ hiệp hội thợ săn để cử đội cứu hộ đến trường.', rewards: { exp: 7500 }, unlockCondition: 'MQ209' },
    'MQ211': { arc: 7, name: 'Đóng cánh cổng', desc: 'Jin-Woo đóng thành công cánh cổng tại trường học.', rewards: { exp: 7500 }, unlockCondition: 'MQ210' },
    'MQ212': { arc: 7, name: 'Trở lại cánh cổng A-Rank', desc: 'Quay trở lại cánh cổng A-Rank, Beru đã tiêu diệt con Boss ở Cổng A-Rank.', rewards: { exp: 7500 }, unlockCondition: 'MQ211' },
    'MQ213': { arc: 7, name: 'Hoàn thành nhiệm vụ', desc: 'Beru hoàn thành nhiệm vụ tại cánh cổng A-Rank.', rewards: { exp: 7500 }, unlockCondition: 'MQ212' },
    'MQ214': { arc: 7, name: 'Kết thúc sự kiện', desc: 'Mọi việc được giải quyết ổn thỏa, Jin-Woo trở về nhà.', rewards: { exp: 7500 }, unlockCondition: 'MQ213' },
    'MQ215': { arc: 7, name: 'Nhìn lại hành trình', desc: 'Jin-Woo nhìn lại những gì đã trải qua – từ thợ săn hạng E đến nay.', rewards: { exp: 7500 }, unlockCondition: 'MQ214' },
    'MQ216': { arc: 7, name: 'Ahjin Guild phát triển', desc: 'Jin-Woo lên kế hoạch phát triển Ahjin Guild trong tương lai.', rewards: { exp: 7500, item: 'Double Dungeon Key' }, unlockCondition: 'MQ215', arcChange: 8 },

    // ARC 8 - Nhật Bản: Cuộc chiến S-Rank & Legia
    'MQ217': { arc: 8, name: 'Kiệt sức sau chiến đấu', desc: 'Jin-Woo bất tỉnh vài ngày do kiệt sức sau khi hoàn thành hầm ngục đôi và sự kiện tại trường học.', rewards: { exp: 7500 }, unlockCondition: 'doubleDungeonCompleted' },
    'MQ218': { arc: 8, name: 'Tỉnh dậy', desc: 'Jin-Woo tỉnh dậy, cảm thấy cơ thể đã hồi phục nhưng vẫn còn yếu.', rewards: { exp: 7500 }, unlockCondition: 'MQ217' },
    'MQ219': { arc: 8, name: 'Tin tức từ Nhật Bản', desc: 'Jin-Woo nhận được tin một cánh cổng S-Rank khổng lồ vừa mở tại Nhật Bản.', rewards: { exp: 7500 }, unlockCondition: 'MQ218' },
    'MQ220': { arc: 8, name: 'Cổng S-Rank mở', desc: 'Cánh cổng S-Rank mở ra, quái vật khổng lồ (từng là boss A-Rank) bắt đầu tràn ra.', rewards: { exp: 7500 }, unlockCondition: 'MQ219' },
    'MQ221': { arc: 8, name: 'Rào chắn của Yuri Orloff', desc: 'Thợ săn đánh thuê số 1 thế giới, Yuri Orloff, dựng rào chắn ma pháp để chặn bọn khổng lồ.', rewards: { exp: 7500 }, unlockCondition: 'MQ220' },
    'MQ222': { arc: 8, name: 'Khổng lồ thủ lĩnh xuất hiện', desc: 'Một tên khổng lồ thủ lĩnh, to gấp đôi các quái vật khác, bước ra từ cổng.', rewards: { exp: 7500 }, unlockCondition: 'MQ221' },
    'MQ223': { arc: 8, name: 'Rào chắn bị phá vỡ', desc: 'Khổng lồ thủ lĩnh tung một đòn phá vỡ rào chắn của Yuri Orloff.', rewards: { exp: 7500 }, unlockCondition: 'MQ222' },
    'MQ224': { arc: 8, name: 'Yuri Orloff tử vong', desc: 'Yuri Orloff bị giết ngay sau đó, thất bại trong việc ngăn chặn thảm họa.', rewards: { exp: 7500 }, unlockCondition: 'MQ223' },
    'MQ225': { arc: 8, name: 'Cổng bùng nổ', desc: 'Cánh cổng bùng nổ, phạm vi lan tỏa ra toàn nước Nhật Bản – một quy mô quá lớn khiến đất nước thất thủ.', rewards: { exp: 7500 }, unlockCondition: 'MQ224' },
    'MQ226': { arc: 8, name: 'Tin tức đến Hàn Quốc', desc: 'Tin thảm họa tại Nhật lan đến Hàn Quốc, gây chấn động toàn thế giới.', rewards: { exp: 7500 }, unlockCondition: 'MQ225' },
    'MQ227': { arc: 8, name: 'Do dự', desc: 'Jin-Woo cân nhắc có nên sang Nhật giúp đỡ hay không.', rewards: { exp: 7500 }, unlockCondition: 'MQ226' },
    'MQ228': { arc: 8, name: 'Quyết định cùng Jin-Ho', desc: 'Cuối cùng, Jin-Woo quyết định cùng Jin-Ho sang Nhật để dọn dẹp cánh cổng.', rewards: { exp: 7500 }, unlockCondition: 'MQ227' },
    'MQ229': { arc: 8, name: 'Lên đường', desc: 'Jin-Woo và Jin-Ho lên đường sang Nhật Bản.', rewards: { exp: 7500 }, unlockCondition: 'MQ228' },
    'MQ230': { arc: 8, name: 'Đến Nhật Bản', desc: 'Jin-Woo và Jin-Ho đặt chân đến Nhật Bản, nơi đang chìm trong hỗn loạn.', rewards: { exp: 7500 }, unlockCondition: 'MQ229' },
    'MQ231': { arc: 8, name: 'Đánh giá tình hình', desc: 'Jin-Woo quan sát và đánh giá số lượng quái vật khổng lồ đã tràn ra – khoảng 30 tên, cùng một thủ lĩnh đứng trước cửa cổng.', rewards: { exp: 7500 }, unlockCondition: 'MQ230' },
    'MQ232': { arc: 8, name: 'Phân chia quân đoàn', desc: 'Jin-Woo phân chia quân đoàn bóng tối (Igris, Tank, Iron, Tusk, Beru, Groctar) thành nhiều nhóm để dọn dẹp từng khu vực.', rewards: { exp: 7500 }, unlockCondition: 'MQ231' },
    'MQ233': { arc: 8, name: 'Dọn dẹp khổng lồ (1)', desc: 'Jin-Woo và quân đoàn tiêu diệt 5 khổng lồ đầu tiên.', rewards: { exp: 20000 }, unlockCondition: 'MQ232', requiresBattle: true, enemies: [{name:'Giant',str: 180,per: 80,atk: 45,hp:1200,def:45},{name:'Giant',str: 180,per: 80,atk: 45,hp:1200,def:45},{name:'Giant',str: 180,per: 80,atk: 45,hp:1200,def:45},{name:'Giant',str: 180,per: 80,atk: 45,hp:1200,def:45},{name:'Giant',str: 180,per: 80,atk: 45,hp:1200,def:45}] },
    'MQ234': { arc: 8, name: 'Dọn dẹp khổng lồ (2)', desc: 'Tiếp tục tiêu diệt 5 khổng lồ tiếp theo.', rewards: { exp: 20000 }, unlockCondition: 'MQ233', requiresBattle: true, enemies: [{name:'Giant',str: 185,per: 85,atk: 47,hp:1300,def:48},{name:'Giant',str: 185,per: 85,atk: 47,hp:1300,def:48},{name:'Giant',str: 185,per: 85,atk: 47,hp:1300,def:48},{name:'Giant',str: 185,per: 85,atk: 47,hp:1300,def:48},{name:'Giant',str: 185,per: 85,atk: 47,hp:1300,def:48}] },
    'MQ235': { arc: 8, name: 'Dọn dẹp khổng lồ (3)', desc: 'Tiêu diệt thêm 5 khổng lồ.', rewards: { exp: 20000 }, unlockCondition: 'MQ234', requiresBattle: true, enemies: [{name:'Giant',str: 190,per: 90,atk: 50,hp:1400,def:50},{name:'Giant',str: 190,per: 90,atk: 50,hp:1400,def:50},{name:'Giant',str: 190,per: 90,atk: 50,hp:1400,def:50},{name:'Giant',str: 190,per: 90,atk: 50,hp:1400,def:50},{name:'Giant',str: 190,per: 90,atk: 50,hp:1400,def:50}] },
    'MQ236': { arc: 8, name: 'Dọn dẹp khổng lồ (4)', desc: 'Tiêu diệt thêm 5 khổng lồ.', rewards: { exp: 20000 }, unlockCondition: 'MQ235', requiresBattle: true, enemies: [{name:'Giant',str: 195,per: 95,atk: 52,hp:1500,def:52},{name:'Giant',str: 195,per: 95,atk: 52,hp:1500,def:52},{name:'Giant',str: 195,per: 95,atk: 52,hp:1500,def:52},{name:'Giant',str: 195,per: 95,atk: 52,hp:1500,def:52},{name:'Giant',str: 195,per: 95,atk: 52,hp:1500,def:52}] },
    'MQ237': { arc: 8, name: 'Dọn dẹp khổng lồ (5)', desc: 'Tiêu diệt thêm 5 khổng lồ.', rewards: { exp: 20000 }, unlockCondition: 'MQ236', requiresBattle: true, enemies: [{name:'Giant',str: 200,per:100,atk:55,hp:1600,def:55},{name:'Giant',str: 200,per:100,atk:55,hp:1600,def:55},{name:'Giant',str: 200,per:100,atk:55,hp:1600,def:55},{name:'Giant',str: 200,per:100,atk:55,hp:1600,def:55},{name:'Giant',str: 200,per:100,atk:55,hp:1600,def:55}] },
    'MQ238': { arc: 8, name: 'Dọn dẹp khổng lồ (6)', desc: 'Tiêu diệt 5 khổng lồ cuối cùng.', rewards: { exp: 20000 }, unlockCondition: 'MQ237', requiresBattle: true, enemies: [{name:'Giant',str: 220,per:110,atk:60,hp:1800,def:60},{name:'Giant',str: 220,per:110,atk:60,hp:1800,def:60},{name:'Giant',str: 220,per:110,atk:60,hp:1800,def:60},{name:'Giant',str: 220,per:110,atk:60,hp:1800,def:60},{name:'Giant',str: 220,per:110,atk:60,hp:1800,def:60}] },
    'MQ239': { arc: 8, name: 'Tập trung vào thủ lĩnh', desc: 'Sau khi dọn sạch 30 khổng lồ, Jin-Woo tập trung vào mục tiêu duy nhất còn lại – Khổng lồ thủ lĩnh.', rewards: { exp: 7500 }, unlockCondition: 'MQ238' },
    'MQ240': { arc: 8, name: 'Đối đầu với thủ lĩnh', desc: 'Jin-Woo tiến đánh Khổng lồ thủ lĩnh – kẻ đã giết Yuri Orloff.', rewards: { exp: 20000 }, unlockCondition: 'MQ239', requiresBattle: true, enemy: { name: 'Giants Leader', str: 300, per: 150, atk: 80, hp: 20000000, EnemyDefense: 80, isBoss: true } },
    'MQ241': { arc: 8, name: 'Sức mạnh của thủ lĩnh', desc: 'Thủ lĩnh thể hiện sức mạnh vượt trội, từng đòn đánh gây sát thương lớn.', rewards: { exp: 20000 }, unlockCondition: 'MQ240' },
    'MQ242': { arc: 8, name: 'Triệu hồi toàn lực', desc: 'Jin-Woo triệu hồi toàn bộ quân đoàn bóng tối để hỗ trợ.', rewards: { exp: 7500 }, unlockCondition: 'MQ241' },
    'MQ243': { arc: 8, name: 'Phối hợp tiêu diệt', desc: 'Jin-Woo cùng quân đoàn phối hợp tấn công, áp đảo thủ lĩnh.', rewards: { exp: 20000 }, unlockCondition: 'MQ242' },
    'MQ244': { arc: 8, name: 'Đánh bại thủ lĩnh', desc: 'Jin-Woo tung đòn kết liễu, đánh bại Khổng lồ thủ lĩnh.', rewards: { exp: 20000 }, unlockCondition: 'MQ243', requiresBattle: true, enemy: { name: 'Giants Leader', str: 320, per: 160, atk: 90, hp: 22000000, EnemyDefense: 90, isBoss: true } },
    'MQ245': { arc: 8, name: 'Cổng vẫn chưa đóng', desc: 'Dù đã đánh bại thủ lĩnh, cánh cổng S-Rank vẫn không đóng lại.', rewards: { exp: 7500 }, unlockCondition: 'MQ244' },
    'MQ246': { arc: 8, name: 'Quyết định tiến vào', desc: 'Jin-Woo quyết định một mình tiến vào bên trong cánh cổng để tìm nguyên nhân.', rewards: { exp: 7500 }, unlockCondition: 'MQ245' },
    'MQ247': { arc: 8, name: 'Bước vào không gian cổng', desc: 'Jin-Woo bước qua cánh cổng, tiến vào không gian bên trong.', rewards: { exp: 7500 }, unlockCondition: 'MQ246' },
    'MQ248': { arc: 8, name: 'Gặp Legia', desc: 'Bên trong, Jin-Woo gặp Legia – Monarch of the Beginning (Chúa tể khởi nguyên).', rewards: { exp: 7500 }, unlockCondition: 'MQ247' },
    'MQ249': { arc: 8, name: 'Lời đề nghị của Legia', desc: 'Legia đề nghị trợ giúp Jin-Woo, nhưng Jin-Woo nghi ngờ đó là sự lừa dối.', rewards: { exp: 7500 }, unlockCondition: 'MQ248' },
    'MQ250': { arc: 8, name: 'Nhận ra âm mưu', desc: 'Jin-Woo nhận ra Legia đang cố gắng thao túng mình, quyết định không tin tưởng.', rewards: { exp: 7500 }, unlockCondition: 'MQ249' },
    'MQ251': { arc: 8, name: 'Quyết định giết Legia', desc: 'Jin-Woo quyết định giết Legia để phòng trừ tai họa về sau.', rewards: { exp: 7500 }, unlockCondition: 'MQ250' },
    'MQ252': { arc: 8, name: 'Trận chiến với Legia', desc: 'Jin-Woo đối đầu với Legia – một trong những Chúa tể mạnh nhất.', rewards: { exp: 20000 }, unlockCondition: 'MQ251', requiresBattle: true, enemy: { name: 'Legia', str: 450, per: 220, atk: 200, hp: 80000000, EnemyDefense: 110, isBoss: true } },
    'MQ253': { arc: 8, name: 'Sức mạnh của Chúa tể', desc: 'Legia thể hiện sức mạnh kinh hoàng, vượt xa mọi kẻ thù trước đây.', rewards: { exp: 20000 }, unlockCondition: 'MQ252' },
    'MQ254': { arc: 8, name: 'Quân đoàn bóng tối toàn lực', desc: 'Jin-Woo triệu hồi toàn bộ quân đoàn, bao gồm Igris, Tank, Iron, Tusk, Beru, Groctar.', rewards: { exp: 7500 }, unlockCondition: 'MQ253' },
    'MQ255': { arc: 8, name: 'Chiến đấu cam go', desc: 'Trận chiến kéo dài, cả hai bên đều gặp khó khăn.', rewards: { exp: 20000 }, unlockCondition: 'MQ254' },
    'MQ256': { arc: 8, name: 'Phát hiện điểm yếu', desc: 'Jin-Woo tìm ra điểm yếu của Legia và tập trung tấn công.', rewards: { exp: 7500 }, unlockCondition: 'MQ255' },
    'MQ257': { arc: 8, name: 'Đánh bại Legia', desc: 'Jin-Woo tung đòn quyết định, đánh bại Legia – Monarch of the Beginning.', rewards: { exp: 20000 }, unlockCondition: 'MQ256', requiresBattle: true, enemy: { name: 'Legia', str: 500, per: 240, atk: 200, hp: 80000000, EnemyDefense: 125, isBoss: true } },
    'MQ258': { arc: 8, name: 'Cổng đóng lại', desc: 'Sau khi Legia bị đánh bại, cánh cổng S-Rank tại Nhật Bản chính thức đóng lại.', rewards: { exp: 7500 }, unlockCondition: 'MQ257' },
    'MQ259': { arc: 8, name: 'Thiệt hại nặng nề', desc: 'Thiệt hại do cánh cổng gây ra là quá lớn, Nhật Bản chịu tổn thất khủng khiếp.', rewards: { exp: 7500 }, unlockCondition: 'MQ258' },
    'MQ260': { arc: 8, name: 'Jin-Woo trở về', desc: 'Jin-Woo cùng Jin-Ho trở về Hàn Quốc sau khi hoàn thành nhiệm vụ.', rewards: { exp: 7500 }, unlockCondition: 'MQ259' },
    'MQ261': { arc: 8, name: 'Sức mạnh thực sự bị phơi bày', desc: 'Mọi nơi trên thế giới đều biết đến sức mạnh thực sự của Jin-Woo.', rewards: { exp: 7500 }, unlockCondition: 'MQ260' },
    'MQ262': { arc: 8, name: 'Các cường quốc chú ý', desc: 'Các quốc gia và tổ chức thợ săn lớn bắt đầu có những động thái mới nhằm tiếp cận Jin-Woo.', rewards: { exp: 7500 }, unlockCondition: 'MQ261' },
    'MQ263': { arc: 8, name: 'Nhìn lại hành trình', desc: 'Jin-Woo suy ngẫm về những gì đã trải qua: từ thợ săn hạng E đến người bảo vệ nhân loại.', rewards: { exp: 7500 }, unlockCondition: 'MQ262' },
    'MQ264': { arc: 8, name: 'Sẵn sàng cho thử thách mới', desc: 'Jin-Woo nhận thức được rằng phía trước còn nhiều thử thách lớn hơn, cần tiếp tục mạnh mẽ.', rewards: { exp: 7500 }, unlockCondition: 'MQ263' },
    'MQ265': { arc: 8, name: 'Kết thúc ARC 8', desc: 'Jin-Woo trở về cuộc sống thường nhật, nhưng biết rằng thế giới đã thay đổi mãi mãi.', rewards: { exp: 7500 }, unlockCondition: 'MQ264', arcChange: 9 },

    // ARC 9 - Cuộc chiến chống lại Monarch
    'MQ266': { arc: 9, name: 'Lời mời đến Hoa Kỳ', desc: 'Sau khi đóng cánh cổng cấp S ở Nhật Bản, Sung nhận được lời mời tham gia hội nghị hiệp hội thợ săn quốc tế tại Hoa Kỳ với vai trò chủ Guild Ahjin đại diện cho Hàn Quốc.', rewards: { exp: 7500 }, unlockCondition: 'MQ265' },
    'MQ267': { arc: 9, name: 'Đến Hoa Kỳ', desc: 'Sung đến Hoa Kỳ, được đại diện hiệp hội thợ săn Hoa Kỳ đón tiếp trọng thị.', rewards: { exp: 7500 }, unlockCondition: 'MQ266' },
    'MQ268': { arc: 9, name: 'Xác của Hỏa Long Kamish', desc: 'Đại diện hiệp hội dẫn Sung đến nơi giữ xác của thảm họa tồi tệ nhất lịch sử Trái Đất – Hỏa Long Kamish, cánh cổng cấp S đầu tiên.', rewards: { exp: 7500 }, unlockCondition: 'MQ267' },
    'MQ269': { arc: 9, name: 'Trích xuất Kamish', desc: 'Sung quyết định trích xuất bóng của Kamish. Kamish thức tỉnh và tiết lộ bí mật về các Mảnh vỡ ánh sáng – Ruler.', rewards: { exp: 20000 }, unlockCondition: 'MQ268' },
    'MQ270': { arc: 9, name: 'Sự thật về Ruler và Monarch', desc: 'Kamish cho Sung biết có những con người đang mượn sức mạnh của Ruler, và các Monarch đang dần xuất hiện để chống lại họ.', rewards: { exp: 7500 }, unlockCondition: 'MQ269' },
    'MQ271': { arc: 9, name: 'Nguồn gốc sức mạnh', desc: 'Sung hiểu rằng Ruler chính là thế lực mang mana và sức mạnh đến Trái Đất, khai sinh ra các thợ săn.', rewards: { exp: 7500 }, unlockCondition: 'MQ270' },
    'MQ272': { arc: 9, name: 'Tin tức từ châu Âu', desc: 'Tin tức về cái chết của thợ săn cấp quốc gia Christopher Reed lan truyền khắp thế giới.', rewards: { exp: 7500 }, unlockCondition: 'MQ271' },
    'MQ273': { arc: 9, name: 'Christopher Reed bại trận', desc: 'Christopher Reed đã bại trận trước các Monarch – dấu hiệu cho thấy các thực thể mạnh đang dần tiến tới Trái Đất.', rewards: { exp: 20000 }, unlockCondition: 'MQ272' },
    'MQ274': { arc: 9, name: 'Nỗi lo toàn cầu', desc: 'Cái chết của Christopher Reed khiến toàn cầu lo lắng về mối đe dọa từ Monarch.', rewards: { exp: 7500 }, unlockCondition: 'MQ273' },
    'MQ275': { arc: 9, name: 'Nghi ngờ Sung Il-Hwan', desc: 'Hiệp hội thợ săn quốc tế nghi ngờ Cha của Sung – Sung Il-Hwan – là người đã gây ra thảm kịch này.', rewards: { exp: 7500 }, unlockCondition: 'MQ274' },
    'MQ276': { arc: 9, name: 'Sung đứng ra bảo vệ', desc: 'Sung biết cha mình vô tội và quyết tâm bảo vệ danh dự gia đình.', rewards: { exp: 7500 }, unlockCondition: 'MQ275' },
    'MQ277': { arc: 9, name: 'Hội nghị hiệp hội thợ săn quốc tế', desc: 'Hội nghị chính thức diễn ra, các đại diện từ khắp thế giới tham gia thảo luận.', rewards: { exp: 7500 }, unlockCondition: 'MQ276' },
    'MQ278': { arc: 9, name: 'Hwang Dongsoo phát hiện', desc: 'Hwang Dongsoo biết Sung và Jin-Ho đã đến Mỹ, hắn âm thầm theo dõi.', rewards: { exp: 7500 }, unlockCondition: 'MQ277' },
    'MQ279': { arc: 9, name: 'Jin-Ho bị bắt cóc', desc: 'Bỏ qua sự cảnh cáo từ Thomas Andre, Hwang Dongsoo bắt cóc Jin-Ho và đưa đến nhà máy bỏ hoang.', rewards: { exp: 20000 }, unlockCondition: 'MQ278', requiresBattle: true, enemies: [{name:'Dongsoo Mercenary',str:120,per:60,atk:40,hp:1500,def:35},{name:'Dongsoo Mercenary',str:120,per:60,atk:40,hp:1500,def:35},{name:'Dongsoo Mercenary',str:120,per:60,atk:40,hp:1500,def:35},{name:'Dongsoo Mercenary',str:120,per:60,atk:40,hp:1500,def:35}] },
    'MQ280': { arc: 9, name: 'Jin-Ho bị tra tấn', desc: 'Hwang Dongsoo tra tấn và tra hỏi Jin-Ho về cái chết của anh trai hắn.', rewards: { exp: 7500 }, unlockCondition: 'MQ279' },
    'MQ281': { arc: 9, name: 'Phát hiện Jin-Ho mất tích', desc: 'Sung phát hiện Jin-Ho biến mất, lập tức phái lính bóng tối đi tìm kiếm.', rewards: { exp: 7500 }, unlockCondition: 'MQ280' },
    'MQ282': { arc: 9, name: 'Tìm thấy Jin-Ho', desc: 'Lính bóng tối tìm thấy vị trí của Jin-Ho trong nhà máy bỏ hoang, Sung lập tức đến ứng cứu.', rewards: { exp: 7500 }, unlockCondition: 'MQ281' },
    'MQ283': { arc: 9, name: 'Cứu Jin-Ho', desc: 'Sung kịp thời đến cứu Jin-Ho, nhưng Jin-Ho đang trong tình trạng nguy kịch.', rewards: { exp: 20000 }, unlockCondition: 'MQ282', requiresBattle: true, enemies: [{name:'Dongsoo Elite Guard',str:150,per:75,atk:50,hp:2500,def:45},{name:'Dongsoo Elite Guard',str:150,per:75,atk:50,hp:2500,def:45}] },
    'MQ284': { arc: 9, name: 'Đánh Hwang Dongsoo', desc: 'Sung trút giận lên Hwang Dongsoo, đánh hắn một trận ra trò trước khi Thomas Andre kịp đến.', rewards: { exp: 20000 }, unlockCondition: 'MQ283', requiresBattle: true, enemy: { name: 'Hwang Dongsoo', str: 200, per: 100, atk: 60, hp: 3000000, EnemyDefense: 75, isBoss: true } },
    'MQ285': { arc: 9, name: 'Thomas Andre xuất hiện', desc: 'Thomas Andre xuất hiện, yêu cầu Sung tha cho Hwang và hứa sẽ coi như chưa có gì xảy ra.', rewards: { exp: 7500 }, unlockCondition: 'MQ284' },
    'MQ286': { arc: 9, name: 'Sung từ chối thương lượng', desc: 'Hwang đã động đến gia đình Sung, anh quyết định không bỏ qua, khiến Thomas Andre tức giận.', rewards: { exp: 7500 }, unlockCondition: 'MQ285' },
    'MQ287': { arc: 9, name: 'Trận chiến với Scavenger Guild', desc: 'Toàn bộ Bang hội Scavenger (Scavenger Guild) đứng ra đối đầu với Sung.', rewards: { exp: 20000 }, unlockCondition: 'MQ286', requiresBattle: true, enemies: [{name:'Scavenger Member',str:140,per:70,atk:48,hp:2000,def:40},{name:'Scavenger Member',str:140,per:70,atk:48,hp:2000,def:40},{name:'Scavenger Member',str:140,per:70,atk:48,hp:2000,def:40},{name:'Scavenger Member',str:145,per:72,atk:50,hp:2200,def:42},{name:'Scavenger Member',str:145,per:72,atk:50,hp:2200,def:42}] },
    'MQ288': { arc: 9, name: 'Đấu với Thomas Andre', desc: 'Thomas Andre thể hiện sức mạnh xứng tầm thợ săn cấp quốc gia hạng 1 thế giới, nhưng trước sức mạnh của Sung, Thomas hoàn toàn bất lực.', rewards: { exp: 20000 }, unlockCondition: 'MQ287', requiresBattle: true, enemy: { name: 'Thomas Andre', str: 300, per: 150, atk: 100, hp: 200000000, EnemyDefense: 90, isBoss: true } },
    'MQ289': { arc: 9, name: 'Đánh bại Thomas Andre', desc: 'Sung đánh bại Thomas Andre hoàn toàn, khẳng định sức mạnh vượt trội.', rewards: { exp: 20000 }, unlockCondition: 'MQ288', requiresBattle: true, enemy: { name: 'Thomas Andre', str: 320, per: 160, atk: 100, hp: 250000000, EnemyDefense: 95, isBoss: true } },
    'MQ290': { arc: 9, name: 'Giết Hwang Dongsoo', desc: 'Sung giết Hwang Dongsoo ngay trước mặt Thomas Andre.', rewards: { exp: 20000 }, unlockCondition: 'MQ289' },
    'MQ291': { arc: 9, name: 'Trích xuất Greed', desc: 'Sung trích xuất bóng của Hwang Dongsoo thành lính bóng tối cấp General, đặt tên là Greed.', rewards: { exp: 20000 }, unlockCondition: 'MQ290' },
    'MQ292': { arc: 9, name: 'Thomas Andre chấp nhận thất bại', desc: 'Thomas Andre thừa nhận thất bại và không thể làm gì trước sức mạnh của Sung.', rewards: { exp: 7500 }, unlockCondition: 'MQ291' },
    'MQ293': { arc: 9, name: 'Scavenger Guild rút lui', desc: 'Toàn bộ Scavenger Guild rút lui sau thất bại của thủ lĩnh.', rewards: { exp: 7500 }, unlockCondition: 'MQ292' },
    'MQ294': { arc: 9, name: 'Cứu chữa Jin-Ho', desc: 'Sung đưa Jin-Ho đến cơ sở y tế để cứu chữa, Jin-Ho dần hồi phục.', rewards: { exp: 20000 }, unlockCondition: 'MQ293' },
    'MQ295': { arc: 9, name: 'Tiếp tục hội nghị', desc: 'Hội nghị hiệp hội thợ săn quốc tế tiếp tục, nhưng giờ đây không ai dám xem thường Sung.', rewards: { exp: 7500 }, unlockCondition: 'MQ294' },
    'MQ296': { arc: 9, name: 'Sự công nhận của thế giới', desc: 'Sức mạnh của Sung được công nhận trên toàn thế giới, anh trở thành thợ săn mạnh nhất hiện tại.', rewards: { exp: 7500 }, unlockCondition: 'MQ295' },
    'MQ297': { arc: 9, name: 'Chuẩn bị cho mối đe dọa mới', desc: 'Sung nhận thức rõ về mối đe dọa từ các Monarch và bắt đầu chuẩn bị cho những trận chiến sắp tới.', rewards: { exp: 7500 }, unlockCondition: 'MQ296' },

    // ARC 10 - Monarchs War
    'MQ298': { arc: 10, name: 'Mối đe dọa từ Monarchs', desc: 'Các Hoàng Đế (Monarchs) tiếp tục săn lùng những thợ săn đang mượn sức mạnh của các Mảnh vỡ Ánh sáng (Rulers).', rewards: { exp: 7500 }, unlockCondition: 'MQ297' },
    'MQ299': { arc: 10, name: 'Go Gunhee – mục tiêu tiếp theo', desc: 'Sillad – Monarch of Frost – tìm đến chủ tịch hiệp hội thợ săn Hàn Quốc, Go Gunhee.', rewards: { exp: 7500 }, unlockCondition: 'MQ298' },
    'MQ300': { arc: 10, name: 'Kết giới cách ly', desc: 'Sillad dựng lên một kết giới tách biệt với thế giới bên ngoài, ngăn cản mọi liên lạc.', rewards: { exp: 20000 }, unlockCondition: 'MQ299' },
    'MQ301': { arc: 10, name: 'Lính bóng tối bị vô hiệu', desc: 'Sillad loại bỏ lính bóng tối đang trú ngụ trong Go Gunhee, khiến Sung không thể phát hiện ra điều bất thường.', rewards: { exp: 7500 }, unlockCondition: 'MQ300' },
    'MQ302': { arc: 10, name: 'Sung phát hiện quá muộn', desc: 'Đến khi Sung nhận ra sự việc, anh đang ở Mỹ và lập tức quay về Hàn Quốc.', rewards: { exp: 20000 }, unlockCondition: 'MQ301' },
    'MQ303': { arc: 10, name: 'Go Gunhee ra đi', desc: 'Sung trở về nhưng đã quá muộn, Go Gunhee đã qua đời.', rewards: { exp: 20000 }, unlockCondition: 'MQ302' },
    'MQ304': { arc: 10, name: 'Jonas – thợ săn số 1 Brazil ra đi', desc: 'Tiếp theo là cái chết của thợ săn mạnh nhất Brazil – Jonas.', rewards: { exp: 7500 }, unlockCondition: 'MQ303' },
    'MQ305': { arc: 10, name: 'Thế giới hoang mang', desc: 'Sự ra đi liên tiếp của các thợ săn hàng đầu khiến thế giới rơi vào hoang mang tột cùng.', rewards: { exp: 7500 }, unlockCondition: 'MQ304' },
    'MQ306': { arc: 10, name: 'Tổ chức họp báo', desc: 'Sung quyết định tổ chức họp báo, nói với toàn thế giới rằng họ có thể liên lạc với anh qua hiệp hội thợ săn Hàn Quốc.', rewards: { exp: 20000 }, unlockCondition: 'MQ305' },
    'MQ307': { arc: 10, name: 'Lời hứa của Sung', desc: 'Sung cam kết sẽ tới bất kỳ lúc nào khi thế giới cần anh.', rewards: { exp: 7500 }, unlockCondition: 'MQ306' },
    'MQ308': { arc: 10, name: 'Woo Jinchul lên chức chủ tịch', desc: 'Sau sự ra đi của Go Gunhee, Woo Jinchul được bổ nhiệm làm chủ tịch hiệp hội thợ săn Hàn Quốc.', rewards: { exp: 7500 }, unlockCondition: 'MQ307' },
    'MQ309': { arc: 10, name: 'Thomas Andre đến Hàn Quốc', desc: 'Thomas Andre đến gặp Sung, mang theo món quà đặc biệt.', rewards: { exp: 7500 }, unlockCondition: 'MQ308' },
    'MQ310': { arc: 10, name: 'Kamish\'s Wrath', desc: 'Thomas tặng Sung một cặp dao găm tên "Kamish\'s Wrath" (Attack +1500) vì Sung đã không giết bất kỳ thành viên nào của Guild ngoại trừ Hwang.', rewards: { exp: 20000, item: "Kamish's Wraith" }, unlockCondition: 'MQ309' },
    'MQ311': { arc: 10, name: 'Cánh cổng khổng lồ trên bầu trời Seoul', desc: 'Một cánh cổng to nhất lịch sử xuất hiện trên bầu trời Seoul, còn khoảng 3 ngày nữa sẽ mở ra.', rewards: { exp: 20000 }, unlockCondition: 'MQ310' },
    'MQ312': { arc: 10, name: 'Quyết định của Sung', desc: 'Sung quyết định dành thời gian bên Cha Hae-In trước khi thảm họa ập đến.', rewards: { exp: 7500 }, unlockCondition: 'MQ311' },
    'MQ313': { arc: 10, name: 'Buổi hẹn hò với Cha Hae-In', desc: 'Sung đưa Cha Hae-In đi chơi, tận hưởng những khoảnh khắc bình yên cuối cùng.', rewards: { exp: 7500 }, unlockCondition: 'MQ312' },
    'MQ314': { arc: 10, name: 'Trở lại nơi cha mất tích', desc: 'Sung muốn quay lại nơi từng xuất hiện cánh cổng khiến cha anh mất tích.', rewards: { exp: 7500 }, unlockCondition: 'MQ313' },
    'MQ315': { arc: 10, name: 'Rakan xuất hiện', desc: 'Trước khi cánh cổng kịp mở, Rakan – Monarch of Fangs – xuất hiện và tấn công.', rewards: { exp: 20000 }, unlockCondition: 'MQ314', requiresBattle: true, enemy: { name: 'Rakan', str: 400, per: 200, atk: 150, hp: 5000000000, EnemyDefense: 120, isBoss: true } },
    'MQ316': { arc: 10, name: 'Thomas Andre bại trận', desc: 'Rakan đánh bại Thomas Andre trong một khoảng thời gian rất ngắn.', rewards: { exp: 20000 }, unlockCondition: 'MQ315' },
    'MQ317': { arc: 10, name: 'Tin tức từ Woo Jinchul', desc: 'Woo Jinchul báo tin cho Sung về sự xuất hiện của Rakan và thất bại của Thomas.', rewards: { exp: 7500 }, unlockCondition: 'MQ316' },
    'MQ318': { arc: 10, name: 'Sung lập tức quay về', desc: 'Sung ngay lập tức quay trở lại Seoul.', rewards: { exp: 20000 }, unlockCondition: 'MQ317' },
    'MQ319': { arc: 10, name: 'Đối đầu với ba Hoàng Đế', desc: 'Sung không chỉ đối đầu với Rakan, mà còn phải chiến đấu với cả Sillad (Monarch of Frost) và Querehsha (Monarch of Plagues).', rewards: { exp: 20000 }, unlockCondition: 'MQ318', requiresBattle: true, enemies: [{ name: 'Rakan', str: 400, per: 200, atk: 150, hp: 5000000000, EnemyDefense: 120, isBoss: true }, { name: 'Sillad', str: 420, per: 210, atk: 160, hp: 5500000000, EnemyDefense: 125, isBoss: true }, { name: 'Querehsha', str: 350, per: 180, atk: 130, hp: 4000000000, EnemyDefense: 110, isBoss: true }] },
    'MQ320': { arc: 10, name: 'Đánh bại Querehsha', desc: 'Dù phải đối đầu với ba Hoàng Đế cùng lúc, Sung vẫn thành công đánh bại Querehsha.', rewards: { exp: 20000 }, unlockCondition: 'MQ319' },
    'MQ321': { arc: 10, name: 'Bại trận trước Rakan và Sillad', desc: 'Sau khi hạ Querehsha, Sung kiệt sức và bại trận trước hai Hoàng Đế còn lại.', rewards: { exp: 20000 }, unlockCondition: 'MQ320' },
    'MQ322': { arc: 10, name: 'Tiến vào thế giới tiềm thức', desc: 'Khi ngã xuống, Sung tiến sâu vào thế giới tiềm thức và gặp Ashborn – Hoàng Đế Bóng Tối tiền nhiệm.', rewards: { exp: 7500 }, unlockCondition: 'MQ321' },
    'MQ323': { arc: 10, name: 'Lời giải thích của Ashborn', desc: 'Ashborn giải thích cho Sung tất cả về các Monarchs và Rulers, nguồn gốc của sức mạnh và cuộc chiến vĩnh cửu.', rewards: { exp: 7500 }, unlockCondition: 'MQ322' },
    'MQ324': { arc: 10, name: 'Sự lựa chọn', desc: 'Ashborn cho Sung lựa chọn: kế thừa sức mạnh và trở thành Hoàng Đế Bóng Tối đời thứ 2, hoặc mãi ở trong thế giới tiềm thức này.', rewards: { exp: 20000 }, unlockCondition: 'MQ323' },
    'MQ325': { arc: 10, name: 'Quyết tâm trở lại', desc: 'Sung vẫn còn những thứ cần làm và cần bảo vệ, anh quyết định trở lại thế giới thực.', rewards: { exp: 7500 }, unlockCondition: 'MQ324' },
    'MQ326': { arc: 10, name: 'Il-Hwan bảo vệ con trai', desc: 'Ở bên ngoài, khi Rakan và Sillad định kết liễu Sung, cha anh – Sung Il-Hwan – xuất hiện và bảo vệ con trai.', rewards: { exp: 20000 }, unlockCondition: 'MQ325' },
    'MQ327': { arc: 10, name: 'Il-Hwan cầm chân hai Hoàng Đế', desc: 'Il-Hwan thành công cầm chân Rakan và Sillad cho đến khi Sung thức tỉnh.', rewards: { exp: 20000 }, unlockCondition: 'MQ326' },
    'MQ328': { arc: 10, name: 'Rakan rút lui', desc: 'Khí tức thay đổi khi Sung đang thức tỉnh khiến Rakan phải rút lui.', rewards: { exp: 7500 }, unlockCondition: 'MQ327' },
    'MQ329': { arc: 10, name: 'Quân đoàn bóng tối thức tỉnh', desc: 'Các binh lính bóng tối lấy lại sức mạnh vốn có, thức tỉnh và đối đầu với Sillad.', rewards: { exp: 20000 }, unlockCondition: 'MQ328' },
    'MQ330': { arc: 10, name: 'Gỡ bỏ mọi hạn chế của Hệ thống', desc: 'Sung hoàn toàn thức tỉnh, mọi hạn chế của Hệ thống được gỡ bỏ.', rewards: { exp: 20000 }, unlockCondition: 'MQ329' },
    'MQ331': { arc: 10, name: 'Trở thành Hoàng Đế Bóng Tối thực thụ', desc: 'Sung đón nhận hoàn toàn sức mạnh của Ashborn, trở thành một vị Hoàng Đế thực thụ, không còn là vật chứa như trước.', rewards: { exp: 20000 }, unlockCondition: 'MQ330' },
    'MQ332': { arc: 10, name: 'Săn lùng Rakan', desc: 'Ngay khi thức tỉnh, Sung tìm đến nơi Rakan đang chạy trốn.', rewards: { exp: 20000 }, unlockCondition: 'MQ331' },
    'MQ333': { arc: 10, name: 'Tiêu diệt Rakan', desc: 'Sung tiêu diệt Rakan – Monarch of Fangs.', rewards: { exp: 20000 }, unlockCondition: 'MQ332', requiresBattle: true, enemy: { name: 'Rakan', str: 450, per: 220, atk: 180, hp: 5000000000, EnemyDefense: 130, isBoss: true } },
    'MQ334': { arc: 10, name: 'Quay về tiêu diệt Sillad', desc: 'Sung quay về và đối đầu với Sillad.', rewards: { exp: 20000 }, unlockCondition: 'MQ333' },
    'MQ335': { arc: 10, name: 'Tiêu diệt Sillad', desc: 'Sung tiêu diệt Sillad – Monarch of Frost.', rewards: { exp: 20000 }, unlockCondition: 'MQ334', requiresBattle: true, enemy: { name: 'Sillad', str: 420, per: 210, atk: 160, hp: 5500000000, EnemyDefense: 125, isBoss: true } },
    'MQ336': { arc: 10, name: 'Gặp cha lần cuối', desc: 'Cha của Sung, Il-Hwan, trốn vào một góc hẻm. Do mượn sức mạnh của Mảnh vỡ Ánh sáng quá độ, cơ thể ông bắt đầu tan rã.', rewards: { exp: 20000 }, unlockCondition: 'MQ335' },
    'MQ337': { arc: 10, name: 'Lời từ biệt', desc: 'Sung kịp gặp cha mình lần cuối, Il-Hwan ra đi trong sự thanh thản.', rewards: { exp: 20000 }, unlockCondition: 'MQ336' },
    'MQ338': { arc: 10, name: 'Cánh cổng mở ra', desc: 'Cánh cổng khổng lồ trên bầu trời Seoul chính thức mở ra.', rewards: { exp: 20000 }, unlockCondition: 'MQ337' },
    'MQ339': { arc: 10, name: 'Không phải quái vật', desc: 'Những kẻ bước ra từ cánh cổng không phải là quái vật, mà là quân đoàn bóng tối do Ashborn để lại.', rewards: { exp: 7500 }, unlockCondition: 'MQ338' },
    'MQ340': { arc: 10, name: 'Grand Marshal Bellion', desc: 'Dẫn đầu quân đoàn là Đại Nguyên Soái (Grand Marshal) Bellion – vị tướng mạnh nhất của Ashborn.', rewards: { exp: 20000 }, unlockCondition: 'MQ339' },
    'MQ341': { arc: 10, name: 'Ba Cổ Long', desc: 'Đi cùng Bellion là ba con Cổ Long có sức mạnh còn mạnh hơn cả Kamish.', rewards: { exp: 20000 }, unlockCondition: 'MQ340' },
    'MQ342': { arc: 10, name: '100.000 quân bóng tối', desc: 'Tất cả quân đoàn bóng tối – 100.000 quân – đã về với Sung.', rewards: { exp: 20000 }, unlockCondition: 'MQ341' },
    'MQ343': { arc: 10, name: 'Sẵn sàng cho trận chiến cuối cùng', desc: 'Sung giờ đã sở hữu đội quân bóng tối hùng mạnh nhất lịch sử, sẵn sàng đối đầu với các Hoàng Đế còn lại.', rewards: { exp: 7500 }, unlockCondition: 'MQ342' },
};


function getSkillIcon(skill) {
    const map = {
        will_to_recover: '❤️',
        longevity: '🛡️',
        detoxification: '🧪',
        tenacity: '🦾',
        advanced_dagger_techniques: '🗡️',
        stealth: '🕵️‍♂️',
        bloodlust: '🔥',
        quicksilver: '⚡',
        mutilation: '🩸',
        dagger_rush: '💨',
        rulers_authority: '👑',
        dragons_roar: '🐉',
        shadow_extraction: '👥',
        shadow_preservation: '✨',
        shadow_exchange: '🔄',
        monarchs_domain: '🏰'
    };
    return map[skill.id] || '✨';
}

function hasSkill(skillId) {
    const { passive, active, job } = gameState.player.skillsUnlocked;
    return passive.includes(skillId) || active.includes(skillId) || job.includes(skillId);
}

function unlockSkill(skillId) {
    if (hasSkill(skillId)) return false;

    const type = ['passive', 'active', 'job'].find(t => skillDefinitions[t].some(s => s.id === skillId));
    if (!type) return false;
    gameState.player.skillsUnlocked[type].push(skillId);
    console.log(`Skill unlocked: ${skillId}`);
    autoSave();
    return true;
}

function refreshSkillUnlocks() {
    const level = gameState.player.level;

    // Passive skills unlock by level
    skillDefinitions.passive.forEach(skill => {
        if (level >= skill.unlockLevel && !hasSkill(skill.id)) {
            unlockSkill(skill.id);
        }
    });

    // Job skills unlock on promotion (and optionally level)
    if (gameState.player.promoted) {
        skillDefinitions.job.forEach(skill => {
            const meetsLevel = !skill.unlockLevel || level >= skill.unlockLevel;
            if (meetsLevel && !hasSkill(skill.id)) {
                unlockSkill(skill.id);
            }
        });
    }
}

function applyPassiveDamageReduction(damage) {
    if (hasSkill('tenacity')) {
        const p = gameState.player;
        if (p.hp / p.maxHp <= 0.3) {
            return Math.ceil(damage * 0.5);
        }
    }
    return damage;
}

function applyPassiveAfterDamage() {
    const p = gameState.player;
    if (hasSkill('will_to_recover') && p.hp / p.maxHp <= 0.35) {
        const heal = Math.ceil(p.maxHp * 0.05);
        p.hp = Math.min(p.maxHp, p.hp + heal);
        addBattleLog(`❤️ Will to Recover hồi ${heal} HP`);
    }
    // Additional passives like longevity/detox can be added here.
}

function getUnlockedBattleSkills() {
    // Active skills + job skills are usable in battle
    const active = gameState.player.skillsUnlocked.active || [];
    const job = gameState.player.skillsUnlocked.job || [];
    return [...active, ...job];
}

// Ensure player starts with appropriate skills unlocked
refreshSkillUnlocks();

// Initialize the game UI
document.addEventListener('DOMContentLoaded', () => {
    initializeUI();
    setupEventListeners();
    updateDisplay();
});

// Initialize UI with player data
function initializeUI() {
    // recalc derived numbers
    recalcPlayerAttributes();
    // Update player rank based on initial level
    updatePlayerRankByLevel();
    // ensure current hp/mp start at max
    const p = gameState.player;
    p.hp = p.maxHp;
    p.mp = p.maxMp;
    p.fatigue = 0;
    // set default avatar picture if not assigned
    const avatar = document.getElementById('avatar-img');
    if (avatar && !avatar.src) {
        avatar.src = 'https://via.placeholder.com/120x160?text=Jinwoo';
    }
    // Update header resources
    document.getElementById('gold-display').textContent = gameState.resources.gold;
    document.getElementById('exp-display').textContent = gameState.resources.exp;
    document.getElementById('items-display').textContent = gameState.resources.items;

    // keep canvas player in sync with main state for map mode
    if (typeof player !== 'undefined') {
        player.level = gameState.player.level;
        player.exp = gameState.resources.exp;
        player.gold = gameState.resources.gold;
        player.hp = gameState.player.hp;
        player.maxHp = gameState.player.maxHp;
        player.mp = gameState.player.mp;
        player.maxMp = gameState.player.maxMp;
        player.inventory = gameState.player.inventory;
    }
    // inventory starts empty; nothing to auto-equip yet
    
    // Initialize keystone status
    updateKeystoneStatus();
    
    // Initialize main quest system
    initializeMainQuest();
}

// Setup all event listeners
function setupEventListeners() {
    // Profile icon click
    const profileIcon = document.getElementById('profile-icon');
    if (profileIcon) {
        profileIcon.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            console.log('Profile icon clicked');
            openProfileModal();
        });
    } else {
        console.warn('profile-icon not found');
    }

    // Close profile modal (header X)
    const closeBtn = document.getElementById('close-profile');
    if (closeBtn) closeBtn.addEventListener('click', closeProfileModal);
    // Close panel button - with proper event handling
    const closePanelBtn = document.getElementById('close-profile-panel');
    if (closePanelBtn) {
        closePanelBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            closeProfileModal();
        });
    }

    // Modal overlay click
    const modalOverlay = document.getElementById('modal-overlay');
    modalOverlay.addEventListener('click', (e) => {
        // Close whichever modal is open
        const profileModal = document.getElementById('profile-modal');
        const commandersModal = document.getElementById('commanders-modal');
        const bagModal = document.getElementById('bag-modal');
        const shopModal = document.getElementById('shop-modal');
        const dungeonModal = document.getElementById('dungeon-modal');
        const powerRatingModal = document.getElementById('power-rating-modal');
        const keystoneModal = document.getElementById('keystone-modal');
        const victoryModal = document.getElementById('victory-modal');
        const rewardModal = document.getElementById('reward-modal');
        const rewardSelectionModal = document.getElementById('reward-selection-modal');
        const dailyQuestModal = document.getElementById('daily-quest-modal');
        const battleModal = document.getElementById('battle-modal');
        
        if (profileModal && !profileModal.classList.contains('hidden')) {
            closeProfileModal();
        } else if (commandersModal && !commandersModal.classList.contains('hidden')) {
            closeCommandersModal();
        } else if (bagModal && !bagModal.classList.contains('hidden')) {
            closeBagModal();
        } else if (shopModal && !shopModal.classList.contains('hidden')) {
            closeShopModal();
        } else if (dungeonModal && !dungeonModal.classList.contains('hidden')) {
            closeDungeonModal();
        } else if (powerRatingModal && !powerRatingModal.classList.contains('hidden')) {
            closePowerRatingModal();
        } else if (keystoneModal && !keystoneModal.classList.contains('hidden')) {
            closeKeystoneModal();
        } else if (victoryModal && !victoryModal.classList.contains('hidden')) {
            closeVictoryModal();
        } else if (rewardModal && !rewardModal.classList.contains('hidden')) {
            declineBattleRewards();
        } else if (rewardSelectionModal && !rewardSelectionModal.classList.contains('hidden')) {
            closeRewardSelectionModal();
        } else if (dailyQuestModal && !dailyQuestModal.classList.contains('hidden')) {
            closeDailyQuestModal();
        } else if (document.getElementById('skill-selection-modal') && !document.getElementById('skill-selection-modal').classList.contains('hidden')) {
            closeSkillSelection();
        } else if (battleModal && !battleModal.classList.contains('hidden')) {
            closeBattleModal();
        }
    });

    // Modal panel click (prevent closing when clicking inside)
    const profilePanel = document.querySelector('.profile-panel');
    if (profilePanel) profilePanel.addEventListener('click', (e) => e.stopPropagation());

    // Footer buttons
    document.getElementById('bag-btn').addEventListener('click', openBagModal);

    document.getElementById('skills-btn').addEventListener('click', () => {
        openSkillTreeModal();
    });

    document.getElementById('shop-btn').addEventListener('click', openShopModal);

    const forgeBtn = document.getElementById('forge-btn');
    if (forgeBtn) {
        forgeBtn.addEventListener('click', openForgeModal);
    }

    document.getElementById('story-btn').addEventListener('click', () => {
        openMainQuestModal();
    });

    // Commanders button
    document.getElementById('commanders-btn').addEventListener('click', () => {
        console.log('Tướng Lĩnh Bóng Tối');
        openCommandersModal();
    });

    // Power Rating button
    document.getElementById('power-rating-btn').addEventListener('click', () => {
        console.log('Chỉ Số Sức Mạnh');
        openPowerRatingModal();
    });

    // Keystone Dungeons button
    document.getElementById('keystone-btn').addEventListener('click', () => {
        if (gameState.keystones.available.includes('promotion')) {
            openPromotionDungeonModal();
        } else if (gameState.keystones.available.length === 0) {
            alert('🔒 Bạn chưa có chìa khóa!');
            return;
        } else {
            console.log('Hầm Ngục Chìa Khóa');
            openKeystoneModal();
        }
    });

    // Dungeon tiles
    // Use event delegation on dungeons-grid to avoid duplicate listeners
    const dungeonsGrid = document.querySelector('.dungeons-grid');
    if (dungeonsGrid && !dungeonsGrid.dataset.listenerAdded) {
        dungeonsGrid.addEventListener('click', (e) => {
            const tile = e.target.closest('.dungeon-tile');
            if (!tile) return;
            
            const typeMatch = tile.className.match(/dungeon-(gold|exp|quest|power-rating|shadow|keystone|chunk|unique-boss)/);
            if (!typeMatch) return;
            
            const type = typeMatch[1];
            if (type === 'gold' || type === 'exp' || type === 'shadow' || type === 'chunk') {
                console.log('Dungeon clicked:', type);
                openDungeonModal(type);
            } else if (type === 'quest') {
                console.log('Daily Quests');
                openDailyQuestModal();
            } else if (type === 'power-rating') {
                // Already handled by specific button listener above
                return;
            } else if (type === 'unique-boss') {
                console.log('Unique Boss clicked');
                if (gameState.mainQuests.crimsonDragonUnlocked) {
                    openCrimsonDragonModal();
                } else {
                    showCustomAlert('Người chơi chưa đạt điều kiện yêu cầu!');
                }
            }
        });
        dungeonsGrid.dataset.listenerAdded = 'true';
    }

    // Ripple effect for buttons (timed, purple glow)
    document.addEventListener('click', (e) => {
        const button = e.target.closest('button');
        if (!button) return;

        const rect = button.getBoundingClientRect();
        const ripple = document.createElement('span');
        ripple.className = 'ripple';

        const size = Math.max(rect.width, rect.height) * 1.2;
        ripple.style.width = ripple.style.height = `${size}px`;
        ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
        ripple.style.top = `${e.clientY - rect.top - size / 2}px`;

        button.appendChild(ripple);
        setTimeout(() => ripple.remove(), 600);
    });
}


// Open profile modal
function openProfileModal() {
    try {
        const modal = document.getElementById('profile-modal');
        const overlay = document.getElementById('modal-overlay');
        
        if (!modal) {
            console.error('profile-modal element not found');
            return;
        }
        
        // Ensure data is up to date
        recalcPlayerAttributes();
        
        // Update profile display with current data
        updateProfileDisplay();
        
        modal.classList.remove('hidden');
        modal.classList.add('pulse-glow');
    } catch (error) {
        console.error('Error in openProfileModal:', error);
        try {
            const modal = document.getElementById('profile-modal');
            if (modal) {
                modal.classList.remove('hidden');
            }
        } catch(e) {
            console.error('Failed to show modal:', e);
        }
    }
}

// Close profile modal
function closeProfileModal() {
    try {
        const modal = document.getElementById('profile-modal');
        const overlay = document.getElementById('modal-overlay');
        
        if (!modal || !overlay) {
            console.warn('Modal or overlay not found when closing');
            return;
        }
        
        modal.classList.add('hidden');
        overlay.classList.add('hidden');
        modal.classList.remove('pulse-glow');
    } catch (error) {
        console.error('Error in closeProfileModal:', error);
    }
}

// Open commanders modal
function openCommandersModal() {
    // Create a commanders modal if it doesn't exist
    let commandersModal = document.getElementById('commanders-modal');
    
    if (!commandersModal) {
        commandersModal = document.createElement('div');
        commandersModal.id = 'commanders-modal';
        commandersModal.className = 'modal';
        commandersModal.innerHTML = `
            <div class="commanders-panel">
                <div class="profile-header">
                    <span>Shadow Commanders</span>
                    <button class="close-btn" id="close-commanders">×</button>
                </div>
                <div class="commanders-list" id="commanders-list">
                    <div class="no-commanders">Chưa thu thập tướng lĩnh nào</div>
                </div>
            </div>
        `;
        document.body.appendChild(commandersModal);
        
        // Add close button listener
        document.getElementById('close-commanders').addEventListener('click', closeCommandersModal);
    }
    
    // Always ensure correct z-index
    commandersModal.style.zIndex = '1100';
    
    // Update commanders list
    updateCommandersList();
    
    // Add panel click listener to prevent overlay close
    const commandersPanel = document.querySelector('.commanders-panel');
    if (commandersPanel) {
        commandersPanel.addEventListener('click', (e) => e.stopPropagation());
    }
    
    commandersModal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

// Update commanders list display
function updateCommandersList() {
    const commandersList = document.getElementById('commanders-list');
    
    if (!commandersList) return;
    
    if (gameState.commanders.length === 0) {
        commandersList.innerHTML = '<div class="no-commanders">Chưa thu thập tướng lĩnh nào</div>';
        return;
    }
    
    commandersList.innerHTML = gameState.commanders.map(cmd => {
        const displayName = cmd.isShadow && cmd.customName ? cmd.customName : cmd.name;
        const rankDisplay = cmd.isShadow ? cmd.shadowRank : (cmd.rank || 'Unknown');

        const iconMap = {
            'Igris': 'Igris icon.png',
            'Tank': 'Tank icon.png',
            'Iron': 'Iron icon.png',
            'Tusk': 'Tusk icon.png',
            'Kaisel': 'Kaisel icon.webp',
            'Beru': 'Beru icon.png',
        };

        let avatarHtml;
        if (iconMap[cmd.name]) {
            avatarHtml = `<img src="image/${iconMap[cmd.name]}" alt="${cmd.name}" style="width: 44px; height: 44px; object-fit: contain; border-radius: 8px;"/>`;
        } else if (cmd.icon && typeof cmd.icon === 'string' && cmd.icon.endsWith('.png')) {
            avatarHtml = `<img src="image/${cmd.icon}" alt="${cmd.name}" style="width: 44px; height: 44px; object-fit: contain; border-radius: 8px;"/>`;
        } else if (cmd.icon) {
            avatarHtml = cmd.icon;
        } else {
            avatarHtml = '⚔️';
        }

        return `
            <div class="commander-card" style="cursor: pointer;" onclick="openShadowDetailModal(${cmd.id})">
                <div class="commander-avatar">${avatarHtml}</div>
                <div class="commander-info">
                    <div class="commander-name">${displayName}</div>
                    <div class="commander-rank">Rank: ${rankDisplay}</div>
                </div>
            </div>
        `;
    }).join('');
}

// Close commanders modal
function closeCommandersModal() {
    const modal = document.getElementById('commanders-modal');
    const overlay = document.getElementById('modal-overlay');
    
    if (modal) modal.classList.add('hidden');
    overlay.classList.add('hidden');
}
// Shadow Extraction UI
function renderShadowCommanderIcon(cmd) {
    const iconMap = {
        'Igris': 'Igris icon.png',
        'Tank': 'Tank icon.png',
        'Iron': 'Iron icon.png',
        'Tusk': 'Tusk icon.png',
        'Kaisel': 'Kaisel icon.webp',
        'Beru': 'Beru icon.png'
    };

    if (iconMap[cmd.name]) {
        return `<img src="image/${iconMap[cmd.name]}" alt="${cmd.name}" style="width:44px;height:44px;object-fit:contain;border-radius:8px;"/>`;
    }

    if (cmd.icon && typeof cmd.icon === 'string') {
        const parseIcon = cmd.icon.trim();
        if (parseIcon.startsWith('image/')) {
            return `<img src="${parseIcon}" alt="${cmd.name}" style="width:44px;height:44px;object-fit:contain;border-radius:8px;"/>`;
        }
        if (parseIcon.endsWith('.png') || parseIcon.endsWith('.webp') || parseIcon.endsWith('.jpg') || parseIcon.endsWith('.jpeg')) {
            return `<img src="image/${parseIcon.replace(/^image\//, '')}" alt="${cmd.name}" style="width:44px;height:44px;object-fit:contain;border-radius:8px;"/>`;
        }
        return `<span style="font-size:24px;">${parseIcon}</span>`;
    }

    return '⚔️';
}

function toggleShadowExtractionCommanderSelection(commanderId) {
    const cards = Array.from(document.querySelectorAll('.shadow-extraction-card'));
    const selectedCards = cards.filter(card => card.classList.contains('selected'));
    const card = cards.find(c => Number(c.getAttribute('data-id')) === commanderId);
    if (!card) return;

    if (card.classList.contains('selected')) {
        card.classList.remove('selected');
    } else {
        if (selectedCards.length >= 3) {
            alert('🔒 Chỉ chọn tối đa 3 tướng lĩnh bóng tối.');
            return;
        }
        card.classList.add('selected');
    }
}

function openShadowExtractionModal() {
    closeSkillSelection();

    const commanders = gameState.commanders || [];
    if (commanders.length === 0) {
        alert('⚠️ Bạn không có tướng lĩnh bóng tối nào để triệu hồi.');
        return;
    }

    let modal = document.getElementById('shadow-extraction-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'shadow-extraction-modal';
        modal.className = 'modal';
        modal.style.zIndex = '1025';
        modal.innerHTML = `
            <div class="commanders-panel" style="width: 90%; max-width: 540px;">
                <div class="profile-header">
                    <span>Chọn tối đa 3 Tướng Lĩnh Bóng Tối</span>
                    <button class="close-btn" id="close-shadow-extraction">×</button>
                </div>
                <div class="commanders-list" id="shadow-extraction-list" style="max-height: 420px; overflow-y: auto; margin-top: 8px;"></div>
                <div style="padding: 10px; text-align: center;">
                    <button class="action-btn" id="confirm-shadow-extraction" style="padding: 14px 22px; font-size: 18px; width: 90%; max-width: 320px;">Xác nhận (Triệu hồi)</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        document.getElementById('close-shadow-extraction').addEventListener('click', closeShadowExtractionModal);
        document.getElementById('confirm-shadow-extraction').addEventListener('click', confirmShadowExtractionSelection);
    }

    const list = document.getElementById('shadow-extraction-list');
    if (!list) return;

    list.innerHTML = commanders.map(cmd => {
        const isSelected = commanders.length <= 3;
        return `
            <div class="shadow-extraction-card${isSelected ? ' selected' : ''}" data-id="${cmd.id}">
                <div style="display: flex; align-items: center;">
                    <div style="width: 44px; height: 44px; margin-right: 10px;">${renderShadowCommanderIcon(cmd)}</div>
                    <div>
                        <div style="font-size: 16px; font-weight: 600;">${cmd.name}</div>
                        <div style="font-size: 12px; color: #ccc;">${cmd.shadowRank || cmd.rank || 'Unknown'}</div>
                    </div>
                </div>
                <div class="shadow-extraction-label" style="font-size: 12px; color: #f0f0f0; background: rgba(0,0,0,0.2); padding: 4px 8px; border-radius: 6px;">Chọn</div>
            </div>`;
    }).join('');

    // Attach click handlers after rendering
    list.querySelectorAll('.shadow-extraction-card').forEach(card => {
        card.addEventListener('click', () => {
            const commanderId = Number(card.getAttribute('data-id'));
            toggleShadowExtractionCommanderSelection(commanderId);
        });
    });

    modal.classList.remove('hidden');

    // Prevent overlay closing from global overlay so users can interact with battle UI as needed
    const panel = modal.querySelector('.commanders-panel');
    if (panel) panel.addEventListener('click', e => e.stopPropagation());
}

function closeShadowExtractionModal() {
    const modal = document.getElementById('shadow-extraction-modal');
    if (modal) modal.classList.add('hidden');

    // Hide global overlay to prevent lingering dimming effect after closing extraction panel
    const overlay = document.getElementById('modal-overlay');
    if (overlay) overlay.classList.add('hidden');
}

function confirmShadowExtractionSelection() {
    const selectedCards = Array.from(document.querySelectorAll('.shadow-extraction-card.selected'));
    const selectedIds = selectedCards.map(card => Number(card.getAttribute('data-id')));

    if (selectedIds.length === 0) {
        alert('⚠️ Vui lòng chọn ít nhất 1 tướng lĩnh bóng tối.');
        return;
    }

    const selectedCommanders = gameState.commanders.filter(c => selectedIds.includes(c.id));
    closeShadowExtractionModal();
    summonShadowCommanders(selectedCommanders);
}

function summonShadowCommanders(commanders) {
    gameState.battle.shadowSoldiers = [];
    const enemy = gameState.battle.currentEnemy;

    commanders.forEach(commander => {
        // Use player-like formulas for HP and damage calculation
        const shadowRankMult = getShadowRankMultiplier(commander.shadowRank || 'Normal');
        
        // HP formula: same as player (100 + VIT * 300) but scaled by shadow rank
        const baseHp = 100;
        const vitBonus = (commander.vit || commander.VIT || commander.stats?.vit || commander.stats?.VIT || 100) * 300;
        const soldierHp = Math.floor((baseHp + vitBonus) * shadowRankMult);
        
        // Combat stats using player-like formulas (include rank multiplier)
        const commanderSTR = Number(commander.STR || commander.str || commander.stats?.STR || commander.stats?.str || 100);
        const commanderPER = Number(commander.PER || commander.per || commander.stats?.PER || commander.stats?.per || 50);
        const commanderATK = Number(commander.ATK || commander.atk || commander.stats?.ATK || commander.stats?.atk || 5);
        const soldierStats = {
            STR: Math.max(1, Math.floor(commanderSTR * shadowRankMult)),
            PER: Math.max(1, Math.floor(commanderPER * shadowRankMult)),
            ATK: Math.max(1, Math.floor(commanderATK * shadowRankMult)),
            EnemyDefense: 0 // Soldiers don't have defense for damage calculation
        };
        
        // Calculate damage using same formula as player (will be recalculated each turn)
        const soldierDamage = calculateDamage(soldierStats, { EnemyDefense: enemy.EnemyDefense || 0 }).damage;
        
        const soldierSpeed = (commander.agi || commander.AGI || commander.stats?.AGI || commander.stats?.agi || 50) + 10;

        gameState.battle.shadowSoldiers.push({
            name: commander.name,
            hp: soldierHp,
            maxHp: soldierHp,
            damage: soldierDamage, // This will be recalculated each turn
            stats: soldierStats, // Store stats for damage recalculation
            turns: 5,
            resurrectTurns: 0,
            speed: soldierSpeed
        });
    });

    const totalSoldiers = gameState.battle.shadowSoldiers.length;
    const soldierNames = gameState.battle.shadowSoldiers.map(s => s.name).join(', ');
    addBattleLog(`👥 Shadow Extraction: Triệu hồi ${totalSoldiers} lính bóng tối - ${soldierNames}`);

    // Rebuild turn queue to include newly summoned soldiers
    gameState.battle.turnQueue = buildBattleTurnQueue();
    updateTurnOrderUI();
    
    updateBattleDisplay();
    closeSkillSelection();
    
    // End player turn after summoning (skill consumes turn)
    setTimeout(() => {
        if (gameState.battle.isInBattle) {
            endBattleTurn();
        }
    }, 1000);
}

// ---------- Shop Items ----------
const shopEquipment = [ 
    // Helmets (E-D-C ranks + S rank quest variant)
    { id: 'shop-h1', name: 'Leather Cap', type: 'equipment', subType: 'helmet', rank: 'E', icon: '⛑️', price: 50, stats: { vit: 2 } },
    { id: 'shop-h2', name: 'Iron Helmet', type: 'equipment', subType: 'helmet', rank: 'D', icon: '⛑️', price: 100, stats: { vit: 4, damageReduction: 0.03 } },
    { id: 'shop-h3', name: 'Steel Helm', type: 'equipment', subType: 'helmet', rank: 'C', icon: '⛑️', price: 300, stats: { vit: 7, damageReduction: 0.05 } },
    { id: 'shop-h4', name: 'Red Knight\'s Helmet', type: 'equipment', subType: 'helmet', rank: 'S', icon: '⛑️', price: 15000, stats: { str: 30, vit: 15, damageReduction: 0.15 } },
    
    // === WEAPONS BY TYPE ===
    // Swords (Kiếm đơn) - Single blade, balanced
    { id: 'shop-w-sword-e', name: 'Wooden Sword', type: 'equipment', subType: 'weapon', weaponType: 'sword', rank: 'E', icon: '⚔️', price: 80, stats: { ATK: 1 } },
    { id: 'shop-w-sword-d', name: 'Iron Sword', type: 'equipment', subType: 'weapon', weaponType: 'sword', rank: 'D', icon: '⚔️', price: 600, stats: { ATK: 4 } },
    { id: 'shop-w-sword-c', name: 'Steel Sword', type: 'equipment', subType: 'weapon', weaponType: 'sword', rank: 'C', icon: '⚔️', price: 800, stats: { ATK: 12, str: 2 } },
    { id: 'shop-w-sword-b', name: 'Mithril Sword', type: 'equipment', subType: 'weapon', weaponType: 'sword', rank: 'B', icon: '⚔️', price: 1200, stats: { ATK: 30, str: 5 } },
    { id: 'shop-w-sword-a', name: 'Legendary Sword', type: 'equipment', subType: 'weapon', weaponType: 'sword', rank: 'A', icon: '⚔️', price: 5500, stats: { ATK: 50, str: 8 } },
    
    // Rapiers (Rapier) - Fast, precision strikes
    { id: 'shop-w-rapier-c', name: 'Elegant Rapier', type: 'equipment', subType: 'weapon', weaponType: 'rapier', rank: 'C', icon: '🗡️', price: 300, stats: { ATK: 10, per: 4 } },
    { id: 'shop-w-rapier-b', name: 'Duelist\'s Rapier', type: 'equipment', subType: 'weapon', weaponType: 'rapier', rank: 'B', icon: '🗡️', price: 1400, stats: { ATK: 28, per: 8 } },
    { id: 'shop-w-rapier-a', name: 'Grand Master Rapier', type: 'equipment', subType: 'weapon', weaponType: 'rapier', rank: 'A', icon: '🗡️', price: 6000, stats: { ATK: 45, per: 12 } },
    
    // Greatswords (Đại Kiếm) - Slow, heavy damage
    { id: 'shop-w-gs-d', name: 'Heavy Saber', type: 'equipment', subType: 'weapon', weaponType: 'greatsword', rank: 'D', icon: '⚔️', price: 200, stats: { ATK: 7, str: 3 } },
    { id: 'shop-w-gs-c', name: 'Claymore', type: 'equipment', subType: 'weapon', weaponType: 'greatsword', rank: 'C', icon: '⚔️', price: 500, stats: { ATK: 22, str: 6 } },
    { id: 'shop-w-gs-b', name: 'Executioner\'s Axe', type: 'equipment', subType: 'weapon', weaponType: 'greatsword', rank: 'B', icon: '⚔️', price: 1600, stats: { ATK: 50, str: 10 } },
    { id: 'shop-w-gs-a', name: 'Titan\'s Cleaver', type: 'equipment', subType: 'weapon', weaponType: 'greatsword', rank: 'A', icon: '⚔️', price: 7000, stats: { ATK: 70, str: 15 } },
    
    // Daggers (Dao găm) - Fast attacks, piercing
    { id: 'shop-w-dagger-e', name: 'Rusty Dagger', type: 'equipment', subType: 'weapon', weaponType: 'dagger', rank: 'E', icon: '🔪', price: 60, stats: { ATK: 2, per: 1 }, onHitEffects: [{ type: 'bleed', damagePerTurn: 2, duration: 1, chance: 0.3 }] },
    { id: 'shop-w-dagger-d', name: 'Bone Dagger', type: 'equipment', subType: 'weapon', weaponType: 'dagger', rank: 'D', icon: '🔪', price: 500, stats: { ATK: 5, per: 2 }, onHitEffects: [{ type: 'bleed', damagePerTurn: 3, duration: 2, chance: 0.35 }] },
    { id: 'shop-w-dagger-c', name: 'Poison Dagger', type: 'equipment', subType: 'weapon', weaponType: 'dagger', rank: 'C', icon: '🔪', price: 800, stats: { ATK: 14, per: 4 }, onHitEffects: [{ type: 'poison', damagePerTurn: 4, duration: 3, chance: 0.4 }] },
    { id: 'shop-w-dagger-b', name: 'Assassin\'s Blade', type: 'equipment', subType: 'weapon', weaponType: 'dagger', rank: 'B', icon: '🔪', price: 1300, stats: { ATK: 35, per: 7 }, onHitEffects: [{ type: 'poison', damagePerTurn: 6, duration: 3, chance: 0.45 }] },
    { id: 'shop-knight-killer', name: 'Knight Killer', type: 'equipment', subType: 'weapon', weaponType: 'dagger', rank: 'B', icon: '🔪', price: 2500, stats: { ATK: 75 }, onHitEffects: [{ type: 'armor', multiplier: 1.25, chance: 1 }] },
    { id: 'shop-w-dagger-a', name: 'Deathstrike', type: 'equipment', subType: 'weapon', weaponType: 'dagger', rank: 'A', icon: '🔪', price: 6500, stats: { ATK: 55, per: 11 }, onHitEffects: [{ type: 'poison', damagePerTurn: 10, duration: 3, chance: 0.5 }] },
    
    // Bows (Cung) - Ranged, precision-based
    { id: 'shop-w-bow-d', name: 'Wooden Bow', type: 'equipment', subType: 'weapon', weaponType: 'bow', rank: 'D', icon: '🏹', price: 700, stats: { ATK: 6, per: 3, agi: 2 } },
    { id: 'shop-w-bow-c', name: 'Ranger\'s Bow', type: 'equipment', subType: 'weapon', weaponType: 'bow', rank: 'C', icon: '🏹', price: 800, stats: { ATK: 16, per: 6, agi: 4 } },
    { id: 'shop-w-bow-b', name: 'Master Archer\'s Bow', type: 'equipment', subType: 'weapon', weaponType: 'bow', rank: 'B', icon: '🏹', price: 1550, stats: { ATK: 38, per: 9, agi: 7 } },
    { id: 'shop-w-bow-a', name: 'Celestial Bow', type: 'equipment', subType: 'weapon', weaponType: 'bow', rank: 'A', icon: '🏹', price: 6800, stats: { ATK: 58, per: 14, agi: 10 } },
    
    // Gauntlets / Fist Weapons (Găng tay vũ khí) - Martial arts, close combat
    { id: 'shop-w-gaunt-e', name: 'Leather Knuckles', type: 'equipment', subType: 'weapon', weaponType: 'gauntlet', rank: 'E', icon: '👊', price: 100, stats: { ATK: 1, agi: 1 } },
    { id: 'shop-w-gaunt-d', name: 'Iron Knuckles', type: 'equipment', subType: 'weapon', weaponType: 'gauntlet', rank: 'D', icon: '👊', price: 900, stats: { ATK: 5, str: 1, agi: 2 } },
    { id: 'shop-w-gaunt-c', name: 'Steel Gauntlets', type: 'equipment', subType: 'weapon', weaponType: 'gauntlet', rank: 'C', icon: '👊', price: 1700, stats: { ATK: 13, str: 3, agi: 3 } },
    { id: 'shop-w-gaunt-b', name: 'Dragon Fists', type: 'equipment', subType: 'weapon', weaponType: 'gauntlet', rank: 'B', icon: '👊', price: 3500, stats: { ATK: 32, str: 8, agi: 5 } },
    { id: 'shop-w-gaunt-a', name: 'Emperor\'s Knuckles', type: 'equipment', subType: 'weapon', weaponType: 'gauntlet', rank: 'A', icon: '👊', price: 7200, stats: { ATK: 52, str: 12, agi: 8 } },
    
    // Magic Staff (Quyền Trượng) - Magic-based, INT scaling
    { id: 'shop-w-staff-e', name: 'Apprentice Staff', type: 'equipment', subType: 'weapon', weaponType: 'staff', rank: 'E', icon: '🔱', price: 120, stats: { ATK: 2, int: 2, mp: 10 } },
    { id: 'shop-w-staff-d', name: 'Mage Staff', type: 'equipment', subType: 'weapon', weaponType: 'staff', rank: 'D', icon: '🔱', price: 250, stats: { ATK: 6, int: 5, mp: 25 } },
    { id: 'shop-w-staff-c', name: 'Arcane Rod', type: 'equipment', subType: 'weapon', weaponType: 'staff', rank: 'C', icon: '🔱', price: 400, stats: { ATK: 16, int: 8, mp: 40 } },
    { id: 'shop-w-staff-b', name: 'Sorcerer\'s Staff', type: 'equipment', subType: 'weapon', weaponType: 'staff', rank: 'B', icon: '🔱', price: 1850, stats: { ATK: 40, int: 15, mp: 70 } },
    { id: 'shop-w-staff-a', name: 'Grand Magician\'s Rod', type: 'equipment', subType: 'weapon', weaponType: 'staff', rank: 'A', icon: '🔱', price: 7600, stats: { ATK: 62, int: 25, mp: 120 } },
    
    // Armor
    { id: 'shop-a1', name: 'Cloth Robe', type: 'equipment', subType: 'armor', rank: 'E', icon: '🛡️', price: 100, stats: { vit: 1 } },
    { id: 'shop-a2', name: 'Leather Armor', type: 'equipment', subType: 'armor', rank: 'D', icon: '🛡️', price: 800, stats: { vit: 4, damageReduction: 0.02 } },
    { id: 'shop-a3', name: 'High Knight\'s Chestplate', type: 'equipment', subType: 'armor', rank: 'B', icon: '🛡️', price: 1800, stats: { vit: 10, damageReduction: 0.07 } },
    
    // Gloves
    { id: 'shop-g1', name: 'Cloth Gloves', type: 'equipment', subType: 'gloves', rank: 'E', icon: '👊', price: 70, stats: { per: 1 } },
    { id: 'shop-g2', name: 'Leather Gloves', type: 'equipment', subType: 'gloves', rank: 'D', icon: '👊', price: 500, stats: { per: 3 } },
    { id: 'shop-g3', name: 'Archer\'s Gloves', type: 'equipment', subType: 'gloves', rank: 'C', icon: '👊', price: 700, stats: { per: 5 } },
    { id: 'shop-g4', name: 'High Knight\'s Gauntlet', type: 'equipment', subType: 'gloves', rank: 'B', icon: '👊', price: 1200, stats: { per: 7, damageReduction: 0.03 } },
    
    // Boots
    { id: 'shop-b1', name: 'Novice Boots', type: 'equipment', subType: 'boots', rank: 'E', icon: '🥾', price: 90, stats: { agi: 1 } },
    { id: 'shop-b2', name: 'Leather Boots', type: 'equipment', subType: 'boots', rank: 'D', icon: '🥾', price: 650, stats: { agi: 4 } },
    { id: 'shop-b3', name: 'Assassin\'s Shoes', type: 'equipment', subType: 'boots', rank: 'B', icon: '🥾', price: 1600, stats: { agi: 10 } },
    
    // Necklaces
    { id: 'shop-n1', name: 'Wooden Pendant', type: 'equipment', subType: 'necklace', rank: 'E', icon: '📿', price: 110, stats: { mp: 5 } },
    { id: 'shop-n2', name: 'Silver Necklace', type: 'equipment', subType: 'necklace', rank: 'D', icon: '📿', price: 750, stats: { mp: 15 } },
    { id: 'shop-n3', name: 'Warden\'s Necklace', type: 'equipment', subType: 'necklace', rank: 'B', icon: '📿', price: 1400, stats: { agi: 10 } },
    
    // Rings
    { id: 'shop-r1', name: 'Brass Ring', type: 'equipment', subType: 'ring', rank: 'E', icon: '💍', price: 130, stats: { int: 1 } },
    { id: 'shop-r2', name: 'Silver Ring', type: 'equipment', subType: 'ring', rank: 'D', icon: '💍', price: 450, stats: { int: 3 } },
    { id: 'shop-r3', name: 'High Magician\'s Ring', type: 'equipment', subType: 'ring', rank: 'A', icon: '💍', price: 8000, stats: { int: 20 } },
    
    // Belts (Thắt lưng) - Direct VIT bonus
    { id: 'shop-belt-e', name: 'Cloth Belt', type: 'equipment', subType: 'belt', rank: 'E', icon: '🔗', price: 80, stats: { vit: 1 } },
    { id: 'shop-belt-d', name: 'Leather Belt', type: 'equipment', subType: 'belt', rank: 'D', icon: '🔗', price: 100, stats: { vit: 3 } },
    { id: 'shop-belt-c', name: 'Steel Belt', type: 'equipment', subType: 'belt', rank: 'C', icon: '🔗', price: 300, stats: { vit: 6 } },
    { id: 'shop-belt-b', name: 'Knight\'s Belt', type: 'equipment', subType: 'belt', rank: 'B', icon: '🔗', price: 1500, stats: { vit: 12 } },
    { id: 'shop-belt-a', name: 'Guardian\'s Belt', type: 'equipment', subType: 'belt', rank: 'A', icon: '🔗', price: 7200, stats: { vit: 20 } },
    { id: 'shop-belt-s', name: 'Divine Belt', type: 'equipment', subType: 'belt', rank: 'S', icon: '🔗', price: 20000, stats: { vit: 30 } }
];

// ========== POTIONS SHOP ==========
const shopPotions = [
    // HP Potions
    { id: 'shop-potion-hp-e', name: 'Health Potion E', type: 'consumable', effect: 'heal', value: 0.05, rank: 'E', icon: '🧪', price: 10 },
    { id: 'shop-potion-hp-d', name: 'Health Potion D', type: 'consumable', effect: 'heal', value: 0.10, rank: 'D', icon: '🧪', price: 25 },
    { id: 'shop-potion-hp-c', name: 'Health Potion C', type: 'consumable', effect: 'heal', value: 0.20, rank: 'C', icon: '🧪', price: 50 },
    { id: 'shop-potion-hp-b', name: 'Health Potion B', type: 'consumable', effect: 'heal', value: 0.40, rank: 'B', icon: '🧪', price: 150 },
    { id: 'shop-potion-hp-a', name: 'Health Potion A', type: 'consumable', effect: 'heal', value: 0.60, rank: 'A', icon: '🧪', price: 400 },
    { id: 'shop-potion-hp-s', name: 'Health Potion S', type: 'consumable', effect: 'heal', value: 0.80, rank: 'S', icon: '🧪', price: 800 },
    
    // MP Potions
    { id: 'shop-potion-mp-e', name: 'Mana Potion E', type: 'consumable', effect: 'mana', value: 0.05, rank: 'E', icon: '🔋', price: 10 },
    { id: 'shop-potion-mp-d', name: 'Mana Potion D', type: 'consumable', effect: 'mana', value: 0.10, rank: 'D', icon: '🔋', price: 25 },
    { id: 'shop-potion-mp-c', name: 'Mana Potion C', type: 'consumable', effect: 'mana', value: 0.20, rank: 'C', icon: '🔋', price: 50 },
    { id: 'shop-potion-mp-b', name: 'Mana Potion B', type: 'consumable', effect: 'mana', value: 0.40, rank: 'B', icon: '🔋', price: 150 },
    { id: 'shop-potion-mp-a', name: 'Mana Potion A', type: 'consumable', effect: 'mana', value: 0.60, rank: 'A', icon: '🔋', price: 400 },
    { id: 'shop-potion-mp-s', name: 'Mana Potion S', type: 'consumable', effect: 'mana', value: 0.80, rank: 'S', icon: '🔋', price: 800 }
];

// ---------- Shop UI ----------

function createShopModal() {
    const modal = document.createElement('div');
    modal.id = 'shop-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="shop-panel">
            <button class="status-close" id="close-shop-panel">×</button>
            <div class="status-title" style="text-align: center; letter-spacing: 8px;">SHOP</div>
            <div class="shop-tabs">
                <div class="shop-tab active" data-filter="all">🛡️ All</div>
                <div class="shop-tab" data-filter="helmet">⛑️ Helmets</div>
                <div class="shop-tab" data-filter="weapon">⚔️ Weapons</div>
                <div class="shop-tab" data-filter="armor">🛡️ Armor</div>
                <div class="shop-tab" data-filter="gloves">👊 Gloves</div>
                <div class="shop-tab" data-filter="boots">🥾 Boots</div>
                <div class="shop-tab" data-filter="necklace">📿 Necklaces</div>
                <div class="shop-tab" data-filter="belt">🔗 Belts</div>
                <div class="shop-tab" data-filter="ring">💍 Rings</div>
                <div class="shop-tab" data-filter="potion">🧪 Potions</div>
                <div class="shop-tab" data-filter="sell">💰 Sell Items</div>
            </div>
            <div class="shop-items" id="shop-items"></div>
            <div class="shop-gold-display">💰 Gold: <span id="shop-gold-amount">0</span></div>
        </div>
    `;
    document.body.appendChild(modal);

    // close button listener
    document.getElementById('close-shop-panel').addEventListener('click', closeShopModal);
    // prevent overlay closing when clicking inside
    const shopPanel = modal.querySelector('.shop-panel');
    shopPanel.addEventListener('click', e => e.stopPropagation());

    // tab click handling
    modal.querySelectorAll('.shop-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.shop-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            filterShopItems(tab.getAttribute('data-filter'));
        });
    });

    return modal;
}

function openShopModal() {
    let modal = document.getElementById('shop-modal');
    if (!modal) {
        modal = createShopModal();
    }
    updateShopDisplay('all');
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeShopModal() {
    const modal = document.getElementById('shop-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// Forge functions
function getForgeMultiplier(nextLevel) {
    const multipliers = [1.2, 1.4, 1.6, 1.8, 2.0, 2.2, 2.4, 2.6, 2.8, 3.0];
    return multipliers[nextLevel - 1] || 1;
}

function getForgeSuccessRate(level) {
    const rates = [100, 90, 70, 50, 40, 20, 15, 10, 5, 1];
    return rates[level] || 0;
}

function getForgeCost(item) {
    const level = item.forgeLevel || 0;
    const baseGold = item.price ? Math.max(item.price, 100) : 200;
    const baseChunks = 5;
    return {
        gold: Math.ceil(baseGold * Math.pow(1.2, level)),
        crystals: Math.ceil(baseChunks * Math.pow(1.2, level))
    };
}

function determineForgeTarget(item) {
    const priority = ['ATK', 'hp', 'mp'];
    const secondary = ['str', 'agi', 'per', 'vit', 'int'];

    const stats = item.stats || {};

    for (const key of priority) {
        if (stats[key] !== undefined) {
            return { targetKey: key };
        }
    }

    for (const key of secondary) {
        if (stats[key] !== undefined) {
            return { targetKey: key };
        }
    }

    const fallbackKey = Object.keys(stats).find(k => typeof stats[k] === 'number');
    if (fallbackKey) {
        return { targetKey: fallbackKey };
    }

    return { targetKey: 'ATK' };
}

function openForgeModal() {
    let modal = document.getElementById('forge-modal');
    if (!modal) modal = createForgeModal();
    updateForgeModal();
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeForgeModal() {
    const modal = document.getElementById('forge-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

function createForgeModal() {
    const modal = document.createElement('div');
    modal.id = 'forge-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="forge-panel">
            <button class="status-close" id="close-forge-panel">×</button>
            <div class="status-title">LÒ RÈN</div>
            <div class="forge-header">Đột phá trang bị để đạt tới giới hạn sức mạnh mới.</div>
            <div class="forge-content">
                <div class="forge-left">
                    <div class="forge-subtitle">Danh sách Equipment</div>
                    <div class="forge-list" id="forge-list"></div>
                </div>
                <div class="forge-right">
                    <div class="forge-subtitle">Chi tiết nâng cấp</div>
                    <div class="forge-details" id="forge-details"></div>
                    <button id="forge-upgrade-btn" class="forge-action-btn">NÂNG CẤP</button>
                </div>
            </div>
            <div class="forge-info" id="forge-info">Vui lòng chọn trang bị để kiểm tra chỉ số cộng thêm.</div>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('close-forge-panel').addEventListener('click', closeForgeModal);
    modal.querySelector('.forge-panel').addEventListener('click', e => e.stopPropagation());

    document.getElementById('forge-upgrade-btn').addEventListener('click', () => {
        const selectedId = modal.dataset.selectedItemId;
        if (selectedId) {
            forgeSelectedItem(selectedId);
        } else {
            alert('Vui lòng chọn một trang bị equipment để nâng cấp.');
        }
    });

    return modal;
}

function updateForgeModal() {
    const modal = document.getElementById('forge-modal');
    if (!modal) return;

    const forgeList = document.getElementById('forge-list');
    const forgeDetails = document.getElementById('forge-details');
    const eqItems = gameState.player.inventory.filter(i => i.type === 'equipment');

    forgeList.innerHTML = '';
    if (eqItems.length === 0) {
        forgeList.innerHTML = '<div style="padding: 10px; color: #fff;">Không có equipment trong túi đồ.</div>';
        forgeDetails.innerHTML = '';
        return;
    }

    eqItems.forEach(item => {
        const isActive = modal.dataset.selectedItemId == item.id;
        const card = document.createElement('div');
        card.className = 'forge-item ' + (isActive ? 'active' : '');
        card.innerHTML = `<strong>${item.name}</strong> (Rank ${item.rank}) +${item.forgeLevel || 0}`;
        card.addEventListener('click', () => {
            modal.dataset.selectedItemId = item.id;
            updateForgeModal();
        });
        forgeList.appendChild(card);
    });

    const selected = eqItems.find(i => String(i.id) === String(modal.dataset.selectedItemId));
    if (!selected) {
        forgeDetails.innerHTML = '<div style="padding: 10px; color: #fff;">Chọn trang bị để xem chi tiết.</div>';
        return;
    }

    const nextLevel = Math.min((selected.forgeLevel || 0) + 1, 10);
    const calc = getForgeCost(selected);
    const success = getForgeSuccessRate(selected.forgeLevel || 0);

    // find main stat to bump
    const target = determineForgeTarget(selected);
    const targetKey = target.targetKey;

    const currentValue = selected.stats?.[targetKey] || 0;
    const baseValue = selected.baseStats?.[targetKey] || currentValue;
    const newValue = Math.floor(baseValue * getForgeMultiplier(nextLevel));
    const gain = newValue - baseValue;

    forgeDetails.innerHTML = `
        <div style="padding: 10px; color: #fff;">
            <div><strong>Selected:</strong> ${selected.name} (Rank ${selected.rank})</div>
            <div><strong>Hiện tại:</strong> +${selected.forgeLevel || 0}</div>
            <div><strong>Stat Item:</strong> ${targetKey} ${currentValue} → ${newValue} (x${getForgeMultiplier(nextLevel).toFixed(2)})</div>
            <div><strong>Chances:</strong> ${success}%</div>
            <div><strong>Cost:</strong> ${calc.gold.toLocaleString()} Gold, ${calc.crystals} Crystal Chunk</div>
        </div>
    `;
}

function forgeSelectedItem(itemId) {
    const item = gameState.player.inventory.find(i => String(i.id) === String(itemId));
    if (!item) return;
    if (item.type !== 'equipment') {
        alert('Chỉ equipment mới có thể rèn được.');
        return;
    }

    const level = item.forgeLevel || 0;
    if (level >= 10) {
        alert('Trang bị đã đạt +10, không thể nâng thêm.');
        return;
    }

    const cost = getForgeCost(item);
    if (gameState.resources.gold < cost.gold) {
        alert(`Không đủ vàng. Cần ${cost.gold}, hiện có ${gameState.resources.gold}.`);
        return;
    }
    if (gameState.resources.crystalChunks < cost.crystals) {
        alert(`Không đủ Crystal Chunk. Cần ${cost.crystals}, hiện có ${gameState.resources.crystalChunks}.`);
        return;
    }

    const successRate = getForgeSuccessRate(level);
    const dice = Math.random() * 100;

    gameState.resources.gold -= cost.gold;
    gameState.resources.crystalChunks -= cost.crystals;

    if (dice <= successRate) {
        const nextLevel = level + 1;
        const multiplier = getForgeMultiplier(nextLevel);

        const target = determineForgeTarget(item);
        const targetKey = target.targetKey;
        const baseValue = item.baseStats?.[targetKey] ?? item.stats?.[targetKey] ?? 0;
        const newValue = Math.floor(baseValue * multiplier);

        item.stats = item.stats || {};
        item.stats[targetKey] = newValue;
        item.forgeLevel = nextLevel;

        alert(`🔥 Nâng cấp thành công: ${item.name} +${nextLevel}! (${targetKey}: ${baseValue} → ${newValue})`);
    } else {
        alert('❌ Nâng cấp thất bại.');
    }

    updateDisplay();
    updateBagDisplay(document.querySelector('.tab.active')?.getAttribute('data-cat') || 'all');
    updateForgeModal();
}

function filterShopItems(filter = 'all') { 
    updateShopDisplay(filter);
}

function updateShopDisplay(filter = 'all') {
    const container = document.getElementById('shop-items');
    if (!container) return;

    // Update gold display
    const goldDisplay = document.getElementById('shop-gold-amount');
    if (goldDisplay) goldDisplay.textContent = gameState.resources.gold;

    let items;
    if (filter === 'sell') {
        // Show inventory items for selling
        items = gameState.player.inventory.filter(item => item.type !== 'other' || item.name === 'Mana Crystal');
    } else if (filter === 'potion') {
        items = shopPotions;
    } else {
        items = shopEquipment;
        if (filter !== 'all') {
            items = items.filter(i => i.subType === filter);
        }
    }

    // For sell mode, sort by type then rank
    if (filter === 'sell') {
        const typeOrder = ['equipment', 'consumable'];
        items.sort((a, b) => {
            const typeDiff = typeOrder.indexOf(a.type) - typeOrder.indexOf(b.type);
            if (typeDiff !== 0) return typeDiff;
            const rankOrder = ['E', 'D', 'C', 'B', 'A', 'S'];
            return rankOrder.indexOf(a.rank) - rankOrder.indexOf(b.rank);
        });
    } else {
        // Organize by rank
        const rankOrder = ['E', 'D', 'C', 'B', 'A', 'S'];
        items.sort((a, b) => rankOrder.indexOf(a.rank) - rankOrder.indexOf(b.rank));
    }

    container.innerHTML = items.map(item => {
        const statText = item.stats ? Object.entries(item.stats).map(([k, v]) => `${k.toUpperCase()}: ${v}`).join(' • ') : '';
        const effectText = item.onHitEffect ? `• Effect: ${item.onHitEffect.type}` : '';
        const potionEffect = item.effect ? `• Effect: ${item.effect === 'heal' ? 'Heal HP' : 'Restore MP'} ${(item.value * 100).toFixed(0)}%` : '';
        const tooltip = statText ? `${statText} ${effectText}`.trim() : potionEffect;

        // Calculate sell price
        let sellPrice = 0;
        let priceText = '';
        if (filter === 'sell') {
            if (item.price) {
                // Bought items: max 80% of original price
                sellPrice = Math.floor(item.price * 0.8);
                priceText = sellPrice.toLocaleString();
            } else {
                // Quest items or mana crystals: show price range
                const rankPrices = {
                    'E': [50, 150],
                    'D': [150, 450],
                    'C': [450, 800],
                    'B': [800, 1000],
                    'A': [1000, 4000],
                    'S': [4000, 7000]
                };
                const [min, max] = rankPrices[item.rank] || [10, 100];
                priceText = `${min}~${max}`;
            }
        } else {
            sellPrice = item.price;
            priceText = sellPrice.toLocaleString();
        }

        return `
        <div class="shop-item rank-${item.rank}" title="${tooltip}">
            <div class="shop-item-icon">${item.icon}</div>
            <div class="shop-item-info">
                <div class="shop-item-name">${item.name}</div>
                <div class="shop-item-rank">RANK ${item.rank}</div>
                ${statText ? `<div class="shop-item-stats">${statText}${effectText ? ' • ' + effectText : ''}</div>` : ''}
                ${potionEffect ? `<div class="shop-item-stats">${potionEffect}</div>` : ''}
            </div>
            <div class="shop-item-price">💰 ${priceText}</div>
            <button class="shop-${filter === 'sell' ? 'sell' : 'buy'}-btn" data-id="${item.id}">${filter === 'sell' ? 'SELL' : 'BUY'}</button>
        </div>
    `;
    }).join('');

    // Add button listeners
    if (filter === 'sell') {
        container.querySelectorAll('.shop-sell-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const itemId = btn.getAttribute('data-id');
                sellItemFromShop(itemId);
            });
        });
    } else {
        container.querySelectorAll('.shop-buy-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const itemId = btn.getAttribute('data-id');
                purchaseItem(itemId);
            });
        });
    }
}

function purchaseItem(itemId) {
    const item = shopEquipment.find(i => i.id === itemId) || shopPotions.find(i => i.id === itemId);
    if (!item) return;

    if (gameState.resources.gold < item.price) {
        alert('💵 Gold không đủ! Cần ' + item.price + ' Gold ');
        return;
    }

    // Deduct gold
    gameState.resources.gold -= item.price;
    updateDisplay();

    // Create inventory item (remove id prefix)
    const inventoryItem = {
        id: Date.now(),
        name: item.name,
        type: item.type,
        subType: item.subType || 'potion',
        icon: item.icon,
        rank: item.rank,
        stats: item.stats ? JSON.parse(JSON.stringify(item.stats)) : {},
        baseStats: item.stats ? JSON.parse(JSON.stringify(item.stats)) : {},
        onHitEffect: item.onHitEffect,
        onHitEffects: item.onHitEffects,
        effect: item.effect,
        value: item.value,
        forgeLevel: 0
    };

    // Add to inventory
    addItem(inventoryItem);
    alert('✅ Đã mua ' + item.name + '!');

    // Refresh shop display
    const active = document.querySelector('.shop-tab.active');
    const filter = active ? active.getAttribute('data-filter') : 'all';
    updateShopDisplay(filter);
}

// ---------- Bag / Inventory UI ----------

// create bag modal HTML structure the first time it's needed
function createBagModal() {
    const modal = document.createElement('div');
    modal.id = 'bag-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="bag-panel">
            <button class="status-close" id="close-bag-panel">×</button>
            <div class="status-title">INVENTORY</div>
            <div class="bag-content">
                <div class="equipment-section">
                    <div class="equipment-grid">
                        <div class="equip-weapon-row">
                            <div id="equip-weapon" class="equipment-slot" title="Weapon"></div>
                        </div>
                        <div class="equip-main">
                            <div class="equip-col">
                                <div id="equip-helmet" class="equipment-slot" title="Helmet"></div>
                                <div id="equip-armor" class="equipment-slot" title="Armor"></div>
                                <div id="equip-gloves" class="equipment-slot" title="Gloves"></div>
                                <div id="equip-boots" class="equipment-slot" title="Boots"></div>
                            </div>
                            <div class="equipment-center" id="bag-character-img">
                                <img src="" alt="Jinwoo" style="max-width:100%;max-height:100%;" />
                            </div>
                            <div class="equip-col">
                                <div id="equip-necklace" class="equipment-slot" title="Necklace"></div>
                                <div id="equip-belt" class="equipment-slot" title="Belt"></div>
                                <div id="equip-ring" class="equipment-slot" title="Ring"></div>
                                <div id="equip-earring" class="equipment-slot" title="Earring"></div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="inventory-section">
                    <div class="inventory-tabs">
                        <div class="tab active" data-cat="all">📦 All</div>
                        <div class="tab" data-cat="equipment">⚔️ Equipment</div>
                        <div class="tab" data-cat="potion">🧪 Potion</div>
                        <div class="tab" data-cat="other">🔶 Other</div>
                    </div>
                    <div class="inventory-grid" id="inventory-grid"></div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    // close button listener
    document.getElementById('close-bag-panel').addEventListener('click', closeBagModal);
    // prevent overlay closing when clicking inside
    const bagPanel = modal.querySelector('.bag-panel');
    bagPanel.addEventListener('click', e => e.stopPropagation());

    // tab click handling
    modal.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', () => {
            filterInventory(tab.getAttribute('data-cat'));
        });
    });

    // Allow clicking equipped items to unequip them
    ['helmet','weapon','armor','gloves','boots','necklace','belt','ring','earring'].forEach(slot => {
        const el = modal.querySelector(`#equip-${slot}`);
        if (el) {
            el.addEventListener('click', () => {
                unequipItem(slot);
            });
        }
    });

    return modal;
}

function openBagModal() {
    let modal = document.getElementById('bag-modal');
    if (!modal) {
        modal = createBagModal();
    }
    updateBagDisplay('all');
    updateEquipmentDisplay();
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeBagModal() {
    const modal = document.getElementById('bag-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
    // Reset sell mode when closing
    sellMode = false;
}

// update inventory slots based on filter category - display fixed grid with empty slots
function updateBagDisplay(filter = 'all') {
    const grid = document.getElementById('inventory-grid');
    if (!grid) return;
    
    let items = gameState.player.inventory || [];
    
    // Filter items based on category
    switch (filter) {
        case 'equipment':
            items = items.filter(i => i.type === 'equipment');
            break;
        case 'potion':
            items = items.filter(i => i.type === 'consumable');
            break;
        case 'other':
            items = items.filter(i => i.type === 'other');
            break;
        case 'all':
            // all items are already in the array, keep them as is
            break;
    }
    
    // Create grid with 24 slots (fixed size: 6x4)
    const maxSlots = 24;
    let slotHTML = '';
    
    // Add item slots
    for (let i = 0; i < maxSlots; i++) {
        if (i < items.length) {
            // Slot with item
            const item = items[i];
            const statTooltip = item.stats ? Object.entries(item.stats).map(([k,v]) => `${k.toUpperCase()}: ${v}`).join(' | ') : '';
            const rankTooltip = item.rank ? `Rank: ${item.rank}` : '';

            // Build effect description (supports single or multi effects)
            const effects = [];
            if (item.onHitEffect) {
                effects.push(item.onHitEffect.type);
            }
            if (item.onHitEffects) {
                if (Array.isArray(item.onHitEffects)) {
                    item.onHitEffects.forEach(e => { if (e.type) effects.push(e.type); });
                } else if (item.onHitEffects.type) {
                    effects.push(item.onHitEffects.type);
                }
            }
            const effectTooltip = effects.length ? `Effect: ${[...new Set(effects)].join(', ')}` : '';
            
            // For consumables, add effect and value
            const consumableTooltip = item.type === 'consumable' ? 
                `Effect: ${item.effect === 'heal' ? 'Heal HP' : 'Restore MP'} ${(item.value * 100).toFixed(0)}%` : '';

            const details = [rankTooltip, statTooltip, effectTooltip, consumableTooltip].filter(Boolean).join(' | ');
            const fullTitle = details ? `${item.name} (${details})` : item.name;
            const countBadge = item.count > 1 ? `<span class="inventory-count">${item.count}</span>` : '';
            slotHTML += `<div class="inventory-slot filled" data-item-id="${item.id}" title="${fullTitle}">${item.icon || '?'}${countBadge}</div>`;
        } else {
            // Empty slot
            slotHTML += `<div class="inventory-slot empty"></div>`;
        }
    }
    
    grid.innerHTML = slotHTML;

    // Attach click handlers to use items
    grid.querySelectorAll('.inventory-slot.filled').forEach(slot => {
        slot.addEventListener('click', () => {
            const itemId = slot.getAttribute('data-item-id');
            if (itemId) {
                useItemById(itemId);
            }
        });
    });
}

function filterInventory(cat) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    const tab = document.querySelector(`.tab[data-cat="${cat}"]`);
    if (tab) tab.classList.add('active');
    updateBagDisplay(cat);
}

function updateEquipmentDisplay() {
    const eq = gameState.player.equipment || {};
    ['helmet','weapon','armor','gloves','boots','necklace','belt','ring','earring'].forEach(slot => {
        const el = document.getElementById(`equip-${slot}`);
        if (el) {
            if (eq[slot]) {
                const item = eq[slot];
                const statTooltip = item.stats ? Object.entries(item.stats).map(([k,v]) => `${k.toUpperCase()}: ${v}`).join(' | ') : '';

                // Build effect tooltip (supports both single and multiple hit effects)
                const effects = [];
                if (item.onHitEffect) effects.push(item.onHitEffect.type);
                if (item.onHitEffects) {
                    if (Array.isArray(item.onHitEffects)) {
                        item.onHitEffects.forEach(e => { if (e.type) effects.push(e.type); });
                    } else if (item.onHitEffects.type) {
                        effects.push(item.onHitEffects.type);
                    }
                }
                // Check for damage reduction
                if (item.stats && item.stats.damageReduction) {
                    effects.push(`DMG Reduction -${(item.stats.damageReduction * 100).toFixed(0)}%`);
                }
                const effectTooltip = effects.length ? ` | Effect: ${[...new Set(effects)].join(', ')}` : '';

                el.textContent = item.icon || item.name?.charAt(0) || '★';
                el.title = statTooltip ? `${item.name} (${statTooltip}${effectTooltip})` : item.name;
            } else {
                el.textContent = '';
                const slotLabel = slot === 'helmet' ? 'Helmet (Giáp đầu)' : slot.charAt(0).toUpperCase() + slot.slice(1);
                el.title = slotLabel;
            }
        }
    });
    // optionally set character image
    const img = document.querySelector('#bag-character-img img');
    if (img) img.src = document.getElementById('avatar-img').src || '';
}

// ---------- Hầm ngục System ----------

// Keystone Dungeons configuration
const keystoneConfig = {
    promotion: {
        name: 'Promotion Dungeon',
        icon: '⚡',
        minLv: 40,
        goldReward: 5000,
        expReward: 8000,
        description: 'Hầm ngục chuyển chức - Bước tiến quan trọng'
    },
    demonCastle: {
        name: 'Demon Castle',
        icon: '🔥',
        minLv: 70,
        goldReward: 0,
        expReward: 0,
        description: 'Lâu đài quỷ - Thử thách 100 tầng'
    },
    doubleDungeon: {
        name: 'Double Dungeon - Hầm Ngục Kép',
        icon: '🌑',
        goldReward: 0,
        expReward: 0,
        description: 'Hầm ngục kép!'
    }
};

// Shadow Rank Configuration
const shadowRankConfig = {
    'Normal': {
        displayName: 'Normal',
        hunterRankEquiv: 'E - C-Rank',
        canRename: false,
        baseFrag: 0,
        statMultiplier: 1
    },
    'Elite': {
        displayName: 'Elite',
        hunterRankEquiv: 'B-Rank',
        canRename: false,
        baseFrag: 100,
        statMultiplier: 1.5
    },
    'Knight': {
        displayName: 'Knight',
        hunterRankEquiv: 'Low - Mid A-Rank',
        canRename: true,
        baseFrag: 300,
        statMultiplier: 2.0
    },
    'Elite Knight': {
        displayName: 'Elite Knight',
        hunterRankEquiv: 'High A - Low S-Rank',
        canRename: true,
        baseFrag: 800,
        statMultiplier: 2.5
    },
    'General': {
        displayName: 'General',
        hunterRankEquiv: 'Mid - High S-Rank',
        canRename: true,
        baseFrag: 1500,
        statMultiplier: 5.0
    },
    'Marshal': {
        displayName: 'Marshal',
        hunterRankEquiv: 'High - Top 10 S-Rank',
        canRename: true,
        baseFrag: 2500,
        statMultiplier: 7.0
    },
    'Grand Marshal': {
        displayName: 'Grand Marshal',
        hunterRankEquiv: 'National Hunter+',
        canRename: true,
        baseFrag: 4000,
        statMultiplier: 10
    }
};

const shadowRankOrder = ['Normal', 'Elite', 'Knight', 'Elite Knight', 'General', 'Marshal', 'Grand Marshal'];

// Get Shadow Rank HP multiplier
function getShadowRankMultiplier(rank) {
    const multipliers = {
        'Normal': 1,
        'Elite': 1.5,
        'Knight': 2,
        'Elite Knight': 2.5,
        'General': 5,
        'Marshal': 7,
        'Grand Marshal': 10
    };
    return multipliers[rank] || 1;
}

// Demon Castle configuration
const demonCastleConfig = {
    cerberus: {
        name: 'Cerberus',
        str: 120,
        per: 80,
        atk: 100,
        vit: 100,
        hp: 50000,
        def: 60,
        rank: 'High A-Rank'
    },
    floors: {
        // Floor ranges for demon stats
        1: { minRank: 'C', maxRank: 'Low A' },
        51: { minRank: 'Low A', maxRank: 'Mid A' },
        76: { minRank: 'Mid A', maxRank: 'Mid A' }
    },
    bosses: {
        50: {
            name: 'Vulcan',
            str: 150,
            per: 100,
            ATK: 130,
            vit: 150,
            hp: 3000000,
            def: 80,
            rank: 'Low S-Rank',
            rewards: ['Demon Monarch\'s Earring']
        },
        75: {
            name: 'Metus',
            str: 180,
            per: 120,
            ATK: 160,
            vit: 200,
            hp: 4000000,
            def: 100,
            rank: 'Mid S-Rank',
            rewards: ['Demon Monarch\'s Necklace']
        },
        100: {
            name: 'Baran - Demon Monarch',
            str: 200,
            per: 150,
            ATK: 200,
            vit: 300,
            hp: 5000000,
            def: 120,
            rank: 'High S-Rank',
            rewards: ['Demon Monarch\'s Ring', 'Demon King\'s Daggers', 'Demon King\'s Longsword']
        }
    }
};

// Shadow Dungeon configuration (similar to other dungeons)
const shadowDungeonConfig = {
    difficulties: [
        { level: 1, minLv: 1, shadowFragments: 10, goldReward: 50, expReward: 30 },
        { level: 2, minLv: 10, shadowFragments: 20, goldReward: 100, expReward: 60 },
        { level: 3, minLv: 20, shadowFragments: 30, goldReward: 150, expReward: 100 },
        { level: 4, minLv: 30, shadowFragments: 50, goldReward: 250, expReward: 180 },
        { level: 5, minLv: 40, shadowFragments: 80, goldReward: 400, expReward: 300 },
        { level: 6, minLv: 50, shadowFragments: 120, goldReward: 600, expReward: 450 },
        { level: 7, minLv: 60, shadowFragments: 170, goldReward: 850, expReward: 650 },
        { level: 8, minLv: 70, shadowFragments: 220, goldReward: 1100, expReward: 900 },
        { level: 9, minLv: 80, shadowFragments: 300, goldReward: 1500, expReward: 1300 },
        { level: 10, minLv: 90, shadowFragments: 400, goldReward: 2000, expReward: 1800 }
    ]
};

// Monster templates for dungeons (matched by difficulty level and dungeon type)
const monsterTemplates = {
    gold: [
        { name: 'Goblin', level: 1, str: 12, per: 8, ATK: 2, hp: 500, defense: 2, weakness: 'Fire', shield: 2, avatar: 'image/goblin.png' },
        { name: 'Orc Scout', level: 2, str: 18, per: 10, ATK: 3, hp: 800, defense: 3, weakness: 'Physical', shield: 3, avatar: 'image/orc-scout.png' },
        { name: 'Troll', level: 3, str: 26, per: 12, ATK: 4, hp: 1200, defense: 5, weakness: 'Ice', shield: 4, avatar: 'image/troll.png' },
        { name: 'Dark Elf', level: 4, str: 32, per: 16, ATK: 5, hp: 1500, defense: 6 },
        { name: 'Demon', level: 5, str: 42, per: 20, ATK: 6, hp: 2000, defense: 8 },
        { name: 'Wyvern', level: 6, str: 55, per: 25, ATK: 7, hp: 2700, defense: 10 },
        { name: 'Dragon Slime', level: 7, str: 70, per: 30, ATK: 8, hp: 3500, defense: 12 },
        { name: 'Shadow Beast', level: 8, str: 88, per: 36, ATK: 9, hp: 4400, defense: 14 },
        { name: 'Chaos Golem', level: 9, str: 110, per: 42, ATK: 10, hp: 5500, defense: 18 },
        { name: 'Ancient Dragon', level: 10, str: 140, per: 50, ATK: 12, hp: 7000, defense: 20 }
    ],
    exp: [
        { name: 'Weak Goblin', level: 1, str: 14, per: 10, ATK: 2, hp: 600, defense: 2 },
        { name: 'Orc Warrior', level: 2, str: 22, per: 12, ATK: 3, hp: 1000, defense: 3 },
        { name: 'Forest Troll', level: 3, str: 32, per: 14, ATK: 4, hp: 1500, defense: 5 },
        { name: 'Dark Knight', level: 4, str: 40, per: 20, ATK: 5, hp: 1800, defense: 7 },
        { name: 'Demon Guard', level: 5, str: 52, per: 24, ATK: 6, hp: 2400, defense: 9 },
        { name: 'Sky Wyvern', level: 6, str: 68, per: 30, ATK: 7, hp: 3200, defense: 12 },
        { name: 'Cursed Dragon', level: 7, str: 88, per: 36, ATK: 8, hp: 4100, defense: 14 },
        { name: 'Nightmare Beast', level: 8, str: 110, per: 44, ATK: 9, hp: 5100, defense: 16 },
        { name: 'Abyssal Lord', level: 9, str: 135, per: 50, ATK: 10, hp: 6300, defense: 20 },
        { name: 'Eternal Sovereign', level: 10, str: 170, per: 60, ATK: 12, hp: 8000, defense: 24 }
    ],
    shadow: [
        { name: 'Shadow Imp', level: 1, str: 16, per: 12, ATK: 2, hp: 700, defense: 2 },
        { name: 'Shadow Assassin', level: 2, str: 26, per: 16, ATK: 3, hp: 1100, defense: 4 },
        { name: 'Shade Guardian', level: 3, str: 38, per: 18, ATK: 4, hp: 1600, defense: 6 },
        { name: 'Dark Specter', level: 4, str: 48, per: 24, ATK: 5, hp: 2000, defense: 8 },
        { name: 'Shadow Overlord', level: 5, str: 62, per: 30, ATK: 6, hp: 2600, defense: 10 },
        { name: 'Void Wyvern', level: 6, str: 80, per: 36, ATK: 7, hp: 3500, defense: 13 },
        { name: 'Abyss Dragon', level: 7, str: 104, per: 42, ATK: 8, hp: 4500, defense: 16 },
        { name: 'Primordial Shadow', level: 8, str: 132, per: 50, ATK: 9, hp: 5600, defense: 18 },
        { name: 'Eclipse Deity', level: 9, str: 165, per: 58, ATK: 10, hp: 6900, defense: 22 },
        { name: 'Void Incarnate', level: 10, str: 210, per: 70, ATK: 12, hp: 8600, defense: 26 }
    ],
    chunk: [
        { name: 'Crystal Beetle', level: 1, str: 20, per: 10, ATK: 3, hp: 900, defense: 4 },
        { name: 'Shard Golem', level: 2, str: 30, per: 14, ATK: 4, hp: 1300, defense: 6 },
        { name: 'Gemcrawler', level: 3, str: 40, per: 18, ATK: 5, hp: 1800, defense: 8 },
        { name: 'Quartz Wolf', level: 4, str: 52, per: 22, ATK: 6, hp: 2300, defense: 10 },
        { name: 'Obsidian Serpent', level: 5, str: 65, per: 26, ATK: 7, hp: 3000, defense: 12 }
    ],
    promotion: {
        knight: { name: 'Knight', str: 20, per: 20, ATK: 10, hp: 1500, defense: 30},
        boss: { name: 'Blood Red Commander Igris', str: 70, per: 50, ATK: 20, hp: 50000, defense: 50}
    }
};

// Dungeon difficulty configuration
const dungeonConfig = {
    difficulties: [
        { level: 1, minLv: 1, goldReward: 100, expReward: 50 },
        { level: 2, minLv: 10, goldReward: 200, expReward: 120 },
        { level: 3, minLv: 20, goldReward: 350, expReward: 250 },
        { level: 4, minLv: 30, goldReward: 500, expReward: 420 },
        { level: 5, minLv: 40, goldReward: 700, expReward: 650 },
        { level: 6, minLv: 50, goldReward: 1000, expReward: 1000 },
        { level: 7, minLv: 60, goldReward: 1300, expReward: 1400 },
        { level: 8, minLv: 70, goldReward: 1600, expReward: 1800 },
        { level: 9, minLv: 80, goldReward: 2000, expReward: 2400 },
        { level: 10, minLv: 90, goldReward: 2500, expReward: 3200 }
    ]
};

// Get current date in GMT+7
function getCurrentDateGMT7() {
    const now = new Date();
    const offset = 7; // GMT+7
    const utcHours = now.getUTCHours();
    const utcMinutes = now.getUTCMinutes();
    const utcSeconds = now.getUTCSeconds();
    const utcDate = now.getUTCDate();
    const utcMonth = now.getUTCMonth();
    const utcYear = now.getUTCFullYear();
    
    const gmtDate = new Date(Date.UTC(utcYear, utcMonth, utcDate, utcHours, utcMinutes, utcSeconds));
    gmtDate.setUTCHours(gmtDate.getUTCHours() + offset);
    
    // Return as YYYY-MM-DD format for comparison
    const year = gmtDate.getUTCFullYear();
    const month = String(gmtDate.getUTCMonth() + 1).padStart(2, '0');
    const day = String(gmtDate.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getDungeonState(dungeonType) {
    if (!gameState.dungeons) {
        gameState.dungeons = {};
    }
    const defaultState = {
        dailyEntries: 0,
        lastEntryDate: null,
        completedDifficulties: []
    };

    if (!gameState.dungeons[dungeonType]) {
        gameState.dungeons[dungeonType] = JSON.parse(JSON.stringify(defaultState));
    }

    const dungeon = gameState.dungeons[dungeonType];
    dungeon.dailyEntries = Number(dungeon.dailyEntries) || 0;
    dungeon.lastEntryDate = dungeon.lastEntryDate || null;
    dungeon.completedDifficulties = Array.isArray(dungeon.completedDifficulties) ? dungeon.completedDifficulties : [];

    return dungeon;
}

// Reset daily entries if needed
function resetDungeonDailyEntries(dungeonType) {
    const dungeon = getDungeonState(dungeonType);
    const currentDate = getCurrentDateGMT7();
    
    if (dungeon.lastEntryDate !== currentDate) {
        dungeon.dailyEntries = 0;
        dungeon.lastEntryDate = currentDate;
    }
}

// Check if can enter dungeon
function canEnterDungeon(dungeonType) {
    if (dungeonType === 'chunk') {
        return true; // unlimited entries for Crystal Chunk dungeon
    }
    const dungeon = getDungeonState(dungeonType);
    resetDungeonDailyEntries(dungeonType);
    return dungeon.dailyEntries < 6;
}

// Check if difficulty is unlocked
function isDifficultyUnlocked(dungeonType, difficulty) {
    if (difficulty === 1) return true; // Always can attempt difficulty 1
    const dungeon = getDungeonState(dungeonType);
    const completedMax = Math.max(...dungeon.completedDifficulties, 0);
    return difficulty <= completedMax + 1;
}

// Complete dungeon difficulty
function completeDungeonDifficulty(dungeonType, difficulty) {
    const dungeon = getDungeonState(dungeonType);
    const completed = dungeon.completedDifficulties;
    if (!completed.includes(difficulty)) {
        completed.push(difficulty);
        completed.sort((a, b) => a - b);
    }
    dungeon.dailyEntries++;
    resetDungeonDailyEntries(dungeonType);
}

// Open dungeon modal
function openDungeonModal(dungeonType) {
    // Check daily limit
    resetDungeonDailyEntries(dungeonType);
    
    let modal = document.getElementById('dungeon-modal');
    if (!modal) {
        modal = createDungeonModal();
    }
    
    // Update dungeon display
    let title = '💰 Hầm Ngục Vàng';
    if (dungeonType === 'exp') {
        title = '⭐ Hầm Ngục EXP';
    } else if (dungeonType === 'shadow') {
        title = '🌑 Hầm Ngục Bóng Tối';
    } else if (dungeonType === 'chunk') {
        title = '💎 Hầm Ngục Crystal Chunk';
    }
    document.getElementById('dungeon-modal-title').textContent = title;
    
    // Store current dungeon type
    modal.dataset.dungeonType = dungeonType;
    
    // Update difficulty list
    updateDungeonDifficultiesList(dungeonType);
    
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

// Close dungeon modal
function closeDungeonModal() {
    const modal = document.getElementById('dungeon-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// Create dungeon modal structure
function createDungeonModal() {
    const modal = document.createElement('div');
    modal.id = 'dungeon-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="dungeon-panel">
            <button class="status-close" id="close-dungeon-panel">×</button>
            <div class="status-title" id="dungeon-modal-title">💰 Hầm Ngục Vàng</div>
            <div class="dungeon-info">

            </div>
            <div class="difficulties-list" id="difficulties-list"></div>
        </div>
    `;
    document.body.appendChild(modal);
    
    // close button listener
    document.getElementById('close-dungeon-panel').addEventListener('click', closeDungeonModal);
    
    // prevent overlay closing when clicking inside
    const dungeonPanel = modal.querySelector('.dungeon-panel');
    dungeonPanel.addEventListener('click', e => e.stopPropagation());
    
    return modal;
}

// Update difficulties list display
function updateDungeonDifficultiesList(dungeonType) {
    const container = document.getElementById('difficulties-list');
    const dungeon = getDungeonState(dungeonType);
    
    resetDungeonDailyEntries(dungeonType);
    
    const dailyLimitEl = document.getElementById('daily-limit-display');
    if (dailyLimitEl) {
        if (dungeonType === 'chunk') {
            dailyLimitEl.style.display = 'none';
        } else {
            dailyLimitEl.style.display = 'flex';
        }
    }

    // Update daily entries display for non-chunk dungeons
    if (dungeonType !== 'chunk') {
        const dailyEntriesEl = document.getElementById('daily-entries');
        if (dailyEntriesEl) {
            dailyEntriesEl.textContent = dungeon.dailyEntries;
        }
    }

    if (!container) return;
    
    if (dungeonType === 'chunk') {
        const canEnter = canEnterDungeon(dungeonType);
        container.innerHTML = `
            <div class="difficulty-card">
                <div class="difficulty-header">
                    <span class="difficulty-level">Hầm Ngục Crystal Chunk</span>
                </div>
                <div class="difficulty-minlv">Yêu cầu: Không</div>
                <div class="difficulty-reward">🔹 10 ~ 50 Crystal Chunk</div>
                <button class="difficulty-btn ${!canEnter ? 'disabled' : ''}" 
                        onclick="attemptDungeon('chunk', 1)"
                        ${!canEnter ? 'disabled' : ''}>
                    ${canEnter ? 'Vào' : '💤 Đầy'}
                </button>
            </div>
        `;
        return;
    }

    // Select appropriate difficulty config
    const difficulties = dungeonType === 'shadow' ? shadowDungeonConfig.difficulties : dungeonConfig.difficulties;
    
    container.innerHTML = difficulties.map(diff => {
        const isUnlocked = isDifficultyUnlocked(dungeonType, diff.level);
        const isCompleted = dungeon.completedDifficulties.includes(diff.level);
        const canEnter = canEnterDungeon(dungeonType);
        
        const lockClass = isUnlocked ? '' : 'locked';
        const completeClass = isCompleted ? 'completed' : '';
        
        let rewardType = '';
        if (dungeonType === 'gold') {
            rewardType = `💰 ${diff.goldReward}`;
        } else if (dungeonType === 'shadow') {
            rewardType = `🌑 ${diff.shadowFragments} Mảnh`;
        } else {
            rewardType = `⭐ ${diff.expReward}`;
        }
        
        return `
            <div class="difficulty-card ${lockClass} ${completeClass}">
                <div class="difficulty-header">
                    <span class="difficulty-level">Độ Khó ${diff.level}</span>
                    ${isCompleted ? '<span class="completed-badge">✓ DONE</span>' : ''}
                </div>
                <div class="difficulty-minlv">Yêu cầu: Lv.${diff.minLv}</div>
                <div class="difficulty-reward">${rewardType}</div>
                <button class="difficulty-btn ${!canEnter || !isUnlocked ? 'disabled' : ''}" 
                        onclick="attemptDungeon('${dungeonType}', ${diff.level})"
                        ${!canEnter || !isUnlocked ? 'disabled' : ''}>
                    ${!isUnlocked ? '🔒 Khóa' : canEnter ? 'Vào' : '💤 Đầy'}
                </button>
            </div>
        `;
    }).join('');
}

// Attempt to complete dungeon difficulty
function attemptDungeon(dungeonType, difficulty) {
    if (dungeonType === 'chunk') {
        // Ensure Demon Castle battle flags are reset when entering Crystal Dungeon
        if (gameState.demonCastle) {
            gameState.demonCastle.inCerberusBattle = false;
            gameState.demonCastle.inFloorBattle = false;
        }

        // Create a random chunk monster fight
        const templates = monsterTemplates.chunk || monsterTemplates.gold || [];
        const template = templates[Math.floor(Math.random() * templates.length)];
        if (!template) {
            alert('❌ Lỗi: Không tìm thấy quái Crystal Chunk.');
            return;
        }

        const chunkAmount = Math.floor(Math.random() * 41) + 10; // 10..50
        const elementalTypes = ['Physical','Fire','Ice','Lightning','Shadow'];
        const chosenWeakness = template.weakness || elementalTypes[Math.floor(Math.random() * elementalTypes.length)];

        const enemy = {
            name: template.name,
            STR: template.str,
            PER: template.per,
            ATK: template.ATK,
            hp: template.hp,
            maxHp: template.hp,
            EnemyDefense: template.defense,
            weakness: chosenWeakness,
            shield: template.shield || Math.floor(Math.random() * 11),
            avatar: template.avatar || getEnemyAvatarByName(template.name)
        };

        gameState.battle.dungeonReward = {
            type: 'chunk',
            chunkAmount,
            isQuest: false
        };

        enemy.dungeonType = dungeonType;
        openBattleModal(enemy);
        return;
    }

    // Get appropriate config
    const config = dungeonType === 'shadow' ? shadowDungeonConfig : dungeonConfig;
    const dungeonConfig_diff = config.difficulties.find(d => d.level === difficulty);
    if (!dungeonConfig_diff) return;
    
    // Check if can enter
    if (!canEnterDungeon(dungeonType)) {
        alert('❌ Bạn đã hết lượt vào hôm nay! (Tối đa 6 lần/ngày)');
        return;
    }
    
    // Check if unlocked
    if (!isDifficultyUnlocked(dungeonType, difficulty)) {
        alert('🔒 Phải hoàn thành độ khó ' + (difficulty - 1) + ' trước!');
        return;
    }
    
    // Check minimum level
    if (gameState.player.level < dungeonConfig_diff.minLv) {
        alert('⚠️ Bạn chưa đủ level! Yêu cầu: Lv.' + dungeonConfig_diff.minLv);
        return;
    }
    
    // Complete dungeon (mark as entered)
    completeDungeonDifficulty(dungeonType, difficulty);
    
    // Get monster template and create enemy
    const monsterTemplate = monsterTemplates[dungeonType][difficulty - 1];
    if (!monsterTemplate) return;

    // Calculate HP: BASEHP + ((VIT * 100) * 2)
    // For dungeon monsters without VIT, use default VIT = 20
    const monsterVit = monsterTemplate.vit || 20;
    const calculatedHp = monsterTemplate.hp + ((monsterVit * 20) * 2);
    
    const elementalTypes = ['Physical','Fire','Ice','Lightning','Shadow'];
    const chosenWeakness = monsterTemplate.weakness || elementalTypes[Math.floor(Math.random() * elementalTypes.length)];

    const enemy = {
        name: monsterTemplate.name,
        STR: monsterTemplate.str,
        PER: monsterTemplate.per,
        ATK: monsterTemplate.ATK,
        hp: calculatedHp,
        maxHp: calculatedHp,
        EnemyDefense: monsterTemplate.defense,
        weakness: chosenWeakness,
        shield: monsterTemplate.shield || Math.floor(Math.random() * 12),
        avatar: monsterTemplate.avatar || getEnemyAvatarByName(monsterTemplate.name)
    };
    
    // Store dungeon reward info for after battle
    gameState.battle.dungeonReward = {
        type: dungeonType,
        difficulty: difficulty,
        goldReward: dungeonConfig_diff.goldReward,
        expReward: dungeonConfig_diff.expReward,
        shadowFragments: dungeonConfig_diff.shadowFragments,
        isQuest: false
    };

    // Tag battle with dungeon type so UI can use a dungeon-specific background
    enemy.dungeonType = dungeonType;
    
    // Open battle modal
    openBattleModal(enemy);
}

// ========== POWER RATING MODAL ==========

// Open power rating modal
function openPowerRatingModal() {
    let modal = document.getElementById('power-rating-modal');
    if (!modal) {
        modal = createPowerRatingModal();
    }
    updatePowerRatingDisplay();
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

// Close power rating modal
function closePowerRatingModal() {
    const modal = document.getElementById('power-rating-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// Create power rating modal structure
function createPowerRatingModal() {
    const modal = document.createElement('div');
    modal.id = 'power-rating-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="power-rating-panel">
            <button class="status-close" id="close-power-rating-panel">×</button>
            <div class="status-title">📊 CHỈ SỐ SỨC MẠNH</div>
            <div class="power-rating-info">
                <div class="power-rating-display">
                    <div class="power-stat-row">
                        <span class="power-stat-label">Level:</span>
                        <span class="power-stat-value" id="pr-level">1</span>
                    </div>
                    <div class="power-stat-row">
                        <span class="power-stat-label">Rank:</span>
                        <span class="power-stat-value" id="pr-rank">E-Rank</span>
                    </div>
                    <div class="power-stat-row">
                        <span class="power-stat-label">Power Index:</span>
                        <span class="power-stat-value" id="pr-power">10</span>
                    </div>
                    <div class="power-stat-row">
                        <span class="power-stat-label">Range:</span>
                        <span class="power-stat-value" id="pr-range">Lv.1-10</span>
                    </div>
                </div>
                <div class="power-description" id="pr-description">
                    Thợ săn yếu nhất. Thường phải tránh các cuộc đụng độ.
                </div>
                <div class="power-monster-info">
                    <div class="monster-title">Thông Tin Quái Vật</div>
                    <div class="monster-row">
                        <span>Quái Vật Thường: </span>
                        <span id="pr-monster-normal">Power x1.5</span>
                    </div>
                    <div class="monster-row">
                        <span>Boss Cùng Rank: </span>
                        <span id="pr-monster-boss">Power x5</span>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    
    // close button listener
    document.getElementById('close-power-rating-panel').addEventListener('click', closePowerRatingModal);
    // prevent overlay closing when clicking inside
    const powerPanel = modal.querySelector('.power-rating-panel');
    powerPanel.addEventListener('click', e => e.stopPropagation());
    
    return modal;
}

// Update power rating display
function updatePowerRatingDisplay() {
    const hunterInfo = getCurrentHunterInfo();
    
    document.getElementById('pr-level').textContent = hunterInfo.level;
    document.getElementById('pr-rank').textContent = hunterInfo.rank;
    document.getElementById('pr-power').textContent = hunterInfo.powerIndex;
    document.getElementById('pr-range').textContent = `Lv.${hunterInfo.minLv}-${hunterInfo.maxLv}`;
    document.getElementById('pr-description').textContent = getPowerRatingDescription(hunterInfo.rankKey);
    
    // Monster info
    const normalMonsterPower = Math.floor(hunterInfo.powerIndex * 1.5);
    const bossMonsterPower = Math.floor(hunterInfo.powerIndex * 5);
    
    document.getElementById('pr-monster-normal').textContent = `~${normalMonsterPower} (x1.5)`;
    document.getElementById('pr-monster-boss').textContent = `${bossMonsterPower} (x5)`;
}

// ========== KEYSTONE DUNGEONS MODAL ==========

// Open promotion dungeon modal
function openPromotionDungeonModal() {
    let modal = document.getElementById('promotion-dungeon-modal');
    if (!modal) {
        modal = createPromotionDungeonModal();
    }
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

// Close promotion dungeon modal
function closePromotionDungeonModal() {
    const modal = document.getElementById('promotion-dungeon-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// Create promotion dungeon modal
function createPromotionDungeonModal() {
    const modal = document.createElement('div');
    modal.id = 'promotion-dungeon-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="battle-panel promotion-panel">
            <button class="status-close" id="close-promotion-dungeon-panel">×</button>
            <div class="promotion-header">
                <div class="promotion-title">HẦM NGỤC CHUYỂN CHỨC</div>
                <div class="promotion-subtitle">Thử thách thăng cấp nghề nghiệp của Sung Jin-Woo</div>
            </div>
            <div class="promotion-info">
                <p class="promotion-desc">Cửa hầm ngục này chỉ mở cho người sở hữu chìa khóa chuyển chức. Hãy chuẩn bị cẩn thận trước khi bước vào.</p>
                <div class="promotion-requirement">
                    <span class="req-label">Yêu cầu</span>
                    <span class="req-value">Chìa khóa hầm ngục chuyển chức</span>
                </div>
            </div>
            <div class="modal-actions promotion-actions">
                <button class="battle-btn confirm-btn" id="enter-promotion-btn">Vào ngay</button>
                <button class="battle-btn decline-btn" id="cancel-promotion-btn">Hủy</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('close-promotion-dungeon-panel').addEventListener('click', closePromotionDungeonModal);
    document.getElementById('enter-promotion-btn').addEventListener('click', () => {
        closePromotionDungeonModal();
        startPromotionDungeon();
    });
    document.getElementById('cancel-promotion-btn').addEventListener('click', closePromotionDungeonModal);

    const panel = modal.querySelector('.battle-panel');
    panel.addEventListener('click', e => e.stopPropagation());

    return modal;
}

// Start promotion dungeon
function startPromotionDungeon() {
    // Set flag to disable potions
    gameState.battle.inPromotionDungeon = true;
    gameState.battle.promotionBossDefeated = false;

    // Create enemy pool: 30 knights ONLY (Igris boss separate)
    const knightTemplate = monsterTemplates.promotion.knight;
    const bossTemplate = monsterTemplates.promotion.boss;

    gameState.battle.promotionEnemyPool = [];
    gameState.battle.promotionDungeonKills = 0;
    for (let i = 0; i < 30; i++) {
        gameState.battle.promotionEnemyPool.push({
            name: `${knightTemplate.name} ${i + 1}`,
            STR: knightTemplate.str,
            PER: knightTemplate.per,
            AGI: knightTemplate.per,
            ATK: knightTemplate.ATK,
            hp: knightTemplate.hp,
            maxHp: knightTemplate.hp,
            EnemyDefense: knightTemplate.defense,
            Armor: knightTemplate.defense,
            MagicResistance: Math.max(0, knightTemplate.defense * 0.5),
            avatar: knightTemplate.avatar,
            dungeonType: 'promotion'
        });
    }
    
    // Store boss data separately (not in pool)
    const bossVit = bossTemplate.vit || 100;
    const calculatedBossHp = bossTemplate.hp + ((bossVit * 50) * 5);
    gameState.battle.promotionBoss = {
        name: bossTemplate.name,
        STR: bossTemplate.str,
        PER: bossTemplate.per,
        AGI: bossTemplate.per,
        ATK: bossTemplate.ATK,
        hp: calculatedBossHp,
        maxHp: calculatedBossHp,
        EnemyDefense: bossTemplate.defense,
        Armor: bossTemplate.defense * 2,
        MagicResistance: Math.max(0, bossTemplate.defense * 1.5),
        avatar: bossTemplate.avatar,
        dungeonType: 'promotion',
        isBoss: true
    };

    // Start with 4 active enemies from regular pool
    gameState.battle.currentEnemies = [];
    for (let i = 0; i < 4 && gameState.battle.promotionEnemyPool.length > 0; i++) {
        gameState.battle.currentEnemies.push(gameState.battle.promotionEnemyPool.shift());
    }

    gameState.battle.currentTargetIndex = 0;
    gameState.battle.currentEnemy = gameState.battle.currentEnemies[0];

    // Start battle
    startPromotionBattle();
}

// Start battle with current promotion enemies
function startPromotionBattle() {
    // Initialize battle state
    gameState.battle.isInBattle = true;
    gameState.battle.battleLog = [];
    gameState.battle.pendingReward = null;
    gameState.battle.enemyStatus = [];

    // Reset temporary battle effects
    gameState.battle.stealthActive = false;
    gameState.battle.enemyDamageMultiplier = 1;
    gameState.battle.enemyDamageBuffTurns = 0;
    gameState.battle.shadowSoldiers = [];
    gameState.battle.shadowRegenTurns = 0;
    gameState.battle.monarchDomainTurns = 0;
    gameState.battle.playerDamageMultiplier = 1;

    // Turn-based queue state
    gameState.battle.turnQueue = buildBattleTurnQueue();
    gameState.battle.currentTurnIndex = 0;
    gameState.battle.speed = 1;
    gameState.battle.playerStunned = false;
    gameState.battle.enemyStunned = false;
    gameState.battle.promotionDungeonKills = 0;

    // Reset the log UI and enable action buttons
    const logContainer = document.getElementById('battle-log');
    if (logContainer) {
        logContainer.innerHTML = '<div class="log-entry">Trận chiến bắt đầu...</div>';
    }
    const attackBtn = document.getElementById('battle-attack-btn');
    const skillsBtn = document.getElementById('battle-skills-btn');
    if (attackBtn) attackBtn.disabled = false;
    if (skillsBtn) skillsBtn.disabled = false;

    // Ensure battle modal exists before updating display
    let modal = document.getElementById('battle-modal');
    if (!modal) {
        modal = createBattleModal();
    }

    // Apply promotion dungeon background
    const battlePanel = modal.querySelector('.battle-panel');
    if (battlePanel && gameState.battle.inPromotionDungeon) {
        battlePanel.classList.add('promotion-battle');
    }

    // Update displays
    updateBattleDisplay();

    // Show modal
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');

    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

// Override handleBattleVictory for promotion
function handlePromotionVictory() {
    // ensure bar shows zero properly
    updateBattleDisplay();

    // Remove defeated enemy from active enemies
    const targetIndex = gameState.battle.currentTargetIndex || 0;
    gameState.battle.currentEnemies.splice(targetIndex, 1);
    gameState.battle.promotionDungeonKills = (gameState.battle.promotionDungeonKills || 0) + 1;

    // Spawn replacement from pool if available
    if (gameState.battle.promotionEnemyPool.length > 0) {
        const newEnemy = gameState.battle.promotionEnemyPool.shift();
        gameState.battle.currentEnemies.push(newEnemy);
        addBattleLog(`⚔️ ${newEnemy.name} xuất hiện để thay thế!`);
    }

    const bossReady = gameState.battle.promotionDungeonKills >= 30 && gameState.battle.promotionEnemyPool.length === 0 && gameState.battle.currentEnemies.length === 0;

    // Check if battle continues
    if (gameState.battle.currentEnemies.length > 0 && !bossReady) {
        // Update target to first available enemy
        gameState.battle.currentTargetIndex = 0;
        gameState.battle.currentEnemy = gameState.battle.currentEnemies[0];

        // Rebuild turn queue with remaining enemies
        gameState.battle.turnQueue = buildBattleTurnQueue();
        gameState.battle.currentTurnIndex = 0;

        updateBattleDisplay();
        updateTurnOrderUI();
        addBattleLog(`🎯 Tiếp tục chiến đấu với kẻ địch còn lại!`);
    } else if (bossReady && !gameState.battle.promotionBossDefeated) {
        // All regular enemies defeated, now fight the boss
        addBattleLog(`⚔️ Blood Red Commander Igris xuất hiện!`);

        // Transition immediately to the boss fight without closing the modal
        gameState.battle.isInBattle = true;
        gameState.battle.currentEnemies = [gameState.battle.promotionBoss];
        gameState.battle.currentTargetIndex = 0;
        gameState.battle.currentEnemy = gameState.battle.promotionBoss;
        gameState.battle.turnQueue = buildBattleTurnQueue();
        gameState.battle.currentTurnIndex = 0;
        gameState.battle.speed = 1;
        gameState.battle.playerStunned = false;
        gameState.battle.enemyStunned = false;

        // Temporarily disable actions while the boss turn is calculated
        setBattleButtonsEnabled(false);

        // Update display now for the boss
        updateBattleDisplay();
        updateTurnOrderUI();

        const logContainer = document.getElementById('battle-log');
        if (logContainer) {
            const bossLog = document.createElement('div');
            bossLog.className = 'log-entry';
            bossLog.textContent = 'Trận chiến Boss bắt đầu!';
            logContainer.appendChild(bossLog);
        }

        // Immediately advance into the next turn
        setTimeout(() => endBattleTurn(), 100);
    } else {
        // Fallback to prevent freeze if promotion state becomes inconsistent
        addBattleLog('⚠️ Lỗi trạng thái hầm chuyển chức, tiếp tục vòng chiến bình thường.');
        gameState.battle.turnQueue = buildBattleTurnQueue();
        gameState.battle.currentTurnIndex = 0;
        updateBattleDisplay();
        updateTurnOrderUI();
        setBattleButtonsEnabled(true);
    }
}

// Override function for promotion boss victory
function handlePromotionBossVictory() {
    gameState.battle.promotionBossDefeated = true;
    updateBattleDisplay();
    
    // Close battle modal first, then prepare promotion reward data
    closeBattleModal();

    gameState.battle.pendingReward = {
        type: 'promotion',
        job: 'Shadow Monarch',
        runeStone: "Ruler's Authority",
        skills: ['shadow_extraction', 'shadow_preservation']
    };

    setTimeout(() => showRewardModal(), 300);
}

// Start promotion boss fight
function startPromotionBossFight() {
    gameState.battle.isInBattle = true;
    gameState.battle.currentEnemies = [gameState.battle.promotionBoss];
    gameState.battle.currentTargetIndex = 0;
    gameState.battle.currentEnemy = gameState.battle.promotionBoss;
    gameState.battle.turnQueue = buildBattleTurnQueue();
    gameState.battle.currentTurnIndex = 0;
    gameState.battle.speed = 1;
    gameState.battle.playerStunned = false;
    gameState.battle.enemyStunned = false;

    // Reset battle UI
    const logContainer = document.getElementById('battle-log');
    if (logContainer) {
        logContainer.innerHTML = '<div class="log-entry">Trận chiến với boss bắt đầu...</div>';
    }
    const attackBtn = document.getElementById('battle-attack-btn');
    const skillsBtn = document.getElementById('battle-skills-btn');
    if (attackBtn) attackBtn.disabled = false;
    if (skillsBtn) skillsBtn.disabled = false;

    // Ensure battle modal exists
    let modal = document.getElementById('battle-modal');
    if (!modal) {
        modal = createBattleModal();
    }

    // Apply promotion dungeon background
    const battlePanel = modal.querySelector('.battle-panel');
    if (battlePanel && gameState.battle.inPromotionDungeon) {
        battlePanel.classList.add('promotion-battle');
    }

    // Update displays
    updateBattleDisplay();

    // Show modal
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

// Accept promotion rewards
function acceptPromotionRewards() {
    const reward = gameState.battle.pendingReward;
    if (!reward) return;

    // Apply rewards
    gameState.player.job = reward.job;
    gameState.player.promoted = true;
    addRuneStones(1); // For Ruler's Authority
    reward.skills.forEach(skillId => unlockSkill(skillId));

    // Mark promotion dungeon as completed so the story progresses
    gameState.mainQuests.promotionDungeonCompleted = true;
    tryAdvanceMainQuest(gameState.mainQuests.currentQuestId);

    // Persist progress immediately
    autoSave();

    // Update display
    refreshSkillUnlocks();
    updateProfileDisplay();

    // Close reward modal
    closeRewardModal();

    // Prepare extraction prompt for Igris
    gameState.pendingExtraction = {
        name: 'Igris',
        description: 'Triệu hồi Igris từ bóng tối.',
        detail: 'Blood Red Commander Igris gia nhập.',
        mpCost: 0,
        commander: {
            name: 'Igris',
            shadowRank: 'Knight',
            baseLevel: 60,
            stats: { str: 120, ATK: 100, agi: 70, per: 70, vit: 70, int: 65 },
            icon: '⚔️'
        },
        source: 'promotion'
    };
    showExtractionModal();
}

// Show extraction modal
function showExtractionModal() {
    let modal = document.getElementById('extraction-modal');
    if (!modal) {
        modal = createExtractionModal();
    }
    updateExtractionModalDisplay();
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function updateExtractionModalDisplay() {
    const pending = gameState.pendingExtraction;
    const modal = document.getElementById('extraction-modal');
    if (!modal || !pending) return;

    document.getElementById('extraction-title').textContent = `TRÍCH XUẤT ${pending.name}`;
    document.getElementById('extraction-desc').textContent = pending.description;
    document.getElementById('extraction-detail').textContent = pending.detail || '';
    document.getElementById('extract-yes-btn').textContent = `Có (MP ${pending.mpCost || 0})`;
}

// Create extraction modal
function createExtractionModal() {
    const modal = document.createElement('div');
    modal.id = 'extraction-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="battle-panel">
            <button class="status-close" id="close-extraction-panel">×</button>
            <div class="status-title" id="extraction-title">TRÍCH XUẤT</div>
            <div class="extraction-info">
                <p id="extraction-desc">Bạn có muốn trích xuất bóng?</p>
                <p id="extraction-detail"></p>
            </div>
            <div class="modal-actions">
                <button class="battle-btn" id="extract-yes-btn">Có</button>
                <button class="battle-btn" id="extract-no-btn">Không</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('close-extraction-panel').addEventListener('click', () => {
        cancelExtraction();
    });
    document.getElementById('extract-yes-btn').addEventListener('click', () => {
        performExtraction();
    });
    document.getElementById('extract-no-btn').addEventListener('click', () => {
        cancelExtraction();
    });

    const panel = modal.querySelector('.battle-panel');
    panel.addEventListener('click', e => e.stopPropagation());

    return modal;
}

// Close extraction modal
function closeExtractionModal() {
    const modal = document.getElementById('extraction-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

function performExtraction() {
    const pending = gameState.pendingExtraction;
    if (!pending) return;

    if (pending.mpCost && gameState.player.mp < pending.mpCost) {
        alert('❌ Không đủ MP để trích xuất!');
        return;
    }

    if (pending.mpCost) {
        gameState.player.mp -= pending.mpCost;
        updateProfileDisplay();
    }

    if (pending.commander) {
        addShadowCommander(pending.commander);
        addBattleLog(`✅ ${pending.name} đã được trích xuất và gia nhập đội!`);
    } else if (typeof pending.onExtract === 'function') {
        pending.onExtract();
    }

    const source = pending.source;
    gameState.pendingExtraction = null;
    closeExtractionModal();

    if (source === 'promotion') {
        endPromotionDungeon();
    }
}

function cancelExtraction() {
    const source = gameState.pendingExtraction?.source;
    gameState.pendingExtraction = null;
    closeExtractionModal();

    if (source === 'promotion') {
        endPromotionDungeon();
    }
}

// Add a shadow commander to the roster
function addShadowCommander({ name, shadowRank, baseLevel, stats, icon }) {
    const commander = {
        id: gameState.commanders.length + 1,
        name,
        customName: null,
        shadowRank: shadowRank || 'Elite',
        baseLevel: baseLevel || 50,
        ...stats,
        icon: icon || '⚔️',
        unlocked: true,
        isShadow: true
    };
    gameState.commanders.push(commander);
    // Set this newly extracted commander as the active one for Shadow Extraction summons
    gameState.activeCommanderId = commander.id;
    updateCommandersList();
}

// End promotion dungeon
function endPromotionDungeon() {
    // Remove promotion key
    const index = gameState.keystones.available.indexOf('promotion');
    if (index !== -1) {
        gameState.keystones.available.splice(index, 1);
        updateKeystoneStatus();
    }

    // Reset flag
    gameState.battle.inPromotionDungeon = false;

    // Close battle modal
    closeBattleModal();
}

// ========== MAIN QUEST SYSTEM ==========

function initializeMainQuest() {
    // Set first quest if not already set
    if (!gameState.mainQuests.currentQuestId) {
        gameState.mainQuests.currentQuestId = 'MQ01';
        gameState.mainQuests.currentArc = 1;
        gameState.mainQuests.levelCap = 40;
    }
}

function openMainQuestModal() {
    let modal = document.getElementById('main-quest-modal');
    if (!modal) {
        modal = createMainQuestModal();
    }
    updateMainQuestDisplay();
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeMainQuestModal() {
    const modal = document.getElementById('main-quest-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

function createMainQuestModal() {
    const modal = document.createElement('div');
    modal.id = 'main-quest-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="main-quest-panel">
            <button class="status-close" id="close-main-quest-panel">×</button>
            <div class="status-title">📖 CỐT TRUYỆN</div>
            <div class="main-quest-grid">
                <div class="main-quest-info" id="main-quest-info"></div>
                <div class="main-quest-list" id="main-quest-list"></div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('close-main-quest-panel').addEventListener('click', closeMainQuestModal);
    
    const panel = modal.querySelector('.main-quest-panel');
    panel.addEventListener('click', e => e.stopPropagation());

    return modal;
}

function updateMainQuestDisplay() {
    // Ensure main quest modal exists before updating it
    if (!document.getElementById('main-quest-modal')) {
        createMainQuestModal();
    }

    const mainInfoEl = document.getElementById('main-quest-info');
    const mainListEl = document.getElementById('main-quest-list');
    if (!mainInfoEl || !mainListEl) {
        // UI chưa khởi tạo xong, sẽ cập nhật lần khác
        return;
    }

    // Normalize main quest state
    if (!gameState.mainQuests) {
        gameState.mainQuests = { currentArc: 1, currentQuestId: 'MQ01', completedQuests: [], levelCap: 40, inQuestBattle: false, currentBattleQuestId: null, promotionDungeonCompleted: false, doubleDungeonCompleted: false };
    }
    if (typeof gameState.mainQuests.doubleDungeonCompleted === 'undefined') {
        gameState.mainQuests.doubleDungeonCompleted = false;
    }

    if (!gameState.mainQuests.currentQuestId || !mainQuestData[gameState.mainQuests.currentQuestId]) {
        const firstQuest = Object.entries(mainQuestData)
            .filter(([id, quest]) => quest.arc === gameState.mainQuests.currentArc)
            .sort(([idA], [idB]) => idA.localeCompare(idB))[0];
        if (firstQuest) {
            gameState.mainQuests.currentQuestId = firstQuest[0];
        } else {
            gameState.mainQuests.currentQuestId = 'MQ01';
        }
    }

    const questId = gameState.mainQuests.currentQuestId;
    const quest = mainQuestData[questId];

    if (!quest) {
        document.getElementById('main-quest-info').innerHTML = '<div style="padding:10px;color:#f88;">Không tìm thấy nhiệm vụ chính. Vui lòng liên hệ lập trình viên.</div>';
        document.getElementById('main-quest-list').innerHTML = '';
        return;
    }

    const lockedStatusInfo = (questId === 'MQ217' && !gameState.mainQuests.doubleDungeonCompleted)
        ? `<div class="main-quest-locked">🔒 MQ217 tạm khóa. Hoàn thành Double Dungeon để chính thức mở.</div>`
        : '';

    const infoHtml = `
        <div class="main-quest-card">
            <div class="main-quest-card-header">
                <div class="main-quest-card-label">Arc ${quest.arc} • ${questId}</div>
                <div class="main-quest-card-tag">${quest.requiresBattle ? 'Battle Quest' : 'Story Quest'}</div>
            </div>
            <div class="main-quest-card-title">${quest.name}</div>
            <div class="main-quest-card-desc">${quest.desc}</div>
            ${lockedStatusInfo}
            <div class="main-quest-card-reward">
                <div>💰 EXP: <strong>${quest.rewards.exp}</strong></div>
                ${quest.rewards.gold ? `<div>💵 Gold: <strong>${quest.rewards.gold}</strong></div>` : ''}
                ${quest.rewards.item ? `<div>🎁 Item: <strong>${quest.rewards.item}</strong></div>` : ''}
            </div>
            <div class="main-quest-actions">
                ${quest.requiresBattle ? `
                    <button class="battle-btn" onclick="startMainQuestBattle('${questId}')">⚔️ Bắt Đầu Chiến Đấu</button>
                ` : `
                    <button class="battle-btn" onclick="completeMainQuest('${questId}')">✓ Hoàn Thành Quest</button>
                `}
            </div>
        </div>
    `;
    
    mainInfoEl.innerHTML = infoHtml;

    const listHtml = `
        <div class="main-quest-list-header">
            <div class="main-quest-list-title">Danh Sách Quest (Arc ${gameState.mainQuests.currentArc}):</div>
            <div class="main-quest-list-subtitle">${Object.entries(mainQuestData).filter(([id, q]) => q.arc === gameState.mainQuests.currentArc).length} quest</div>
        </div>
        <div class="main-quest-list-items">
            ${Object.entries(mainQuestData)
                .filter(([id, q]) => q.arc === gameState.mainQuests.currentArc)
                .map(([id, q]) => {
                    const isCompleted = gameState.mainQuests.completedQuests.includes(id);
                    const isCurrent = id === questId;
                    const statusText = isCompleted ? 'Hoàn Thành' : isCurrent ? 'Đang làm' : 'Chưa mở';
                    const itemClass = isCompleted ? 'completed' : isCurrent ? 'current' : '';
                    return `
                        <div class="main-quest-item ${itemClass}">
                            <div>
                                <div class="main-quest-item-id">${id}</div>
                                <div class="main-quest-item-name">${q.name}</div>
                            </div>
                            <div class="main-quest-item-status">${statusText}</div>
                        </div>
                    `;
                }).join('')}
        </div>
    `;
    
    mainListEl.innerHTML = listHtml;
}

function completeMainQuest(questId) {
    const quest = mainQuestData[questId];
    if (!quest) return;

    // Ensure main quest state is initialized
    if (!gameState.mainQuests) {
        gameState.mainQuests = { currentArc: 1, currentQuestId: 'MQ01', completedQuests: [], levelCap: 40, inQuestBattle: false, currentBattleQuestId: null, promotionDungeonCompleted: false, doubleDungeonCompleted: false };
    }
    if (typeof gameState.mainQuests.doubleDungeonCompleted === 'undefined') {
        gameState.mainQuests.doubleDungeonCompleted = false;
    }

    // Prevent jumping to MQ217 before finishing Double Dungeon in story mode
    if (questId === 'MQ217' && !gameState.mainQuests.doubleDungeonCompleted) {
        alert('⚠️ MQ217 chỉ mở khi bạn hoàn thành Double Dungeon. Vui lòng hoàn thành Double Dungeon trước khi tiếp tục.');
        return;
    }

    if (questId === 'MQ217' && gameState.mainQuests.doubleDungeonCompleted) {
        // Đã hoàn thành Double Dungeon → cho phép hoàn tất MQ217 đúng cách.
        // Không cần check thêm cho việc mở khóa, vì điều kiện đã thỏa.
        console.log('MQ217: doubleDungeonCompleted = true, cho phép hoàn thành.');
    }

    // If quest already completed, just proceed to next quest (don't alert)
    if (gameState.mainQuests.completedQuests.includes(questId)) {
        // Handle arc change if needed even on re-completion
        if (quest.arcChange && gameState.mainQuests.currentArc !== quest.arcChange) {
            gameState.mainQuests.currentArc = quest.arcChange;
            addBattleLog(`📖 Arc ${quest.arcChange} mở khóa!`);
            
            // Auto-set next main quest for the new arc
            const firstQuestOfNewArc = Object.entries(mainQuestData).find(
                ([id, q]) => id.startsWith('MQ') && q.arc === quest.arcChange && q.unlockCondition === questId
            );
            if (firstQuestOfNewArc) {
                gameState.mainQuests.currentQuestId = firstQuestOfNewArc[0];
                gameState.mainQuests.currentQuestId = firstQuestOfNewArc[0];
                addBattleLog(`📌 Quest mới: ${firstQuestOfNewArc[1].name}`);
                updateDisplay();
                updateMainQuestDisplay();
            }
        }
        return;
    }

    // Apply rewards
    if (quest.rewards.exp) {
        addExp(quest.rewards.exp);
        addBattleLog(`📋 Quest "${quest.name}" hoàn thành! +${quest.rewards.exp} EXP`);
    }
    if (quest.rewards.gold) {
        addGold(quest.rewards.gold);
    }

    // Handle quest item rewards
    if (quest.rewards.item) {
        const itemName = quest.rewards.item;

        // Special case: grant a skill directly
        if (itemName.startsWith('Skill: ')) {
            const skillName = itemName.replace('Skill: ', '').trim();
            const skillDef = [...skillDefinitions.passive, ...skillDefinitions.active, ...skillDefinitions.job].find(s => s.name === skillName);
            if (skillDef) {
                unlockSkill(skillDef.id);
                addBattleLog(`✨ Đã mở khóa kỹ năng: ${skillDef.name}!`);
            }
        }

        // Keystone reward handling
        if (itemName === 'Promotion Keystone') {
            gameState.keystones.available.push('promotion');
            updateKeystoneStatus();
            addBattleLog(`🔑 Nhận được Keystone Dungeon!`);
        }
        if (itemName === 'Keystone Dungeon Key') {
            gameState.keystones.available.push('promotion');
            updateKeystoneStatus();
        }

        // Double Dungeon key handling
        if (itemName === 'Double Dungeon Key') {
            gameState.keystones.available.push('doubleDungeon');
            updateKeystoneStatus();
            addBattleLog(`🔑 Nhận được Double Dungeon Key!`);
        }

        // Black Heart handling - adds MP directly, not to inventory
        if (itemName === 'Black Heart') {
            gameState.player.blackHeart = true;
            recalcPlayerAttributes();
            gameState.player.mp = Math.min(gameState.player.mp + 100000, gameState.player.maxMp);
            addBattleLog(`🌑 Nhận được Black Heart +100000 MP!`);
            updateProfileDisplay();
        }

        // Add to inventory if it's a defined special quest item (equipment, consumable, etc.)
        if (specialQuestItems[itemName]) {
            addItem({ ...specialQuestItems[itemName] });
            addBattleLog(`🎁 Nhận được trang bị: ${itemName}!`);
        } else if (!itemName.startsWith('Skill: ') && !itemName.startsWith('Keystone') && itemName !== 'Black Heart' && itemName !== 'Double Dungeon Key') {
            // Fallback generic item (so the reward isn't lost)
            addItem({ name: itemName, type: 'other', description: itemName });
            addBattleLog(`🎁 Nhận được vật phẩm: ${itemName}!`);
        }
    }

    // Mark as completed
    gameState.mainQuests.completedQuests.push(questId);

    // Check for Crimson Dragon Emperor unlock
    checkCrimsonDragonUnlock();

    // Update level cap if needed
    if (quest.levelCapChange) {
        gameState.mainQuests.levelCap = quest.levelCapChange;
        gameState.player.maxLevel = quest.levelCapChange;
        addBattleLog(`⬆️ Giới hạn level tăng lên ${quest.levelCapChange}!`);
    }

    // Change arc if needed
    if (quest.arcChange) {
        gameState.mainQuests.currentArc = quest.arcChange;
        addBattleLog(`📖 Arc ${quest.arcChange} mở khóa!`);

        // Arc 7 trở đi mở khóa leveling vô hạn (không giới hạn cap)
        if (quest.arcChange >= 7) {
            gameState.mainQuests.levelCap = Infinity;
            gameState.player.maxLevel = Infinity;
            addBattleLog('🔓 Không còn giới hạn Level từ Arc 7 trở đi!');
        }

        // Auto-set next main quest for the new arc if not already assigned
        if (!gameState.mainQuests.currentQuestId || mainQuestData[gameState.mainQuests.currentQuestId]?.arc !== quest.arcChange) {
            const firstQuestOfNewArc = Object.entries(mainQuestData).find(
                ([id, q]) => id.startsWith('MQ') && q.arc === quest.arcChange && q.unlockCondition === questId
            );
            if (firstQuestOfNewArc) {
                gameState.mainQuests.currentQuestId = firstQuestOfNewArc[0];
                addBattleLog(`📌 Quest mới: ${firstQuestOfNewArc[1].name}`);
            }
        }
    }

    // Attempt to advance to next quest (including special unlock conditions)
    tryAdvanceMainQuest(questId);

    // Special case: nếu vừa hoàn thành MQ216 nhưng chưa hoàn thành Double Dungeon, vẫn hiển thị MQ217 trên bảng nhiệm vụ
    if (questId === 'MQ216' && !gameState.mainQuests.doubleDungeonCompleted) {
        gameState.mainQuests.currentQuestId = 'MQ217';
        addBattleLog('🔒 MQ217 đã mở sẵn. Hãy hoàn thành Double Dungeon (chìa khóa đã được nhận) để hoàn thành tiếp.');
    }

    updateDisplay();
    updateMainQuestDisplay();

    // MQ184 special completion effect
    if (questId === 'MQ184') {
        showMQ184Effect();
    }

    // MQ331: Sung awakens as true Shadow Monarch
    if (questId === 'MQ331') {
        // Set awakened flag
        gameState.player.awakened = true;
        
        // Double all player stats
        gameState.player.stats.str *= 2;
        gameState.player.stats.per *= 2;
        gameState.player.stats.vit *= 2;
        gameState.player.stats.agi *= 2;
        gameState.player.stats.int *= 2;
        
        // Double HP and MP
        gameState.player.maxHp *= 2;
        gameState.player.hp = gameState.player.maxHp; // Full heal
        gameState.player.maxMp *= 2;
        gameState.player.mp = gameState.player.maxMp; // Full mana
        
        // Double shadow soldiers stats and upgrade rank
        if (gameState.battle.shadowSoldiers && gameState.battle.shadowSoldiers.length > 0) {
            gameState.battle.shadowSoldiers.forEach(soldier => {
                if (soldier.stats) {
                    soldier.stats.STR *= 2;
                    soldier.stats.PER *= 2;
                    soldier.stats.VIT *= 2;
                    soldier.stats.AGI *= 2;
                    soldier.stats.INT *= 2;
                }
                soldier.maxHp *= 2;
                soldier.hp = soldier.maxHp; // Full heal
                soldier.damage *= 2; // Double damage
                // Upgrade rank (simple implementation: add "Elite" or something)
                if (!soldier.name.includes('Elite')) {
                    soldier.name += ' (Elite)';
                }
            });
        }
        
        // Recalc attributes to apply changes
        recalcPlayerAttributes();
        
        addBattleLog('🌟 Sung thức tỉnh thành Hoàng Đế Bóng Tối thực thụ!');
        addBattleLog('⚡ Tất cả chỉ số nhân đôi! HP/MP đầy!');
        addBattleLog('👥 Quân đoàn bóng tối được tăng cường!');
    }

    // Trigger special extraction prompts for certain story beats
    if (questId === 'MQ85') {
        gameState.pendingExtraction = {
            name: 'Tank',
            description: 'Triệu hồi Tank từ xác thủ lĩnh Ice Bear.',
            detail: 'Bạn có muốn trích xuất bóng ?',
            mpCost: 0,
            commander: {
                name: 'Tank',
                shadowRank: 'Elite',
                baseLevel: 40,
                stats: { str: 90, ATK: 50, agi: 50, per: 50, vit: 50, int: 45 },
                icon: 'image/Tank icon.png'
            },
            source: 'story'
        };
        showExtractionModal();
    } else if (questId === 'MQ90') {
        gameState.pendingExtraction = {
            name: 'Iron',
            description: 'Triệu hồi Iron từ xác Kim Chul.',
            detail: 'Bạn có muốn trích xuất bóng ?',
            mpCost: 0,
            commander: {
                name: 'Iron',
                shadowRank: 'Knight',
                baseLevel: 50,
                stats: { str: 110, ATK: 60, agi: 60, per: 60, vit: 60, int: 50 },
                icon: 'image/Iron icon.png'
            },
            source: 'story'
        };
        showExtractionModal();
    } else if (questId === 'MQ130') {
        gameState.pendingExtraction = {
            name: 'Tusk',
            description: 'Triệu hồi Tusk từ xác Kargalgan.',
            detail: 'Bạn có muốn trích xuất bóng ?',
            mpCost: 0,
            commander: {
                name: 'Tusk',
                shadowRank: 'Knight',
                baseLevel: 55,
                stats: { str: 115, ATK: 65, agi: 65, per: 65, vit: 65, int: 70 },
                icon: 'image/Tusk icon.png'
            },
            source: 'story'
        };
        showExtractionModal();
    } else if (questId === 'MQ162') {
        gameState.pendingExtraction = {
            name: 'Beru',
            description: 'Triệu hồi Beru.',
            detail: 'Bạn có muốn trích xuất bóng ?',
            mpCost: 0,
            commander: {
                name: 'Beru',
                shadowRank: 'General',
                baseLevel: 100,
                stats: { str: 300, ATK: 200, agi: 200, per: 200, vit: 250, int: 250 },
                icon: 'image/Beru icon.png'
            },
            source: 'story'
        };
        showExtractionModal();
    } else if (questId === 'MQ269') {
        gameState.pendingExtraction = {
            name: 'Kamish',
            description: 'Triệu hồi Kamish.',
            detail: 'Bạn có muốn trích xuất bóng ?',
            mpCost: 0,
            commander: {
                name: 'Kamish',
                shadowRank: 'General',
                baseLevel: 200,
                stats: { str: 400, ATK: 300, agi: 300, per: 300, vit: 350, int: 300 },
                icon: 'image/Kamish icon.webp'
            },
            source: 'story'
        };
        showExtractionModal();
    } else if (questId === 'MQ291') {
        gameState.pendingExtraction = {
            name: 'Greed',
            description: 'Triệu hồi Greed.',
            detail: 'Bạn có muốn trích xuất bóng ?',
            mpCost: 0,
            commander: {
                name: 'Greed',
                shadowRank: 'General',
                baseLevel: 90,
                stats: { str: 200, ATK: 150, agi: 150, per: 100, vit: 120, int: 100 },
                icon: 'image/Greed icon.webp'
            },
            source: 'story'
        };
        showExtractionModal();
    } else if (questId === 'MQ340') {
        gameState.pendingExtraction = {
            name: 'Bellion',
            description: 'Bellion gia nhập.',
            detail: 'Bellion gia nhập quân đoàn',
            mpCost: 0,
            commander: {
                name: 'Bellion',
                shadowRank: 'Grand Marshal',
                baseLevel: 500,
                stats: { str: 2000, ATK: 1500, agi: 1500, per: 2000, vit: 2000, int: 2000 },
                icon: 'image/Bellion icon.webp'
            },
            source: 'story'
        };
        showExtractionModal();
    } else if (questId === 'MQ341') {
        gameState.pendingExtraction = {
            name: 'Ancient Dragon Balragos',
            description: 'Triệu hồi Balragos.',
            detail: 'Balragos gia nhập quân đoàn',
            mpCost: 0,
            commander: {
                name: 'Balragos',
                shadowRank: 'Marshal',
                baseLevel: 300,
                stats: { str: 1000, ATK: 1000, agi: 1000, per: 1000, vit: 1500, int: 1500 },
                icon: 'image/Balragos icon.png'
            },
            source: 'story'
        };
        showExtractionModal();
    } else if (questId === 'MQ341') {
        gameState.pendingExtraction = {
            name: 'Ancient Dragon Glacior',
            description: 'Triệu hồi Glacior.',
            detail: 'Glacior gia nhập quân đoàn',
            mpCost: 0,
            commander: {
                name: 'Glacior',
                shadowRank: 'Marshal',
                baseLevel: 300,
                stats: { str: 1000, ATK: 1000, agi: 1000, per: 1000, vit: 1500, int: 1500 },
                icon: 'image/Glacior icon.png'
            },
            source: 'story'
        };
        showExtractionModal();
    } else if (questId === 'MQ341') {
        gameState.pendingExtraction = {
            name: 'Ancient Dragon Voidrend',
            description: 'Triệu hồi Voidrend.',
            detail: 'Voidrend gia nhập quân đoàn',
            mpCost: 0,
            commander: {
                name: 'Voidrend',
                shadowRank: 'Marshal',
                baseLevel: 300,
                stats: { str: 1000, ATK: 1000, agi: 1000, per: 1000, vit: 1500, int: 1500 },
                icon: 'image/Voidrend icon.png'
            },
            source: 'story'
        };
        showExtractionModal();
    }
    alert(`✅ Quest "${quest.name}" hoàn thành!\n\n+${quest.rewards.exp} EXP`);
}

function checkCrimsonDragonUnlock() {
    // Check if all main quests are completed
    const totalMQ = Object.keys(mainQuestData).length;
    const completedMQ = gameState.mainQuests.completedQuests.length;
    const allMQCompleted = completedMQ >= totalMQ;

    // Check level >= 150
    const levelOK = gameState.player.level >= 150;

    // Check title is True Shadow Monarch
    const titleOK = gameState.player.title === 'True Shadow Monarch';

    if (allMQCompleted && levelOK && titleOK && !gameState.mainQuests.crimsonDragonUnlocked) {
        gameState.mainQuests.crimsonDragonUnlocked = true;
        alert("Người chơi đã đủ điều kiện chạm trán Crimson Dragon Emperor!");
        addBattleLog("🔥 UNIQUE BOSS: Crimson Dragon Emperor đã mở khóa!");
    }
}

function openCrimsonDragonModal() {
    let modal = document.getElementById('crimson-dragon-modal');
    if (!modal) {
        // Create modal if it doesn't exist
        modal = document.createElement('div');
        modal.id = 'crimson-dragon-modal';
        modal.className = 'modal hidden';
        modal.innerHTML = `
        <div class="battle-panel crimson-dragon-panel">
            <button class="status-close" id="close-crimson-dragon-panel">×</button>
            <div class="status-title">UNIQUE BOSS: CRIMSON DRAGON EMPEROR</div>
            <div class="crimson-dragon-content">
                <div class="crimson-dragon-image">
                    <img src="image/JDriveRED.webp" alt="Crimson Dragon Emperor" style="width: 200px; height: 200px; border-radius: 10px;">
                </div>
                <div class="crimson-dragon-info">
                    <div class="crimson-dragon-desc">
                        <p><strong>Crimson Dragon Emperor</strong></p>
                    </div>
                    <div class="crimson-dragon-warning">
                        <p style="color: red; font-weight: bold;">⚠️ WARNING: The gate to destruction stands wide open. The Crimson Dragon Emperor shows no mercy to those who defy the sacred order. Are you prepared to meet your ruin?</p>
                    </div>
                </div>
            </div>
            <div class="crimson-dragon-actions">
                <button class="battle-btn" id="start-crimson-dragon-battle">⚔️ START BATTLE</button>
            </div>
        </div>
        `;
        document.body.appendChild(modal);
        
        // Add event listeners
        document.getElementById('close-crimson-dragon-panel').addEventListener('click', closeCrimsonDragonModal);
        document.getElementById('start-crimson-dragon-battle').addEventListener('click', startCrimsonDragonBattle);
        
        const panel = modal.querySelector('.crimson-dragon-panel');
        panel.addEventListener('click', e => e.stopPropagation());
    }
    
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeCrimsonDragonModal() {
    const modal = document.getElementById('crimson-dragon-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

function startCrimsonDragonBattle() {
    closeCrimsonDragonModal();
    
    // Initialize Crimson Dragon Emperor battle state
    gameState.crimsonDragonBattle = {
        phase: 1, // 1: Initial, 2: After Rooks defeated, 3: After Knights defeated, 4: Final phase
        turn: 0,
        emperorForm: 1,
        emperorMultiplier: 1,
        survivalTurns: 0,
        maxSurvivalTurns: 10,
        deathOrder: [], // Track order of deaths for King, Queen, Bishop
        cardinalCrimson: false, // Flag for Cardinal Crimson Promotion
        team: {
            rooks: [
                { id: 'rook1', name: 'Rook Left', str: 250, agi: 50, per: 400, vit: 500, int: 100, hp: 800000000, maxHp: 800000000, mp: 50000, maxMp: 50000, EnemyDefense: 200, alive: true },
                { id: 'rook2', name: 'Rook Right', str: 250, agi: 50, per: 400, vit: 500, int: 100, hp: 800000000, maxHp: 800000000, mp: 50000, maxMp: 50000, EnemyDefense: 200, alive: true }
            ],
            knights: [
                { id: 'knight1', name: 'Knight Left', str: 400, agi: 200, per: 100, vit: 300, int: 150, hp: 500000000, maxHp: 500000000, mp: 30000, maxMp: 30000, EnemyDefense: 150, alive: true },
                { id: 'knight2', name: 'Knight Right', str: 400, agi: 200, per: 100, vit: 300, int: 150, hp: 500000000, maxHp: 500000000, mp: 30000, maxMp: 30000, EnemyDefense: 150, alive: true }
            ],
            king: { id: 'king', name: 'King', str: 450, agi: 100, per: 210, vit: 250, int: 500, hp: 500000000, maxHp: 500000000, mp: 10000000, maxMp: 10000000, EnemyDefense: 180, alive: true },
            queen: { id: 'queen', name: 'Queen', str: 450, agi: 100, per: 210, vit: 250, int: 500, hp: 500000000, maxHp: 500000000, mp: 10000000, maxMp: 10000000, EnemyDefense: 180, alive: true },
            bishop: { id: 'bishop', name: 'Bishop', str: 200, agi: 80, per: 150, vit: 200, int: 400, hp: 5000000, maxHp: 5000000, mp: 1000000, maxMp: 1000000, EnemyDefense: 100, role: 'healer', alive: true },
            emperor: { id: 'emperor', name: 'Crimson Dragon Emperor', str: 1000, agi: 1000, per: 1000, vit: 1500, int: 800, hp: 1000000000, maxHp: 1000000000, mp: 2000000, maxMp: 2000000, EnemyDefense: 500, alive: true }
        }
    };
    
    // Start battle simulation
    simulateCrimsonDragonBattle();
}

function simulateCrimsonDragonBattle() {
    const battle = gameState.crimsonDragonBattle;
    
    alert(`🔥 Phase ${battle.phase}: Crimson Dragon Emperor Battle Started!\n\nTeam Status:\n- Rooks: ${battle.team.rooks.filter(r => r.alive).length}/2 alive\n- Knights: ${battle.team.knights.filter(k => k.alive).length}/2 alive\n- King: ${battle.team.king.alive ? 'Alive' : 'Dead'}\n- Queen: ${battle.team.queen.alive ? 'Alive' : 'Dead'}\n- Bishop: ${battle.team.bishop.alive ? 'Alive' : 'Dead'}\n- Emperor: Form ${battle.emperorForm} (${battle.team.emperor.hp}/${battle.team.emperor.maxHp} HP)`);
    
    // Simulate player actions (simplified)
    const playerAction = prompt("Choose action:\n1. Attack Rook\n2. Attack Knight\n3. Attack King\n4. Attack Queen\n5. Attack Bishop\n6. Attack Emperor\n7. Defend");
    
    let target = null;
    switch(playerAction) {
        case '1': target = battle.team.rooks.find(r => r.alive); break;
        case '2': target = battle.team.knights.find(k => k.alive); break;
        case '3': target = battle.team.king; break;
        case '4': target = battle.team.queen; break;
        case '5': target = battle.team.bishop; break;
        case '6': target = battle.team.emperor; break;
        default: alert("Defending..."); return simulateCrimsonDragonBattle();
    }
    
    if (!target || !target.alive) {
        alert("Target not available!");
        return simulateCrimsonDragonBattle();
    }
    
    // Simulate damage
    const damage = Math.floor(Math.random() * 2000) + 1000;
    target.hp = Math.max(0, target.hp - damage);
    
    if (target.hp <= 0) {
        target.alive = false;
        alert(`💥 ${target.name} defeated!`);
        
        // Track death order for King, Queen, Bishop
        if (['king', 'queen', 'bishop'].includes(target.id)) {
            battle.deathOrder.push(target.id);
        }
        
        // Check phase transitions
        if (battle.team.rooks.every(r => !r.alive) && battle.phase === 1) {
            battle.phase = 2;
            battle.emperorForm = 2;
            applyEmperorFormBoost(battle.team.emperor, 2);
            alert("🔄 Emperor transforms to Form 2!");
        } else if (battle.team.knights.every(k => !k.alive) && battle.phase === 2) {
            battle.phase = 3;
            battle.emperorForm = 3;
            applyEmperorFormBoost(battle.team.emperor, 3);
            alert("🔄 Emperor transforms to Form 3!");
        } else if (!battle.team.king.alive && !battle.team.queen.alive && !battle.team.bishop.alive && battle.phase === 3) {
            // Check if Bishop died before King or Queen
            const bishopDeathIndex = battle.deathOrder.indexOf('bishop');
            const kingDeathIndex = battle.deathOrder.indexOf('king');
            const queenDeathIndex = battle.deathOrder.indexOf('queen');
            
            const bishopDiedFirst = bishopDeathIndex < kingDeathIndex || bishopDeathIndex < queenDeathIndex;
            
            if (bishopDiedFirst) {
                // Cardinal Crimson Promotion - Emperor becomes extremely powerful
                battle.cardinalCrimson = true;
                battle.emperorForm = 5; // Special form
                // Apply Form 4 stats at turn 10 level (2^10 = 1024 times base)
                const boostMultiplier = Math.pow(2, 10); // 1024x
                battle.team.emperor.maxHp *= boostMultiplier;
                battle.team.emperor.hp = battle.team.emperor.maxHp;
                battle.team.emperor.str *= boostMultiplier;
                battle.team.emperor.agi *= boostMultiplier;
                battle.team.emperor.per *= boostMultiplier;
                battle.team.emperor.vit *= boostMultiplier;
                battle.team.emperor.int *= boostMultiplier;
                battle.team.emperor.EnemyDefense *= boostMultiplier;
                alert("❌ CRITICAL FAILURE: Cardinal Crimson Promotion activated!\n\"You have shattered the sacred order. The Crimson Dragon Emperor will no longer suppress his power!\"");
                alert("💀 Emperor change to True Form! All attacks are INSTANT DEATH!");
            } else {
                // Bishop died last - proceed to Form 4
                battle.phase = 4;
                battle.emperorForm = 4;
                applyEmperorFormBoost(battle.team.emperor, 4);
                alert("🐉 Emperor transforms to Form 4 - Dragon of Supremacy!");
            }
        }
    }
    
    // Enemy actions
    performEnemyActions(battle);
    
    // Emperor turn
    battle.turn++;
    if (battle.cardinalCrimson) {
        // Cardinal Crimson Promotion: All attacks are instant death
        alert("💀 Cardinal Crimson Emperor attacks with INSTANT DEATH! 💀");
        alert("💀 INSTANT DEATH - No defense possible! 💀");
        alert("💀 BATTLE FAILED! 💀");
        delete gameState.crimsonDragonBattle;
        return;
    } else if (battle.phase === 4) {
        // Form 4: All stats x2 each turn
        applyEmperorFormBoost(battle.team.emperor, 4);
        battle.emperorMultiplier *= 2;
        const emperorDamage = 100 * battle.emperorMultiplier;
        alert(`🐉 Emperor attacks for ${emperorDamage} damage!`);
        
        if (battle.turn >= 10) {
            alert("🎉 SUCCESS! Emperor self-destructs!\n\nRewards:\n- Boosted Gear (Găng tay)\n- Balance Breaker Skill");
            // Grant rewards
            addItem({ name: 'Boosted Gear', type: 'equipment', description: 'STR +50, Balance Breaker activation' });
            unlockSkill({ id: 'balance_breaker', name: 'Balance Breaker', type: 'active' });
            delete gameState.crimsonDragonBattle;
            return;
        }
    } else if (battle.emperorForm === 1) {
        // Form 1: No attack, only buff allies
        const buffAmount = 20; // +20% damage
        // Buff all alive team members
        const aliveUnits = [battle.team.rooks, battle.team.knights, [battle.team.king], [battle.team.queen], [battle.team.bishop]].flat().filter(unit => unit.alive);
        aliveUnits.forEach(unit => {
            if (!unit.damageBuff) unit.damageBuff = 0;
            unit.damageBuff += buffAmount;
        });
        alert(`✨ Emperor Form 1: Buffs all allies +${buffAmount}% damage!`);
    } else {
        // Other forms: Basic actions
        alert(`👑 Emperor performs actions in Form ${battle.emperorForm}`);
    }
    
    // Continue battle
    simulateCrimsonDragonBattle();
}

function performEnemyActions(battle) {
    // Bishop heals if alive
    if (battle.team.bishop.alive) {
        const healAmount = 500000; // Heal 500k HP
        const targets = [battle.team.rooks, battle.team.knights, [battle.team.king], [battle.team.queen], [battle.team.bishop]].flat().filter(unit => unit.alive && unit.hp < unit.maxHp);
        if (targets.length > 0) {
            const target = targets[Math.floor(Math.random() * targets.length)];
            target.hp = Math.min(target.maxHp, target.hp + healAmount);
            alert(`✨ Bishop heals ${target.name} for ${healAmount} HP!`);
        }
    }
    
    // Other units can attack (simplified)
    // For now, just log actions
    alert("👥 Other team members perform actions...");
}

function applyEmperorFormBoost(emperor, form) {
    if (form === 2) {
        // Form 2: HP +20%, ATK +50%
        emperor.maxHp = Math.floor(emperor.maxHp * 1.2);
        emperor.hp = emperor.maxHp; // Full heal
        // Assuming ATK is derived from STR, increase STR by 50%
        emperor.str = Math.floor(emperor.str * 1.5);
        alert(`⚡ Emperor Form 2: HP +20%, STR +50%!`);
    } else if (form === 3) {
        // Form 3: All stats + 200%
        emperor.maxHp *= 3;
        emperor.hp = emperor.maxHp;
        emperor.str *= 3;
        emperor.agi *= 3;
        emperor.per *= 3;
        emperor.vit *= 3;
        emperor.int *= 3;
        emperor.EnemyDefense *= 3;
        alert(`🔥 Emperor Form 3: All stats +200%!`);
    } else if (form === 4) {
        // Form 4: All stats x2 (applied each time called)
        emperor.maxHp *= 2;
        emperor.hp = emperor.maxHp;
        emperor.str *= 2;
        emperor.agi *= 2;
        emperor.per *= 2;
        emperor.vit *= 2;
        emperor.int *= 2;
        emperor.EnemyDefense *= 2;
        alert(`🐉 Emperor Form 4: All stats x2!`);
    }
}

function showMQ184Effect() {
    const effect = document.createElement('div');
    effect.id = 'mq184-effect';
    effect.style.position = 'fixed';
    effect.style.left = '50%';
    effect.style.top = '50%';
    effect.style.transform = 'translate(-50%, -50%)';
    effect.style.padding = '30px 40px';
    effect.style.border = '3px solid #00ff44';
    effect.style.background = 'rgba(0, 0, 0, 0.85)';
    effect.style.color = '#00ff44';
    effect.style.fontSize = '18px';
    effect.style.fontWeight = 'bold';
    effect.style.borderRadius = '12px';
    effect.style.zIndex = '99999';
    effect.style.textAlign = 'center';
    effect.style.boxShadow = '0 0 15px #00ff44, 0 0 30px #00ff44';
    effect.innerHTML = '✨ MQ184 hoàn thành! Jin-Ho chính thức gia nhập Ahjin Guild! ✨';

    document.body.appendChild(effect);
    setTimeout(() => {
        effect.remove();
    }, 2200);
}

function tryAdvanceMainQuest(completedQuestId) {
    let nextQuestId = null;
    for (const [id, q] of Object.entries(mainQuestData)) {
        if (gameState.mainQuests.completedQuests.includes(id)) continue;

        // Check if unlock condition is met
        let canUnlock = false;
        if (q.unlockCondition === completedQuestId) {
            canUnlock = true;
        } else if (q.unlockCondition === 'promotionDungeonCompleted' && gameState.mainQuests.promotionDungeonCompleted) {
            canUnlock = true;
        } else if (q.unlockCondition === 'metusBossDefeated' && gameState.demonCastle.metusBossDefeated) {
            canUnlock = true;
        } else if (q.unlockCondition === 'baranBossDefeated' && gameState.demonCastle.baranBossDefeated) {
            canUnlock = true;
        } else if (q.unlockCondition === 'doubleDungeonCompleted' && gameState.mainQuests.doubleDungeonCompleted) {
            canUnlock = true;
        }

        if (canUnlock) {
            nextQuestId = id;
            break;
        }
    }

    if (nextQuestId) {
        gameState.mainQuests.currentQuestId = nextQuestId;
        addBattleLog(`📌 Quest mới mở khóa: ${mainQuestData[nextQuestId].name}`);
        
        // Only update display if not in battle (avoid DOM error)
        if (!gameState.battle.isInBattle) {
            updateMainQuestDisplay();
        }
    }
}

// Start a main quest battle
function startMainQuestBattle(questId) {
    const quest = mainQuestData[questId];
    if (!quest || !quest.requiresBattle || (!quest.enemy && !Array.isArray(quest.enemies))) {
        alert('❌ Quest này không yêu cầu trận chiến!');
        return;
    }

    // Mark as in quest battle
    gameState.mainQuests.inQuestBattle = true;
    gameState.mainQuests.currentBattleQuestId = questId;

    // Create enemies from quest data - USE DEFINED STATS
    const enemyList = [];

    if (quest.enemies && Array.isArray(quest.enemies) && quest.enemies.length > 0) {
        quest.enemies.forEach((enemyEntry) => {
            const isBoss = /boss|vua/i.test(enemyEntry.name) || /boss|vua/i.test(quest.name);
            const baseStr = enemyEntry.str || 20;
            const basePer = enemyEntry.per || 15;
            const baseAtk = enemyEntry.atk || 10;
            const baseDef = enemyEntry.def || 5;
            const baseVit = enemyEntry.vit || Math.max(10, Math.floor((baseStr + basePer + baseAtk) / 10));
            const baseQuestHp = enemyEntry.hp || 100;
            const formulaMultiplier = isBoss ? (baseVit * 50) * 5 : (baseVit * 20) * 2;
            const calculatedQuestHp = baseQuestHp + formulaMultiplier;

            enemyList.push({
                name: enemyEntry.name,
                STR: Math.max(1, baseStr),
                PER: Math.max(1, basePer),
                AGI: Math.max(0, enemyEntry.agi || enemyEntry.AGI || basePer),
                ATK: Math.max(1, baseAtk),
                hp: calculatedQuestHp,
                maxHp: calculatedQuestHp,
                Armor: isBoss ? baseDef * 2 : baseDef,
                MagicResistance: isBoss ? baseDef * 1.5 : (enemyEntry.mr || enemyEntry.MagicResistance || baseDef * 0.5),
                damageType: enemyEntry.damageType || (enemyEntry.name.includes('Igris') || enemyEntry.name.includes('Ant King') ? 'physical' : enemyEntry.name.includes('Kalgargan') || enemyEntry.name.includes('Metus') ? 'magic' : 'physical'),
                weakness: enemyEntry.weakness || 'Physical',
                shield: enemyEntry.shield || 0,
                avatar: enemyEntry.avatar || getEnemyAvatarByName(enemyEntry.name),
                isBoss: isBoss
            });
        });
    } else if (quest.enemy) {
        const isBoss = /boss|vua/i.test(quest.enemy.name) || /boss|vua/i.test(quest.name);
        const baseStr = quest.enemy.str || 20;
        const basePer = quest.enemy.per || 15;
        const baseAtk = quest.enemy.atk || 10;
        const baseDef = quest.enemy.def || 5;
        const baseVit = quest.enemy.vit || Math.max(10, Math.floor((baseStr + basePer + baseAtk) / 10));
        const baseQuestHp = quest.enemy.hp || 100;
        const formulaMultiplier = isBoss ? (baseVit * 50) * 5 : (baseVit * 20) * 2;
        const calculatedQuestHp = baseQuestHp + formulaMultiplier;

        enemyList.push({
            name: quest.enemy.name,
            STR: Math.max(1, baseStr),
            PER: Math.max(1, basePer),
            AGI: Math.max(0, quest.enemy.agi || quest.enemy.AGI || basePer),
            ATK: Math.max(1, baseAtk),
            hp: calculatedQuestHp,
            maxHp: calculatedQuestHp,
            Armor: isBoss ? baseDef * 2 : baseDef,
            MagicResistance: isBoss ? baseDef * 1.5 : (quest.enemy.mr || quest.enemy.MagicResistance || baseDef * 0.5),
            damageType: quest.enemy.damageType || (quest.enemy.name.includes('Igris') || quest.enemy.name.includes('Ant King') ? 'physical' : quest.enemy.name.includes('Kalgargan') || quest.enemy.name.includes('Metus') ? 'magic' : 'physical'),
            weakness: quest.enemy.weakness || 'Physical',
            shield: quest.enemy.shield || 0,
            avatar: quest.enemy.avatar || getEnemyAvatarByName(quest.enemy.name),
            isBoss: isBoss
        });
    }

    // Start battle state
    gameState.battle.isInBattle = true;
    gameState.battle.currentEnemies = enemyList;
    gameState.battle.currentTargetIndex = 0;
    gameState.battle.currentEnemy = enemyList[0] || null;
    gameState.battle.turnQueue = buildBattleTurnQueue();
    gameState.battle.currentTurnIndex = 0;
    gameState.battle.dungeonReward = {
        exp: quest.rewards.exp,
        gold: quest.rewards.gold || 0,
        gold_amount: quest.rewards.gold || 0
    };

    const questModal = document.getElementById('main-quest-modal');
    if (questModal) questModal.classList.add('hidden');
    setTimeout(() => {
        if (gameState.battle.currentEnemy) {
            openBattleModal(gameState.battle.currentEnemy);
            addBattleLog(`⚔️ Chiến đấu bắt đầu!`);
            addBattleLog(`👹 Đối thủ: ${gameState.battle.currentEnemy.name}${enemyList.length > 1 ? ` + ${enemyList.length-1} đồng đội` : ''}`);
            updateBattleDisplay();
        } else {
            alert('❌ Lỗi: không có kẻ địch để chiến đấu.');
        }
    }, 100);
}

// Complete main quest after winning battle
function completeMainQuestAfterBattle(questId) {
    gameState.mainQuests.inQuestBattle = false;
    gameState.mainQuests.currentBattleQuestId = null;
    
    // Close battle modal
    closeBattleModal();
    
    // Complete the quest
    completeMainQuest(questId);
    
    // Show quest modal again (it was hidden, not closed)
    const questModal = document.getElementById('main-quest-modal');
    if (questModal) {
        questModal.classList.remove('hidden');
        updateMainQuestDisplay();
    }
}

// Open keystone modal
function openKeystoneModal() {
    let modal = document.getElementById('keystone-modal');
    if (!modal) {
        modal = createKeystoneModal();
    }
    updateKeystoneModalDisplay();
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

// Close keystone modal
function closeKeystoneModal() {
    const modal = document.getElementById('keystone-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// Create keystone modal structure
function createKeystoneModal() {
    const modal = document.createElement('div');
    modal.id = 'keystone-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="keystone-panel">
            <button class="status-close" id="close-keystone-panel">×</button>
            <div class="status-title">🔑 CHÌA KHÓA HẦM NGỤC</div>
            <div class="keystones-list" id="keystones-list"></div>
        </div>
    `;
    document.body.appendChild(modal);
    
    // close button listener
    document.getElementById('close-keystone-panel').addEventListener('click', closeKeystoneModal);
    // prevent overlay closing when clicking inside
    const keystonePanel = modal.querySelector('.keystone-panel');
    keystonePanel.addEventListener('click', e => e.stopPropagation());
    
    return modal;
}

// Update keystone modal display
function updateKeystoneModalDisplay() {
    const container = document.getElementById('keystones-list');
    if (!container) return;
    
    container.innerHTML = gameState.keystones.available.map(keystoneType => {
        const config = keystoneConfig[keystoneType];
        if (!config) return '';
        
        return `
            <div class="keystone-card">
                <div class="keystone-header">
                    <span class="keystone-icon">${config.icon}</span>
                    <span class="keystone-name">${config.name}</span>
                </div>
                <div class="keystone-minlv">Min Lv: ${config.minLv}</div>
                <div class="keystone-rewards">
                    <div>💰 ${config.goldReward}</div>
                    <div>⭐ ${config.expReward}</div>
                </div>
                <div class="keystone-description">${config.description}</div>
                <button class="keystone-use-btn" onclick="useKeystone('${keystoneType}')">
                    Sử Dụng Chìa Khóa
                </button>
            </div>
        `;
    }).join('');
}

// Use keystone
function useKeystone(keystoneType) {
    const config = keystoneConfig[keystoneType];
    if (!config) return;
    
    // Check level requirement
    if (gameState.player.level < config.minLv) {
        alert(`⚠️ Bạn chưa đủ level! Yêu cầu: Lv.${config.minLv}`);
        return;
    }
    
    // Only remove promotion key (one-time use)
    // Demon Castle key will be removed when Baran is defeated
    // Double Dungeon key will be removed when Kandiaru is defeated
    if (keystoneType === 'promotion') {
        const index = gameState.keystones.available.indexOf(keystoneType);
        if (index > -1) {
            gameState.keystones.available.splice(index, 1);
        }
    }
    
    // Award rewards
    addGold(config.goldReward);
    addExp(config.expReward);

    // Promotion dungeon unlocks job skills
    if (keystoneType === 'promotion') {
        gameState.player.promoted = true;
        gameState.player.job = 'Shadow Monarch';
        gameState.player.title = 'Monarch';
        refreshSkillUnlocks();
        updateProfileDisplay();
        alert('🔓 Bạn đã chuyển chức! Job skill đã được mở khóa.');
    } else if (keystoneType === 'demonCastle') {
        // Open Demon Castle modal (Demon Castle key will be removed when Baran is defeated)
        openDemonCastleModal();

        // Close keystone modal and update status
        closeKeystoneModal();
        updateKeystoneModalDisplay();
        return;
    } else if (keystoneType === 'doubleDungeon') {
        // Open Double Dungeon modal (key will be removed when Kandiaru is defeated)
        closeKeystoneModal();
        openDoubleDungeonModal();
        return;
    }

    alert(`✅ Thắng! Nhận được 💰 ${config.goldReward} Gold và ⭐ ${config.expReward} EXP`);
    
    // Update displays
    updateKeystoneStatus();
    updateKeystoneModalDisplay();
}

// ========== BATTLE SYSTEM ==========

// Create battle modal structure
function createBattleModal() {
    const modal = document.createElement('div');
    modal.id = 'battle-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="battle-panel">
            <button class="status-close" id="close-battle-panel">×</button>
            
            <!-- Fullscreen 3D battle view -->
            <div class="battle-arena">
                <!-- Enemy center (large) -->
                <div class="enemy-viewport">
                    <div class="enemy-single-info" id="enemy-single-info">
                        <div class="enemy-name-bar" id="enemy-name">Unknown Enemy</div>
                        <div class="enemy-hp-group">
                            <div class="enemy-bar-label">HP</div>
                            <div class="enemy-bar-bg">
                                <div class="enemy-hp-bar" id="enemy-hp-bar"></div>
                            </div>
                            <div class="enemy-bar-text" id="enemy-hp-text">100/100</div>
                        </div>
                        <div class="enemy-info-row">
                            <div class="enemy-info-card" id="enemy-weakness">Weakness: Unknown</div>
                            <div class="enemy-info-card" id="enemy-shield">Shield: None</div>
                            <div class="enemy-info-card" id="enemy-remaining">Enemies Left: 1</div>
                        </div>
                    </div>
                    <div class="enemy-target-list" id="enemy-target-list"></div>
                    <canvas id="enemy-avatar" width="720" height="720" alt="Enemy"></canvas>
                </div>
                
                <!-- Player bottom-left (small) -->
                <div class="player-viewport">
                    <canvas id="player-avatar" width="240" height="240" alt="Player"></canvas>
                    
                    <!-- Player bars overlay -->
                    <div class="player-bars-overlay">
                        <div class="player-name" id="player-name">Sung Jinwoo</div>
                        <div class="player-bar-slot">
                            <span class="bar-label">HP</span>
                            <div class="player-bar-bg">
                                <div class="player-hp-bar" id="player-hp-bar"></div>
                            </div>
                            <span class="bar-value" id="player-hp-text">100/100</span>
                        </div>
                        <div class="player-bar-slot">
                            <span class="bar-label">MP</span>
                            <div class="player-bar-bg mp-bg">
                                <div class="player-mp-bar" id="player-mp-bar"></div>
                            </div>
                            <span class="bar-value" id="player-mp-text">100/100</span>
                        </div>
                    </div>
                </div>
                
                <!-- Top bar: title + speed -->
                <div class="battle-topbar">
                    <div class="battle-title">⚔️ BATTLE</div>
                    <div class="battle-subtitle" id="battle-subtitle">Choose your move</div>
                    <button class="battle-speed-btn" id="battle-speed-btn">x1</button>
                </div>
                
                <!-- Action buttons arranged in triangle -->
                <div class="battle-actions">
                    <button class="action-circle action-skill" id="battle-skills-btn">✨</button>
                    <button class="action-circle action-bag" id="battle-inventory-btn">🎒</button>
                    <button class="action-circle action-attack" id="battle-attack-btn">⚔️</button>
                </div>
            </div>

            <div class="battle-effect-layer" id="battle-effect-layer"></div>
        </div>
    `;
    document.body.appendChild(modal);

    // Event listeners
    document.getElementById('close-battle-panel').addEventListener('click', closeBattleModal);
    document.getElementById('battle-attack-btn').addEventListener('click', () => performAttack());
    document.getElementById('battle-skills-btn').addEventListener('click', openSkillSelection);
    document.getElementById('battle-inventory-btn').addEventListener('click', openBagModal);
    const speedButton = document.getElementById('battle-speed-btn');
    if (speedButton) {
        speedButton.addEventListener('click', toggleBattleSpeed);
    }

    // Prevent overlay closing when clicking inside
    const battlePanel = modal.querySelector('.battle-panel');
    battlePanel.addEventListener('click', e => e.stopPropagation());

    return modal;
}

function selectBattleTarget(index) {
    const enemies = gameState.battle.currentEnemies || [];
    if (!Array.isArray(enemies) || index < 0 || index >= enemies.length) return;

    gameState.battle.currentTargetIndex = index;
    gameState.battle.currentEnemy = enemies[index];
    updateBattleDisplay();
    addBattleLog(`🎯 Chuyển mục tiêu sang ${gameState.battle.currentEnemy.name}`);
}

// Create victory modal (shown immediately after winning)
function createVictoryModal() {
    const modal = document.createElement('div');
    modal.id = 'victory-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="battle-panel victory-panel">
            <button class="status-close" id="close-victory-panel">×</button>
            <div class="victory-hero">
                <div class="victory-icon">🎉</div>
                <div class="victory-title-group">
                    <div class="status-title">Hoàn thành!</div>
                    <div class="victory-subtitle">Bạn đã chiến thắng kẻ địch!</div>
                </div>
            </div>
            <div class="modal-actions victory-actions">
                <button class="battle-btn confirm-btn" id="victory-continue-btn">Tiếp tục</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('close-victory-panel').addEventListener('click', closeVictoryModal);
    document.getElementById('victory-continue-btn').addEventListener('click', () => {
        closeVictoryModal();
        showRewardModal();
    });

    // Prevent closing when clicking inside
    const panel = modal.querySelector('.battle-panel');
    panel.addEventListener('click', e => e.stopPropagation());

    return modal;
}

function showVictoryModal() {
    let modal = document.getElementById('victory-modal');
    if (!modal) modal = createVictoryModal();

    // Ensure victory modal is on top
    document.body.appendChild(modal);

    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeVictoryModal() {
    const modal = document.getElementById('victory-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// Create reward modal (shown after victory confirmation)
function createRewardModal() {
    const modal = document.createElement('div');
    modal.id = 'reward-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="battle-panel reward-panel">
            <button class="status-close" id="close-reward-panel">×</button>
            <div class="reward-hero">
                <div class="reward-icon-large">🏆</div>
                <div class="reward-title-group">
                    <div class="status-title" id="reward-title">REWARD INFO</div>
                    <div class="reward-subtitle" id="reward-subtitle">[Battle rewards received.]</div>
                </div>
            </div>
            <div class="reward-list" id="reward-list"></div>
            <div class="reward-question">Accept these rewards?</div>
            <div class="modal-actions reward-actions">
                <button class="battle-btn confirm-btn" id="reward-accept-btn">Yes</button>
                <button class="battle-btn decline-btn" id="reward-decline-btn">No</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('close-reward-panel').addEventListener('click', () => {
        declineBattleRewards();
    });
    document.getElementById('reward-accept-btn').addEventListener('click', acceptBattleRewards);
    document.getElementById('reward-decline-btn').addEventListener('click', declineBattleRewards);

    const panel = modal.querySelector('.battle-panel');
    panel.addEventListener('click', e => e.stopPropagation());

    return modal;
}

function showRewardModal() {
    let modal = document.getElementById('reward-modal');
    if (!modal) modal = createRewardModal();

    const reward = gameState.battle.pendingReward;
    if (!reward) return;

    // Ensure reward modal is on top
    document.body.appendChild(modal);

    const isQuestReward = reward.isQuest === true;
    const isPromotionReward = reward.type === 'promotion';

    const titleEl = document.getElementById('reward-title');
    const subtitleEl = document.getElementById('reward-subtitle');
    if (titleEl) titleEl.textContent = isPromotionReward ? 'PROMOTION REWARD' : (isQuestReward ? 'QUEST INFO' : 'REWARD INFO');
    if (subtitleEl) subtitleEl.textContent = isPromotionReward ? '[Job Advancement Completed.]' : (isQuestReward ? '[You got rewards.]' : '[Battle rewards received.]');

    const rewardLines = [];
    let lineNumber = 1;

    if (isPromotionReward) {
        rewardLines.push(`${lineNumber}. JOB: ${reward.job}`);
        rewardLines.push(`${lineNumber + 1}. Rune Stone Skill: ${reward.runeStone}`);
        rewardLines.push(`${lineNumber + 2}. Job Skill: ${reward.skills[0]}`);
        rewardLines.push(`${lineNumber + 3}. Job Skill: ${reward.skills[1]}`);
    } else if (isQuestReward) {
        const selectedReward = reward.selectedReward;
        if (selectedReward === 'recovery') {
            rewardLines.push(`${lineNumber}. Full Recovery`);
        } else if (selectedReward === 'ability') {
            rewardLines.push(`${lineNumber}. Ability points +3`);
        } else if (selectedReward === 'lootbox') {
            rewardLines.push(`${lineNumber}. Random Loot Box`);
        }
    } else {
        if (reward.type === 'gold') {
            rewardLines.push(`${lineNumber}. Gold: ${reward.goldReward}`);
        } else if (reward.type === 'shadow') {
            rewardLines.push(`${lineNumber}. Shadow Fragments: ${reward.shadowFragments}`);
        } else if (reward.type === 'exp') {
            rewardLines.push(`${lineNumber}. EXP: ${reward.expReward}`);
        } else if (reward.type === 'chunk') {
            rewardLines.push(`${lineNumber}. Crystal Chunks: ${reward.chunkAmount}`);
        } else {
            rewardLines.push('No reward selected.');
        }
    }

    const listContainer = document.getElementById('reward-list');
    if (listContainer) {
        listContainer.innerHTML = rewardLines.map(line => `<div class="reward-item">${line}</div>`).join('');
    }

    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeRewardModal() {
    const modal = document.getElementById('reward-modal');
    if (modal) modal.classList.add('hidden');
    
    // Only hide overlay if there are no other open modals
    const anyOpen = Array.from(document.querySelectorAll('.modal')).some(m => !m.classList.contains('hidden'));
    if (!anyOpen) {
        document.getElementById('modal-overlay').classList.add('hidden');
    }
}

// Open battle modal and start battle with enemy
function openBattleModal(enemy) {
    let modal = document.getElementById('battle-modal');
    if (!modal) {
        modal = createBattleModal();
    }

    // Initialize battle state
    gameState.battle.isInBattle = true;
    if (Array.isArray(enemy) && enemy.length > 0) {
        gameState.battle.currentEnemies = enemy.map(e => ({
            ...e,
            weakness: e.weakness || 'Physical',
            shield: e.shield || 0,
            avatar: e.avatar || getEnemyAvatarByName(e.name)
        }));
        gameState.battle.currentTargetIndex = 0;
        gameState.battle.currentEnemy = gameState.battle.currentEnemies[0];
    } else if (enemy && typeof enemy === 'object') {
        const singleEnemy = { ...enemy };
        singleEnemy.weakness = singleEnemy.weakness || 'Physical';
        singleEnemy.shield = singleEnemy.shield || 0;
        singleEnemy.avatar = singleEnemy.avatar || getEnemyAvatarByName(singleEnemy.name);
        gameState.battle.currentEnemies = [singleEnemy];
        gameState.battle.currentTargetIndex = 0;
        gameState.battle.currentEnemy = singleEnemy;
    } else {
        gameState.battle.currentEnemy = gameState.battle.currentEnemies[gameState.battle.currentTargetIndex] || gameState.battle.currentEnemies[0] || null;
    }

    gameState.battle.monarchDomainTurns = 0;
    gameState.battle.playerDamageMultiplier = 1;

    // Initialize 2D model animation state
    gameState.battle.model2D = {
        player: { action: 'idle', timer: 0 },
        enemy: { action: 'idle', timer: 0 },
        loopId: null
    };
    startBattleModelLoop();

    // Apply quest, gold, or crystal dungeon background when applicable
    const battlePanel = modal.querySelector('.battle-panel');
    if (battlePanel) {
        battlePanel.classList.toggle('quest-battle', gameState.mainQuests?.inQuestBattle);
        battlePanel.classList.toggle('gold-battle', gameState.battle.currentEnemy?.dungeonType === 'gold');
        battlePanel.classList.toggle('crystal-battle', gameState.battle.currentEnemy?.dungeonType === 'chunk');
    }

    // Reset the log UI and enable action buttons
    const logContainer = document.getElementById('battle-log');
    if (logContainer) {
        logContainer.innerHTML = '<div class="log-entry">Trận chiến bắt đầu...</div>';
    }
    const attackBtn = document.getElementById('battle-attack-btn');
    const skillsBtn = document.getElementById('battle-skills-btn');
    if (attackBtn) attackBtn.disabled = false;
    if (skillsBtn) skillsBtn.disabled = false;

    // Set enemy info
    document.getElementById('enemy-name').textContent = enemy.name;

    // Update displays
    updateBattleDisplay();

    // Build turn queue and set initial turn
    gameState.battle.turnQueue = buildBattleTurnQueue();
    gameState.battle.currentTurnIndex = 0;
    updateTurnOrderUI();

    // Set action buttons state for the first actor
    const currentActor = gameState.battle.turnQueue[gameState.battle.currentTurnIndex];
    const isPlayerTurn = currentActor?.type === 'player';
    const attackBtnInit = document.getElementById('battle-attack-btn');
    const skillsBtnInit = document.getElementById('battle-skills-btn');

    if (attackBtnInit) {
        attackBtnInit.disabled = !(gameState.doubleDungeon && gameState.doubleDungeon.inProgress) && !isPlayerTurn;
    }

    if (skillsBtnInit) {
        skillsBtnInit.disabled = gameState.battle.jobSkillsLocked || !isPlayerTurn;
    }

    if (!isPlayerTurn) {
        const actionDelay = 600 / (gameState.battle.speed || 1);
        if (currentActor?.type === 'enemy') {
            setTimeout(() => enemyAction(currentActor.id), actionDelay);
        } else if (currentActor?.type === 'soldier') {
            setTimeout(() => shadowSoldierAction(currentActor.id), actionDelay);
        }
    }

    // Ensure battle modal is on top (especially when opened from another modal like Dungeon)
    document.body.appendChild(modal);

    // Show modal
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

// Close battle modal
function closeBattleModal() {
    const modal = document.getElementById('battle-modal');
    if (modal) modal.classList.add('hidden');

    // Close any open skill-selection popup
    closeSkillSelection();

    // Only hide overlay if there are no other open modals
    const anyOpen = Array.from(document.querySelectorAll('.modal')).some(m => !m.classList.contains('hidden'));
    if (!anyOpen) {
        document.getElementById('modal-overlay').classList.add('hidden');
    }

    // Reset battle state
    gameState.battle.isInBattle = false;
    gameState.battle.currentEnemy = null;
    gameState.battle.currentEnemies = [];
    gameState.battle.currentTargetIndex = 0;
    gameState.battle.turnQueue = [];
    gameState.battle.currentTurnIndex = 0;
    gameState.battle.pendingReward = null;
    gameState.battle.dungeonReward = null;
    gameState.battle.enemyStatus = [];

    stopBattleModelLoop();
    
    // Clear gradient cache to free memory
    for (const key in canvasGradientCache) {
        delete canvasGradientCache[key];
    }
}

// Toggle battle speed between x1 and x2
function toggleBattleSpeed() {
    gameState.battle.speed = gameState.battle.speed === 1 ? 2 : 1;
    
    const speedBtn = document.getElementById('battle-speed-btn');
    
    if (gameState.battle.speed === 2) {
        speedBtn.classList.add('battle-speed-active');
        speedBtn.textContent = 'x2';
    } else {
        speedBtn.classList.remove('battle-speed-active');
        speedBtn.textContent = 'x1';
    }
}

// Completely remove battle modal from DOM for demon floors
function removeBattleModalCompletely() {
    const modal = document.getElementById('battle-modal');
    if (modal) {
        modal.remove();
    }

    // Close any open skill-selection popup
    closeSkillSelection();

    // Hide overlay
    const overlay = document.getElementById('modal-overlay');
    if (overlay) {
        overlay.classList.add('hidden');
    }

    // Reset battle state
    gameState.battle.isInBattle = false;
    gameState.battle.currentEnemy = null;
    gameState.battle.currentEnemies = [];
    gameState.battle.currentTargetIndex = 0;
    gameState.battle.turnQueue = [];
    gameState.battle.currentTurnIndex = 0;
    gameState.battle.pendingReward = null;
    gameState.battle.dungeonReward = null;
    gameState.battle.enemyStatus = [];

    stopBattleModelLoop();
}

// Update battle display with current HP/MP and color thresholds
function updateBattleDisplay() {
    const player = gameState.player;
    const enemies = gameState.battle.currentEnemies || [];
    let enemy = gameState.battle.currentEnemy;

    if (enemies.length > 0) {
        if (typeof gameState.battle.currentTargetIndex !== 'number' || gameState.battle.currentTargetIndex >= enemies.length) {
            gameState.battle.currentTargetIndex = 0;
        }
        enemy = enemies[gameState.battle.currentTargetIndex] || enemy;
        gameState.battle.currentEnemy = enemy;
    }

    if (!enemy) return;

    // Turn order UI is built from queue and active index
    updateTurnOrderUI();

    const speedEl = document.getElementById('battle-speed');
    if (speedEl) {
        speedEl.textContent = `x${gameState.battle.speed || 1}`;
    }

    const playerAvatar = document.getElementById('player-avatar');
    if (playerAvatar) {
        if (playerAvatar.tagName === 'IMG') {
            playerAvatar.src = player.avatar || 'image/Sun_Jin-Woo_panel.webp';
        }
    }

    const singleInfoEl = document.getElementById('enemy-single-info');
    const targetListEl = document.getElementById('enemy-target-list');
    const hasMultipleEnemies = gameState.battle.inPromotionDungeon && (enemies.length > 1 || (enemies.length === 1 && !enemies[0].isBoss));

    const enemyAvatar = document.getElementById('enemy-avatar');
    if (enemyAvatar) {
        enemyAvatar.style.display = hasMultipleEnemies ? 'none' : 'block';
        if (!hasMultipleEnemies && enemyAvatar.tagName === 'IMG') {
            enemyAvatar.src = enemy.avatar || 'image/voidranger.png';
        }
    }

    // Render 2D model canvas if present
    renderBattleModel('player');
    if (!hasMultipleEnemies) {
        renderBattleModel('enemy');
    }

    const enemyNameEl = document.getElementById('enemy-name');
    if (enemyNameEl) {
        enemyNameEl.textContent = enemy.name;
    }

    if (singleInfoEl) {
        singleInfoEl.style.display = hasMultipleEnemies ? 'none' : 'flex';
    }
    if (targetListEl) {
        targetListEl.style.display = hasMultipleEnemies ? 'block' : 'none';
    }

    if (!hasMultipleEnemies) {
        const weaknessEl = document.getElementById('enemy-weakness');
        if (weaknessEl) {
            weaknessEl.textContent = `Weakness: ${enemy.weakness || 'Unknown'}`;
        }

        const shieldEl = document.getElementById('enemy-shield');
        if (shieldEl) {
            shieldEl.textContent = `Shield: ${enemy.shield || 'None'}`;
        }

        const remainingEn = document.getElementById('enemy-remaining');
        if (remainingEn) {
            const total = enemies.length > 0 ? enemies.length : 1;
            remainingEn.textContent = `Enemies Left: ${total}`;
        }
    }

    if (targetListEl) {
        if (hasMultipleEnemies) {
            targetListEl.style.top = '38%';
            targetListEl.style.transform = 'translateY(-50%)';
            targetListEl.innerHTML = enemies.map((enemyEntry, index) => {
                const hpPercent = enemyEntry.maxHp ? Math.max(0, (enemyEntry.hp / enemyEntry.maxHp) * 100) : 0;
                const selected = index === gameState.battle.currentTargetIndex;
                const leftPercent = ((index + 0.5) / enemies.length) * 100;
                const enemyNumber = enemyEntry.battleIndex || (enemyEntry.name && enemyEntry.name.match(/(\d+)/))?.[1] || index + 1;
                return `
                    <button class="enemy-target-card ${selected ? 'selected' : ''}" style="left: ${leftPercent}%" type="button" onclick="selectBattleTarget(${index})">
                        <div class="enemy-target-info-box">
                            <div class="enemy-target-heading">
                                <span class="enemy-target-name">${enemyEntry.name}</span>
                                <span class="enemy-target-number">#${enemyNumber}</span>
                            </div>
                            <div class="enemy-target-bar">
                                <div class="enemy-target-hp" data-hp="${hpPercent}" style="width: ${hpPercent}%"></div>
                            </div>
                            <div class="enemy-target-hp-text">${Math.max(0, Math.floor(enemyEntry.hp))}/${enemyEntry.maxHp}</div>
                            <div class="enemy-target-meta">
                                <span>Weakness: ${enemyEntry.weakness || 'Unknown'}</span>
                                <span>Shield: ${enemyEntry.shield || 0}</span>
                            </div>
                        </div>
                        <div class="enemy-target-avatar-box">
                            <canvas class="enemy-target-avatar" id="enemy-avatar-${index}" width="140" height="80"></canvas>
                        </div>
                    </button>
                `;
            }).join('');

            targetListEl.querySelectorAll('.enemy-target-hp').forEach(hpBar => {
                const percent = Number(hpBar.dataset.hp || 0);
                updateHpColor(hpBar, percent);
            });

            enemies.forEach((enemyEntry, index) => {
                drawBattleModel('enemy', `enemy-avatar-${index}`, enemyEntry.name);
            });
        } else {
            targetListEl.style.top = '20px';
            targetListEl.style.transform = 'none';
            targetListEl.innerHTML = '';
        }
    }

    // Update player HP
    const playerHpPercent = Math.max(0,(player.hp / player.maxHp) * 100);
    const phBar = document.getElementById('player-hp-bar');
    if (phBar) {
        phBar.style.width = playerHpPercent + '%';
        updateHpColor(phBar, playerHpPercent);
    }
    const playerHpText = document.getElementById('player-hp-text');
    if (playerHpText) {
        playerHpText.textContent = `${Math.max(0, Math.floor(player.hp))}/${player.maxHp}`;
    }
    
    // Update player MP
    const playerMpPercent = (player.mp / player.maxMp) * 100;
    const pmBar = document.getElementById('player-mp-bar');
    if (pmBar) {
        pmBar.style.width = playerMpPercent + '%';
    }
    const playerMpText = document.getElementById('player-mp-text');
    if (playerMpText) {
        playerMpText.textContent = `${Math.max(0, Math.floor(player.mp))}/${player.maxMp}`;
    }

    // Update enemy HP bar / text for the main battle display
    const enemyHpPercent = enemy.maxHp ? Math.max(0, (enemy.hp / enemy.maxHp) * 100) : 0;
    const enemyHpBar = document.getElementById('enemy-hp-bar');
    if (enemyHpBar) {
        enemyHpBar.style.width = enemyHpPercent + '%';
        updateHpColor(enemyHpBar, enemyHpPercent);
    }
    const enemyHpText = document.getElementById('enemy-hp-text');
    if (enemyHpText) {
        enemyHpText.textContent = `${Math.max(0, Math.floor(enemy.hp))}/${enemy.maxHp}`;
    }

    // Enemy HP is also displayed on each enemy card in the enemy target list.

    // Update shadow soldiers display (if summoned)
    const soldiers = gameState.battle.shadowSoldiers;
    const soldiersContainer = document.getElementById('shadow-soldiers-viewport');
    
    if (soldiersContainer) {
        if (soldiers && soldiers.length > 0) {
            soldiersContainer.innerHTML = '';
            
            soldiers.forEach((soldier, idx) => {
                if (soldier.hp > 0 || soldier.resurrectTurns > 0) {
                    const soldierHpPercent = soldier.maxHp ? Math.max(0, (soldier.hp / soldier.maxHp) * 100) : 0;
                    const soldierId = `shadow-soldier-canvas-${idx}`;
                    const soldierDiv = document.createElement('div');
                    soldierDiv.className = `shadow-soldier-card ${soldier.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-_]/g, '')}`;
                    if (soldier.hp <= 0) {
                        soldierDiv.classList.add('defeated');
                    }
                    soldierDiv.setAttribute('title', `${soldier.name} - HP ${Math.max(0, Math.floor(soldier.hp))}/${soldier.maxHp}`);
                    soldierDiv.innerHTML = `
                        <canvas id="${soldierId}" width="88" height="88" class="shadow-soldier-canvas"></canvas>
                        <div class="shadow-soldier-overlay">
                            <span class="shadow-soldier-name">${soldier.name}</span>
                            <span class="shadow-soldier-hp">${Math.max(0, Math.floor(soldier.hp))}/${soldier.maxHp}</span>
                        </div>
                    `;
                    soldiersContainer.appendChild(soldierDiv);
                    drawShadowSoldierAvatar(soldierId, soldier.name);
                }
            });
        } else {
            soldiersContainer.innerHTML = '';
        }
    }
}

function drawShadowSoldierAvatar(canvasId, name) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || !(canvas instanceof HTMLCanvasElement)) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const centerX = w / 2;
    const centerY = h / 2 + 4;

    ctx.clearRect(0, 0, w, h);

    // Soft glow and shadow base
    ctx.fillStyle = 'rgba(8, 10, 16, 0.45)';
    ctx.beginPath();
    ctx.ellipse(centerX, centerY + 22, 36, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(24, 28, 40, 0.88)';
    ctx.fillRect(0, 0, w, h);

    const enemyType = getEnemyType(name);
    drawEnemyByType(ctx, enemyType, centerX, centerY, 0, 0);
}

// Build priority queue for battle turns (player, enemy, shadow soldiers)
function buildBattleTurnQueue() {
    const queue = [];
    const player = gameState.player;
    const enemies = gameState.battle.currentEnemies || [];

    if (player && player.hp > 0) {
        queue.push({
            id: 'player',
            type: 'player',
            name: player.name || 'Player',
            speed: (player.stats.agi || 10) + (player.speed || 0),
            avatar: player.avatar || 'image/Sun_Jin-Woo_panel.webp'
        });
    }

    enemies.forEach((enemy, index) => {
        if (enemy && enemy.hp > 0) {
            queue.push({
                id: `enemy_${index}`,
                type: 'enemy',
                name: enemy.name,
                speed: enemy.speed || enemy.PER || 8,
                avatar: enemy.avatar || getEnemyAvatarByName(enemy.name)
            });
        }
    });

    const soldiers = gameState.battle.shadowSoldiers || [];
    soldiers.forEach((soldier, index) => {
        if (soldier.hp > 0) {
            queue.push({
                id: `soldier_${index}`,
                type: 'soldier',
                name: soldier.name,
                speed: soldier.speed || 8,
                avatar: 'image/shadow-soldier.png'
            });
        }
    });

    queue.sort((a, b) => b.speed - a.speed);

    return queue;
}

function updateTurnOrderUI() {
    const container = document.getElementById('turn-list');
    if (!container) return;

    container.style.overflowX = 'hidden';
    container.style.overflowY = 'hidden';
    container.style.maxHeight = '46px';

    const selectedIndex = gameState.battle.currentTurnIndex || 0;
    container.innerHTML = '';

    (gameState.battle.turnQueue || []).forEach((entry, idx) => {
        const el = document.createElement('div');
        el.className = `turn-item${idx === selectedIndex ? ' active' : ''}`;
        el.title = entry.name;
        el.innerHTML = `<div>${entry.avatar ? `<img src="${entry.avatar}" alt="${entry.name}" style="width:24px;height:24px;border-radius:4px;"/>` : entry.icon || '•'}</div><div>${idx + 1}</div>`;
        container.appendChild(el);
    });
}

function getEnemyAvatarByName(name) {
    const map = {
        Goblin: 'image/goblin.png',
        Orc: 'image/orc.png',
        'Orc Scout': 'image/orc-scout.png',
        'Troll': 'image/troll.png',
        'Dark Elf': 'image/dark-elf.png',
        Demon: 'image/demon.png',
        'Wyvern': 'image/wyvern.png',
        'Dragon Slime': 'image/dragon-slime.png',
        'Shadow Beast': 'image/shadow-beast.png',
        'Chaos Golem': 'image/chaos-golem.png',
        'Ancient Dragon': 'image/ancient-dragon.png',
        'Crystal Beetle': 'image/crystal-beetle.png',
        'Shard Golem': 'image/shard-golem.png',
        'Quartz Wolf': 'image/quartz-wolf.png',
        'Obsidian Serpent': 'image/obsidian-serpent.png',
        'Void Wyvern': 'image/void-wyvern.png',
        'Abyss Dragon': 'image/abyss-dragon.png',
        'Eclipse Deity': 'image/eclipse-deity.png',
        'Void Incarnate': 'image/void-incarnate.png',
        default: 'image/voidranger.png'
    };
    return map[name] || map.default;
}

function endBattleTurn() {
    if (!gameState.battle.isInBattle) return;

    // Refresh queue to remove dead/defeated entities
    gameState.battle.turnQueue = buildBattleTurnQueue();
    const queue = gameState.battle.turnQueue || [];
    if (queue.length === 0) {
        gameState.battle.isInBattle = false;
        closeBattleModal();
        return;
    }

    gameState.battle.currentTurnIndex = (gameState.battle.currentTurnIndex + 1) % queue.length;
    updateTurnOrderUI();

    const nextActor = queue[gameState.battle.currentTurnIndex];

    const attackBtn = document.getElementById('battle-attack-btn');
    const skillsBtn = document.getElementById('battle-skills-btn');

    if (attackBtn) {
        if (gameState.doubleDungeon && gameState.doubleDungeon.inProgress) {
            attackBtn.disabled = false;
        } else {
            attackBtn.disabled = nextActor?.type !== 'player';
        }
    }

    if (skillsBtn) {
        skillsBtn.disabled = gameState.battle.jobSkillsLocked || nextActor?.type !== 'player';
    }

    if (nextActor && nextActor.type === 'enemy') {
        const actionDelay = 600 / (gameState.battle.speed || 1);
        setTimeout(() => enemyAction(nextActor.id), actionDelay);
    } else if (nextActor && nextActor.type === 'soldier') {
        const actionDelay = 600 / (gameState.battle.speed || 1);
        setTimeout(() => shadowSoldierAction(nextActor.id), actionDelay);
    }
}

function enemyAction(enemyId) {
    if (!gameState.battle.isInBattle) return;

    let enemyIndex = -1;
    try {
        if (enemyId && typeof enemyId.split === 'function' && enemyId.includes('_')) {
            const parts = enemyId.split('_');
            enemyIndex = parseInt(parts[1], 10);
        }

        if (isNaN(enemyIndex) || enemyIndex < 0) {
            const currentActor = (gameState.battle.turnQueue || [])[gameState.battle.currentTurnIndex];
            if (currentActor && currentActor.type === 'enemy' && currentActor.id && typeof currentActor.id.split === 'function') {
                const parts = currentActor.id.split('_');
                enemyIndex = parseInt(parts[1], 10);
            }
        }
    } catch (parseError) {
        enemyIndex = -1;
    }

    if ((isNaN(enemyIndex) || enemyIndex < 0) && gameState.battle.currentEnemy) {
        enemyIndex = gameState.battle.currentEnemies ? gameState.battle.currentEnemies.indexOf(gameState.battle.currentEnemy) : -1;
    }

    if ((isNaN(enemyIndex) || enemyIndex < 0) && Array.isArray(gameState.battle.currentEnemies)) {
        enemyIndex = gameState.battle.currentEnemies.findIndex(e => e && e.hp > 0);
    }

    const enemy = Array.isArray(gameState.battle.currentEnemies)
        ? gameState.battle.currentEnemies[enemyIndex]
        : gameState.battle.currentEnemy;

    if (!enemy || enemy.hp <= 0) return;

    if (gameState.battle.enemyStunned) {
        addBattleLog('Địch bị choáng.');
        gameState.battle.enemyStunned = false;
        setBattleButtonsEnabled(false);
        setTimeout(() => {
            endBattleTurn();
            setBattleButtonsEnabled(true);
        }, 260);
        return;
    }

    setBattleButtonsEnabled(false);
    triggerEntityEffect('enemy', 'anim-attack');

    const player = gameState.player;
    if (!player) return;
    const playerCenter = getEntityCenter('player');

    setTimeout(() => {
        const playerStats = getPlayerCombatStats();
        const enemyDamageResult = calculateDamage(
            { STR: Math.floor(enemy.STR * 0.8), PER: Math.floor(enemy.PER * 0.8), ATK: Math.floor(enemy.ATK * 0.8) },
            { EnemyDefense: playerStats.Defense }
        );

        let enemyDamage = enemyDamageResult.damage;
        enemyDamage = Math.ceil(enemyDamage * (gameState.battle.enemyDamageMultiplier || 1));

        const equipBonus = getEquipmentBonuses();
        const totalReduction = (equipBonus.damageReduction || 0);
        const reducedDamage = Math.ceil(enemyDamage * (1 - totalReduction));

        if (totalReduction > 0) {
            addBattleLog(`🛡️ Giáp giảm ${Math.round(totalReduction * 100)}% sát thương.`);
        }

        player.hp -= reducedDamage;
        addBattleLog(`💢 ${enemy.name} tấn công: ${reducedDamage} sát thương`);

        triggerEntityEffect('player', 'anim-hit');
        showHitFlash(playerCenter.x, playerCenter.y);
        showFloatingDamage(playerCenter.x, playerCenter.y, `-${reducedDamage}`, '#ff8080');

        if (!checkPlayerDeath()) {
            updateBattleDisplay();
            setTimeout(() => {
                endBattleTurn();
                setBattleButtonsEnabled(true);
            }, 430);
        } else {
            setBattleButtonsEnabled(true);
        }
    }, 260);
}

function shadowSoldierAction(soldierId) {
    if (!gameState.battle.isInBattle || !gameState.battle.currentEnemy) return;

    const enemy = gameState.battle.currentEnemy;
    
    // Extract soldier index from id like "soldier_0", but verify by finding alive soldier in list
    const soldiers = gameState.battle.shadowSoldiers || [];
    let soldierIndex = -1;
    if (soldierId && typeof soldierId.split === 'function' && soldierId.includes('_')) {
        soldierIndex = parseInt(soldierId.split('_')[1], 10);
    }
    if (isNaN(soldierIndex) || soldierIndex < 0) {
        const currentActor = (gameState.battle.turnQueue || [])[gameState.battle.currentTurnIndex];
        if (currentActor && currentActor.type === 'soldier' && currentActor.id && typeof currentActor.id.split === 'function') {
            soldierIndex = parseInt(currentActor.id.split('_')[1], 10);
        }
    }
    if (isNaN(soldierIndex) || soldierIndex < 0) {
        endBattleTurn();
        return;
    }

    // Find the soldier by index, accounting for dead soldiers filtered from queue
    let livingIndex = 0;
    let targetSoldier = null;
    for (let i = 0; i < soldiers.length; i++) {
        if (soldiers[i].hp > 0) {
            if (livingIndex === soldierIndex) {
                targetSoldier = soldiers[i];
                break;
            }
            livingIndex++;
        }
    }
    
    if (!targetSoldier || targetSoldier.hp <= 0) {
        // Soldier not found or dead, skip turn
        endBattleTurn();
        return;
    }

    // Recalculate damage using player-like formula each turn
    const damageResult = calculateDamage(targetSoldier.stats, { EnemyDefense: enemy.EnemyDefense || 0 });
    const soldierDamage = damageResult.damage;
    
    // Apply damage to enemy
    enemy.hp -= soldierDamage;
    
    // Log with crit information if applicable
    const critText = damageResult.isCrit ? ' (CRIT!)' : '';
    addBattleLog(`⚔️ ${targetSoldier.name} tấn công ${enemy.name}: ${soldierDamage} sát thương${critText}`);

    // Check if enemy defeated
    if (enemy.hp <= 0) {
        addBattleLog(`☠️ ${targetSoldier.name} đã đánh bại ${enemy.name}!`);
        updateBattleDisplay();
        endBattleTurn();
    } else {
        updateBattleDisplay();
        endBattleTurn();
    }
}

// Add battle log entry
function addBattleLog(message) {
    const logContainer = document.getElementById('battle-log');
    if (!logContainer) return;
    
    const entry = document.createElement('div');
    entry.className = 'log-entry';
    entry.textContent = message;
    logContainer.appendChild(entry);
    
    // Auto scroll to latest
    logContainer.scrollTop = logContainer.scrollHeight;
}

// helper to update hp bar color/animation
function updateHpColor(barElement, percent) {
    barElement.classList.remove('hp-green','hp-yellow','hp-red','hp-blink');
    if (percent >= 70) {
        barElement.classList.add('hp-green');
    } else if (percent >= 30) {
        barElement.classList.add('hp-yellow');
    } else {
        barElement.classList.add('hp-red','hp-blink');
    }
}

// Handle battle victory - show victory modal then reward modal
function handleBattleVictory() {
    // ensure bar shows zero properly
    updateBattleDisplay();

    // If this battle came from Crystal Chunk dungeon, skip Demon Castle handling.
    if (gameState.battle.dungeonReward && gameState.battle.dungeonReward.type === 'chunk') {
        // fall through to normal dungeon reward processing
    } else {
        // Check for Cerberus battle
        if (gameState.demonCastle && gameState.demonCastle.inCerberusBattle) {
            gameState.demonCastle.inCerberusBattle = false;
            handleDemonFloorVictory();
            return;
        }

        // Check for Demon Castle floor battles
        if (gameState.demonCastle && gameState.demonCastle.inFloorBattle) {
            handleDemonFloorVictory();
            return;
        }
    }

    // Check for Double Dungeon battles
    if (gameState.doubleDungeon && gameState.doubleDungeon.inProgress) {
        handleDoubleDungeonVictory();
        return;
    }

    if (gameState.battle.inPromotionDungeon) {
        // Check if we defeated the boss in promotion dungeon
        if (gameState.battle.promotionBoss && gameState.battle.currentEnemy === gameState.battle.promotionBoss) {
            handlePromotionBossVictory();
        } else {
            handlePromotionVictory();
        }
        return;
    }

    // Check if this is a main quest battle
    if (gameState.mainQuests.inQuestBattle && gameState.mainQuests.currentBattleQuestId) {
        // If there are multiple enemies, remove the defeated target and continue with the next available enemy
        const enemies = gameState.battle.currentEnemies || [];
        if (enemies.length > 1) {
            const targetIndex = typeof gameState.battle.currentTargetIndex === 'number' ? gameState.battle.currentTargetIndex : 0;
            enemies.splice(targetIndex, 1);
            gameState.battle.currentEnemies = enemies;
            const nextIndex = Math.min(targetIndex, enemies.length - 1);
            gameState.battle.currentTargetIndex = nextIndex;
            gameState.battle.currentEnemy = enemies[nextIndex] || null;
            if (gameState.battle.currentEnemy) {
                addBattleLog(`👾 Kẻ địch tiếp theo xuất hiện: ${gameState.battle.currentEnemy.name}`);
                gameState.battle.turnQueue = buildBattleTurnQueue();
                gameState.battle.currentTurnIndex = 0;
                updateBattleDisplay();
                updateTurnOrderUI();
                return;
            }
        }

        const questId = gameState.mainQuests.currentBattleQuestId;
        addBattleLog(`✅ Chiến đấu quest hoàn thành!`);

        setTimeout(() => {
            completeMainQuestAfterBattle(questId);
        }, 500);
        return;
    }

    const reward = gameState.battle.dungeonReward;
    if (!reward) return;

    // Store reward temporarily until player accepts
    gameState.battle.pendingReward = reward;

    addBattleLog(`✅ ${gameState.battle.currentEnemy.name} bị tiêu diệt!`);
    addBattleLog(`🎉 Bạn chiến thắng!`);

    // Disable action buttons
    document.getElementById('battle-attack-btn').disabled = true;
    document.getElementById('battle-skills-btn').disabled = true;

    // Close any skill selection panel that might be open
    closeSkillSelection();

    // Show victory dialog first, then reward dialog
    showVictoryModal();
}

function handleDemonFloorVictory() {
    const enemyName = gameState.battle.currentEnemy.name;
    addBattleLog(`✅ ${enemyName} bị tiêu diệt!`);

    // Check if this was Cerberus
    if (enemyName === 'Cerberus') {
        gameState.demonCastle.cerberusDefeated = true;
        addBattleLog(`🏰 Cửa vào Lâu đài quỷ đã mở!`);

        // Award rewards
        addExp(5000);
        addGold(10000);

        // Close battle modal completely, then show Demon Castle modal
        removeBattleModalCompletely();
        setTimeout(() => {
            openDemonCastleModal();
        }, 800);
        return;
    }

    // Check if this was a boss
    const floor = gameState.demonCastle.currentFloor;
    if (demonCastleConfig.bosses[floor]) {
        const boss = demonCastleConfig.bosses[floor];
        if (enemyName === boss.name) {
            // Boss defeated - award special rewards
            gameState.demonCastle.defeatedFloors.push(floor);
            gameState.demonCastle.inFloorBattle = false;

            // Set boss defeat flags for quest unlocks
            if (floor === 50) {
                // Floor 50 - Vulcan (no special flag needed)
                gameState.demonCastle.vulcanBossDefeated = true;
                addBattleLog(`🔓 Boss Vulcan đã bị đánh bại!`);
            } else if (floor === 75) {
                gameState.demonCastle.metusBossDefeated = true;
                addBattleLog(`🔓 MQ107 đã mở khóa!`);
                tryAdvanceMainQuest();
            } else if (floor === 100) {
                gameState.demonCastle.baranBossDefeated = true;
                addBattleLog(`🔓 MQ139 đã mở khóa!`);

                // Reward: Unlock Kaisel (Knight-rank Shadow Soldier)
                addBattleLog(`🎁 Bạn nhận được Shadow Soldier mới: Kaisel!`);
                addShadowCommander({
                    name: 'Kaisel',
                    shadowRank: 'Knight',
                    baseLevel: 55,
                    stats: { str: 115, atk: 50, agi: 65, per: 65, vit: 65, int: 60 },
                    icon: 'image/Kaisel icon.png'
                });

                // Remove Demon Castle key after defeating Baran
                const keyIndex = gameState.keystones.available.indexOf('demonCastle');
                if (keyIndex !== -1) {
                    gameState.keystones.available.splice(keyIndex, 1);
                    updateKeystoneStatus();
                }

                tryAdvanceMainQuest();
            }

            addBattleLog(`👹 Boss ${boss.name} đã bị đánh bại!`);
            addBattleLog(`🎁 Nhận được phần thưởng đặc biệt!`);

            // Award boss experience/gold rewards from dungeonReward
            addExp(10000);
            addGold(20000);
            addBattleLog(`⭐ Nhận được 10000 EXP và 20000 Gold!`);

            // Award boss item rewards
            const bossRewardItems = Array.isArray(boss.rewards) ? boss.rewards : [];

            bossRewardItems.forEach(itemName => {
                if (specialQuestItems[itemName]) {
                    addItem({ ...specialQuestItems[itemName] });
                    addBattleLog(`🎁 Nhận được ${itemName}!`);
                } else {
                    addItem({ name: itemName, type: 'other', description: itemName, icon: '🎁' });
                    addBattleLog(`🎁 Nhận được ${itemName}!`);
                }
            });

            // Set pending reward for display
            gameState.battle.pendingReward = {
                type: 'demon',
                goldReward: 20000,
                expReward: 10000,
                isQuest: false
            };

            // Close battle modal completely, then show reward modal
            removeBattleModalCompletely();
            setTimeout(() => {
                showRewardModal();
                // After player accepts/declines rewards, show continue modal
                const acceptBtn = document.getElementById('reward-accept-btn');
                const declineBtn = document.getElementById('reward-decline-btn');
                
                // Remove old event listeners before setting new onclick
                if (acceptBtn) {
                    const newAcceptBtn = acceptBtn.cloneNode(true);
                    acceptBtn.parentNode.replaceChild(newAcceptBtn, acceptBtn);
                    newAcceptBtn.onclick = () => {
                        acceptBattleRewards();
                        setTimeout(() => showDemonFloorContinueModal(), 500);
                    };
                }
                if (declineBtn) {
                    const newDeclineBtn = declineBtn.cloneNode(true);
                    declineBtn.parentNode.replaceChild(newDeclineBtn, declineBtn);
                    newDeclineBtn.onclick = () => {
                        declineBattleRewards();
                        setTimeout(() => showDemonFloorContinueModal(), 500);
                    };
                }
            }, 800);
            return;
        }
    }

    // Normal demon defeated - handle wave system
    gameState.demonCastle.floorEnemiesDefeated++;

    // Remove defeated enemy from active enemies
    const targetIndex = gameState.battle.currentTargetIndex || 0;
    gameState.battle.currentEnemies.splice(targetIndex, 1);

    // Spawn replacement from remaining pool if available
    const remainingDemons = gameState.demonCastle.currentFloorDemons;
    if (remainingDemons.length > 0) {
        const newEnemy = remainingDemons.shift();
        gameState.battle.currentEnemies.push(newEnemy);
        addBattleLog(`⚔️ ${newEnemy.name} xuất hiện để thay thế!`);
    }

    // Check if floor is complete (all 5 demons defeated)
    if (gameState.demonCastle.floorEnemiesDefeated >= 5) {
        completeDemonFloor();
    } else if (gameState.battle.currentEnemies.length > 0) {
        // Continue with remaining active enemies
        gameState.battle.currentTargetIndex = 0;
        gameState.battle.currentEnemy = gameState.battle.currentEnemies[0];

        // Rebuild turn queue with remaining enemies
        gameState.battle.turnQueue = buildBattleTurnQueue();
        gameState.battle.currentTurnIndex = 0;

        updateBattleDisplay();
        updateTurnOrderUI();
        addBattleLog(`🎯 Tiếp tục chiến đấu với kẻ địch còn lại!`);
    }
}

// Apply rewards stored in gameState.battle.pendingReward
function acceptBattleRewards() {
    const reward = gameState.battle.pendingReward;
    if (!reward) return;

    const isQuestReward = reward.isQuest === true;

    // If this is a daily quest reward, apply only the chosen reward
    if (isQuestReward) {
        const selectedReward = reward.selectedReward;

        if (selectedReward === 'recovery') {
            gameState.player.hp = gameState.player.maxHp;
            gameState.player.mp = gameState.player.maxMp;
            addBattleLog(`💡 Full Recovery: HP/MP đầy`);
        } else if (selectedReward === 'ability') {
            gameState.player.stats.skillPoints = (gameState.player.stats.skillPoints || 0) + 3;
            addBattleLog(`💡 +3 Ability Points`);
        } else if (selectedReward === 'lootbox') {
            addItem({
                name: 'Random Loot Box',
                type: 'other',
                icon: '🎁'
            });
            addBattleLog(`💡 Random Loot Box đã thêm vào inventory`);
        }
    } else if (reward.type === 'promotion') {
        acceptPromotionRewards();
        return;
    } else if (reward.type === 'demon') {
        // Demon Castle rewards (already added via handleDemonFloorVictory, just show log)
        addBattleLog(`⭐ ${reward.expReward} EXP và 💰 ${reward.goldReward} Gold nhận được!`);
    } else {
        // Normal dungeon rewards
        let rewardMsg = '';
        if (reward.type === 'gold') {
            addGold(reward.goldReward);
            rewardMsg = `💰 ${reward.goldReward} Gold`;
        } else if (reward.type === 'shadow') {
            addShadowFragments(reward.shadowFragments);
            addRuneStones(1);
            rewardMsg = `🌑 ${reward.shadowFragments} Mảnh Bóng Tối + 1 Rune`;
        } else if (reward.type === 'exp') {
            addExp(reward.expReward);
            rewardMsg = `⭐ ${reward.expReward} EXP`;
        } else if (reward.type === 'chunk') {
            addCrystalChunks(reward.chunkAmount);
            rewardMsg = `💎 ${reward.chunkAmount} Crystal Chunk`;
        }

        addBattleLog(`🎁 Nhận được ${rewardMsg}`);

        // Refresh dungeon display if needed
        setTimeout(() => {
            if (document.getElementById('dungeon-modal') && !document.getElementById('dungeon-modal').classList.contains('hidden')) {
                updateDungeonDifficultiesList(reward.type);
            }
        }, 100);
    }

    // Clear pending reward
    gameState.battle.pendingReward = null;

    // For quest rewards, close all modals and return to main screen
    if (isQuestReward) {
        // Mark reward as claimed only when accepting rewards
        gameState.dailyQuests.rewardClaimed = true;
        closeRewardModal();
        closeDailyQuestModal();
        // Disable the daily quest button
        disableDailyQuestButton();
        // Start countdown timer
        startDailyQuestCountdown();
    } else {
        // Close everything and return to main screen
        closeRewardModal();
        closeBattleModal();
    }
}

function declineBattleRewards() {
    // Player declined rewards; just close dialogs and battle window
    gameState.battle.pendingReward = null;
    closeRewardModal();
    closeBattleModal();
}

function setBattleButtonsEnabled(enabled) {
    const attackBtn = document.getElementById('battle-attack-btn');
    const skillsBtn = document.getElementById('battle-skills-btn');
    const inventoryBtn = document.getElementById('battle-inventory-btn');
    if (attackBtn) attackBtn.disabled = !enabled;
    if (skillsBtn) skillsBtn.disabled = !enabled;
    if (inventoryBtn) inventoryBtn.disabled = !enabled;
}

function clearBattleEffects() {
    const layer = document.getElementById('battle-effect-layer');
    if (!layer) return;
    layer.innerHTML = '';
}

// Object pool for floating damage elements to reduce DOM creation
const floatingDamagePool = {
    available: [],
    inUse: [],
    maxSize: 20,
    
    get() {
        let el = this.available.pop();
        if (!el) {
            el = document.createElement('div');
            el.className = 'floating-damage';
        }
        this.inUse.push(el);
        return el;
    },
    
    release(el) {
        this.inUse = this.inUse.filter(e => e !== el);
        if (this.available.length < this.maxSize) {
            el.style.display = 'none';
            this.available.push(el);
        } else {
            el.remove();
        }
    }
};

function showFloatingDamage(x, y, text, damageType = 'physical', isCrit = false) {
    const layer = document.getElementById('battle-effect-layer');
    if (!layer) return;

    const dmgEl = floatingDamagePool.get();
    dmgEl.textContent = text;
    dmgEl.style.left = `${x}px`;
    dmgEl.style.top = `${y - 44}px`;
    dmgEl.style.display = 'block';

    // Color based on damage type
    let color = '#ffdcba'; // default
    if (damageType === 'physical') color = '#ff4444'; // red
    else if (damageType === 'magic') color = '#aa44ff'; // purple
    else if (damageType === 'standard') color = '#ffffff'; // white

    dmgEl.style.color = color;
    dmgEl.style.fontSize = isCrit ? '38px' : '30px';
    dmgEl.style.fontWeight = '900';
    dmgEl.style.textShadow = '-1px -1px 0 rgba(0,0,0,0.75), 1px -1px 0 rgba(0,0,0,0.75), -1px 1px 0 rgba(0,0,0,0.75), 1px 1px 0 rgba(0,0,0,0.75), 0 0 28px rgba(255, 40, 40, 0.95), 0 0 6px rgba(255,255,255,0.45)';

    if (!dmgEl.parentNode) {
        layer.appendChild(dmgEl);
    }
    
    const dmgDelay = 1600 / (gameState.battle.speed || 1);
    setTimeout(() => floatingDamagePool.release(dmgEl), dmgDelay);
}

function showHitFlash(x, y) {
    const layer = document.getElementById('battle-effect-layer');
    if (!layer) return;

    const hitEl = document.createElement('div');
    hitEl.className = 'hit-flash';
    hitEl.style.left = `${x}px`;
    hitEl.style.top = `${y}px`;
    hitEl.style.width = '100px';
    hitEl.style.height = '100px';
    hitEl.style.marginLeft = '-50px';
    hitEl.style.marginTop = '-50px';

    layer.appendChild(hitEl);
    const hitDelay = 400 / (gameState.battle.speed || 1);
    setTimeout(() => hitEl.remove(), hitDelay);
}

function triggerEntityEffect(type, klass) {
    const el = document.getElementById(type === 'player' ? 'player-avatar' : 'enemy-avatar');
    if (!el) return;

    el.classList.remove('anim-attack', 'anim-hit');
    void el.offsetWidth;
    el.classList.add(klass);
    const effectDelay = 400 / (gameState.battle.speed || 1);
    setTimeout(() => el.classList.remove(klass), effectDelay);

    if (klass === 'anim-attack') {
        setModelState(type, 'attack', 300);
    } else if (klass === 'anim-hit') {
        setModelState(type, 'hit', 220);
    }
}

function animateEnemyTargetHit(index) {
    if (typeof index !== 'number' || index < 0) return;

    const avatar = document.getElementById(`enemy-avatar-${index}`);
    const hpBar = avatar?.closest('.enemy-target-card')?.querySelector('.enemy-target-hp');
    const effectDelay = 400 / (gameState.battle.speed || 1);

    if (avatar) {
        avatar.classList.remove('anim-hit');
        void avatar.offsetWidth;
        avatar.classList.add('anim-hit');
        setTimeout(() => avatar.classList.remove('anim-hit'), effectDelay);
    }

    if (hpBar) {
        hpBar.classList.remove('anim-hit');
        void hpBar.offsetWidth;
        hpBar.classList.add('anim-hit');
        setTimeout(() => hpBar.classList.remove('anim-hit'), effectDelay);
    }
}

function getEntityCenter(type) {
    let el = document.getElementById(type === 'player' ? 'player-avatar' : 'enemy-avatar');

    // In promotion dungeon with multi-enemy, use the current target avatar card
    if (type === 'enemy' && gameState.battle?.inPromotionDungeon) {
        const targetIndex = Number.isInteger(gameState.battle.currentTargetIndex) ? gameState.battle.currentTargetIndex : 0;
        const targetEl = document.getElementById(`enemy-avatar-${targetIndex}`);
        if (targetEl) el = targetEl;
    }

    if (!el) return { x: 0, y: 0 };

    const rect = el.getBoundingClientRect();
    const rootRect = document.getElementById('battle-modal')?.getBoundingClientRect();
    if (!rootRect) return { x: 0, y: 0 };

    return {
        x: rect.left - rootRect.left + rect.width / 2,
        y: rect.top - rootRect.top + rect.height / 2
    };
}

function playSkillAnimation(skillId, targetType = 'player') {
    const el = document.getElementById(targetType === 'player' ? 'player-avatar' : 'enemy-avatar');
    if (!el) return;

    // Remove any existing animation classes
    el.classList.remove(
        'skill-effect-stealth', 'skill-effect-bloodlust', 'skill-effect-quicksilver',
        'skill-effect-mutilation', 'skill-effect-dagger_rush', 'skill-effect-rulers_authority',
        'skill-effect-dragons_fear', 'skill-effect-shadow_extraction', 'skill-effect-shadow_preservation',
        'skill-effect-shadow_exchange', 'skill-effect-monarchs_domain',
        'skill-effect-igris_sword_fury', 'skill-effect-ant_king_barrage', 'skill-effect-kalgargan_arcane',
        'skill-effect-metus_soul_nova', 'skill-effect-vulcan_magma_burst', 'skill-effect-baran_demon_rush',
        'skill-effect-boss_frenzy', 'skill-effect-boss_arcane_wave'
    );
    
    // Force reflow to restart animation
    void el.offsetWidth;
    
    // Add animation class based on skill
    el.classList.add(`skill-effect-${skillId}`);
    
    // Remove animation class after it completes
    const animationDuration = {
        'stealth': 400,
        'bloodlust': 600,
        'quicksilver': 250,
        'mutilation': 500,
        'dagger_rush': 450,
        'rulers_authority': 800,
        'dragons_fear': 700,
        'shadow_extraction': 900,
        'shadow_preservation': 700,
        'shadow_exchange': 600,
        'monarchs_domain': 1000,
        'igris_sword_fury': 600,
        'ant_king_barrage': 650,
        'kalgargan_arcane': 700,
        'metus_soul_nova': 650,
        'vulcan_magma_burst': 700,
        'baran_demon_rush': 650,
        'boss_frenzy': 600,
        'boss_arcane_wave': 700
    };
    
    const duration = animationDuration[skillId] || 500;
    setTimeout(() => {
        el.classList.remove(`skill-effect-${skillId}`);
    }, duration);
}

function setModelState(type, action, duration = 300) {
    if (!gameState.battle || !gameState.battle.model2D) return;
    const model = gameState.battle.model2D[type];
    if (!model) return;
    model.action = action;
    model.timer = duration;
}

// Cache for canvas gradients to avoid recreating every frame
const canvasGradientCache = {};

// Helper function to determine enemy type from name
function getEnemyType(name) {
    if (!name) return 'generic';
    const nameLower = name.toLowerCase();
    
    // Boss enemies first (specific priority)
    // Demon Castle & Special Dungeon Bosses
    if (nameLower.includes('blood red commander') || nameLower.includes('igris')) return 'igris';
    if (nameLower.includes('vulcan')) return 'vulcan';
    if (nameLower.includes('metus')) return 'metus';
    if (nameLower.includes('baran') || nameLower.includes('demon monarch')) return 'baran';
    
    // Shadow soldiers
    if (nameLower.includes('beru')) return 'ant_king';
    if (nameLower.includes('tank')) return 'bear';
    if (nameLower.includes('iron')) return 'knight';
    if (nameLower.includes('tusk')) return 'tusk';
    if (nameLower.includes('kaisel')) return 'wyvern';
    if (nameLower.includes('groctar')) return 'orc';
    if (nameLower.includes('kamish')) return 'kamish';
    if (nameLower.includes('greed')) return 'knight';
    if (nameLower.includes('bellion')) return 'knight';
    if (nameLower.includes('balragos')) return 'balragos';
    if (nameLower.includes('glacior')) return 'glacior';
    if (nameLower.includes('voidrend')) return 'voidrend';

    // Main Story Bosses
    if (nameLower.includes('blue venom') || nameLower.includes('kasaka')) return 'kasaka';
    if (nameLower.includes('giant spider') || (nameLower.includes('spider') && nameLower.length < 20)) return 'spider';
    if (nameLower.includes('hwang dong') || nameLower.includes('hwang dongsoo')) return 'hwang';
    if (nameLower.includes('kang tae') || nameLower.includes('tae-shik')) return 'tae_shik';
    if (nameLower.includes('ice bear alpha') || (nameLower.includes('ice bear') && nameLower.includes('alpha'))) return 'bear';
    if (nameLower.includes('baruka')) return 'baruka';
    if (nameLower.includes('ant king')) return 'ant_king';
    if (nameLower.includes('warrior ant') || (nameLower.includes('ant') && nameLower.includes('warrior'))) return 'ant';
    if (nameLower.includes('soldier ant') || (nameLower.includes('ant') && nameLower.includes('soldier'))) return 'ant';
    if (nameLower.includes('groctar')) return 'groctar';
    if (nameLower.includes('giants leader')) return 'giant';
    if (nameLower.includes('legia')) return 'legia';
    if (nameLower.includes('thomas andre')) return 'thomas';
    if (nameLower.includes('rakan')) return 'rakan';
    if (nameLower.includes('sillad')) return 'sillad';
    if (nameLower.includes('kargalgan')) return 'kargalgan';
    
    // Regular enemy types
    if (nameLower.includes('goblin')) return 'goblin';
    if (nameLower.includes('orc')) return 'orc';
    if (nameLower.includes('dragon') || nameLower.includes('ancient dragon')) return 'dragon';
    if (nameLower.includes('wyvern') || nameLower.includes('void wyvern')) return 'wyvern';
    if (nameLower.includes('golem')) return 'golem';
    if (nameLower.includes('beetle') || nameLower.includes('insect')) return 'beetle';
    if (nameLower.includes('slime') || nameLower.includes('ooze')) return 'slime';
    if (nameLower.includes('serpent') || nameLower.includes('snake') || nameLower.includes('obsidian')) return 'serpent';
    if (nameLower.includes('wolf') || nameLower.includes('quartz') || nameLower.includes('silver fang')) return 'wolf';
    if (nameLower.includes('demon')) return 'demon';
    if (nameLower.includes('deity') || nameLower.includes('eclipse')) return 'deity';
    if (nameLower.includes('beast') || nameLower.includes('shadow beast')) return 'beast';
    if (nameLower.includes('troll')) return 'troll';
    if (nameLower.includes('elf') || nameLower.includes('dark elf') || nameLower.includes('ice elf')) return 'elf';
    if (nameLower.includes('statue')) return 'statue';
    if (nameLower.includes('knight')) return 'knight';
    if (nameLower.includes('kandiaru')) return 'deity';
    if (nameLower.includes('cerberus')) return 'demon';
    if (nameLower.includes('void incarnate')) return 'deity';
    
    return 'generic';
}

// Boss drawing functions
function drawIgris(ctx, centerX, centerY, shift, jitter) {
    // Blood Red Commander - armored knight with red theme
    ctx.fillStyle = '#cc0000';
    
    // Helmet - blood red
    ctx.fillRect(centerX - 14 + shift, centerY - 26 + jitter, 28, 16);
    
    // Crown/crest on helmet
    ctx.fillStyle = '#ff3333';
    ctx.beginPath();
    ctx.moveTo(centerX - 8 + shift, centerY - 26 + jitter);
    ctx.lineTo(centerX - 12 + shift, centerY - 35 + jitter);
    ctx.lineTo(centerX + 12 + shift, centerY - 35 + jitter);
    ctx.lineTo(centerX + 8 + shift, centerY - 26 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Face guard
    ctx.fillStyle = '#990000';
    ctx.fillRect(centerX - 10 + shift, centerY - 20 + jitter, 20, 8);
    
    // Eyes - glowing red
    ctx.fillStyle = '#ff6600';
    ctx.fillRect(centerX - 6 + shift, centerY - 18 + jitter, 4, 4);
    ctx.fillRect(centerX + 2 + shift, centerY - 18 + jitter, 4, 4);
    
    // Armor breastplate - blood red
    ctx.fillStyle = '#cc0000';
    ctx.beginPath();
    ctx.moveTo(centerX - 20 + shift, centerY - 8 + jitter);
    ctx.lineTo(centerX - 22 + shift, centerY + 24 + jitter);
    ctx.lineTo(centerX + 22 + shift, centerY + 24 + jitter);
    ctx.lineTo(centerX + 20 + shift, centerY - 8 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Breastplate details - crimson cross
    ctx.strokeStyle = '#ff3333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX + shift, centerY - 2 + jitter);
    ctx.lineTo(centerX + shift, centerY + 15 + jitter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX - 10 + shift, centerY + 6 + jitter);
    ctx.lineTo(centerX + 10 + shift, centerY + 6 + jitter);
    ctx.stroke();
    
    // Arms - armored red
    ctx.fillStyle = '#cc0000';
    ctx.fillRect(centerX - 26 + shift, centerY - 2 + jitter, 6, 28);
    ctx.fillRect(centerX + 20 + shift, centerY - 2 + jitter, 6, 28);
    
    // Sword in hand
    ctx.strokeStyle = '#cccccc';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(centerX + 26 + shift, centerY + 26 + jitter);
    ctx.lineTo(centerX + 32 + shift, centerY - 16 + jitter);
    ctx.stroke();
    
    // Legs - armored
    ctx.fillStyle = '#cc0000';
    ctx.fillRect(centerX - 14 + shift, centerY + 24 + jitter, 10, 22);
    ctx.fillRect(centerX + 4 + shift, centerY + 24 + jitter, 10, 22);
    
    // Boots
    ctx.fillStyle = '#330000';
    ctx.fillRect(centerX - 16 + shift, centerY + 44 + jitter, 14, 6);
    ctx.fillRect(centerX + 2 + shift, centerY + 44 + jitter, 14, 6);
    
    // Blood aura
    ctx.strokeStyle = 'rgba(204, 0, 0, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 26, 34, 0, 0, Math.PI * 2);
    ctx.stroke();
}

function drawVulcan(ctx, centerX, centerY, shift, jitter) {
    // Vulcan - Fire Demon (Low S-Rank)
    ctx.fillStyle = '#ff4400';
    
    // Head - flame-like
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 18 + jitter, 13, 0, Math.PI * 2);
    ctx.fill();
    
    // Flame crown (top of head)
    ctx.fillStyle = '#ffaa00';
    for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(centerX + Math.cos(angle) * 14 + shift, centerY - 15 + jitter);
        ctx.lineTo(centerX + Math.cos(angle) * 20 + shift, centerY - 28 + jitter);
        ctx.lineTo(centerX + Math.cos(angle + 0.4) * 14 + shift, centerY - 15 + jitter);
        ctx.fill();
    }
    
    // Body - muscular fire demon
    ctx.fillStyle = '#ff3300';
    ctx.beginPath();
    ctx.moveTo(centerX - 18 + shift, centerY - 4 + jitter);
    ctx.lineTo(centerX - 20 + shift, centerY + 26 + jitter);
    ctx.lineTo(centerX + 20 + shift, centerY + 26 + jitter);
    ctx.lineTo(centerX + 18 + shift, centerY - 4 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Eyes - burning
    ctx.fillStyle = '#ffff00';
    ctx.beginPath();
    ctx.arc(centerX - 5 + shift, centerY - 20 + jitter, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 5 + shift, centerY - 20 + jitter, 4, 0, Math.PI * 2);
    ctx.fill();
    
    // Pupils
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(centerX - 5 + shift, centerY - 20 + jitter, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 5 + shift, centerY - 20 + jitter, 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Arms with flame
    ctx.strokeStyle = '#ff3300';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(centerX - 20 + shift, centerY + 2 + jitter);
    ctx.lineTo(centerX - 30 + shift, centerY + 22 + jitter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX + 20 + shift, centerY + 2 + jitter);
    ctx.lineTo(centerX + 30 + shift, centerY + 22 + jitter);
    ctx.stroke();
    
    // Fire aura - orange/yellow glow
    ctx.strokeStyle = 'rgba(255, 100, 0, 0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 10 + jitter, 28, 34, 0, 0, Math.PI * 2);
    ctx.stroke();
}

function drawMetus(ctx, centerX, centerY, shift, jitter) {
    // Metus - Magic Demon (Mid S-Rank) - spirit/mage type
    ctx.fillStyle = '#6600aa';
    
    // Head - ethereal
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 16 + jitter, 12, 0, Math.PI * 2);
    ctx.fill();
    
    // Arcane crown
    ctx.fillStyle = '#aa00ff';
    for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(centerX + (i - 1) * 10 + shift, centerY - 28 + jitter, 5, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // Robe body - mystical
    ctx.fillStyle = '#5500aa';
    ctx.beginPath();
    ctx.moveTo(centerX - 16 + shift, centerY - 2 + jitter);
    ctx.lineTo(centerX - 18 + shift, centerY + 26 + jitter);
    ctx.lineTo(centerX + 18 + shift, centerY + 26 + jitter);
    ctx.lineTo(centerX + 16 + shift, centerY - 2 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Mystical symbols on robe
    ctx.strokeStyle = '#aa00ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY + 8 + jitter, 8, 0, Math.PI * 2);
    ctx.stroke();
    
    // Eyes - arcane
    ctx.fillStyle = '#aa00ff';
    ctx.beginPath();
    ctx.arc(centerX - 4 + shift, centerY - 18 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 4 + shift, centerY - 18 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
    
    // Magic staff
    ctx.strokeStyle = '#aa00ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(centerX + 16 + shift, centerY - 8 + jitter);
    ctx.lineTo(centerX + 24 + shift, centerY - 32 + jitter);
    ctx.stroke();
    
    // Staff orb - energy
    ctx.fillStyle = '#ff00ff';
    ctx.beginPath();
    ctx.arc(centerX + 24 + shift, centerY - 36 + jitter, 6, 0, Math.PI * 2);
    ctx.fill();
    
    // Inner glow
    ctx.fillStyle = '#ffff00';
    ctx.beginPath();
    ctx.arc(centerX + 24 + shift, centerY - 36 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
    
    // Arcane aura
    ctx.strokeStyle = 'rgba(170, 0, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 24, 30, 0, 0, Math.PI * 2);
    ctx.stroke();
}

function drawBaran(ctx, centerX, centerY, shift, jitter) {
    // Baran - Demon Monarch (High S-Rank) - ultimate demon lord
    ctx.fillStyle = '#1a0000';
    
    // Head - regal demon
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 18 + jitter, 14, 0, Math.PI * 2);
    ctx.fill();
    
    // Large curved horns
    ctx.beginPath();
    ctx.moveTo(centerX - 12 + shift, centerY - 28 + jitter);
    ctx.quadraticCurveTo(centerX - 22 + shift, centerY - 32 + jitter, centerX - 20 + shift, centerY - 40 + jitter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX + 12 + shift, centerY - 28 + jitter);
    ctx.quadraticCurveTo(centerX + 22 + shift, centerY - 32 + jitter, centerX + 20 + shift, centerY - 40 + jitter);
    ctx.stroke();
    
    // Horns (filled)
    ctx.fillStyle = '#660000';
    ctx.beginPath();
    ctx.moveTo(centerX - 12 + shift, centerY - 28 + jitter);
    ctx.lineTo(centerX - 20 + shift, centerY - 40 + jitter);
    ctx.lineTo(centerX - 16 + shift, centerY - 30 + jitter);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(centerX + 12 + shift, centerY - 28 + jitter);
    ctx.lineTo(centerX + 20 + shift, centerY - 40 + jitter);
    ctx.lineTo(centerX + 16 + shift, centerY - 30 + jitter);
    ctx.fill();
    
    // Crown on head
    ctx.fillStyle = '#ff6600';
    ctx.fillRect(centerX - 12 + shift, centerY - 35 + jitter, 24, 4);
    
    // Regal robe body
    ctx.fillStyle = '#330000';
    ctx.beginPath();
    ctx.moveTo(centerX - 20 + shift, centerY - 4 + jitter);
    ctx.lineTo(centerX - 24 + shift, centerY + 28 + jitter);
    ctx.lineTo(centerX + 24 + shift, centerY + 28 + jitter);
    ctx.lineTo(centerX + 20 + shift, centerY - 4 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Robe trim - gold
    ctx.strokeStyle = '#ffaa00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX - 20 + shift, centerY - 4 + jitter);
    ctx.lineTo(centerX - 24 + shift, centerY + 28 + jitter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX + 20 + shift, centerY - 4 + jitter);
    ctx.lineTo(centerX + 24 + shift, centerY + 28 + jitter);
    ctx.stroke();
    
    // Eyes - demonic power
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.arc(centerX - 5 + shift, centerY - 20 + jitter, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 5 + shift, centerY - 20 + jitter, 4, 0, Math.PI * 2);
    ctx.fill();
    
    // Pupils - void
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(centerX - 5 + shift, centerY - 20 + jitter, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 5 + shift, centerY - 20 + jitter, 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Arms - powerful
    ctx.strokeStyle = '#330000';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(centerX - 24 + shift, centerY + 4 + jitter);
    ctx.lineTo(centerX - 36 + shift, centerY + 26 + jitter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX + 24 + shift, centerY + 4 + jitter);
    ctx.lineTo(centerX + 36 + shift, centerY + 26 + jitter);
    ctx.stroke();
    
    // Hand - demonic claws
    ctx.fillStyle = '#660000';
    ctx.beginPath();
    ctx.ellipse(centerX - 36 + shift, centerY + 26 + jitter, 7, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(centerX + 36 + shift, centerY + 26 + jitter, 7, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Ultimate aura - dark and powerful
    ctx.strokeStyle = 'rgba(255, 0, 0, 0.6)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 32, 40, 0, 0, Math.PI * 2);
    ctx.stroke();
    
    // Double aura rings for supremacy
    ctx.strokeStyle = 'rgba(255, 100, 0, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 40, 48, 0, 0, Math.PI * 2);
    ctx.stroke();
}

// Boss drawing functions
function drawKasaka(ctx, centerX, centerY, shift, jitter) {
    // Blue venom fang - serpent-like boss
    ctx.fillStyle = '#0066cc';
    
    // Scaled body
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 10 + jitter, 16, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Neck/Head transition
    ctx.fillStyle = '#003399';
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY - 10 + jitter, 14, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Fangs
    ctx.fillStyle = '#ffff99';
    ctx.beginPath();
    ctx.moveTo(centerX - 8 + shift, centerY - 16 + jitter);
    ctx.lineTo(centerX - 10 + shift, centerY - 22 + jitter);
    ctx.lineTo(centerX - 6 + shift, centerY - 18 + jitter);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(centerX + 8 + shift, centerY - 16 + jitter);
    ctx.lineTo(centerX + 10 + shift, centerY - 22 + jitter);
    ctx.lineTo(centerX + 6 + shift, centerY - 18 + jitter);
    ctx.fill();
    
    // Eyes - venomous glow
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.arc(centerX - 4 + shift, centerY - 12 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 4 + shift, centerY - 12 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
    
    // Venom aura
    ctx.strokeStyle = 'rgba(0, 102, 204, 0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 10 + jitter, 22, 30, 0, 0, Math.PI * 2);
    ctx.stroke();
}

function drawSpider(ctx, centerX, centerY, shift, jitter) {
    // Giant spider - dark brown
    ctx.fillStyle = '#4d2600';
    
    // Body - abdomen
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 18, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Cephalothorax
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 8 + jitter, 12, 0, Math.PI * 2);
    ctx.fill();
    
    // Eyes
    ctx.fillStyle = '#ffff00';
    ctx.beginPath();
    ctx.arc(centerX - 4 + shift, centerY - 10 + jitter, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 4 + shift, centerY - 10 + jitter, 2.5, 0, Math.PI * 2);
    ctx.fill();
    
    // Legs
    ctx.strokeStyle = '#4d2600';
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(centerX + shift, centerY + jitter);
        ctx.lineTo(centerX + Math.cos(angle) * 28 + shift, centerY + Math.sin(angle) * 28 + jitter);
        ctx.stroke();
    }
    
    // Fangs
    ctx.fillStyle = '#ffff99';
    ctx.beginPath();
    ctx.moveTo(centerX - 2 + shift, centerY - 4 + jitter);
    ctx.lineTo(centerX - 4 + shift, centerY + 2 + jitter);
    ctx.lineTo(centerX + 2 + shift, centerY - 4 + jitter);
    ctx.fill();
}

function drawHwang(ctx, centerX, centerY, shift, jitter) {
    // Hwang Dongsoo - powerful human hunter
    ctx.fillStyle = '#cc8844';
    
    // Head
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 20 + jitter, 12, 0, Math.PI * 2);
    ctx.fill();
    
    // Hair
    ctx.fillStyle = '#333333';
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 22 + jitter, 14, Math.PI, 0);
    ctx.fill();
    
    // Body - muscular
    ctx.fillStyle = '#cc8844';
    ctx.fillRect(centerX - 14 + shift, centerY - 6 + jitter, 28, 26);
    
    // Powerful arms
    ctx.strokeStyle = '#cc8844';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(centerX - 16 + shift, centerY + 4 + jitter);
    ctx.lineTo(centerX - 26 + shift, centerY + 20 + jitter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX + 16 + shift, centerY + 4 + jitter);
    ctx.lineTo(centerX + 26 + shift, centerY + 20 + jitter);
    ctx.stroke();
    
    // Legs
    ctx.fillStyle = '#333333';
    ctx.fillRect(centerX - 10 + shift, centerY + 20 + jitter, 8, 24);
    ctx.fillRect(centerX + 2 + shift, centerY + 20 + jitter, 8, 24);
    
    // Power aura
    ctx.strokeStyle = 'rgba(255, 100, 0, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY + 8 + jitter, 20, 0, Math.PI * 2);
    ctx.stroke();
}

function drawTaeShik(ctx, centerX, centerY, shift, jitter) {
    // Kang Tae-Shik - skilled hunter
    ctx.fillStyle = '#bb8844';
    
    // Head
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 18 + jitter, 10, 0, Math.PI * 2);
    ctx.fill();
    
    // Hair
    ctx.fillStyle = '#2d2d2d';
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 20 + jitter, 12, Math.PI, 0);
    ctx.fill();
    
    // Athletic body
    ctx.fillStyle = '#bb8844';
    ctx.fillRect(centerX - 12 + shift, centerY - 4 + jitter, 24, 24);
    
    // Arms
    ctx.fillStyle = '#bb8844';
    ctx.fillRect(centerX - 18 + shift, centerY + 2 + jitter, 6, 20);
    ctx.fillRect(centerX + 12 + shift, centerY + 2 + jitter, 6, 20);
    
    // Weapon (sword)
    ctx.strokeStyle = '#cccccc';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(centerX + 18 + shift, centerY - 10 + jitter);
    ctx.lineTo(centerX + 28 + shift, centerY - 30 + jitter);
    ctx.stroke();
    
    // Legs
    ctx.fillStyle = '#333333';
    ctx.fillRect(centerX - 8 + shift, centerY + 20 + jitter, 7, 20);
    ctx.fillRect(centerX + 1 + shift, centerY + 20 + jitter, 7, 20);
}

function drawBear(ctx, centerX, centerY, shift, jitter) {
    // Ice Bear Alpha - large beast
    ctx.fillStyle = '#e6f2ff';
    
    // Head
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 18 + jitter, 14, 0, Math.PI * 2);
    ctx.fill();
    
    // Ears
    ctx.beginPath();
    ctx.arc(centerX - 12 + shift, centerY - 28 + jitter, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 12 + shift, centerY - 28 + jitter, 6, 0, Math.PI * 2);
    ctx.fill();
    
    // Body
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 20, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Eyes
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(centerX - 5 + shift, centerY - 20 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 5 + shift, centerY - 20 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
    
    // Snout
    ctx.fillStyle = '#d9e6ff';
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY - 10 + jitter, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Ice aura
    ctx.strokeStyle = 'rgba(100, 200, 255, 0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 28, 34, 0, 0, Math.PI * 2);
    ctx.stroke();
}

function drawBaruka(ctx, centerX, centerY, shift, jitter) {
    // Baruka - Ice Elf Leader
    ctx.fillStyle = '#b3d9ff';
    
    // Head - pointed ears
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 20 + jitter, 10, 0, Math.PI * 2);
    ctx.fill();
    
    // Elf ears - pointed
    ctx.beginPath();
    ctx.moveTo(centerX - 12 + shift, centerY - 20 + jitter);
    ctx.lineTo(centerX - 16 + shift, centerY - 32 + jitter);
    ctx.lineTo(centerX - 10 + shift, centerY - 18 + jitter);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(centerX + 12 + shift, centerY - 20 + jitter);
    ctx.lineTo(centerX + 16 + shift, centerY - 32 + jitter);
    ctx.lineTo(centerX + 10 + shift, centerY - 18 + jitter);
    ctx.fill();
    
    // Body - mage
    ctx.fillStyle = '#80b3ff';
    ctx.beginPath();
    ctx.moveTo(centerX - 14 + shift, centerY - 8 + jitter);
    ctx.lineTo(centerX - 18 + shift, centerY + 24 + jitter);
    ctx.lineTo(centerX + 18 + shift, centerY + 24 + jitter);
    ctx.lineTo(centerX + 14 + shift, centerY - 8 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Magic staff
    ctx.strokeStyle = '#ffcc00';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(centerX + 16 + shift, centerY - 10 + jitter);
    ctx.lineTo(centerX + 22 + shift, centerY - 32 + jitter);
    ctx.stroke();
    
    // Staff tip - ice crystal
    ctx.fillStyle = '#00ccff';
    ctx.beginPath();
    ctx.arc(centerX + 22 + shift, centerY - 35 + jitter, 5, 0, Math.PI * 2);
    ctx.fill();
}

function drawAntKing(ctx, centerX, centerY, shift, jitter) {
    // Ant King - massive insect S-rank boss
    ctx.fillStyle = '#8b6914';
    
    // Abdomen - massive
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 12 + jitter, 22, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Thorax
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY - 4 + jitter, 16, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Head
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 16 + jitter, 11, 0, Math.PI * 2);
    ctx.fill();
    
    // Large compound eyes
    ctx.fillStyle = '#ffff00';
    ctx.beginPath();
    ctx.arc(centerX - 5 + shift, centerY - 17 + jitter, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 5 + shift, centerY - 17 + jitter, 4, 0, Math.PI * 2);
    ctx.fill();
    
    // Mandibles
    ctx.fillStyle = '#5c4410';
    ctx.fillRect(centerX - 8 + shift, centerY - 8 + jitter, 5, 8);
    ctx.fillRect(centerX + 3 + shift, centerY - 8 + jitter, 5, 8);
    
    // Legs (3 pairs)
    ctx.strokeStyle = '#5c4410';
    ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) {
        const side = i < 1.5 ? -1 : 1;
        const yOffset = (i % 2) * 14;
        ctx.beginPath();
        ctx.moveTo(centerX + side * 20 + shift, centerY + yOffset + jitter);
        ctx.lineTo(centerX + side * 30 + shift, centerY + yOffset + 12 + jitter);
        ctx.stroke();
    }
    
    // Authority aura
    ctx.strokeStyle = 'rgba(139, 105, 20, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 12 + jitter, 30, 36, 0, 0, Math.PI * 2);
    ctx.stroke();
}

function drawAnt(ctx, centerX, centerY, shift, jitter) {
    // Warrior/Soldier Ant
    ctx.fillStyle = '#996633';
    
    // Abdomen
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 14, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Thorax
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY - 2 + jitter, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Head
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 10 + jitter, 9, 0, Math.PI * 2);
    ctx.fill();
    
    // Eyes
    ctx.fillStyle = '#ffff00';
    ctx.beginPath();
    ctx.arc(centerX - 3 + shift, centerY - 11 + jitter, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 3 + shift, centerY - 11 + jitter, 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Legs
    ctx.strokeStyle = '#664422';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        ctx.beginPath();
        ctx.moveTo(centerX + side * 14 + shift, centerY + i * 8 + jitter);
        ctx.lineTo(centerX + side * 22 + shift, centerY + i * 8 + 12 + jitter);
        ctx.stroke();
    }
}

function drawGroctar(ctx, centerX, centerY, shift, jitter) {
    // Groctar - Gate boss - demonic
    ctx.fillStyle = '#8b0000';
    
    // Head
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 18 + jitter, 12, 0, Math.PI * 2);
    ctx.fill();
    
    // Horns
    ctx.beginPath();
    ctx.moveTo(centerX - 10 + shift, centerY - 28 + jitter);
    ctx.lineTo(centerX - 16 + shift, centerY - 38 + jitter);
    ctx.lineTo(centerX - 8 + shift, centerY - 26 + jitter);
    ctx.fill();
    
    // Tusks
    ctx.fillStyle = '#ffcc99';
    ctx.fillRect(centerX - 10 + shift, centerY - 8 + jitter, 4, 12);
    ctx.fillRect(centerX + 6 + shift, centerY - 8 + jitter, 4, 12);
    
    // Body
    ctx.fillStyle = '#8b0000';
    ctx.fillRect(centerX - 16 + shift, centerY - 2 + jitter, 32, 34);
    
    // Arms
    ctx.fillRect(centerX - 24 + shift, centerY + 8 + jitter, 8, 18);
    ctx.fillRect(centerX + 16 + shift, centerY + 8 + jitter, 8, 18);
    
    // Aura
    ctx.strokeStyle = 'rgba(255, 40, 40, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 26, 34, 0, 0, Math.PI * 2);
    ctx.stroke();
}

function drawTusk(ctx, centerX, centerY, shift, jitter) {
    // Tusk - heavy beast with large horns
    ctx.fillStyle = '#553322';

    // Head
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY - 16 + jitter, 14, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Horns
    ctx.strokeStyle = '#d8c59a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(centerX - 12 + shift, centerY - 24 + jitter);
    ctx.lineTo(centerX - 24 + shift, centerY - 34 + jitter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX + 12 + shift, centerY - 24 + jitter);
    ctx.lineTo(centerX + 24 + shift, centerY - 34 + jitter);
    ctx.stroke();

    // Body
    ctx.fillStyle = '#402911';
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 10 + jitter, 20, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tusks
    ctx.fillStyle = '#f6e1b8';
    ctx.beginPath();
    ctx.moveTo(centerX - 8 + shift, centerY - 6 + jitter);
    ctx.lineTo(centerX - 20 + shift, centerY + 8 + jitter);
    ctx.lineTo(centerX - 14 + shift, centerY + 10 + jitter);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(centerX + 8 + shift, centerY - 6 + jitter);
    ctx.lineTo(centerX + 20 + shift, centerY + 8 + jitter);
    ctx.lineTo(centerX + 14 + shift, centerY + 10 + jitter);
    ctx.closePath();
    ctx.fill();

    // Cloak
    ctx.fillStyle = '#4f2f1d';
    ctx.beginPath();
    ctx.moveTo(centerX - 18 + shift, centerY + 2 + jitter);
    ctx.lineTo(centerX + 18 + shift, centerY + 2 + jitter);
    ctx.lineTo(centerX + 14 + shift, centerY + 24 + jitter);
    ctx.lineTo(centerX - 14 + shift, centerY + 24 + jitter);
    ctx.closePath();
    ctx.fill();

    // Staff
    ctx.strokeStyle = '#6a4b2a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(centerX - 28 + shift, centerY - 10 + jitter);
    ctx.lineTo(centerX - 18 + shift, centerY + 18 + jitter);
    ctx.stroke();
    ctx.fillStyle = '#8a2be2';
    ctx.beginPath();
    ctx.arc(centerX - 28 + shift, centerY - 14 + jitter, 5, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#ffdddd';
    ctx.fillRect(centerX - 6 + shift, centerY - 20 + jitter, 3, 4);
    ctx.fillRect(centerX + 3 + shift, centerY - 20 + jitter, 3, 4);
}

function drawGiant(ctx, centerX, centerY, shift, jitter) {
    // Giants Leader - massive humanoid
    ctx.fillStyle = '#c0a080';
    
    // Head
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 22 + jitter, 14, 0, Math.PI * 2);
    ctx.fill();
    
    // Hair
    ctx.fillStyle = '#804020';
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 25 + jitter, 16, Math.PI, 0);
    ctx.fill();
    
    // Massive body
    ctx.fillStyle = '#c0a080';
    ctx.beginPath();
    ctx.moveTo(centerX - 20 + shift, centerY - 6 + jitter);
    ctx.lineTo(centerX - 24 + shift, centerY + 28 + jitter);
    ctx.lineTo(centerX + 24 + shift, centerY + 28 + jitter);
    ctx.lineTo(centerX + 20 + shift, centerY - 6 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Huge arms
    ctx.strokeStyle = '#c0a080';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(centerX - 22 + shift, centerY + 2 + jitter);
    ctx.lineTo(centerX - 35 + shift, centerY + 25 + jitter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX + 22 + shift, centerY + 2 + jitter);
    ctx.lineTo(centerX + 35 + shift, centerY + 25 + jitter);
    ctx.stroke();
    
    // Legs
    ctx.fillStyle = '#c0a080';
    ctx.fillRect(centerX - 14 + shift, centerY + 28 + jitter, 10, 20);
    ctx.fillRect(centerX + 4 + shift, centerY + 28 + jitter, 10, 20);
}

function drawLegia(ctx, centerX, centerY, shift, jitter) {
    // Legia - Monarch - regal/powerful
    ctx.fillStyle = '#404040';
    
    // Head
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 18 + jitter, 12, 0, Math.PI * 2);
    ctx.fill();
    
    // Crown
    ctx.fillStyle = '#ffdd00';
    for (let i = 0; i < 3; i++) {
        ctx.fillRect(centerX - 10 + i * 10 + shift, centerY - 30 + jitter, 4, 12);
    }
    
    // Robe body
    ctx.fillStyle = '#404040';
    ctx.beginPath();
    ctx.moveTo(centerX - 16 + shift, centerY - 8 + jitter);
    ctx.lineTo(centerX - 18 + shift, centerY + 26 + jitter);
    ctx.lineTo(centerX + 18 + shift, centerY + 26 + jitter);
    ctx.lineTo(centerX + 16 + shift, centerY - 8 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Robe rims - gold
    ctx.strokeStyle = '#ffdd00';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX - 16 + shift, centerY - 8 + jitter);
    ctx.lineTo(centerX - 18 + shift, centerY + 26 + jitter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX + 16 + shift, centerY - 8 + jitter);
    ctx.lineTo(centerX + 18 + shift, centerY + 26 + jitter);
    ctx.stroke();
    
    // Arms - royal
    ctx.fillStyle = '#404040';
    ctx.fillRect(centerX - 22 + shift, centerY + 2 + jitter, 6, 22);
    ctx.fillRect(centerX + 16 + shift, centerY + 2 + jitter, 6, 22);
    
    // Hands - gemstones
    ctx.fillStyle = '#ff00ff';
    ctx.beginPath();
    ctx.arc(centerX - 22 + shift, centerY + 24 + jitter, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 22 + shift, centerY + 24 + jitter, 5, 0, Math.PI * 2);
    ctx.fill();
    
    // Power aura
    ctx.strokeStyle = 'rgba(255, 0, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 24, 28, 0, 0, Math.PI * 2);
    ctx.stroke();
}

function drawThomas(ctx, centerX, centerY, shift, jitter) {
    // Thomas Andre - S-rank human hunter
    ctx.fillStyle = '#ffdbac';
    
    // Head
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 20 + jitter, 12, 0, Math.PI * 2);
    ctx.fill();
    
    // Hair - blonde
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 23 + jitter, 14, Math.PI, 0);
    ctx.fill();
    
    // Muscular body
    ctx.fillStyle = '#ffdbac';
    ctx.beginPath();
    ctx.moveTo(centerX - 16 + shift, centerY - 6 + jitter);
    ctx.lineTo(centerX - 18 + shift, centerY + 24 + jitter);
    ctx.lineTo(centerX + 18 + shift, centerY + 24 + jitter);
    ctx.lineTo(centerX + 16 + shift, centerY - 6 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Power symbol on chest
    ctx.fillStyle = '#ff6600';
    ctx.fillRect(centerX - 8 + shift, centerY + 4 + jitter, 16, 12);
    
    // Arms
    ctx.strokeStyle = '#ffdbac';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(centerX - 18 + shift, centerY + 2 + jitter);
    ctx.lineTo(centerX - 28 + shift, centerY + 20 + jitter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX + 18 + shift, centerY + 2 + jitter);
    ctx.lineTo(centerX + 28 + shift, centerY + 20 + jitter);
    ctx.stroke();
    
    // Legs
    ctx.fillStyle = '#333333';
    ctx.fillRect(centerX - 10 + shift, centerY + 24 + jitter, 7, 20);
    ctx.fillRect(centerX + 3 + shift, centerY + 24 + jitter, 7, 20);
}

function drawRakan(ctx, centerX, centerY, shift, jitter) {
    // Rakan - Monarch of Fangs - wolf-like
    ctx.fillStyle = '#cccccc';
    
    // Head
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 16 + jitter, 13, 0, Math.PI * 2);
    ctx.fill();
    
    // Ears - pointed
    ctx.beginPath();
    ctx.moveTo(centerX - 12 + shift, centerY - 26 + jitter);
    ctx.lineTo(centerX - 18 + shift, centerY - 38 + jitter);
    ctx.lineTo(centerX - 8 + shift, centerY - 20 + jitter);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(centerX + 12 + shift, centerY - 26 + jitter);
    ctx.lineTo(centerX + 18 + shift, centerY - 38 + jitter);
    ctx.lineTo(centerX + 8 + shift, centerY - 20 + jitter);
    ctx.fill();
    
    // Body - furred
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 18, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Eyes - predatory
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.arc(centerX - 4 + shift, centerY - 18 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 4 + shift, centerY - 18 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
    
    // Large fangs
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(centerX - 6 + shift, centerY - 8 + jitter);
    ctx.lineTo(centerX - 8 + shift, centerY + 2 + jitter);
    ctx.lineTo(centerX - 2 + shift, centerY - 8 + jitter);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(centerX + 6 + shift, centerY - 8 + jitter);
    ctx.lineTo(centerX + 8 + shift, centerY + 2 + jitter);
    ctx.lineTo(centerX + 2 + shift, centerY - 8 + jitter);
    ctx.fill();
    
    // Fang aura
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 26, 32, 0, 0, Math.PI * 2);
    ctx.stroke();
}

function drawSillad(ctx, centerX, centerY, shift, jitter) {
    // Sillad - Monarch of Frost - ice/arctic
    ctx.fillStyle = '#b3e5fc';
    
    // Head
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 17 + jitter, 12, 0, Math.PI * 2);
    ctx.fill();
    
    // Ice crown
    ctx.fillStyle = '#00bfff';
    for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(centerX + (i - 1.5) * 8 + shift, centerY - 28 + jitter, 4, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // Body - crystalline
    ctx.fillStyle = '#80d4ff';
    ctx.beginPath();
    ctx.moveTo(centerX - 14 + shift, centerY - 5 + jitter);
    ctx.lineTo(centerX - 16 + shift, centerY + 26 + jitter);
    ctx.lineTo(centerX + 16 + shift, centerY + 26 + jitter);
    ctx.lineTo(centerX + 14 + shift, centerY - 5 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Crystal patterns
    ctx.strokeStyle = '#00bfff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX + shift, centerY - 2 + jitter);
    ctx.lineTo(centerX + shift, centerY + 20 + jitter);
    ctx.stroke();
    
    // Arms - frost
    ctx.fillStyle = '#b3e5fc';
    ctx.fillRect(centerX - 20 + shift, centerY + 2 + jitter, 6, 24);
    ctx.fillRect(centerX + 14 + shift, centerY + 2 + jitter, 6, 24);
    
    // Frost aura
    ctx.strokeStyle = 'rgba(0, 191, 255, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 24, 30, 0, 0, Math.PI * 2);
    ctx.stroke();
}

function drawKargalgan(ctx, centerX, centerY, shift, jitter) {
    // Kargalgan - mysterious large boss
    ctx.fillStyle = '#1a1a1a';
    
    // Head
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 16 + jitter, 11, 0, Math.PI * 2);
    ctx.fill();
    
    // Body
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 16, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Eyes - void
    ctx.fillStyle = '#00ff00';
    ctx.beginPath();
    ctx.arc(centerX - 4 + shift, centerY - 17 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 4 + shift, centerY - 17 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
    
    // Arms - skeletal
    ctx.fillStyle = '#333333';
    ctx.fillRect(centerX - 22 + shift, centerY + 2 + jitter, 5, 26);
    ctx.fillRect(centerX + 17 + shift, centerY + 2 + jitter, 5, 26);
    
    // Claw hands
    ctx.fillStyle = '#666666';
    ctx.beginPath();
    ctx.ellipse(centerX - 22 + shift, centerY + 28 + jitter, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(centerX + 22 + shift, centerY + 28 + jitter, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Void aura
    ctx.strokeStyle = 'rgba(0, 255, 0, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 22, 28, 0, 0, Math.PI * 2);
    ctx.stroke();
}

// Enemy drawing functions by type
function drawGoblin(ctx, centerX, centerY, shift, jitter) {
    // Green skin tone
    ctx.fillStyle = '#3d6b2f';
    // Head
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 16 + jitter, 12, 0, Math.PI * 2);
    ctx.fill();
    
    // Body
    ctx.fillRect(centerX - 16 + shift, centerY - 4 + jitter, 32, 28);
    
    // Arms
    ctx.fillRect(centerX - 22 + shift, centerY + 2 + jitter, 6, 18);
    ctx.fillRect(centerX + 16 + shift, centerY + 2 + jitter, 6, 18);
    
    // Legs
    ctx.fillRect(centerX - 12 + shift, centerY + 26 + jitter, 8, 20);
    ctx.fillRect(centerX + 4 + shift, centerY + 26 + jitter, 8, 20);
    
    // Eyes
    ctx.fillStyle = '#ffff00';
    ctx.fillRect(centerX - 6 + shift, centerY - 18 + jitter, 4, 4);
    ctx.fillRect(centerX + 2 + shift, centerY - 18 + jitter, 4, 4);
    ctx.fillStyle = '#000';
    ctx.fillRect(centerX - 5 + shift, centerY - 17 + jitter, 2, 2);
    ctx.fillRect(centerX + 3 + shift, centerY - 17 + jitter, 2, 2);
}

function drawKnight(ctx, centerX, centerY, shift, jitter) {
    // Armored knight - metallic color
    ctx.fillStyle = '#c0c0c0';
    
    // Helmet
    ctx.fillRect(centerX - 14 + shift, centerY - 26 + jitter, 28, 16);
    
    // Face guard
    ctx.fillStyle = '#a9a9a9';
    ctx.fillRect(centerX - 10 + shift, centerY - 20 + jitter, 20, 8);
    
    // Eyes - glowing beneath visor
    ctx.fillStyle = '#ff6600';
    ctx.fillRect(centerX - 6 + shift, centerY - 18 + jitter, 4, 4);
    ctx.fillRect(centerX + 2 + shift, centerY - 18 + jitter, 4, 4);
    
    // Armor breastplate
    ctx.fillStyle = '#c0c0c0';
    ctx.beginPath();
    ctx.moveTo(centerX - 20 + shift, centerY - 8 + jitter);
    ctx.lineTo(centerX - 22 + shift, centerY + 24 + jitter);
    ctx.lineTo(centerX + 22 + shift, centerY + 24 + jitter);
    ctx.lineTo(centerX + 20 + shift, centerY - 8 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Breastplate details - cross
    ctx.strokeStyle = '#696969';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX + shift, centerY - 2 + jitter);
    ctx.lineTo(centerX + shift, centerY + 15 + jitter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX - 10 + shift, centerY + 6 + jitter);
    ctx.lineTo(centerX + 10 + shift, centerY + 6 + jitter);
    ctx.stroke();
    
    // Arms - armored
    ctx.fillStyle = '#c0c0c0';
    ctx.fillRect(centerX - 26 + shift, centerY - 2 + jitter, 6, 28);
    ctx.fillRect(centerX + 20 + shift, centerY - 2 + jitter, 6, 28);
    
    // Hand guards
    ctx.fillStyle = '#8b7355';
    ctx.beginPath();
    ctx.ellipse(centerX - 26 + shift, centerY + 26 + jitter, 4, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(centerX + 26 + shift, centerY + 26 + jitter, 4, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Legs - armored
    ctx.fillStyle = '#c0c0c0';
    ctx.fillRect(centerX - 14 + shift, centerY + 24 + jitter, 10, 22);
    ctx.fillRect(centerX + 4 + shift, centerY + 24 + jitter, 10, 22);
    
    // Boots
    ctx.fillStyle = '#8b4513';
    ctx.fillRect(centerX - 16 + shift, centerY + 44 + jitter, 14, 6);
    ctx.fillRect(centerX + 2 + shift, centerY + 44 + jitter, 14, 6);
    
    // Shield on back (small indication)
    ctx.fillStyle = 'rgba(192, 192, 192, 0.6)';
    ctx.beginPath();
    ctx.arc(centerX - 18 + shift, centerY + 8 + jitter, 8, 0, Math.PI * 2);
    ctx.fill();

    // Battle axe
    ctx.strokeStyle = '#999';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(centerX + 22 + shift, centerY + 14 + jitter);
    ctx.lineTo(centerX + 34 + shift, centerY + 6 + jitter);
    ctx.stroke();
    ctx.fillStyle = '#d0d0d0';
    ctx.beginPath();
    ctx.moveTo(centerX + 30 + shift, centerY + 2 + jitter);
    ctx.lineTo(centerX + 38 + shift, centerY + 8 + jitter);
    ctx.lineTo(centerX + 30 + shift, centerY + 12 + jitter);
    ctx.closePath();
    ctx.fill();
}

function drawOrc(ctx, centerX, centerY, shift, jitter) {
    // Dark brown skin
    ctx.fillStyle = '#5c3d1f';
    
    // Head
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 18 + jitter, 14, 0, Math.PI * 2);
    ctx.fill();
    
    // Body - muscular
    ctx.fillRect(centerX - 18 + shift, centerY - 2 + jitter, 36, 32);
    
    // Arms - muscular
    ctx.fillRect(centerX - 26 + shift, centerY + 4 + jitter, 8, 20);
    ctx.fillRect(centerX + 18 + shift, centerY + 4 + jitter, 8, 20);
    
    // Legs - thick
    ctx.fillRect(centerX - 14 + shift, centerY + 28 + jitter, 10, 18);
    ctx.fillRect(centerX + 4 + shift, centerY + 28 + jitter, 10, 18);
    
    // Tusks
    ctx.fillStyle = '#ffffcc';
    ctx.fillRect(centerX - 8 + shift, centerY - 8 + jitter, 3, 8);
    ctx.fillRect(centerX + 5 + shift, centerY - 8 + jitter, 3, 8);
    
    // Eyes
    ctx.fillStyle = '#ff4444';
    ctx.fillRect(centerX - 6 + shift, centerY - 20 + jitter, 5, 5);
    ctx.fillRect(centerX + 1 + shift, centerY - 20 + jitter, 5, 5);
}

function drawDragon(ctx, centerX, centerY, shift, jitter) {
    // Dragon color
    ctx.fillStyle = '#8b0000';
    
    // Head with snout
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY - 18 + jitter, 16, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Horns
    ctx.strokeStyle = '#ffe680';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(centerX - 10 + shift, centerY - 28 + jitter);
    ctx.lineTo(centerX - 16 + shift, centerY - 40 + jitter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX + 10 + shift, centerY - 28 + jitter);
    ctx.lineTo(centerX + 16 + shift, centerY - 40 + jitter);
    ctx.stroke();
    
    // Body
    ctx.fillRect(centerX - 20 + shift, centerY + 2 + jitter, 40, 30);
    
    // Wings - simplified
    ctx.fillStyle = 'rgba(139, 0, 0, 0.7)';
    ctx.beginPath();
    ctx.moveTo(centerX - 20 + shift, centerY + 5 + jitter);
    ctx.lineTo(centerX - 32 + shift, centerY - 10 + jitter);
    ctx.lineTo(centerX - 20 + shift, centerY + 15 + jitter);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(centerX + 20 + shift, centerY + 5 + jitter);
    ctx.lineTo(centerX + 32 + shift, centerY - 10 + jitter);
    ctx.lineTo(centerX + 20 + shift, centerY + 15 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Tail
    ctx.strokeStyle = '#8b0000';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(centerX + 20 + shift, centerY + 30 + jitter);
    ctx.quadraticCurveTo(centerX + 35 + shift, centerY + 25 + jitter, centerX + 40 + shift, centerY + 45 + jitter);
    ctx.stroke();
    
    // Eyes
    ctx.fillStyle = '#ffff00';
    ctx.beginPath();
    ctx.arc(centerX - 6 + shift, centerY - 20 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 6 + shift, centerY - 20 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
}

function drawBalragos(ctx, centerX, centerY, shift, jitter) {
    // Balragos - Ancient Fire Dragon
    ctx.fillStyle = '#ff4500';
    
    // Head with snout
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY - 18 + jitter, 16, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Horns - golden
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(centerX - 10 + shift, centerY - 28 + jitter);
    ctx.lineTo(centerX - 18 + shift, centerY - 42 + jitter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX + 10 + shift, centerY - 28 + jitter);
    ctx.lineTo(centerX + 18 + shift, centerY - 42 + jitter);
    ctx.stroke();
    
    // Body
    ctx.fillStyle = '#ff6347';
    ctx.fillRect(centerX - 20 + shift, centerY + 2 + jitter, 40, 30);
    
    // Wings - fire effect
    ctx.fillStyle = 'rgba(255, 69, 0, 0.9)';
    ctx.beginPath();
    ctx.moveTo(centerX - 20 + shift, centerY + 5 + jitter);
    ctx.lineTo(centerX - 34 + shift, centerY - 10 + jitter);
    ctx.lineTo(centerX - 20 + shift, centerY + 15 + jitter);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(centerX + 20 + shift, centerY + 5 + jitter);
    ctx.lineTo(centerX + 34 + shift, centerY - 10 + jitter);
    ctx.lineTo(centerX + 20 + shift, centerY + 15 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Flame aura
    ctx.strokeStyle = 'rgba(255, 140, 0, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 28, 36, 0, 0, Math.PI * 2);
    ctx.stroke();
    
    // Tail
    ctx.strokeStyle = '#ff4500';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(centerX + 20 + shift, centerY + 30 + jitter);
    ctx.quadraticCurveTo(centerX + 38 + shift, centerY + 25 + jitter, centerX + 42 + shift, centerY + 48 + jitter);
    ctx.stroke();
    
    // Eyes - golden
    ctx.fillStyle = '#ffff00';
    ctx.beginPath();
    ctx.arc(centerX - 6 + shift, centerY - 20 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 6 + shift, centerY - 20 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
}

function drawGlacior(ctx, centerX, centerY, shift, jitter) {
    // Glacior - Ancient Ice Dragon
    ctx.fillStyle = '#00bfff';
    
    // Head with snout
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY - 18 + jitter, 16, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Horns - icy
    ctx.strokeStyle = '#e0f4ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(centerX - 10 + shift, centerY - 28 + jitter);
    ctx.lineTo(centerX - 18 + shift, centerY - 42 + jitter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX + 10 + shift, centerY - 28 + jitter);
    ctx.lineTo(centerX + 18 + shift, centerY - 42 + jitter);
    ctx.stroke();
    
    // Body
    ctx.fillStyle = '#4169e1';
    ctx.fillRect(centerX - 20 + shift, centerY + 2 + jitter, 40, 30);
    
    // Wings - icy effect
    ctx.fillStyle = 'rgba(0, 191, 255, 0.8)';
    ctx.beginPath();
    ctx.moveTo(centerX - 20 + shift, centerY + 5 + jitter);
    ctx.lineTo(centerX - 34 + shift, centerY - 10 + jitter);
    ctx.lineTo(centerX - 20 + shift, centerY + 15 + jitter);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(centerX + 20 + shift, centerY + 5 + jitter);
    ctx.lineTo(centerX + 34 + shift, centerY - 10 + jitter);
    ctx.lineTo(centerX + 20 + shift, centerY + 15 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Frost aura
    ctx.strokeStyle = 'rgba(100, 200, 255, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 28, 36, 0, 0, Math.PI * 2);
    ctx.stroke();
    
    // Tail
    ctx.strokeStyle = '#00bfff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(centerX + 20 + shift, centerY + 30 + jitter);
    ctx.quadraticCurveTo(centerX + 38 + shift, centerY + 25 + jitter, centerX + 42 + shift, centerY + 48 + jitter);
    ctx.stroke();
    
    // Eyes - icy blue
    ctx.fillStyle = '#e0f4ff';
    ctx.beginPath();
    ctx.arc(centerX - 6 + shift, centerY - 20 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 6 + shift, centerY - 20 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
}

function drawKamish(ctx, centerX, centerY, shift, jitter) {
    // Kamish - Fire Dragon King (more regal than Balragos)
    ctx.fillStyle = '#ff6b1a';
    
    // Crown-like head ornament
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    ctx.moveTo(centerX - 14 + shift, centerY - 30 + jitter);
    ctx.lineTo(centerX - 10 + shift, centerY - 40 + jitter);
    ctx.lineTo(centerX + shift, centerY - 35 + jitter);
    ctx.lineTo(centerX + 10 + shift, centerY - 40 + jitter);
    ctx.lineTo(centerX + 14 + shift, centerY - 30 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Head with snout
    ctx.fillStyle = '#ff4500';
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY - 18 + jitter, 16, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Elaborate horns - golden
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(centerX - 10 + shift, centerY - 28 + jitter);
    ctx.lineTo(centerX - 22 + shift, centerY - 46 + jitter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX + 10 + shift, centerY - 28 + jitter);
    ctx.lineTo(centerX + 22 + shift, centerY - 46 + jitter);
    ctx.stroke();
    
    // Larger body - more imposing
    ctx.fillStyle = '#ff6347';
    ctx.fillRect(centerX - 22 + shift, centerY + 2 + jitter, 44, 34);
    
    // Ornate wings - fire effect with edges
    ctx.fillStyle = 'rgba(255, 69, 0, 0.95)';
    ctx.beginPath();
    ctx.moveTo(centerX - 22 + shift, centerY + 6 + jitter);
    ctx.lineTo(centerX - 38 + shift, centerY - 8 + jitter);
    ctx.lineTo(centerX - 22 + shift, centerY + 18 + jitter);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(centerX + 22 + shift, centerY + 6 + jitter);
    ctx.lineTo(centerX + 38 + shift, centerY - 8 + jitter);
    ctx.lineTo(centerX + 22 + shift, centerY + 18 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Wing edges - golden
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX - 22 + shift, centerY + 6 + jitter);
    ctx.lineTo(centerX - 38 + shift, centerY - 8 + jitter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX + 22 + shift, centerY + 6 + jitter);
    ctx.lineTo(centerX + 38 + shift, centerY - 8 + jitter);
    ctx.stroke();
    
    // Intense flame aura
    ctx.strokeStyle = 'rgba(255, 165, 0, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 10 + jitter, 32, 40, 0, 0, Math.PI * 2);
    ctx.stroke();
    
    // Tail - more elaborate
    ctx.strokeStyle = '#ff4500';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(centerX + 22 + shift, centerY + 34 + jitter);
    ctx.quadraticCurveTo(centerX + 42 + shift, centerY + 28 + jitter, centerX + 46 + shift, centerY + 52 + jitter);
    ctx.stroke();
    
    // Eyes - blazing gold
    ctx.fillStyle = '#ffff00';
    ctx.beginPath();
    ctx.arc(centerX - 6 + shift, centerY - 20 + jitter, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 6 + shift, centerY - 20 + jitter, 4, 0, Math.PI * 2);
    ctx.fill();
}

function drawVoidrend(ctx, centerX, centerY, shift, jitter) {
    // Voidrend - Ancient Shadow Dragon
    ctx.fillStyle = '#1a0033';
    
    // Head with snout
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY - 18 + jitter, 16, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Horns - shadow
    ctx.strokeStyle = '#9933ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(centerX - 10 + shift, centerY - 28 + jitter);
    ctx.lineTo(centerX - 18 + shift, centerY - 42 + jitter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX + 10 + shift, centerY - 28 + jitter);
    ctx.lineTo(centerX + 18 + shift, centerY - 42 + jitter);
    ctx.stroke();
    
    // Body
    ctx.fillStyle = '#330066';
    ctx.fillRect(centerX - 20 + shift, centerY + 2 + jitter, 40, 30);
    
    // Wings - void effect
    ctx.fillStyle = 'rgba(51, 0, 102, 0.9)';
    ctx.beginPath();
    ctx.moveTo(centerX - 20 + shift, centerY + 5 + jitter);
    ctx.lineTo(centerX - 34 + shift, centerY - 10 + jitter);
    ctx.lineTo(centerX - 20 + shift, centerY + 15 + jitter);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(centerX + 20 + shift, centerY + 5 + jitter);
    ctx.lineTo(centerX + 34 + shift, centerY - 10 + jitter);
    ctx.lineTo(centerX + 20 + shift, centerY + 15 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Shadow aura
    ctx.strokeStyle = 'rgba(153, 51, 255, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 28, 36, 0, 0, Math.PI * 2);
    ctx.stroke();
    
    // Tail
    ctx.strokeStyle = '#1a0033';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(centerX + 20 + shift, centerY + 30 + jitter);
    ctx.quadraticCurveTo(centerX + 38 + shift, centerY + 25 + jitter, centerX + 42 + shift, centerY + 48 + jitter);
    ctx.stroke();
    
    // Eyes - void purple
    ctx.fillStyle = '#9933ff';
    ctx.beginPath();
    ctx.arc(centerX - 6 + shift, centerY - 20 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 6 + shift, centerY - 20 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
}

function drawWyvern(ctx, centerX, centerY, shift, jitter) {
    // Similar to dragon but more streamlined
    ctx.fillStyle = '#4a0080';
    
    // Head
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY - 16 + jitter, 14, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Horn
    ctx.strokeStyle = '#cc00ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(centerX + shift, centerY - 26 + jitter);
    ctx.lineTo(centerX + shift, centerY - 38 + jitter);
    ctx.stroke();
    
    // Body
    ctx.fillRect(centerX - 18 + shift, centerY + 2 + jitter, 36, 28);
    
    // Wing (singular)
    ctx.fillStyle = 'rgba(74, 0, 128, 0.8)';
    ctx.beginPath();
    ctx.moveTo(centerX + 18 + shift, centerY + 4 + jitter);
    ctx.lineTo(centerX + 35 + shift, centerY - 8 + jitter);
    ctx.lineTo(centerX + 30 + shift, centerY + 18 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Tail
    ctx.strokeStyle = '#4a0080';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(centerX + 18 + shift, centerY + 28 + jitter);
    ctx.quadraticCurveTo(centerX + 30 + shift, centerY + 35 + jitter, centerX + 32 + shift, centerY + 50 + jitter);
    ctx.stroke();
    
    // Eyes
    ctx.fillStyle = '#00ff00';
    ctx.fillRect(centerX - 6 + shift, centerY - 18 + jitter, 4, 4);
    ctx.fillRect(centerX + 2 + shift, centerY - 18 + jitter, 4, 4);
}

function drawGolem(ctx, centerX, centerY, shift, jitter) {
    // Stone gray
    ctx.fillStyle = '#808080';
    
    // Head - square
    ctx.fillRect(centerX - 14 + shift, centerY - 22 + jitter, 28, 20);
    
    // Body - large square
    ctx.fillRect(centerX - 20 + shift, centerY + 2 + jitter, 40, 35);
    
    // Arms - thick
    ctx.fillRect(centerX - 28 + shift, centerY + 6 + jitter, 8, 22);
    ctx.fillRect(centerX + 20 + shift, centerY + 6 + jitter, 8, 22);
    
    // Legs - thick
    ctx.fillRect(centerX - 16 + shift, centerY + 35 + jitter, 10, 18);
    ctx.fillRect(centerX + 6 + shift, centerY + 35 + jitter, 10, 18);
    
    // Cracks/lines
    ctx.strokeStyle = '#404040';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(centerX - 14 + shift, centerY - 2 + jitter);
    ctx.lineTo(centerX + 14 + shift, centerY - 2 + jitter);
    ctx.stroke();
    
    // Eyes - glowing
    ctx.fillStyle = '#ff6600';
    ctx.fillRect(centerX - 8 + shift, centerY - 16 + jitter, 5, 5);
    ctx.fillRect(centerX + 3 + shift, centerY - 16 + jitter, 5, 5);
}

function drawBeetle(ctx, centerX, centerY, shift, jitter) {
    // Chitinous shell - dark
    ctx.fillStyle = '#1a1a1a';
    
    // Head
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY - 18 + jitter, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Antennae
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX - 6 + shift, centerY - 28 + jitter);
    ctx.quadraticCurveTo(centerX - 12 + shift, centerY - 35 + jitter, centerX - 10 + shift, centerY - 42 + jitter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX + 6 + shift, centerY - 28 + jitter);
    ctx.quadraticCurveTo(centerX + 12 + shift, centerY - 35 + jitter, centerX + 10 + shift, centerY - 42 + jitter);
    ctx.stroke();
    
    // Body - oval
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 18, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Legs
    ctx.fillStyle = '#1a1a1a';
    for (let i = 0; i < 3; i++) {
        ctx.fillRect(centerX - 24 + shift, centerY + 2 + i*8 + jitter, 6, 6);
        ctx.fillRect(centerX + 18 + shift, centerY + 2 + i*8 + jitter, 6, 6);
    }
    
    // Shell shine
    ctx.fillStyle = 'rgba(100, 100, 100, 0.3)';
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 4 + jitter, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
}

function drawSerpent(ctx, centerX, centerY, shift, jitter) {
    // Scaled serpent
    ctx.fillStyle = '#2d5016';
    
    // Head with fangs
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY - 18 + jitter, 13, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Fangs
    ctx.fillStyle = '#ffff99';
    ctx.beginPath();
    ctx.moveTo(centerX - 8 + shift, centerY - 10 + jitter);
    ctx.lineTo(centerX - 10 + shift, centerY - 4 + jitter);
    ctx.lineTo(centerX - 6 + shift, centerY - 8 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Body coils
    ctx.fillStyle = '#2d5016';
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 10 + jitter, 16, 22, 0.3, 0, Math.PI * 2);
    ctx.fill();
    
    // Tail
    ctx.strokeStyle = '#2d5016';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(centerX + 15 + shift, centerY + 32 + jitter);
    ctx.quadraticCurveTo(centerX + 28 + shift, centerY + 25 + jitter, centerX + 35 + shift, centerY + 40 + jitter);
    ctx.stroke();
    
    // Eyes
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(centerX - 5 + shift, centerY - 20 + jitter, 4, 4);
    ctx.fillRect(centerX + 1 + shift, centerY - 20 + jitter, 4, 4);
}

function drawWolf(ctx, centerX, centerY, shift, jitter) {
    // Wolf color
    ctx.fillStyle = '#4a4a4a';
    
    // Head with snout
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY - 16 + jitter, 13, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Snout
    ctx.fillRect(centerX + 8 + shift, centerY - 15 + jitter, 8, 10);
    
    // Ears - pointed
    ctx.fillStyle = '#6b6b6b';
    ctx.beginPath();
    ctx.moveTo(centerX - 12 + shift, centerY - 26 + jitter);
    ctx.lineTo(centerX - 14 + shift, centerY - 36 + jitter);
    ctx.lineTo(centerX - 8 + shift, centerY - 26 + jitter);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(centerX + 12 + shift, centerY - 26 + jitter);
    ctx.lineTo(centerX + 14 + shift, centerY - 36 + jitter);
    ctx.lineTo(centerX + 8 + shift, centerY - 26 + jitter);
    ctx.closePath();
    ctx.fill();
    
    // Body
    ctx.fillStyle = '#4a4a4a';
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 18, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Tail - fluffy
    ctx.strokeStyle = '#4a4a4a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(centerX + 18 + shift, centerY + 26 + jitter);
    ctx.quadraticCurveTo(centerX + 30 + shift, centerY + 18 + jitter, centerX + 32 + shift, centerY + 38 + jitter);
    ctx.stroke();
    
    // Eyes
    ctx.fillStyle = '#ffff00';
    ctx.beginPath();
    ctx.arc(centerX - 5 + shift, centerY - 18 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 5 + shift, centerY - 18 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
}

function drawDemon(ctx, centerX, centerY, shift, jitter) {
    // Red demonic
    ctx.fillStyle = '#660000';
    
    // Head with horns
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 16 + jitter, 13, 0, Math.PI * 2);
    ctx.fill();
    
    // Horns
    ctx.strokeStyle = '#8b4513';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(centerX - 8 + shift, centerY - 26 + jitter);
    ctx.lineTo(centerX - 14 + shift, centerY - 38 + jitter);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(centerX + 8 + shift, centerY - 26 + jitter);
    ctx.lineTo(centerX + 14 + shift, centerY - 38 + jitter);
    ctx.stroke();
    
    // Body - muscular
    ctx.fillRect(centerX - 18 + shift, centerY + 2 + jitter, 36, 32);
    
    // Arms
    ctx.fillRect(centerX - 26 + shift, centerY + 4 + jitter, 8, 20);
    ctx.fillRect(centerX + 18 + shift, centerY + 4 + jitter, 8, 20);
    
    // Legs
    ctx.fillRect(centerX - 14 + shift, centerY + 32 + jitter, 10, 16);
    ctx.fillRect(centerX + 4 + shift, centerY + 32 + jitter, 10, 16);
    
    // Eyes - glowing
    ctx.fillStyle = '#ffff00';
    ctx.beginPath();
    ctx.arc(centerX - 6 + shift, centerY - 18 + jitter, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 6 + shift, centerY - 18 + jitter, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(centerX - 6 + shift, centerY - 18 + jitter, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 6 + shift, centerY - 18 + jitter, 2, 0, Math.PI * 2);
    ctx.fill();
}

function drawDeity(ctx, centerX, centerY, shift, jitter) {
    // Divine/ethereal
    ctx.fillStyle = '#1a1a2e';
    
    // Head - celestial
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 18 + jitter, 14, 0, Math.PI * 2);
    ctx.fill();
    
    // Halo effect
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 18 + jitter, 20, 0, Math.PI * 2);
    ctx.stroke();
    
    // Body - robed
    ctx.beginPath();
    ctx.moveTo(centerX - 18 + shift, centerY);
    ctx.lineTo(centerX - 20 + shift, centerY + 32 + jitter);
    ctx.lineTo(centerX + 20 + shift, centerY + 32 + jitter);
    ctx.lineTo(centerX + 18 + shift, centerY);
    ctx.closePath();
    ctx.fill();
    
    // Arms
    ctx.fillRect(centerX - 24 + shift, centerY + 2 + jitter, 6, 20);
    ctx.fillRect(centerX + 18 + shift, centerY + 2 + jitter, 6, 20);
    
    // Eyes - mystical
    ctx.fillStyle = '#00ff99';
    ctx.beginPath();
    ctx.arc(centerX - 6 + shift, centerY - 20 + jitter, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 6 + shift, centerY - 20 + jitter, 4, 0, Math.PI * 2);
    ctx.fill();
}

function drawTroll(ctx, centerX, centerY, shift, jitter) {
    // Green troll
    ctx.fillStyle = '#5c7c3d';
    
    // Head - large
    ctx.beginPath();
    ctx.arc(centerX + shift, centerY - 14 + jitter, 14, 0, Math.PI * 2);
    ctx.fill();
    
    // Nose - bulbous
    ctx.fillRect(centerX - 4 + shift, centerY - 8 + jitter, 8, 6);
    
    // Body - hunched
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 12 + jitter, 22, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Arms - long
    ctx.fillRect(centerX - 28 + shift, centerY + 4 + jitter, 6, 24);
    ctx.fillRect(centerX + 22 + shift, centerY + 4 + jitter, 6, 24);
    
    // Legs
    ctx.fillRect(centerX - 14 + shift, centerY + 38 + jitter, 10, 16);
    ctx.fillRect(centerX + 4 + shift, centerY + 38 + jitter, 10, 16);
    
    // Eyes
    ctx.fillStyle = '#ffff00';
    ctx.fillRect(centerX - 6 + shift, centerY - 16 + jitter, 4, 4);
    ctx.fillRect(centerX + 2 + shift, centerY - 16 + jitter, 4, 4);
}

function drawSlime(ctx, centerX, centerY, shift, jitter) {
    // Gelatinous
    ctx.fillStyle = 'rgba(100, 200, 100, 0.8)';
    
    // Main body - gooey
    ctx.beginPath();
    ctx.ellipse(centerX + shift, centerY + 8 + jitter, 20, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Internal organs - visible
    ctx.fillStyle = 'rgba(150, 255, 100, 0.6)';
    ctx.beginPath();
    ctx.ellipse(centerX - 6 + shift, centerY + 4 + jitter, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(centerX + 6 + shift, centerY + 12 + jitter, 5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Eyes
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(centerX - 8 + shift, centerY - 6 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 8 + shift, centerY - 6 + jitter, 3, 0, Math.PI * 2);
    ctx.fill();
    
    // Shine effect
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.beginPath();
    ctx.ellipse(centerX - 8 + shift, centerY - 10 + jitter, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
}

function drawStatue(ctx, centerX, centerY, shift, jitter) {
    // Stone statue
    ctx.fillStyle = '#a9a9a9';
    
    // Head - blocky
    ctx.fillRect(centerX - 12 + shift, centerY - 24 + jitter, 24, 20);
    
    // Body - large and imposing
    ctx.fillRect(centerX - 20 + shift, centerY + 2 + jitter, 40, 36);
    
    // Arms - raised or by sides
    ctx.fillRect(centerX - 28 + shift, centerY + 4 + jitter, 8, 24);
    ctx.fillRect(centerX + 20 + shift, centerY + 4 + jitter, 8, 24);
    
    // Legs - sturdy
    ctx.fillRect(centerX - 16 + shift, centerY + 36 + jitter, 12, 18);
    ctx.fillRect(centerX + 4 + shift, centerY + 36 + jitter, 12, 18);
    
    // Stone cracks
    ctx.strokeStyle = '#787878';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(centerX - 12 + shift, centerY + 4 + jitter);
    ctx.lineTo(centerX + 12 + shift, centerY + 4 + jitter);
    ctx.stroke();
    
    // Dead eyes
    ctx.fillStyle = '#4a4a4a';
    ctx.fillRect(centerX - 6 + shift, centerY - 18 + jitter, 4, 4);
    ctx.fillRect(centerX + 2 + shift, centerY - 18 + jitter, 4, 4);
}

function drawEnemyByType(ctx, enemyType, centerX, centerY, shift, jitter) {
    switch(enemyType) {
        // Demon Castle & Special Bosses
        case 'igris':
            drawIgris(ctx, centerX, centerY, shift, jitter);
            break;
        case 'vulcan':
            drawVulcan(ctx, centerX, centerY, shift, jitter);
            break;
        case 'metus':
            drawMetus(ctx, centerX, centerY, shift, jitter);
            break;
        case 'baran':
            drawBaran(ctx, centerX, centerY, shift, jitter);
            break;
        // Main Story Bosses
        case 'kasaka':
            drawKasaka(ctx, centerX, centerY, shift, jitter);
            break;
        case 'spider':
            drawSpider(ctx, centerX, centerY, shift, jitter);
            break;
        case 'hwang':
            drawHwang(ctx, centerX, centerY, shift, jitter);
            break;
        case 'tae_shik':
            drawTaeShik(ctx, centerX, centerY, shift, jitter);
            break;
        case 'bear':
            drawBear(ctx, centerX, centerY, shift, jitter);
            break;
        case 'baruka':
            drawBaruka(ctx, centerX, centerY, shift, jitter);
            break;
        case 'ant_king':
            drawAntKing(ctx, centerX, centerY, shift, jitter);
            break;
        case 'ant':
            drawAnt(ctx, centerX, centerY, shift, jitter);
            break;
        case 'groctar':
            drawGroctar(ctx, centerX, centerY, shift, jitter);
            break;
        case 'giant':
            drawGiant(ctx, centerX, centerY, shift, jitter);
            break;
        case 'legia':
            drawLegia(ctx, centerX, centerY, shift, jitter);
            break;
        case 'thomas':
            drawThomas(ctx, centerX, centerY, shift, jitter);
            break;
        case 'rakan':
            drawRakan(ctx, centerX, centerY, shift, jitter);
            break;
        case 'sillad':
            drawSillad(ctx, centerX, centerY, shift, jitter);
            break;
        case 'kargalgan':
            drawKargalgan(ctx, centerX, centerY, shift, jitter);
            break;
        case 'tusk':
            drawTusk(ctx, centerX, centerY, shift, jitter);
            break;
        case 'balragos':
            drawBalragos(ctx, centerX, centerY, shift, jitter);
            break;
        case 'kamish':
            drawKamish(ctx, centerX, centerY, shift, jitter);
            break;
        case 'glacior':
            drawGlacior(ctx, centerX, centerY, shift, jitter);
            break;
        case 'voidrend':
            drawVoidrend(ctx, centerX, centerY, shift, jitter);
            break;
        // Regular enemy types
        case 'knight':
            drawKnight(ctx, centerX, centerY, shift, jitter);
            break;
        case 'goblin':
            drawGoblin(ctx, centerX, centerY, shift, jitter);
            break;
        case 'orc':
            drawOrc(ctx, centerX, centerY, shift, jitter);
            break;
        case 'dragon':
            drawDragon(ctx, centerX, centerY, shift, jitter);
            break;
        case 'wyvern':
            drawWyvern(ctx, centerX, centerY, shift, jitter);
            break;
        case 'golem':
            drawGolem(ctx, centerX, centerY, shift, jitter);
            break;
        case 'beetle':
            drawBeetle(ctx, centerX, centerY, shift, jitter);
            break;
        case 'serpent':
            drawSerpent(ctx, centerX, centerY, shift, jitter);
            break;
        case 'wolf':
            drawWolf(ctx, centerX, centerY, shift, jitter);
            break;
        case 'demon':
            drawDemon(ctx, centerX, centerY, shift, jitter);
            break;
        case 'deity':
            drawDeity(ctx, centerX, centerY, shift, jitter);
            break;
        case 'troll':
            drawTroll(ctx, centerX, centerY, shift, jitter);
            break;
        case 'slime':
            drawSlime(ctx, centerX, centerY, shift, jitter);
            break;
        case 'statue':
            drawStatue(ctx, centerX, centerY, shift, jitter);
            break;
        case 'beast':
            drawDemon(ctx, centerX, centerY, shift, jitter);
            break;
        case 'elf':
            drawOrc(ctx, centerX, centerY, shift, jitter);
            break;
        default:
            // Generic fallback
            const bodyColor = '#2d4a22';
            const glowColor = 'rgba(255, 78, 96, 0.22)';
            ctx.fillStyle = glowColor;
            ctx.beginPath();
            ctx.arc(centerX, centerY, 34, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = bodyColor;
            ctx.beginPath();
            ctx.ellipse(centerX + shift, centerY + 15 + jitter, 20, 25, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#4a5d3a';
            ctx.beginPath();
            ctx.arc(centerX + shift, centerY - 15 + jitter, 14, 0, Math.PI * 2);
            ctx.fill();
    }
}

function drawBattleModel(type, canvasId = null, enemyNameOverride = null) {
    const canvas = canvasId ? document.getElementById(canvasId) : document.getElementById(`${type}-avatar`);
    if (!canvas || !(canvas instanceof HTMLCanvasElement)) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const state = gameState.battle?.model2D?.[type] || {action: 'idle', timer: 0};
    const w = canvas.width;
    const h = canvas.height;

    const centerX = w / 2;
    const centerY = h / 2 + 8;

    const shift = state.action === 'attack' ? 8 : state.action === 'hit' ? -4 : 0;
    const jitter = state.action === 'hit' ? Math.random() * 2 : 0;
    const stance = state.action === 'attack' ? -8 : 0;

    // Background, atmosphere
    ctx.clearRect(0, 0, w, h);

    // Shadow pool
    ctx.fillStyle = 'rgba(8, 8, 12, 0.5)';
    ctx.beginPath();
    ctx.ellipse(centerX, centerY + 55, 48, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    if (type === 'player') {
        // Subtle shadow pool remains, but no solid canvas background or aura stroke
        // Neon blue highlight when in attack state
        if (state.action === 'attack') {
            ctx.strokeStyle = 'rgba(60, 180, 255, 0.65)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(centerX, centerY + 2, 44, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Legs
        ctx.fillStyle = '#000000';
        ctx.fillRect(centerX - 10 + shift, centerY + 40 + jitter, 8, 30);
        ctx.fillRect(centerX + 2 + shift, centerY + 40 + jitter, 8, 30);

        // Boots
        ctx.fillStyle = '#0b0b0b';
        ctx.fillRect(centerX - 12 + shift, centerY + 68 + jitter, 12, 8);
        ctx.fillRect(centerX + 6 + shift, centerY + 68 + jitter, 12, 8);

        // Coat
        ctx.fillStyle = '#0f1115';
        ctx.beginPath();
        ctx.moveTo(centerX - 22 + shift, centerY + 12 + jitter);
        ctx.lineTo(centerX + 22 + shift, centerY + 12 + jitter);
        ctx.lineTo(centerX + 18 + shift, centerY + 55 + jitter);
        ctx.lineTo(centerX + 7 + shift, centerY + 72 + jitter);
        ctx.lineTo(centerX - 7 + shift, centerY + 72 + jitter);
        ctx.lineTo(centerX - 18 + shift, centerY + 55 + jitter);
        ctx.closePath();
        ctx.fill();

        // Coat inner (white t-shirt)
        ctx.fillStyle = '#dbe6f2';
        ctx.fillRect(centerX - 9 + shift, centerY + 16 + jitter, 18, 28);

        // Hands in pockets
        ctx.fillStyle = '#f2d9c5';
        ctx.fillRect(centerX - 13 + shift, centerY + 22 + jitter, 5, 7);
        ctx.fillRect(centerX + 8 + shift, centerY + 22 + jitter, 5, 7);

        // Neck
        ctx.fillStyle = '#f2d9c5';
        ctx.fillRect(centerX - 4 + shift, centerY - 4 + jitter, 8, 8);

        // Head
        ctx.fillStyle = '#f2d9c5';
        ctx.beginPath();
        ctx.arc(centerX + shift, centerY - 18 + jitter, 14, 0, Math.PI * 2);
        ctx.fill();

        // Hair
        ctx.fillStyle = '#070707';
        ctx.beginPath();
        const hairPoints = [
            {x: centerX - 18 + shift, y: centerY - 24 + jitter},
            {x: centerX - 24 + shift, y: centerY - 40 + jitter},
            {x: centerX - 12 + shift, y: centerY - 35 + jitter},
            {x: centerX - 6 + shift, y: centerY - 50 + jitter},
            {x: centerX + 2 + shift, y: centerY - 38 + jitter},
            {x: centerX + 9 + shift, y: centerY - 54 + jitter},
            {x: centerX + 16 + shift, y: centerY - 40 + jitter},
            {x: centerX + 22 + shift, y: centerY - 32 + jitter},
            {x: centerX + 18 + shift, y: centerY - 20 + jitter},
            {x: centerX + 14 + shift, y: centerY - 25 + jitter},
            {x: centerX + 8 + shift, y: centerY - 24 + jitter},
            {x: centerX + 3 + shift, y: centerY - 22 + jitter},
            {x: centerX - 5 + shift, y: centerY - 22 + jitter},
            {x: centerX - 10 + shift, y: centerY - 20 + jitter},
        ];
        ctx.moveTo(hairPoints[0].x, hairPoints[0].y);
        hairPoints.slice(1).forEach(p => ctx.lineTo(p.x, p.y));
        ctx.closePath();
        ctx.fill();

        // Eye 1 (left normal)
        const eyeY = centerY - 18 + jitter;
        ctx.fillStyle = '#9acedf';
        ctx.fillRect(centerX - 7 + shift, eyeY, 4, 5);
        ctx.fillStyle = '#000';
        ctx.fillRect(centerX - 6 + shift, eyeY + 1, 2, 2);

        // Eye 2 (right lightning)
        const rightEyeX = centerX + 5 + shift;
        ctx.fillStyle = '#8fcfff';
        ctx.fillRect(rightEyeX, eyeY, 4, 5);
        ctx.fillStyle = '#000';
        ctx.fillRect(rightEyeX + 1, eyeY + 1, 2, 2);

        // Lightning shard on right eye
        ctx.strokeStyle = '#9ef7ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(rightEyeX + 2, eyeY + 1);
        ctx.lineTo(rightEyeX + 8, eyeY - 3);
        ctx.lineTo(rightEyeX + 6, eyeY + 2);
        ctx.lineTo(rightEyeX + 10, eyeY + 1);
        ctx.stroke();

        // Mouth
        ctx.strokeStyle = '#481f1a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(centerX - 4 + shift, centerY - 9 + jitter);
        ctx.lineTo(centerX + 4 + shift, centerY - 7 + jitter);
        ctx.stroke();

        // Special glow line on one face side
        ctx.strokeStyle = 'rgba(119, 218, 255, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(centerX + 1 + shift, centerY - 29 + jitter);
        ctx.lineTo(centerX + 8 + shift, centerY - 16 + jitter);
        ctx.stroke();

        // Attack action flashing fangs and aura
        if (state.action === 'attack') {
            ctx.fillStyle = 'rgba(16, 208, 255, 0.25)';
            ctx.beginPath();
            ctx.arc(centerX, centerY + 2, 45, 0, Math.PI * 2);
            ctx.fill();
        }
    } else {
        // Draw enemy by type
        const enemyName = enemyNameOverride || gameState.battle?.currentEnemy?.name || 'generic';
        const enemyType = getEnemyType(enemyName);
        
        // Draw shadow/glow
        ctx.fillStyle = 'rgba(255, 78, 96, 0.22)';
        ctx.beginPath();
        ctx.arc(centerX, centerY, 34, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw enemy based on type
        drawEnemyByType(ctx, enemyType, centerX, centerY, shift, jitter);
        
        // Attack glow
        if (state.action === 'attack') {
            ctx.strokeStyle = '#ffff00';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(centerX, centerY, 40, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
}

function renderBattleModel(type) {
    drawBattleModel(type);
}

function startBattleModelLoop() {
    if (!gameState.battle) return;
    if (!gameState.battle.model2D) {
        gameState.battle.model2D = {
            player: { action: 'idle', timer: 0 },
            enemy: { action: 'idle', timer: 0 },
            loopId: null,
            lastUpdateTime: 0
        };
    }
    if (gameState.battle.model2D.loopId) return;

    let lastTime = performance.now();
    const UPDATE_INTERVAL = 16; // ~60fps, adjust for performance (higher = less frequent updates)

    function loop(now) {
        // Guard: stop loop if battle ended
        if (!gameState.battle || !gameState.battle.model2D) {
            return;
        }
        
        const dt = now - lastTime;
        lastTime = now;

        // Only update model state at interval to reduce calculation overhead
        if (now - gameState.battle.model2D.lastUpdateTime >= UPDATE_INTERVAL) {
            gameState.battle.model2D.lastUpdateTime = now;
            
            ['player', 'enemy'].forEach(type => {
                const model = gameState.battle.model2D[type];
                if (!model) return;
                if (model.timer > 0) {
                    model.timer = Math.max(0, model.timer - dt);
                    if (model.timer === 0) {
                        model.action = 'idle';
                    }
                }
            });
        }

        renderBattleModel('player');
        renderBattleModel('enemy');

        if (gameState.battle.inPromotionDungeon && Array.isArray(gameState.battle.currentEnemies) && gameState.battle.currentEnemies.length > 1) {
            gameState.battle.currentEnemies.forEach((enemyEntry, index) => {
                drawBattleModel('enemy', `enemy-avatar-${index}`, enemyEntry.name);
            });
        }

        gameState.battle.model2D.loopId = requestAnimationFrame(loop);
    }

    gameState.battle.model2D.loopId = requestAnimationFrame(loop);
}

function stopBattleModelLoop() {
    if (!gameState.battle?.model2D?.loopId) return;
    cancelAnimationFrame(gameState.battle.model2D.loopId);
    gameState.battle.model2D.loopId = null;
}

// Perform attack action
function performAttack() {
    if (!gameState.battle.isInBattle || !gameState.battle.currentEnemy) return;
    const currentActor = (gameState.battle.turnQueue || [])[gameState.battle.currentTurnIndex];
    if (!(gameState.doubleDungeon && gameState.doubleDungeon.inProgress)) {
        if (!currentActor || currentActor.type !== 'player') {
            addBattleLog('⏳ Chưa phải lượt bạn.');
            return;
        }
    }

    // Prevent duplicate input while animation runs
    setBattleButtonsEnabled(false);
    triggerEntityEffect('player', 'anim-attack');

    const enemy = gameState.battle.currentEnemy;
    const enemyCenter = getEntityCenter('enemy');

    // Brief animation delay before applying damage
    const attackDelay = 220 / (gameState.battle.speed || 1);
    setTimeout(() => {
        // Apply any active status effects on the enemy before attacking
        processEnemyStatusEffects();
        if (!gameState.battle.isInBattle || !gameState.battle.currentEnemy) {
            setBattleButtonsEnabled(true);
            return;
        }

        const player = gameState.player;
        const playerStats = getPlayerCombatStats();

        // Calculate damage using existing damage formula
        let damageType = 'physical';
        const weapon = gameState.player.equipment?.weapon;
        if (weapon && weapon.standardDamage) {
            damageType = 'standard';
        }
        const damageResult = calculateDamage(
            { STR: playerStats.STR, PER: playerStats.PER, ATK: playerStats.ATK },
            { Armor: enemy.Armor || 0, MagicResistance: enemy.MagicResistance || 0 },
            damageType
        );

        // Dodge check for enemy by AGI
        const enemyAgi = getEntityAgi(enemy);
        if (rollDodge(enemyAgi)) {
            addBattleLog(`🌀 ${enemy.name} né được đòn!`);
            showFloatingDamage(enemyCenter.x, enemyCenter.y, 'MISS', '#9df4ff');
            updateBattleDisplay();
            setTimeout(() => {
                endBattleTurn();
                setBattleButtonsEnabled(true);
            }, 450);
            return;
        }

        // Apply player damage multipliers (e.g., Monarch's Domain)
        let damage = damageResult.damage;
        if (gameState.battle.playerDamageMultiplier) {
            damage = Math.ceil(damage * gameState.battle.playerDamageMultiplier);
        }

        // Weakness/Shield handling
        const playerElement = gameState.player.element || 'Physical';
        if (enemy.weakness && enemy.weakness === playerElement) {
            damage = Math.ceil(damage * 1.25);
            addBattleLog(`⚡ Khắc chế yếu điểm ${enemy.weakness}!`);
        }
        if (enemy.shield && enemy.shield > 0) {
            const blocked = Math.min(enemy.shield, damage);
            damage = Math.max(0, damage - blocked);
            enemy.shield -= blocked;
            addBattleLog(`🛡️ Lượng khiên địch giảm ${blocked} sát thương (còn ${enemy.shield}).`);
        }

        enemy.hp -= damage;
        const passiveBonus = applyPlayerLevel100StandardStrikeBonus(damage, enemy, enemyCenter);

        // Attack log
        let logMsg = `⚔️ Bạn tấn công: ${damage} sát thương`;
        if (passiveBonus) {
            logMsg += ` +${passiveBonus} chuẩn`;
        }
        if (damageResult.isCrit) {
            logMsg += ` 💥 CRITICAL!`;
        }
        addBattleLog(logMsg);

        // Play hit VFX on enemy
        const isMultiEnemy = gameState.battle.inPromotionDungeon && Array.isArray(gameState.battle.currentEnemies) && gameState.battle.currentEnemies.length > 1;
        if (!isMultiEnemy) {
            triggerEntityEffect('enemy', 'anim-hit');
        }
        showHitFlash(enemyCenter.x, enemyCenter.y);
        
        // Calculate damage display position (on top of avatar)
        let damageEl = document.getElementById('enemy-avatar');
        if (isMultiEnemy) {
            const targetIndex = gameState.battle.currentTargetIndex || 0;
            damageEl = document.getElementById(`enemy-avatar-${targetIndex}`);
        }
        const damageY = enemyCenter.y - 100;
        showFloatingDamage(enemyCenter.x, damageY, `-${damage}`, damageType, damageResult.isCrit);

        // Apply on-hit effects (poison/bleed/stun/armor bonus) from equipment
        const equipBonus = getEquipmentBonuses();
        equipBonus.onHitEffects.forEach(effect => {
            if (Math.random() < (effect.chance || 0)) {
                gameState.battle.enemyStatus = gameState.battle.enemyStatus || [];
                gameState.battle.enemyStatus.push({ ...effect });
                addBattleLog(`🧪 Địch dính hiệu ứng ${effect.type} (${effect.duration || '??'} lượt)`);
            }
        });

        // Apply armor-based damage bonus (special weapon)
        const armorBonus = equipBonus.onHitEffects.find(e => e.type === 'armor' && e.multiplier);
        if (armorBonus && enemy.EnemyDefense > 0) {
            const bonusVal = Math.ceil(damage * (armorBonus.multiplier - 1));
            damage += bonusVal;
            addBattleLog(`⚔️ Tăng sát thương do đối thủ mặc giáp (${Math.round((armorBonus.multiplier-1)*100)}%)`);
        }

        if (enemy.hp <= 0) {
            updateBattleDisplay();
            handleBattleVictory();
            setBattleButtonsEnabled(true);
            return;
        }

        updateBattleDisplay();
        if (isMultiEnemy) {
            animateEnemyTargetHit(gameState.battle.currentTargetIndex);
        }

        const endDelay = 450 / (gameState.battle.speed || 1);
        setTimeout(() => {
            endBattleTurn();
            setBattleButtonsEnabled(true);
        }, endDelay);
    }, attackDelay);
}

// Create skill tree modal (main UI, shows all owned/locked skills)
function openSkillTreeModal() {
    let modal = document.getElementById('skill-tree-modal');
    if (!modal) modal = createSkillTreeModal();

    refreshSkillUnlocks();
    updateSkillTreeDisplay();

    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function createSkillTreeModal() {
    const modal = document.createElement('div');
    modal.id = 'skill-tree-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="skill-tree-panel">
            <button class="status-close" id="close-skill-tree">×</button>
            <div class="status-title">KỸ NĂNG</div>
            <div class="skill-xp-row">
                <div class="skill-xp-label">EXP: <span id="skill-xp-text">0/0</span></div>
                <div class="skill-xp-bar"><div class="skill-xp-fill" id="skill-xp-fill"></div></div>
            </div>
            <div class="skill-tabs">
                <div class="skill-tab active" data-tab="passive">Passive</div>
                <div class="skill-tab" data-tab="active">Active</div>
                <div class="skill-tab" data-tab="job">Job</div>
            </div>
            <div class="skill-list" id="skill-tree-list"></div>
            <div class="skill-footer">Rune Stones: <span id="rune-stone-count">0</span></div>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('close-skill-tree').addEventListener('click', () => {
        modal.classList.add('hidden');
        document.getElementById('modal-overlay').classList.add('hidden');
    });

    const panel = modal.querySelector('.skill-tree-panel');
    panel.addEventListener('click', e => e.stopPropagation());

    modal.querySelectorAll('.skill-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            modal.querySelectorAll('.skill-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            updateSkillTreeDisplay();
        });
    });

    return modal;
}

function updateSkillTreeDisplay() {
    const container = document.getElementById('skill-tree-list');
    if (!container) return;

    const activeTab = document.querySelector('.skill-tab.active');
    const tab = activeTab ? activeTab.getAttribute('data-tab') : 'passive';

    const runeCountEl = document.getElementById('rune-stone-count');
    if (runeCountEl) runeCountEl.textContent = gameState.resources.runeStones;

    const xpTextEl = document.getElementById('skill-xp-text');
    const xpFillEl = document.getElementById('skill-xp-fill');
    const level = gameState.player.level;
    const currentExp = gameState.resources.exp;
    const nextThreshold = getExpThreshold(level);
    if (xpTextEl) xpTextEl.textContent = `${currentExp}/${nextThreshold}`;
    if (xpFillEl) xpFillEl.style.width = `${Math.min(100, Math.floor((currentExp / nextThreshold) * 100))}%`;

    const unlocked = gameState.player.skillsUnlocked;

    const skills = skillDefinitions[tab] || [];
    container.innerHTML = skills.map(skill => {
        const isUnlocked = hasSkill(skill.id);
        let unlockText = '';

        if (isUnlocked) {
            unlockText = 'Đã mở khóa';
        } else if (skill.unlockType === 'promotion') {
            unlockText = gameState.player.promoted ? 'Mở khi đạt level tương ứng' : 'Mở sau khi chuyển chức';
        } else if (skill.unlockType === 'job' && skill.unlockLevel) {
            unlockText = `Mở khi Lv ${skill.unlockLevel}`;
        } else if (skill.unlockType === 'rune') {
            unlockText = `Mở bằng Rune (${skill.runeCost || 1})`;
        } else if (skill.unlockLevel) {
            unlockText = `Mở khi Lv ${skill.unlockLevel}`;
        } else {
            unlockText = 'Chưa mở';
        }

        const canUnlock = !isUnlocked && tab === 'active' && skill.unlockType === 'rune' && gameState.resources.runeStones >= (skill.runeCost || 1);
        const unlockButton = canUnlock ? `<button class="skill-unlock" data-skill="${skill.id}">Unlock (${skill.runeCost || 1} Rune)</button>` : '';

        const icon = getSkillIcon(skill);
        const levelBadge = !isUnlocked && skill.unlockLevel ? `<span class="skill-badge level">Lv ${gameState.player.level}/${skill.unlockLevel}</span>` : '';
        const progressBar = !isUnlocked && skill.unlockLevel ? `<div class="skill-progress"><div class="skill-progress-fill" style="width: ${Math.min(100, Math.floor((gameState.player.level / skill.unlockLevel) * 100))}%;"></div></div>` : '';

        return `
            <div class="skill-entry ${isUnlocked ? 'unlocked' : 'locked'}">
                <div class="skill-header">
                    <div class="skill-icon">${icon}</div>
                    <div class="skill-name">${skill.name}</div>
                </div>
                <div class="skill-desc">${skill.description}</div>
                <div class="skill-status">${unlockText} ${levelBadge}</div>
                ${progressBar}
                ${unlockButton}
            </div>
        `;
    }).join('');

    // Attach unlock button listeners
    container.querySelectorAll('.skill-unlock').forEach(btn => {
        btn.addEventListener('click', () => {
            const skillId = btn.getAttribute('data-skill');
            unlockActiveSkill(skillId);
        });
    });
}

function unlockActiveSkill(skillId) {
    const skill = skillDefinitions.active.find(s => s.id === skillId);
    if (!skill) return;
    const cost = skill.runeCost || 1;
    if (gameState.resources.runeStones < cost) {
        alert('🔮 Không đủ Rune Stone!');
        return;
    }
    gameState.resources.runeStones -= cost;
    unlockSkill(skillId);
    updateDisplay();
    updateSkillTreeDisplay();
    alert(`✅ Đã mở khóa kỹ năng: ${skill.name}`);
}

// Close skill tree modal (use overlay close)
function closeSkillTreeModal() {
    const modal = document.getElementById('skill-tree-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

// Update the battle skill selection to show unlocked active/job skills
function updateSkillSelectionDisplay() {
    const container = document.getElementById('skills-grid');
    if (!container) return;

    // Check if skills are locked (in Double Dungeon)
    if (gameState.battle.jobSkillsLocked) {
        container.innerHTML = `<div class="skill-item" style="color: #ff0000; font-weight: bold; padding: 20px;">❌ JOB SKILL BỊ KHÓA TRONG DOUBLE DUNGEON!</div>`;
        return;
    }

    const skillIds = getUnlockedBattleSkills();
    if (!skillIds.length) {
        container.innerHTML = `<div class="skill-item">Bạn chưa sở hữu Kỹ năng nào.</div>`;
        return;
    }

    const playerMp = gameState.player.mp;
    container.innerHTML = skillIds.map(id => {
        const skill = [...skillDefinitions.active, ...skillDefinitions.job].find(s => s.id === id);
        if (!skill) return '';

        const canUse = playerMp >= (skill.mpCost || 0);
        return `
            <div class="skill-item">
                <button class="skill-btn" data-skill="${skill.id}" ${!canUse ? 'disabled' : ''}>
                    <div class="skill-icon">✨</div>
                    <div class="skill-name">${skill.name}</div>
                    <div class="skill-desc">${skill.description}</div>
                    ${skill.mpCost ? `<div class="skill-cost">MP: ${skill.mpCost}</div>` : ''}
                    ${!canUse ? `<div class="skill-note">Không đủ MP</div>` : ''}
                </button>
            </div>
        `;
    }).join('');

    // bind buttons
    container.querySelectorAll('.skill-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const skillId = btn.getAttribute('data-skill');
            selectSkill(skillId);
        });
    });
}

// Ensure skills stay in sync when opening battle
function openSkillSelection() {
    if (!gameState.battle.isInBattle) return;

    // Check if skills are locked
    if (gameState.battle.jobSkillsLocked) {
        alert('❌ SKILL bị khóa trong Double Dungeon!');
        return;
    }

    let modal = document.getElementById('skill-selection-modal');
    if (!modal) {
        modal = createSkillSelectionModal();
    }
    refreshSkillUnlocks();
    updateSkillSelectionDisplay();
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function createSkillSelectionModal() {
    const modal = document.createElement('div');
    modal.id = 'skill-selection-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="battle-panel">
            <button class="status-close" id="close-skill-selection-panel">×</button>
            <div class="status-title">KỸ NĂNG</div>
            <div class="skill-selection-instructions">Chọn kỹ năng bạn muốn sử dụng.</div>
            <div class="skills-grid" id="skills-grid"></div>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('close-skill-selection-panel').addEventListener('click', closeSkillSelection);

    const panel = modal.querySelector('.battle-panel');
    panel.addEventListener('click', e => e.stopPropagation());

    return modal;
}

// Close skill selection modal
function closeSkillSelection() {
    const modal = document.getElementById('skill-selection-modal');
    if (modal) modal.classList.add('hidden');

    // Only hide overlay if there are no other open modals
    const anyOpen = Array.from(document.querySelectorAll('.modal')).some(m => !m.classList.contains('hidden'));
    if (!anyOpen) {
        document.getElementById('modal-overlay').classList.add('hidden');
    }
}

// Select and use a skill
function selectSkill(skillId) {
    if (!gameState.battle.isInBattle || !gameState.battle.currentEnemy) return;

    const allSkills = [...skillDefinitions.active, ...skillDefinitions.job];
    const skill = allSkills.find(s => s.id === skillId);
    if (!skill) return;

    const player = gameState.player;
    if (skill.mpCost) {
        if (player.mp < skill.mpCost) {
            alert('❌ Không đủ MP!');
            return;
        }
        player.mp -= skill.mpCost;
    }

    // Play skill animation
    playSkillAnimation(skillId, 'player');

    // Play skill attack effects
    triggerEntityEffect('player', 'anim-attack');
    const enemyCenter = getEntityCenter('enemy');

    // Apply skill effects (basic implementation)
    const enemy = gameState.battle.currentEnemy;
    const playerStats = getPlayerCombatStats();
    const enemyInitialHp = enemy.hp;

    // Determine damage type based on skill
    let damageType = 'physical'; // default
    if (['rulers_authority', 'dragons_fear'].includes(skillId)) {
        damageType = 'magic';
    } else if (['shadow_exchange', 'void_strike'].includes(skillId)) {
        damageType = 'standard';
    }

    const baseDamage = calculateDamage(
        { STR: playerStats.STR, PER: playerStats.PER, ATK: playerStats.ATK },
        { Armor: enemy.Armor || 0, MagicResistance: enemy.MagicResistance || 0 },
        damageType
    ).damage;

    let damage = baseDamage;
    if (gameState.battle.playerDamageMultiplier) {
        damage = Math.ceil(damage * gameState.battle.playerDamageMultiplier);
    }
    let logExtra = '';

    const enemyAgi = getEntityAgi(enemy);
    const willDodge = rollDodge(enemyAgi);
    if (willDodge && ['bloodlust','quicksilver','mutilation','dagger_rush'].includes(skill.id)) {
        addBattleLog(`🌀 ${enemy.name} né được kỹ năng ${skill.name}!`);
        showFloatingDamage(enemyCenter.x, enemyCenter.y, 'MISS', '#9df4ff');
        updateBattleDisplay();
        closeSkillSelection();
        setTimeout(() => {
            if (!gameState.battle.isInBattle || enemy.hp <= 0) return;
            enemyCounterAttack();
        }, 1000);
        return;
    }

    if (skill.id === 'bloodlust') {
        damage = Math.floor(baseDamage * 1.5);
        logExtra = ' (Bloodlust)';
        // Additional VFX for enemy
        playSkillAnimation('bloodlust', 'enemy');
    } else if (skill.id === 'quicksilver') {
        // Two quick strikes
        damage = Math.floor(baseDamage * 0.75);
        for (let i = 0; i < 2; i++) {
            enemy.hp -= damage;
            addBattleLog(`⚡ ${skill.name} (${i + 1}/2): ${damage} sát thương`);
            if (enemy.hp <= 0) break;
        }
        closeSkillSelection();
        const quicksilverDamage = enemyInitialHp - enemy.hp;
        applyPlayerLevel100StandardStrikeBonus(quicksilverDamage, enemy, enemyCenter);
        if (enemy.hp <= 0) {
            handleBattleVictory();
            return;
        }
        updateBattleDisplay();
        const quicksilverDelay = 1000 / (gameState.battle.speed || 1);
        setTimeout(() => {
            if (!gameState.battle.isInBattle || enemy.hp <= 0) return;
            enemyCounterAttack();
        }, quicksilverDelay);
        return;
    } else if (skill.id === 'mutilation') {
        damage = Math.floor(baseDamage * 2.5);
        playSkillAnimation('mutilation', 'enemy');
    } else if (skill.id === 'dagger_rush') {
        damage = Math.floor(baseDamage * 0.7);
        // apply 3 hits
        for (let i = 0; i < 3; i++) {
            enemy.hp -= damage;
            addBattleLog(`✨ ${skill.name} (${i + 1}/3): ${damage} sát thương`);
            if (enemy.hp <= 0) break;
        }
        closeSkillSelection();
        const daggerRushDamage = enemyInitialHp - enemy.hp;
        const daggerRushBonus = applyPlayerLevel100StandardStrikeBonus(daggerRushDamage, enemy, enemyCenter);
        if (enemy.hp <= 0) {
            handleBattleVictory();
            return;
        }
        updateBattleDisplay();
        const daggerRushDelay = 1000 / (gameState.battle.speed || 1);
        setTimeout(() => {
            if (!gameState.battle.isInBattle || enemy.hp <= 0) return;
            enemyCounterAttack();
        }, daggerRushDelay);
        return;
    } else if (skill.id === 'stealth') {
        playSkillAnimation('stealth', 'player');
        gameState.battle.stealthActive = true;
        addBattleLog(`🕵️‍♂️ ${skill.name}: Bạn tránh được cú đánh tiếp theo!`);
        updateBattleDisplay();
        closeSkillSelection();
        return;
    } else if (skill.id === 'rulers_authority') {
        playSkillAnimation('rulers_authority', 'player');
        playSkillAnimation('rulers_authority', 'enemy');
        gameState.battle.enemyDamageMultiplier = 0.7;
        gameState.battle.enemyDamageBuffTurns = 3;
        addBattleLog(`👑 ${skill.name}: Giảm sát thương địch trong 3 lượt.`);
        updateBattleDisplay();
        closeSkillSelection();
        return;
    } else if (skill.id === 'dragons_fear') {
        // Reduce enemy damage for a few turns
        playSkillAnimation('dragons_fear', 'player');
        playSkillAnimation('dragons_fear', 'enemy');
        gameState.battle.enemyDamageMultiplier = 0.75;
        gameState.battle.enemyDamageBuffTurns = 3;
        addBattleLog(`🐉 ${skill.name}: Kẻ địch dính hiệu ứng, giảm sát thương trong 3 lượt.`);
        updateBattleDisplay();
        closeSkillSelection();
        return;
    } else if (skill.id === 'shadow_extraction') {
        playSkillAnimation('shadow_extraction', 'player');
        const commanders = gameState.commanders || [];
        if (commanders.length === 0) {
            addBattleLog(`👥 ${skill.name}: Không có tướng lĩnh bóng tối để triệu hồi!`);
            updateBattleDisplay();
            closeSkillSelection();
            return;
        }

        openShadowExtractionModal();
        return;
    } else if (skill.id === 'shadow_preservation') {
        playSkillAnimation('shadow_preservation', 'player');
        // Recall all shadow soldiers
        if (gameState.battle.shadowSoldiers && gameState.battle.shadowSoldiers.length > 0) {
            const recalledNames = gameState.battle.shadowSoldiers.map(s => s.name).join(', ');
            gameState.battle.shadowSoldiers = [];
            addBattleLog(`🛡️ ${skill.name}: ${recalledNames} được thu hồi về bóng tối!`);
        } else {
            addBattleLog(`🛡️ ${skill.name}: Không có lính bóng tối để thu hồi.`);
        }
        updateBattleDisplay();
        closeSkillSelection();
        return;
    } else if (skill.id === 'shadow_exchange') {
        playSkillAnimation('shadow_exchange', 'player');
        playSkillAnimation('shadow_exchange', 'enemy');
        const swap = Math.min(player.hp, enemy.hp);
        player.hp += swap;
        enemy.hp -= swap;
        addBattleLog(`🔄 ${skill.name}: Hoán đổi ${swap} HP với kẻ địch.`);
    } else if (skill.id === 'monarchs_domain') {
        playSkillAnimation('monarchs_domain', 'player');
        gameState.battle.monarchDomainTurns = 3;
        addBattleLog(`👑 ${skill.name}: Tăng sức mạnh và giảm sát thương trong 3 lượt.`);
    } else if (skill.id === 'void_strike') {
        // Single strike with standard damage
        damage = baseDamage;
        enemy.hp -= damage;
        const voidStrikeBonus = applyPlayerLevel100StandardStrikeBonus(damage, enemy, enemyCenter);
        addBattleLog(`🌑 ${skill.name}: ${damage} sát thương chuẩn${voidStrikeBonus ? ` +${voidStrikeBonus} chuẩn` : ''}`);
        showHitFlash(enemyCenter.x, enemyCenter.y);
        
        // Calculate damage display position (on top of avatar)
        const isMultiEnemy = gameState.battle.inPromotionDungeon && Array.isArray(gameState.battle.currentEnemies) && gameState.battle.currentEnemies.length > 1;
        let damageEl = document.getElementById('enemy-avatar');
        if (isMultiEnemy) {
            const targetIndex = gameState.battle.currentTargetIndex || 0;
            damageEl = document.getElementById(`enemy-avatar-${targetIndex}`);
        }
        const damageY = enemyCenter.y - 100;
        showFloatingDamage(enemyCenter.x, damageY, `-${damage}`, damageType, false);
        if (voidStrikeBonus) {
            showFloatingDamage(enemyCenter.x + 12, damageY - 18, `-${voidStrikeBonus}`, 'standard', false);
        }
    }

    enemy.hp -= damage;
    const passiveBonus = applyPlayerLevel100StandardStrikeBonus(damage, enemy, enemyCenter);
    addBattleLog(`✨ ${skill.name}: ${damage} sát thương${logExtra}${passiveBonus ? ` +${passiveBonus} chuẩn` : ''}`);
    showHitFlash(enemyCenter.x, enemyCenter.y);
    
    // Calculate damage display position (on top of avatar)
    const isMultiEnemy = gameState.battle.inPromotionDungeon && Array.isArray(gameState.battle.currentEnemies) && gameState.battle.currentEnemies.length > 1;
    let damageEl = document.getElementById('enemy-avatar');
    if (isMultiEnemy) {
        const targetIndex = gameState.battle.currentTargetIndex || 0;
        damageEl = document.getElementById(`enemy-avatar-${targetIndex}`);
    }
    const damageY = enemyCenter.y - 100;
    showFloatingDamage(enemyCenter.x, damageY, `-${damage}`, damageType, false);
    if (passiveBonus) {
        showFloatingDamage(enemyCenter.x + 12, damageY - 18, `-${passiveBonus}`, 'standard', false);
    }

    closeSkillSelection();

    if (enemy.hp <= 0) {
        handleBattleVictory();
        return;
    }

    updateBattleDisplay();
    const skillEndDelay = 1000 / (gameState.battle.speed || 1);
    setTimeout(() => {
        if (!gameState.battle.isInBattle || enemy.hp <= 0) return;
        enemyCounterAttack();
    }, skillEndDelay);
}

function enemyCounterAttack() {
    const player = gameState.player;
    const enemy = gameState.battle.currentEnemy;

    if (!enemy) return;

    if (gameState.battle.stealthActive) {
        addBattleLog('Bạn tránh được đòn tấn công!');
        gameState.battle.stealthActive = false;
        return;
    }

    triggerEntityEffect('enemy', 'anim-attack');
    const playerCenter = getEntityCenter('player');

    const playerStats = getPlayerCombatStats();

    const playerAgi = getEntityAgi(playerStats);
    if (rollDodge(playerAgi)) {
        addBattleLog('🌀 Bạn né được đòn của ' + enemy.name + '!');
        showFloatingDamage(playerCenter.x, playerCenter.y, 'MISS', '#9df4ff');
        applyPassiveAfterDamage();
        updateBattleDisplay();
        if (!checkPlayerDeath()) {
            document.getElementById('battle-attack-btn').disabled = false;
            document.getElementById('battle-skills-btn').disabled = false;
        }
        return;
    }

    let enemyDamageResult;
    let isBossSkill = false;

    if (enemy.isBoss && Math.random() < 0.35) {
        const bossSkill = getBossSpecialSkill(enemy);
        if (bossSkill) {
            isBossSkill = true;
            enemyDamageResult = calculateDamage(
                { STR: Math.floor(enemy.STR * 0.8), PER: Math.floor(enemy.PER * 0.8), ATK: Math.floor(enemy.ATK * 0.8) },
                { Armor: playerStats.Armor, MagicResistance: playerStats.MagicResistance },
                bossSkill.type || (enemy.damageType || 'physical')
            );
            enemyDamageResult.damage = Math.ceil(enemyDamageResult.damage * (bossSkill.multiplier || 1));
            enemyDamageResult.damageType = bossSkill.type || enemyDamageResult.damageType;
            addBattleLog(`🔥 ${enemy.name} dùng kỹ năng đặc biệt: ${bossSkill.label}! ${bossSkill.flavor}`);
            triggerEntityEffect('enemy', 'anim-attack');
            playSkillAnimation(bossSkill.id, 'enemy');
        }
    }

    let damage = enemyDamageResult.damage;
    if (gameState.battle.enemyDamageMultiplier) {
        damage = Math.ceil(damage * gameState.battle.enemyDamageMultiplier);
    }
    damage = applyPassiveDamageReduction(damage);

    let damageToPlayer = damage;

    // All shadow soldiers absorb damage in sequence
    if (gameState.battle.shadowSoldiers && gameState.battle.shadowSoldiers.length > 0) {
        for (let soldier of gameState.battle.shadowSoldiers) {
            if (soldier.hp > 0 && damageToPlayer > 0) {
                const absorbed = Math.min(soldier.hp, damageToPlayer);
                soldier.hp -= absorbed;
                damageToPlayer -= absorbed;
                addBattleLog(`🛡️ ${soldier.name} hấp thụ ${absorbed} sát thương.`);
                if (soldier.hp <= 0) {
                    // Auto-resurrection: consume 10% max mana to revive soldier
                    const manaCost = Math.floor(gameState.player.maxMp * 0.1);
                    if (gameState.player.mp >= manaCost) {
                        gameState.player.mp -= manaCost;
                        soldier.hp = soldier.maxHp;
                        soldier.resurrectTurns = 0;
                        addBattleLog(`🔄 ${soldier.name} tự động hồi sinh với ${manaCost} MP!`);
                        // Rebuild turn queue to include revived soldier
                        gameState.battle.turnQueue = buildBattleTurnQueue();
                        updateTurnOrderUI();
                    } else {
                        soldier.resurrectTurns = 0;
                        addBattleLog(`☠️ ${soldier.name} bị tiêu diệt! (Không đủ MP để hồi sinh)`);
                        // Rebuild turn queue to remove defeated soldier
                        gameState.battle.turnQueue = buildBattleTurnQueue();
                        updateTurnOrderUI();
                    }
                }
            }
        }
    }

    if (damageToPlayer > 0) {
        player.hp -= damageToPlayer;
        addBattleLog(`💢 ${enemy.name} tấn công: ${damageToPlayer} sát thương`);
        const playerCenter = getEntityCenter('player');
        showHitFlash(playerCenter.x, playerCenter.y);
        showFloatingDamage(playerCenter.x, playerCenter.y, `-${damageToPlayer}`, enemyDamageResult.damageType, enemyDamageResult.isCrit);
    } else {
        addBattleLog(`💢 ${enemy.name} tấn công nhưng bị chặn bởi lính bóng tối!`);
    }

    applyPassiveAfterDamage();

    if (!checkPlayerDeath()) {
        document.getElementById('battle-attack-btn').disabled = false;
        document.getElementById('battle-skills-btn').disabled = false;
    } else {
        document.getElementById('battle-attack-btn').disabled = true;
        document.getElementById('battle-skills-btn').disabled = true;
    }

    // Shadow soldiers turn handling
    if (gameState.battle.shadowSoldiers && gameState.battle.shadowSoldiers.length > 0) {
        gameState.battle.shadowSoldiers.forEach(soldier => {
            if (soldier.hp > 0) {
                soldier.turns -= 1;
                if (soldier.turns <= 0) {
                    soldier.hp = 0;
                    addBattleLog(`⏳ ${soldier.name} đã quay về Vương quốc Bóng Tối!`);
                    // Rebuild turn queue to remove expired soldier
                    gameState.battle.turnQueue = buildBattleTurnQueue();
                    updateTurnOrderUI();
                }
            }
        });
    }

    if (gameState.battle.enemyDamageBuffTurns > 0) {
        gameState.battle.enemyDamageBuffTurns -= 1;
        if (gameState.battle.enemyDamageBuffTurns === 0) {
            gameState.battle.enemyDamageMultiplier = 1;
        }
    }

    if (gameState.battle.shadowSoldiers && gameState.battle.shadowSoldiers.length > 0) {
        gameState.battle.shadowSoldiers.forEach(soldier => {
            if (soldier.turns > 0 && soldier.hp > 0) {
                enemy.hp -= soldier.damage;
                addBattleLog(`👥 ${soldier.name} gây ${soldier.damage} sát thương`);
            }
        });
    }

    if (gameState.battle.shadowRegenTurns > 0) {
        const heal = Math.ceil(gameState.player.maxHp * 0.05);
        gameState.player.hp = Math.min(gameState.player.maxHp, gameState.player.hp + heal);
        addBattleLog(`✨ Shadow Preservation hồi ${heal} HP`);
        gameState.battle.shadowRegenTurns -= 1;
    }

    if (gameState.battle.monarchDomainTurns > 0) {
        gameState.battle.monarchDomainTurns -= 1;
        if (gameState.battle.monarchDomainTurns === 0) {
            gameState.battle.playerDamageMultiplier = 1;
            gameState.battle.enemyDamageMultiplier = 1;
        }
    }

    updateBattleDisplay();
}


// Update profile display
function updateProfileDisplay() {
    try {
        const p = gameState.player;
        
        // Update level directly and safely
        const levelEl = document.getElementById('player-level-name');
        if (levelEl) {
            levelEl.textContent = String(p.level);
        }
        
        // Helper to safely update other elements
        const updateEl = (id, value) => {
            const el = document.getElementById(id);
            if (el) el.textContent = value;
        };
        
        // Job and title on right
        updateEl('player-job', p.awakened ? (p.job + ' (Awakened)') : (p.job || 'None'));
        updateEl('player-title', p.title || 'None');
        // Rank
        updateEl('player-rank', p.rank || 'E');
        
        // HP and MP bars
        const hpPercent = (p.hp / p.maxHp) * 100;
        const mpPercent = (p.mp / p.maxMp) * 100;
        
        const hpFill = document.getElementById('hp-fill');
        const mpFill = document.getElementById('mp-fill');
        if (hpFill) hpFill.style.width = hpPercent + '%';
        if (mpFill) mpFill.style.width = mpPercent + '%';
        
        updateEl('hp-value', `${p.hp}/${p.maxHp}`);
        
        // MP display with Black Heart indicator
        const mpText = `${p.mp}/${p.maxMp}`;
        const mpDisplay = p.blackHeart ? `${mpText} (Black Heart)` : mpText;
        updateEl('mp-value', mpDisplay);
        
        // display derived attributes if desired
        // optional speed display element if exists
        const speedEl = document.getElementById('speed-value');
        if (speedEl) speedEl.textContent = p.speed || 0;
        
        // Fatigue circle (circumference = 2*π*r = 2*π*25 ≈ 157)
        const circumference = 157;
        const fatigueOffset = (p.fatigue / 100) * circumference;
        const fatigueCircle = document.getElementById('fatigue-circle');
        if (fatigueCircle) fatigueCircle.style.strokeDashoffset = fatigueOffset;
        
        // Stats
        const equipBonus = getEquipmentBonuses();
        const formatStat = (base, bonus) => {
            if (!bonus) return `${base}`;
            return `${base} (+${bonus})`;
        };

        updateEl('str-value', formatStat(p.stats.str, equipBonus.str));
        updateEl('agi-value', formatStat(p.stats.agi, equipBonus.agi));
        updateEl('per-value', formatStat(p.stats.per, equipBonus.per));
        updateEl('vit-value', formatStat(p.stats.vit, equipBonus.vit));
        updateEl('int-value', formatStat(p.stats.int, equipBonus.int));

        const sv = document.getElementById('speed-value');
        if (sv) sv.textContent = p.speed || 0;
        updateEl('skill-point-value', p.stats.skillPoints);

        // enable stat click if skill points available
        const stats = ['str','agi','per','vit','int'];
        stats.forEach(stat => {
            const el = document.getElementById(`${stat}-value`);
            if (!el) return;
            el.style.cursor = p.stats.skillPoints > 0 ? 'pointer' : 'default';
            el.onclick = p.stats.skillPoints > 0 ? () => {
                openAllocateStatModal(stat);
            } : null;
        });
    } catch (error) {
        console.error('Error in updateProfileDisplay:', error);
    }
}

// Update general display
function updateDisplay() {
    gameState.resources.crystalChunks = Number(gameState.resources.crystalChunks) || 0;

    document.getElementById('gold-display').textContent = gameState.resources.gold;
    document.getElementById('exp-display').textContent = gameState.resources.exp;
    document.getElementById('items-display').textContent = gameState.resources.items;
    document.getElementById('crystal-chunks-display').textContent = gameState.resources.crystalChunks;
    document.getElementById('shadow-fragments-display').textContent = gameState.resources.shadowFragments;
}

// Allocate multiple stat points at once
function openAllocateStatModal(stat) {
    const p = gameState.player;
    const maxPoints = p.stats.skillPoints;
    
    if (maxPoints <= 0) {
        alert('Không có điểm chỉ số để cộng!');
        return;
    }
    
    const statNames = { str: 'Sức mạnh (STR)', agi: 'Tốc độ (AGI)', per: 'Nhận biết (PER)', vit: 'Thể chất (VIT)', int: 'Trí tuệ (INT)' };
    
    const modal = document.createElement('div');
    modal.id = 'allocate-stat-modal';
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="allocation-panel">
            <button class="status-close" onclick="closeAllocateStatModal()">×</button>
            <div class="status-title">Cộng ${statNames[stat]}</div>
            <div class="allocation-intro">
                Số điểm chỉ số hiện có: <span class="allocation-points">${maxPoints}</span>
            </div>
            <div class="allocation-input-row">
                <input class="allocation-input" type="number" id="allocate-input" min="1" max="${maxPoints}" value="1" step="1">
            </div>
            <div class="allocation-shortcuts">
                <button class="allocation-btn" onclick="setAllocateValue(1)">+1</button>
                <button class="allocation-btn" onclick="setAllocateValue(5)">+5</button>
                <button class="allocation-btn" onclick="setAllocateValue(10)">+10</button>
                <button class="allocation-btn all" onclick="setAllocateValue(${maxPoints})">All</button>
            </div>
            <div class="allocation-actions">
                <button class="allocation-btn confirm" onclick="confirmAllocateStat('${stat}')">Confirm</button>
                <button class="allocation-btn cancel" onclick="closeAllocateStatModal()">Cancel</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    document.getElementById('modal-overlay').classList.remove('hidden');
    document.getElementById('allocate-input').focus();
    
    // Store current stat for confirmation
    window.currentAllocateStat = stat;
}

function setAllocateValue(value) {
    const input = document.getElementById('allocate-input');
    if (input) {
        const max = parseInt(input.max);
        input.value = Math.min(value, max);
    }
}

function confirmAllocateStat(stat) {
    const input = document.getElementById('allocate-input');
    if (!input) return;
    
    const amount = parseInt(input.value) || 0;
    const p = gameState.player;
    
    if (amount <= 0 || amount > p.stats.skillPoints) {
        alert('Số lượng không hợp lệ!');
        return;
    }
    
    // Allocate points
    p.stats[stat] += amount;
    p.stats.skillPoints -= amount;
    
    recalcPlayerAttributes();
    updateProfileDisplay();
    closeAllocateStatModal();
    
    const statNames = { str: 'STR', agi: 'AGI', per: 'PER', vit: 'VIT', int: 'INT' };
    addBattleLog(`+${amount} ${statNames[stat]}`);
}

function closeAllocateStatModal() {
    const modal = document.getElementById('allocate-stat-modal');
    if (modal) modal.remove();
    document.getElementById('modal-overlay').classList.add('hidden');
    window.currentAllocateStat = null;
}

// damage calculation formulas according to new system
// attacker and defender are objects with properties STR, PER, ATK / Armor, MagicResistance
function calculateDamage(attacker, defender, damageType = 'physical') {
    // 3.1 BaseAttack = STR × ATK
    const baseAttack = attacker.STR * attacker.ATK;
    // 3.2 DamageAfterDefense = max(1, BaseAttack - Defense)
    let damageAfterDefense;
    if (damageType === 'standard') {
        damageAfterDefense = baseAttack; // No reduction
    } else if (damageType === 'physical') {
        damageAfterDefense = Math.max(1, baseAttack - (defender.Armor || 0));
    } else if (damageType === 'magic') {
        damageAfterDefense = Math.max(1, baseAttack - (defender.MagicResistance || 0));
    } else {
        damageAfterDefense = Math.max(1, baseAttack - (defender.Armor || 0)); // fallback
    }
    // Add random damage variation ±5%
    const randomMultiplier = 1 + (Math.random() - 0.5) * 0.1;
    damageAfterDefense *= randomMultiplier;
    damageAfterDefense = Math.max(1, damageAfterDefense);
    // 3.3 CritChance = min(1.0, PER × 0.0025) // using fraction
    const critChance = Math.min(1.0, attacker.PER * 0.0025);
    // 3.4 CritMultiplier = 1.5 + (PER × 0.005)
    const critMultiplier = 1.5 + (attacker.PER * 0.005);
    // roll
    const isCrit = Math.random() < critChance;
    const final = isCrit ? damageAfterDefense * critMultiplier : damageAfterDefense;
    return {
        damage: Math.floor(final),
        isCrit,
        critChance,
        critMultiplier,
        damageAfterDefense,
        baseAttack,
        damageType
    };
}

function getPlayerLevel100StandardStrikeBonus(damage) {
    if (!hasSkill('standard_strike_mastery') || damage <= 0) return 0;
    return Math.ceil(damage * 0.1);
}

function applyPlayerLevel100StandardStrikeBonus(damage, enemy, enemyCenter) {
    const bonusDamage = getPlayerLevel100StandardStrikeBonus(damage);
    if (!bonusDamage) return 0;

    enemy.hp -= bonusDamage;
    addBattleLog(`✨ Passive: +${bonusDamage} sát thương chuẩn`);
    showFloatingDamage(enemyCenter.x + 10, enemyCenter.y - 18, `-${bonusDamage}`, 'standard', false);
    return bonusDamage;
}

function getDodgeChance(agi) {
    const x = Number(agi) || 0;
    if (x <= 0) return 0;
    if (x <= 20) return x;
    return 20 + (x - 20) * 0.01;
}

function rollDodge(agi) {
    const chance = getDodgeChance(agi);
    // Truncate to 0.99 max để tránh 100% miss
    const normalized = Math.min(chance / 100, 0.99);
    return Math.random() < normalized;
}

function getBossSpecialSkill(enemy) {
    if (!enemy || !enemy.isBoss) return null;

    const name = String(enemy.name || '').toLowerCase();
    const bossSkills = {
        'igris': { id: 'igris_sword_fury', label: 'Sword Fury', type: 'physical', multiplier: 1.5, flavor: 'Igris tung kiếm pháp kị sĩ!' },
        'ant king': { id: 'ant_king_barrage', label: 'Ant Barrage', type: 'physical', multiplier: 1.35, flavor: 'Ant King lao bằng tốc độ tàn bạo!' },
        'kalgargan': { id: 'kalgargan_arcane', label: 'Arcane Burst', type: 'magic', multiplier: 1.45, flavor: 'Kalgargan giải phóng năng lượng phép!' },
        'metus': { id: 'metus_soul_nova', label: 'Soul Nova', type: 'magic', multiplier: 1.4, flavor: 'Metus bùng nổ linh hồn!' },
        'vulcan': { id: 'vulcan_magma_burst', label: 'Magma Burst', type: 'magic', multiplier: 1.4, flavor: 'Vulcan giải phóng làn magma nóng rực!' },
        'baran': { id: 'baran_demon_rush', label: 'Demon Rush', type: 'physical', multiplier: 1.55, flavor: 'Baran lao tới như một cơn thịnh nộ quỷ dữ!' }
    };

    if (name.includes('igris')) return bossSkills['igris'];
    if (name.includes('ant king')) return bossSkills['ant king'];
    if (name.includes('kalgargan')) return bossSkills['kalgargan'];
    if (name.includes('metus')) return bossSkills['metus'];
    if (name.includes('vulcan')) return bossSkills['vulcan'];
    if (name.includes('baran')) return bossSkills['baran'];

    // Generic boss skills
    const generic = [
        { id: 'boss_frenzy', label: 'Boss Frenzy', type: 'physical', multiplier: 1.3, flavor: 'Boss nổi cơn cuồng nộ!' },
        { id: 'boss_arcane_wave', label: 'Arcane Wave', type: 'magic', multiplier: 1.3, flavor: 'Boss giải phóng sóng ma pháp!' }
    ];

    return generic[Math.floor(Math.random() * generic.length)];
}

function getEntityAgi(entity) {
    if (!entity) return 0;
    return Number(entity.AGI || entity.agi || entity.PER || 0) || 0;
}

// Example function to apply damage to a target object and return result
function applyDamage(attacker, defender) {
    const result = calculateDamage(attacker, defender);
    defender.hp = Math.max(0, (defender.hp || 0) - result.damage);
    return result;
}

// recalc derived attributes whenever stats change
function recalcPlayerAttributes() {
    const p = gameState.player;
    const level = p.level;
    
    // Store old max values
    const oldMaxHp = p.maxHp;
    const oldMaxMp = p.maxMp;
    
    const equipBonus = getEquipmentBonuses();

    // Universal HP/MP formula for all levels
    const blackHeartBonus = p.blackHeart ? 100000 : 0;
    p.maxHp = 100 + ((p.stats.vit + (equipBonus.vit || 0)) * 300) + (equipBonus.hp || 0);
    p.maxMp = 100 + ((p.stats.int + (equipBonus.int || 0)) * 150) + (equipBonus.mp || 0) + blackHeartBonus;
    
    // if current was at previous max, refill to new max
    if (p.hp >= oldMaxHp) {
        p.hp = p.maxHp;
    }
    // similar for mana
    if (p.mp >= oldMaxMp) {
        p.mp = p.maxMp;
    }
    // agi sets speed (includes equipment bonuses)
    p.speed = p.stats.agi + (equipBonus.agi || 0);
    // option: adjust combat template if needed
}

// Apply equipment bonuses to the player (used for max HP/MP and combat stats)
function getEquipmentBonuses() {
    const eq = gameState.player.equipment || {};
    const bonus = {
        str: 0,
        per: 0,
        agi: 0,
        vit: 0,
        int: 0,
        hp: 0,
        mp: 0,
        ATK: 0,
        defense: 0,
        armor: 0,
        magicResist: 0,
        damageReduction: 0,
        onHitEffects: []
    };

    Object.values(eq).forEach(item => {
        if (!item) return;
        if (item.stats) {
            Object.entries(item.stats).forEach(([key, value]) => {
                // Normalize key to match bonus object keys
                let normalizedKey = key.toLowerCase();
                // Handle special cases
                if (normalizedKey === 'atk' || normalizedKey === 'weaponattack') {
                    normalizedKey = 'ATK';
                } else if (normalizedKey === 'magicresistance' || normalizedKey === 'mr') {
                    normalizedKey = 'magicResist';
                }
                // Add to bonus (creates key if doesn't exist)
                bonus[normalizedKey] = (bonus[normalizedKey] || 0) + value;
            });
        }
        // Special effect for Demon King's Daggers
        if (item.name === "Demon King's Daggers") {
            bonus.ATK += gameState.player.stats.str;
        }
        // Support both single onHitEffect and array onHitEffects
        if (item.onHitEffect) {
            bonus.onHitEffects.push(item.onHitEffect);
        }
        if (item.onHitEffects) {
            if (Array.isArray(item.onHitEffects)) {
                bonus.onHitEffects.push(...item.onHitEffects);
            } else {
                bonus.onHitEffects.push(item.onHitEffects);
            }
        }
    });

    // Set bonus: THE CROWN JEWELS OF THE MONARCH OF DEMONS
    const crownJewels = ['Demon Monarch\'s Earring', 'Demon Monarch\'s Necklace', 'Demon Monarch\'s Ring'];
    const equippedCrownJewels = Object.values(eq).filter(item => item && crownJewels.includes(item.name)).length;
    if (equippedCrownJewels >= 2) {
        const setBonus = equippedCrownJewels === 2 ? 5 : 10;
        bonus.str += setBonus;
        bonus.per += setBonus;
        bonus.agi += setBonus;
        bonus.vit += setBonus;
        bonus.int += setBonus;
    }

    return bonus;
}

// Loot box contents - Comprehensive loot table from E-Rank to S-Rank (Adjusted for 0.01% S-Rank drop rate)
const lootTable = [
    // E-Rank Items (Normal)
    { item: { name: 'Health Potion E', type: 'consumable', icon: '🧪', effect: 'heal', value: 30, rank: 'E' }, weight: 56612 },
    { item: { name: 'Mana Potion E', type: 'consumable', icon: '🔋', effect: 'mana', value: 30, rank: 'E' }, weight: 56612 },
    { item: { name: 'Gold +100', type: 'other', icon: '💰', value: 100, rank: 'E' }, weight: 70765 },
    { item: { name: 'Shadow Fragment +10', type: 'other', icon: '🌑', value: 10, rank: 'E' }, weight: 63588 },
    { item: { name: 'Sword E-Rank', type: 'equipment', subType: 'weapon', icon: '⚔️', stats: { ATK: 3 }, rank: 'E' }, weight: 28306 },
    { item: { name: 'Armor E-Rank', type: 'equipment', subType: 'armor', icon: '🛡️', stats: { Defense: 3, VIT: 2, armor: 5 }, rank: 'E' }, weight: 28306 },
    { item: { name: 'Amulet E-Rank', type: 'equipment', subType: 'accessory', icon: '📿', stats: { INT: 2, magicResist: 3 }, rank: 'E' }, weight: 21230 },
    
    // D-Rank Items (Common)
    { item: { name: 'Health Potion D', type: 'consumable', icon: '🧪', effect: 'heal', value: 60, rank: 'D' }, weight: 42459 },
    { item: { name: 'Mana Potion D', type: 'consumable', icon: '🔋', effect: 'mana', value: 60, rank: 'D' }, weight: 42459 },
    { item: { name: 'Stamina Potion D', type: 'consumable', icon: '💪', effect: 'stamina', value: 40, rank: 'D' }, weight: 35383 },
    { item: { name: 'Gold +250', type: 'other', icon: '💰', value: 250, rank: 'D' }, weight: 49541 },
    { item: { name: 'Shadow Fragment +25', type: 'other', icon: '🌑', value: 25, rank: 'D' }, weight: 39631 },
    { item: { name: 'Sword D-Rank', type: 'equipment', subType: 'weapon', icon: '⚔️', stats: { ATK: 6, STR: 2 }, rank: 'D' }, weight: 21230 },
    { item: { name: 'Armor D-Rank', type: 'equipment', subType: 'armor', icon: '🛡️', stats: { Defense: 6, VIT: 4 }, rank: 'D' }, weight: 21230 },
    { item: { name: 'Gloves D-Rank', type: 'equipment', subType: 'gloves', icon: '🧤', stats: { PER: 3, AGI: 2 }, rank: 'D' }, weight: 16984 },
    { item: { name: 'Boots D-Rank', type: 'equipment', subType: 'boots', icon: '👢', stats: { AGI: 4 }, rank: 'D' }, weight: 16984 },
    { item: { name: 'Helmet D-Rank', type: 'equipment', subType: 'helmet', icon: '⛑️', stats: { VIT: 3, Defense: 2 }, rank: 'D' }, weight: 14153 },
    
    // C-Rank Items (Uncommon)
    { item: { name: 'Health Potion C', type: 'consumable', icon: '🧪', effect: 'heal', value: 100, rank: 'C' }, weight: 28306 },
    { item: { name: 'Mana Potion C', type: 'consumable', icon: '🔋', effect: 'mana', value: 100, rank: 'C' }, weight: 28306 },
    { item: { name: 'Stamina Potion C', type: 'consumable', icon: '💪', effect: 'stamina', value: 70, rank: 'C' }, weight: 21230 },
    { item: { name: 'Gold +500', type: 'other', icon: '💰', value: 500, rank: 'C' }, weight: 31137 },
    { item: { name: 'Shadow Fragment +50', type: 'other', icon: '🌑', value: 50, rank: 'C' }, weight: 25477 },
    { item: { name: 'Sword C-Rank', type: 'equipment', subType: 'weapon', icon: '⚔️', stats: { ATK: 12, STR: 4 }, rank: 'C' }, weight: 14153 },
    { item: { name: 'Armor C-Rank', type: 'equipment', subType: 'armor', icon: '🛡️', stats: { Defense: 12, VIT: 8 }, rank: 'C' }, weight: 14153 },
    { item: { name: 'Gloves C-Rank', type: 'equipment', subType: 'gloves', icon: '🧤', stats: { PER: 6, AGI: 4 }, rank: 'C' }, weight: 11322 },
    { item: { name: 'Boots C-Rank', type: 'equipment', subType: 'boots', icon: '👢', stats: { AGI: 8 }, rank: 'C' }, weight: 11322 },
    { item: { name: 'Helmet C-Rank', type: 'equipment', subType: 'helmet', icon: '⛑️', stats: { VIT: 6, Defense: 5 }, rank: 'C' }, weight: 9907 },
    
    // B-Rank Items (Rare)
    { item: { name: 'Health Potion B', type: 'consumable', icon: '🧪', effect: 'heal', value: 150, rank: 'B' }, weight: 16984 },
    { item: { name: 'Mana Potion B', type: 'consumable', icon: '🔋', effect: 'mana', value: 150, rank: 'B' }, weight: 16984 },
    { item: { name: 'Stamina Potion B', type: 'consumable', icon: '💪', effect: 'stamina', value: 100, rank: 'B' }, weight: 14153 },
    { item: { name: 'Gold +1000', type: 'other', icon: '💰', value: 1000, rank: 'B' }, weight: 19815 },
    { item: { name: 'Shadow Fragment +100', type: 'other', icon: '🌑', value: 100, rank: 'B' }, weight: 16984 },
    { item: { name: 'Sword B-Rank', type: 'equipment', subType: 'weapon', icon: '⚔️', stats: { ATK: 20, STR: 7 }, rank: 'B' }, weight: 8491 },
    { item: { name: 'Armor B-Rank', type: 'equipment', subType: 'armor', icon: '🛡️', stats: { Defense: 20, VIT: 12 }, rank: 'B' }, weight: 8491 },
    { item: { name: 'Gloves B-Rank', type: 'equipment', subType: 'gloves', icon: '🧤', stats: { PER: 10, AGI: 7 }, rank: 'B' }, weight: 7076 },
    { item: { name: 'Boots B-Rank', type: 'equipment', subType: 'boots', icon: '👢', stats: { AGI: 14, VIT: 5 }, rank: 'B' }, weight: 7076 },
    { item: { name: 'Helmet B-Rank', type: 'equipment', subType: 'helmet', icon: '⛑️', stats: { VIT: 10, Defense: 8 }, rank: 'B' }, weight: 5661 },
    
    // A-Rank Items (Super Rare)
    { item: { name: 'Health Potion A', type: 'consumable', icon: '🧪', effect: 'heal', value: 250, rank: 'A' }, weight: 8491 },
    { item: { name: 'Mana Potion A', type: 'consumable', icon: '🔋', effect: 'mana', value: 250, rank: 'A' }, weight: 8491 },
    { item: { name: 'Stamina Potion A', type: 'consumable', icon: '💪', effect: 'stamina', value: 150, rank: 'A' }, weight: 7076 },
    { item: { name: 'Gold +2000', type: 'other', icon: '💰', value: 2000, rank: 'A' }, weight: 9906 },
    { item: { name: 'Shadow Fragment +200', type: 'other', icon: '🌑', value: 200, rank: 'A' }, weight: 8491 },
    { item: { name: 'Sword A-Rank', type: 'equipment', subType: 'weapon', icon: '⚔️', stats: { ATK: 35, STR: 12, PER: 5 }, rank: 'A' }, weight: 4245 },
    { item: { name: 'Armor A-Rank', type: 'equipment', subType: 'armor', icon: '🛡️', stats: { Defense: 35, VIT: 20, AGI: 3 }, rank: 'A' }, weight: 4245 },
    { item: { name: 'Gloves A-Rank', type: 'equipment', subType: 'gloves', icon: '🧤', stats: { PER: 18, AGI: 12 }, rank: 'A' }, weight: 2830 },
    { item: { name: 'Boots A-Rank', type: 'equipment', subType: 'boots', icon: '👢', stats: { AGI: 25, VIT: 8 }, rank: 'A' }, weight: 2830 },
    
    // S-Rank Items (Super Super Rare - 0.01% total drop rate)
    { item: { name: 'Health Potion S', type: 'consumable', icon: '🧪', effect: 'heal', value: 500, rank: 'S' }, weight: 10 },
    { item: { name: 'Mana Potion S', type: 'consumable', icon: '🔋', effect: 'mana', value: 500, rank: 'S' }, weight: 10 },
    { item: { name: 'Gold +5000', type: 'other', icon: '💰', value: 5000, rank: 'S' }, weight: 10 },
    { item: { name: 'Shadow Fragment +500', type: 'other', icon: '🌑', value: 500, rank: 'S' }, weight: 10 },
    { item: { name: 'Sword S-Rank', type: 'equipment', subType: 'weapon', icon: '⚔️', stats: { ATK: 50, STR: 18, PER: 12, AGI: 5 }, rank: 'S' }, weight: 20 },
    { item: { name: 'Armor S-Rank', type: 'equipment', subType: 'armor', icon: '🛡️', stats: { Defense: 50, VIT: 30, AGI: 5 }, rank: 'S' }, weight: 20 },
    { item: { name: 'Void Blade', type: 'equipment', subType: 'weapon', icon: '⚔️', stats: { ATK: 60, STR: 20 }, standardDamage: true, rank: 'S' }, weight: 5 },
    { item: { name: 'Hidden Gem', type: 'other', icon: '💎', special: true, rank: 'S' }, weight: 1}
];

function openLootBox(itemId) {
    const inv = gameState.player.inventory;
    const index = inv.findIndex(i => String(i.id) === String(itemId));
    if (index === -1) return;

    const lootBox = inv[index];
    if (lootBox.name !== 'Random Loot Box') return;

    // Remove loot box
    inv.splice(index, 1);

    // Calculate total weight
    const totalWeight = lootTable.reduce((sum, entry) => sum + entry.weight, 0);

    // Random select
    let random = Math.random() * totalWeight;
    let selectedItem = null;
    for (const entry of lootTable) {
        random -= entry.weight;
        if (random <= 0) {
            // Deep copy to avoid shared references
            selectedItem = JSON.parse(JSON.stringify(entry.item));
            break;
        }
    }

    if (!selectedItem) selectedItem = JSON.parse(JSON.stringify(lootTable[0].item)); // Fallback

    // Handle special items
    if (selectedItem.name.includes('Gold +')) {
        const goldAmount = parseInt(selectedItem.name.match(/\d+/)[0]);
        addGold(goldAmount);
        alert(`🎁 Bạn đã mở Loot Box và nhận được: 💰 ${goldAmount} Gold!`);
    } else if (selectedItem.name.includes('Shadow Fragment +')) {
        const fragmentAmount = parseInt(selectedItem.name.match(/\d+/)[0]);
        addShadowFragments(fragmentAmount);
        alert(`🎁 Bạn đã mở Loot Box và nhận được: 🌑 ${fragmentAmount} Shadow Fragments!`);
    } else if (selectedItem.name === 'Hidden Gem') {
        openHiddenGem();
    } else if (selectedItem.rank === 'S') {
        // 0.001% chance to get Hidden Gem instead of regular S-Rank item
        if (Math.random() < 0.00001) { // 0.001% = 1 in 100,000
            openHiddenGem();
        } else {
            // Regular S-Rank item
            selectedItem.id = Date.now() + Math.random();
            inv.push(selectedItem);
            alert(`🎁 Bạn đã mở Loot Box và nhận được: ${selectedItem.name}!`);
        }
    } else {
        // Regular items go to inventory
        selectedItem.id = Date.now() + Math.random();
        inv.push(selectedItem);
        alert(`🎁 Bạn đã mở Loot Box và nhận được: ${selectedItem.name}!`);
    }

    // Update display
    updateBagDisplay(document.querySelector('.tab.active')?.getAttribute('data-cat') || 'all');
    updateDisplay();
}

// Handle Hidden Gem special item
function openHiddenGem() {
    // 0.001% chance for True Shadow Monarch title
    const monarchChance = Math.random();
    let reward = null;
    let rewardMsg = '';
   
    if (monarchChance < 1000000) { // 0.001% = 1 in 100000
        // True Shadow Monarch Title
        gameState.player.title = 'True Shadow Monarch';
        gameState.player.stats.str = (gameState.player.stats.str || 0) + 100;
        gameState.player.stats.agi = (gameState.player.stats.agi || 0) + 100;
        gameState.player.stats.per = (gameState.player.stats.per || 0) + 100;
        gameState.player.stats.vit = (gameState.player.stats.vit || 0) + 100;
        gameState.player.stats.int = (gameState.player.stats.int || 0) + 100;
        rewardMsg = '👑 DANH HIỆU: True Shadow Monarch (+100 TẤT CẢ CHỈ SỐ)!';
        recalcPlayerAttributes();
    } else {
        // 50-50 between +50 AP and Random S-Rank Equipment
        const choice = Math.random() < 0.5;
        
        if (choice) {
            // +50 Ability Points
            gameState.player.stats.skillPoints = (gameState.player.stats.skillPoints || 0) + 50;
            rewardMsg = '⚡ +50 Ability Points!';
        } else {
            // Random S-Rank Equipment
            const sRankEquips = [
                { name: 'Vengeance Spellblade', type: 'equipment', subType: 'weapon', icon: '⚔️', stats: { atk: 50, str: 18, per: 12, agi: 5 }, rank: 'S' },
                { name: 'Frost Obsidian Greatplate', type: 'equipment', subType: 'armor', icon: '🛡️', stats: { defense: 50, vit: 30, agi: 5 }, rank: 'S' },
                { name: 'Shadow Titanium Gauntlets', type: 'equipment', subType: 'gloves', icon: '🧤', stats: { per: 25, agi: 18, str: 10 }, rank: 'S' },
                { name: 'Assassin\'s Boots', type: 'equipment', subType: 'boots', icon: '👢', stats: { agi: 35, vit: 12, str: 5 }, rank: 'S' },
                { name: 'Warrior\'s Golden Crown', type: 'equipment', subType: 'helmet', icon: '⛑️', stats: { vit: 20, defense: 15, int: 10 }, rank: 'S' }
            ];
            
            const randomEquip = JSON.parse(JSON.stringify(sRankEquips[Math.floor(Math.random() * sRankEquips.length)]));
            randomEquip.id = Date.now() + Math.random();
            gameState.player.inventory.push(randomEquip);
             rewardMsg = `📦 ${randomEquip.name}!`;
        }
    }
    
    alert(`🎁 🌟 HIDDEN GEM! 🌟\n${rewardMsg}`);
    
    // Update displays
    updateBagDisplay(document.querySelector('.tab.active')?.getAttribute('data-cat') || 'all');
    updateDisplay();
    updateProfileDisplay();
}

function useConsumable(itemId) {
    if (gameState.battle.inPromotionDungeon) {
        alert('❌ Không thể sử dụng potion trong hầm ngục chuyển chức!');
        return;
    }

    const inv = gameState.player.inventory;
    const index = inv.findIndex(i => String(i.id) === String(itemId));
    if (index === -1) return;

    const item = inv[index];
    if (item.type !== 'consumable') return;

    // Apply effect
    if (item.effect === 'heal') {
        const healAmount = Math.floor(gameState.player.maxHp * item.value);
        gameState.player.hp = Math.min(gameState.player.maxHp, gameState.player.hp + healAmount);
        alert(`🧪 Sử dụng ${item.name}: Hồi phục ${healAmount} HP (${(item.value * 100).toFixed(0)}%)!`);
    } else if (item.effect === 'mana') {
        const manaAmount = Math.floor(gameState.player.maxMp * item.value);
        gameState.player.mp = Math.min(gameState.player.maxMp, gameState.player.mp + manaAmount);
        alert(`🔋 Sử dụng ${item.name}: Hồi phục ${manaAmount} MP (${(item.value * 100).toFixed(0)}%)!`);
    } else {
        alert('Hiệu ứng chưa được hỗ trợ.');
        return;
    }

    // Decrement stack count or remove item
    if (item.count > 1) {
        item.count -= 1;
    } else {
        inv.splice(index, 1);
    }

    // Update displays
    updateBagDisplay(document.querySelector('.tab.active')?.getAttribute('data-cat') || 'all');
    recalcInventoryItems();
    updateProfileDisplay();
    updateBattleDisplay();
}

function useItemById(itemId) {
    try {
        const inv = gameState.player.inventory;
        const index = inv.findIndex(i => String(i.id) === String(itemId));
        if (index === -1) return;

        const item = inv[index];

        if (item.type === 'equipment') {
            equipItemById(itemId);
        } else if (item.type === 'consumable') {
            useConsumable(itemId);
        } else if (item.type === 'other') {
            if (item.name === 'Random Loot Box') {
                openLootBox(itemId);
            } else if (item.name === 'Hidden Gem') {
                // Remove Hidden Gem from inventory before opening
                inv.splice(index, 1);
                openHiddenGem();
                updateBagDisplay(document.querySelector('.tab.active')?.getAttribute('data-cat') || 'all');
                updateDisplay();
            } else if (item.name.startsWith('Rune Stone:')) {
                const skillName = item.name.split(':')[1]?.trim();
                const skillDef = [...skillDefinitions.passive, ...skillDefinitions.active, ...skillDefinitions.job].find(s => s.name === skillName);
                if (skillDef) {
                    unlockSkill(skillDef.id);
                    alert(`✨ Bạn đã mở khóa kỹ năng: ${skillDef.name}!`);
                    // Remove the Rune Stone from inventory
                    inv.splice(index, 1);
                    updateBagDisplay(document.querySelector('.tab.active')?.getAttribute('data-cat') || 'all');
                    updateDisplay();
                } else {
                    alert('⚠️ Rune Stone không hợp lệ.');
                }
            } else {
                // Other items
                alert('Không thể sử dụng vật phẩm này.');
            }
        }
    } catch (error) {
        console.error('Error in useItemById:', error);
    }
}

function sellItemFromShop(itemId) {
    const inv = gameState.player.inventory;
    const index = inv.findIndex(i => String(i.id) === String(itemId));
    if (index === -1) return;

    const item = inv[index];

    // Calculate sell price
    let sellPrice = 0;
    if (item.price) {
        // Bought items: max 80% of original price
        sellPrice = Math.floor(item.price * 0.8);
    } else {
        // Quest items or mana crystals: random price based on rank
        const rankPrices = {
            'E': [50, 150],
            'D': [150, 450],
            'C': [450, 800],
            'B': [800, 1000],
            'A': [1000, 4000],
            'S': [4000, 7000]
        };
        const [min, max] = rankPrices[item.rank] || [10, 100];
        sellPrice = Math.floor(Math.random() * (max - min + 1)) + min;
    }

    // Confirm sale
    if (!confirm(`Bán ${item.name} với giá ${sellPrice} Gold?`)) {
        return;
    }

    // Add gold and remove item (stack-aware for consumables)
    gameState.resources.gold += sellPrice;
    if (item.type === 'consumable' && item.count > 1) {
        item.count -= 1;
    } else {
        inv.splice(index, 1);
    }

    recalcInventoryItems();
    alert(`✅ Đã bán ${item.name} với giá ${sellPrice} Gold!`);

    // Update displays
    updateDisplay();
    updateShopDisplay('sell');
}

function normalizeEquipmentSlot(slot) {
    if (!slot) return null;
    const normalized = slot.toString().toLowerCase();

    const slotMap = {
        head: 'helmet',
        chest: 'armor',
        body: 'armor',
        hand: 'gloves',
        foot: 'boots',
        waist: 'belt'
    };

    if (normalized === 'accessory') {
        const accessorySlots = ['necklace', 'ring', 'earring'];
        for (const accessorySlot of accessorySlots) {
            if (!gameState.player.equipment[accessorySlot]) {
                return accessorySlot;
            }
        }
        return 'necklace';
    }

    return slotMap[normalized] || normalized;
}

function equipItemById(itemId) {
    try {
        const inv = gameState.player.inventory;
        const index = inv.findIndex(i => String(i.id) === String(itemId));
        if (index === -1) return;

        const item = inv[index];
        if (item.type !== 'equipment') return;

        const slot = normalizeEquipmentSlot(item.subType);
        if (!slot) return;

        const currentlyEquipped = gameState.player.equipment[slot];

        // Remove from inventory
        inv.splice(index, 1);

        // If something is already equipped in this slot, return it to inventory
        if (currentlyEquipped) {
            inv.push(currentlyEquipped);
        }

        gameState.player.equipment[slot] = item;
        recalcPlayerAttributes();
        updateEquipmentDisplay();
        updateProfileDisplay();
        updateBagDisplay(document.querySelector('.tab.active')?.getAttribute('data-cat') || 'all');
    } catch (error) {
        console.error('Error in equipItemById:', error);
    }
}

function unequipItem(slot) {
    try {
        const item = gameState.player.equipment[slot];
        if (!item) return;

        // Prevent unequipping if inventory is full
        if (gameState.player.inventory.length >= 24) {
            alert('🎒 Kho đồ đã đầy. Vui lòng giải phóng chỗ trước khi tháo trang bị.');
            return;
        }

        gameState.player.inventory.push(item);
        gameState.player.equipment[slot] = null;
        recalcPlayerAttributes();
        updateEquipmentDisplay();
        updateProfileDisplay();
        updateBagDisplay(document.querySelector('.tab.active')?.getAttribute('data-cat') || 'all');
    } catch (error) {
        console.error('Error in unequipItem:', error);
    }
}

function getPlayerCombatStats() {
    const baseStats = getStatsByLevel(gameState.player.level);
    const playerStats = gameState.player.stats || {};
    const equipment = getEquipmentBonuses();

    // Ensure player-allocated stats are respected (take the higher value)
    const str = Math.max(baseStats.str, playerStats.str || 0);
    const per = Math.max(baseStats.per, playerStats.per || 0);
    const agi = Math.max(baseStats.agi, playerStats.agi || 0);
    const vit = Math.max(baseStats.vit, playerStats.vit || 0);
    const intl = Math.max(baseStats.int, playerStats.int || 0);

    // Base combat stats rely on level scaling and allocated stats; equipment adds on top
    const stats = {
        STR: str + (equipment.str || 0),
        PER: per + (equipment.per || 0),
        AGI: agi + (equipment.agi || 0),
        INT: intl + (equipment.int || 0),
        ATK: 5 + (equipment.ATK || 0),
        // Armor: reduces physical damage
        Armor: (vit + (equipment.vit || 0)) * 2 + (equipment.armor || 0),
        // MagicResistance: reduces magic damage
        MagicResistance: (intl + (equipment.int || 0)) * 1.5 + (equipment.magicResist || 0)
    };

    // Apply passive skills impacting combat stats
    // Advanced Dagger Techniques: +33% ATK only when wielding a dagger
    if (hasSkill('advanced_dagger_techniques')) {
        const weaponEquipped = gameState.player.equipment?.weapon;
        if (weaponEquipped && weaponEquipped.weaponType === 'dagger') {
            stats.ATK = Math.ceil(stats.ATK * 1.33);
        }
    }

    return stats;
}

// Applies status effects on the enemy every turn (called at the start of player's next action)
function processEnemyStatusEffects() {
    const status = gameState.battle.enemyStatus || [];
    if (!status.length) return;

    const enemy = gameState.battle.currentEnemy;
    if (!enemy) return;

    // Reset stun flag every turn (recomputed by effects)
    gameState.battle.enemyStunned = false;

    const remaining = [];
    status.forEach(effect => {
        if (effect.duration <= 0) return;

        // Stun effect: prevent enemy counterattack for a turn
        if (effect.type === 'stun') {
            gameState.battle.enemyStunned = true;
            addBattleLog(`⚡ Địch bị choáng, bỏ lỡ lượt! (${effect.duration} lượt)`);
        }

        const dmg = effect.damagePerTurn || 0;
        if (dmg > 0) {
            enemy.hp = Math.max(0, enemy.hp - dmg);
            addBattleLog(`🩸 [${effect.type}] +${dmg} damage (${effect.duration} lượt còn lại)`);
        }

        effect.duration -= 1;
        if (effect.duration > 0) {
            remaining.push(effect);
        }
    });

    gameState.battle.enemyStatus = remaining;

    // If enemy died from status effects, trigger victory
    if (enemy.hp <= 0) {
        handleBattleVictory();
    }
}

// leveling
function levelUp() {
    const p = gameState.player;
    
    // Check level cap from main quest progress (Arc 7 trở đi không giới hạn level)
    const levelCap = gameState.mainQuests.levelCap;
    if (gameState.mainQuests.currentArc < 7 && p.level >= levelCap) {
        addBattleLog(`🔒 Bạn đã đạt giới hạn level ${levelCap}. Hãy tiếp tục cốt truyện để mở khóa!`);
        return;
    }

    p.level += 1;
    
    // Only clamp if not in Arc 7+ (Arc 7+ has infinite level cap)
    if (gameState.mainQuests.currentArc < 7) {
        p.level = Math.min(levelCap, p.level);
    }
    
    // Update rank based on new level
    updatePlayerRankByLevel();
    // Unlock any new passive/job skills
    refreshSkillUnlocks();
    // restore resources
    recalcPlayerAttributes();
    p.hp = p.maxHp;
    p.mp = p.maxMp;
    p.fatigue = 0;
    // maybe give skill point
    p.stats.skillPoints += 5;
    
    // Grant keystone at Lv. 40
    if (p.level === 40 && levelCap >= 40) {
        if (grantKeystone('promotion')) {
            addBattleLog('🔓 Bạn đã nhận được Chìa Khóa Hầm Ngục Chuyển Chức!');
            // Don't use alert() - it blocks code execution
            // setTimeout(() => {
            //     openKeystoneModal();
            // }, 500);
        }
    }
    
    // Grant keystone at Lv. 75
    if (p.level === 75 && levelCap >= 75) {
        if (grantKeystone('demonCastle')) {
            addBattleLog('🔓 Bạn đã nhận được Chìa Khóa Lâu đài Quỷ!');
            // Don't use alert() - it blocks code execution
            // setTimeout(() => {
            //     openKeystoneModal();
            // }, 500);
        }
    }
    
    updateProfileDisplay();
    updateDisplay();
    autoSave();
}

// Update player rank based on their level
function updatePlayerRankByLevel() {
    const rankInfo = getRankByLevel(gameState.player.level);
    gameState.player.rank = rankInfo.key.includes('-') ? rankInfo.key.replace('-', ' ') : rankInfo.key;
}

// Grant keystone to player
function grantKeystone(keystoneType) {
    if (!gameState.keystones.available.includes(keystoneType)) {
        gameState.keystones.available.push(keystoneType);
        updateKeystoneStatus();
        return true;
    }
    return false;
}

// Update keystone tile status
function updateKeystoneStatus() {
    const keystoneBtn = document.getElementById('keystone-btn');
    const keystoneDesc = document.getElementById('keystone-desc');
    if (!keystoneBtn || !keystoneDesc) return;
    
    if (gameState.keystones.available.length === 0) {
        keystoneBtn.classList.remove('unlocked');
        keystoneDesc.textContent = '🔒 Locked - No Keys';
    } else {
        keystoneBtn.classList.add('unlocked');
        keystoneDesc.textContent = `🔑 ${gameState.keystones.available.length} Key(s)`;
    }
}

function addGold(amount) {
    gameState.resources.gold += amount;
    updateDisplay();
    autoSave();
}

function getExpThreshold(level) {
    // Progressive EXP requirements that increase with level
    if (level <= 50) {
        return 100 * level;
    } else if (level <= 100) {
        return 150 * level;
    }

    // For level >100, requirement is double previous level's requirement (exponential growth)
    // 100->101 uses exp from 99->100 * 2, etc.
    const prevThreshold = getExpThreshold(level - 1);
    return prevThreshold * 2;
}

function addExp(amount) {
    gameState.resources.exp += amount;
    updateDisplay();
    // Check if current exp passes the threshold and level up if needed
    while (true) {
        const threshold = getExpThreshold(gameState.player.level);
        if (gameState.resources.exp >= threshold) {
            gameState.resources.exp -= threshold;
            levelUp();
        } else {
            break;
        }
    }
    autoSave();
}

function addCrystalChunks(amount) {
    gameState.resources.crystalChunks = (Number(gameState.resources.crystalChunks) || 0) + Number(amount);
    updateDisplay();
    autoSave();
}

function addShadowFragments(amount) {
    gameState.resources.shadowFragments += amount;
    updateDisplay();
    autoSave();
}

/*function giveTestFragments() {
    gameState.resources.shadowFragments = 10000000;
    updateDisplay();
    alert('✅ Đã cộng 10 triệu Shadow Fragments cho test!');
}
*/

function addRuneStones(amount) {
    gameState.resources.runeStones += amount;
    updateDisplay();
}

// Add an item to the player's inventory and refresh the bag if open
function getStackKey(item) {
    if (item.type === 'consumable') {
        return `${item.type}|${item.name}|${item.rank}|${item.effect}|${item.value}`;
    }
    return null;
}

function recalcInventoryItems() {
    const inv = gameState.player.inventory || [];
    gameState.resources.items = inv.reduce((sum, item) => sum + (item.count || 1), 0);
    updateDisplay();
}

function addItem(item) {
    if (!item.id) {
        item.id = Date.now() + Math.random();
    }

    if (item.type === 'consumable') {
        item.count = item.count || 1;
        const key = getStackKey(item);
        const existing = gameState.player.inventory.find(i => getStackKey(i) === key);
        if (existing) {
            existing.count = (existing.count || 1) + item.count;
            recalcInventoryItems();
            // if bag modal is visible, update its grid (preserve current filter)
            const bagModal = document.getElementById('bag-modal');
            if (bagModal && !bagModal.classList.contains('hidden')) {
                const active = document.querySelector('.tab.active');
                const cat = active ? active.getAttribute('data-cat') : 'all';
                updateBagDisplay(cat);
            }
            return;
        }
    } else if (item.type === 'equipment') {
        if (!item.baseStats && item.stats) {
            item.baseStats = JSON.parse(JSON.stringify(item.stats));
        }
        if (typeof item.forgeLevel !== 'number') {
            item.forgeLevel = 0;
        }
    }

    // ensure non-consumables have explicit count to avoid nulls
    if (!item.count) item.count = 1;

    gameState.player.inventory.push(item);
    // keep item count in header
    recalcInventoryItems();
    // if bag modal is visible, update its grid (preserve current filter)
    const bagModal = document.getElementById('bag-modal');
    if (bagModal && !bagModal.classList.contains('hidden')) {
        // determine active category
        const active = document.querySelector('.tab.active');
        const cat = active ? active.getAttribute('data-cat') : 'all';
        updateBagDisplay(cat);
    }
    autoSave();
}

// Special quest item definitions (auto-granted by main quests)
const specialQuestItems = {
    "Kasaka's Venom Fang": {
        name: "Kasaka's Venom Fang",
        type: 'equipment',
        subType: 'weapon',
        weaponType: 'dagger',
        rank: 'C',
        icon: '🔪',
        stats: { ATK: 25 },
        onHitEffects: [
            { type: 'bleed', damagePerTurn: 6, duration: 2, chance: 0.5 },
            { type: 'stun', duration: 1, chance: 0.3 }
        ]
    },
    "Baruka's Dagger": {
        name: "Baruka's Dagger",
        type: 'equipment',
        subType: 'weapon',
        weaponType: 'dagger',
        rank: 'A',
        icon: '🗡️',
        stats: { ATK: 110, AGI: 10 }
    },
    "Demon Monarch's Earring": {
        name: "Demon Monarch's Earring",
        type: 'equipment',
        subType: 'earring',
        rank: 'S',
        icon: '💎',
        stats: { STR: 20, VIT: 20 }
    },
    "Demon Monarch's Necklace": {
        name: "Demon Monarch's Necklace",
        type: 'equipment',
        subType: 'necklace',
        rank: 'S',
        icon: '📿',
        stats: { AGI: 20, INT: 20 }
    },
    "Demon Monarch's Ring": {
        name: "Demon Monarch's Ring",
        type: 'equipment',
        subType: 'ring',
        rank: 'S',
        icon: '💍',
        stats: { PER: 20, INT: 20 }
    },
    "Demon King's Daggers": {
        name: "Demon King's Daggers",
        type: 'equipment',
        subType: 'weapon',
        weaponType: 'dagger',
        rank: 'S',
        icon: '🗡️',
        stats: { ATK: 220 },
        specialEffect: 'strBonus' // ATK + STR
    },
    "Demon King's Longsword": {
        name: "Demon King's Longsword",
        type: 'equipment',
        subType: 'weapon',
        weaponType: 'greatsword',
        rank: 'S',
        icon: '⚔️',
        stats: { ATK: 350 },
        onHitEffects: [
            { type: 'lightning', damagePercent: 0.2, chance: 1.0 }
        ]
    },
    "Kamish's Wraith": {
        name: "Kamish's Wraith",
        type: 'equipment',
        subType: 'weapon',
        weaponType: 'dagger',
        rank: '??',
        icon: '🗡️',
        stats: { ATK: 1500 }
    },
    "Mana Crystal": {
        name: 'Mana Crystal',
        type: 'consumable',
        effect: 'mana',
        value: 50,
        icon: '🔋'
    },
    "Rune Stone": {
        name: 'Rune Stone',
        type: 'other',
        description: 'Sử dụng để mở khóa kỹ năng.'
    }
};

function damagePlayer(amount) {
    gameState.player.hp = Math.max(0, gameState.player.hp - amount);
    updateProfileDisplay();
    checkPlayerDeath();
}

function healPlayer(amount) {
    gameState.player.hp = Math.min(gameState.player.maxHp, gameState.player.hp + amount);
    updateProfileDisplay();
}

function setPlayerFatigue(value) {
    gameState.player.fatigue = Math.max(0, Math.min(100, value));
    updateProfileDisplay();
}

// ========== POWER RATING DISPLAY HELPERS ==========

// Get current hunter rank info
function getCurrentHunterInfo() {
    const level = gameState.player.level;
    const rankInfo = getRankByLevel(level);
    const powerIndex = getHunterPowerIndex(level);
    return {
        level,
        rank: rankInfo.rankName,
        rankKey: rankInfo.key,
        powerIndex,
        minLv: rankInfo.minLv,
        maxLv: rankInfo.maxLv
    };
}

// Get power rating description
function getPowerRatingDescription(rankKey) {
    const descriptions = {
        'E': 'Thợ săn yếu nhất.',
        'D': 'Thợ săn trung bình.',
        'C': 'Thợ săn lành nghề.',
        'B': 'Thợ săn mạnh.',
        'A-Low': 'Thợ săn A-Rank cấp thấp. Sức mạnh vượt trội.',
        'A-Mid': 'Thợ săn A-Rank cấp trung bình. Sức mạnh nổi bật.',
        'A-High': 'Thợ săn A-Rank cấp cao. Nhóm hunter top đầu quốc gia.',
        'S-Low': 'Thợ săn S-Rank cấp thấp. Sức mạnh vượt quá tầm kiểm soát.',
        'S-Mid': 'Thợ săn S-Rank cấp trung bình. Sức mạnh đỉnh cao.',
        'S-High': 'Thợ săn S-Rank cấp cao. Đỉnh cao của nhân loại.',
        'S-Top10': 'Top 10 thợ săn S-Rank trên thế giới. Huyền thoại sống.',
        'National': 'Thợ săn cấp quốc gia. Sự tồn tại của họ là sức mạnh của cả 1 quốc gia.'
    };
    return descriptions[rankKey] || 'Không xác định';
}

// Get monster difficulty comparison
function getMonsterPowerInfo(rank, type = 'normal') {
    const rankInfo = rankTable[rank];
    if (!rankInfo) return null;
    
    const hunterMaxStats = getHunterPowerIndex(rankInfo.maxLv);
    const multiplier = type === 'boss' ? 5 : 1.5;
    const monsterStats = Math.floor(hunterMaxStats * multiplier);
    
    return {
        rank: rankInfo.rankName,
        hunterStats: hunterMaxStats,
        monsterStats,
        type: type === 'boss' ? 'Boss' : 'Quái vật thường',
        multiplier: multiplier + 'x'
    };
}

// Add a new commander
function addCommander(name, level = 1, rank = 'F', icon = '⚔️') {
    const commander = {
        id: gameState.commanders.length + 1,
        name: name,
        customName: null,
        level: level,
        rank: rank,
        icon: icon,
        isShadow: false
    };
    gameState.commanders.push(commander);
    
    // Update list if modal is open
    const commandersModal = document.getElementById('commanders-modal');
    if (commandersModal && !commandersModal.classList.contains('hidden')) {
        updateCommandersList();
    }
    
    autoSave();
    return commander;
}

// Remove a commander
function removeCommander(commanderId) {
    gameState.commanders = gameState.commanders.filter(cmd => cmd.id !== commanderId);
    updateCommandersList();
}

// Open shadow detail modal
function openShadowDetailModal(commanderId) {
    const shadow = gameState.commanders.find(cmd => cmd.id === commanderId);
    if (!shadow || !shadow.isShadow) return;

    // Hide Shadow Commanders list when entering detail/upgrade flow
    const commandersModal = document.getElementById('commanders-modal');
    if (commandersModal) {
        commandersModal.classList.add('hidden');
    }

    let modal = document.getElementById('shadow-detail-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'shadow-detail-modal';
        modal.className = 'modal hidden';
        document.body.appendChild(modal);
    }

    // Always ensure correct z-index
    modal.style.zIndex = '1050';

    const currentRankIdx = shadowRankOrder.indexOf(shadow.shadowRank);
    const nextRank = currentRankIdx < shadowRankOrder.length - 1 ? shadowRankOrder[currentRankIdx + 1] : null;
    const currentRankConfig = shadowRankConfig[shadow.shadowRank];
    const nextRankConfig = nextRank ? shadowRankConfig[nextRank] : null;

    let fragCost = 0;
    if (nextRank) {
        const baseFrags = nextRankConfig.baseFrag;
        fragCost = Math.floor(baseFrags * Math.pow(1.5, currentRankIdx));
    }

    const displayName = shadow.customName || shadow.name;

    modal.innerHTML = `
        <div class="battle-panel" style="max-width: 500px; max-height: 80vh; overflow-y: auto;">
            <button class="status-close" onclick="closeShadowDetailModal()" style="color: #0f4;">×</button>
            <div class="status-title" style="color: #0f4;">${displayName}</div>
            <div style="padding: 20px; color: #0f4;">
                <div style="border: 1px solid #0f4; padding: 15px; margin-bottom: 15px; border-radius: 5px;">
                    <div style="font-size: 14px; margin-bottom: 10px;">🎖️ <strong>Bậc Rank Hiện Tại: ${shadow.shadowRank}</strong></div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px;">
                        <div>STR: ${shadow.STR}</div>
                        <div>AGI: ${shadow.AGI}</div>
                        <div>PER: ${shadow.PER}</div>
                        <div>VIT: ${shadow.VIT}</div>
                        <div>INT: ${shadow.INT}</div>
                    </div>
                </div>

                ${nextRank ? `
                    <div style="border: 1px solid #0fa; padding: 15px; margin-bottom: 15px; border-radius: 5px;">
                        <div style="font-size: 14px; margin-bottom: 10px; color: #0fa;">⬆️ <strong>Nâng cấp lên: ${nextRank}</strong></div>
                        <div style="color: #ff0;">
                            💎 Cần: ${fragCost} Shadow Fragments
                            ${gameState.resources.shadowFragments < fragCost ? ' <span style="color: #f44;">(không đủ)</span>' : ' <span style="color: #0f4;">(đủ)</span>'}
                        </div>
                        <button class="battle-btn" onclick="upgradeShadowRank(${commanderId})" 
                            style="margin-top: 15px; width: 100%; background: #0fa; color: #000;"
                            ${gameState.resources.shadowFragments < fragCost ? 'disabled' : ''}>
                            🚀 Nâng Cấp
                        </button>
                    </div>
                ` : `
                    <div style="border: 1px solid #f44; padding: 15px; margin-bottom: 15px; border-radius: 5px;">
                        <div style="font-size: 14px; color: #f44;">👑 Đạt Bậc Cao Nhất: Grand Marshal</div>
                    </div>
                `}

                ${shadow.shadowRank !== 'Normal' && shadowRankConfig[shadow.shadowRank].canRename ? `
                    <button class="battle-btn" onclick="openRenameModal(${commanderId})" 
                        style="width: 100%; background: #0066ff; color: #FFF;">
                        ✏️ Đặt Tên Lại
                    </button>
                ` : ''}
            </div>
        </div>
    `;

    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeShadowDetailModal() {
    const modal = document.getElementById('shadow-detail-modal');
    if (modal) {
        modal.classList.add('hidden');
        // Do not remove - just hide so it can be reused
    }
    const overlay = document.getElementById('modal-overlay');
    if (overlay) overlay.classList.add('hidden');

    // Re-open Shadow Commanders modal immediately when detail modal is closed
    const commandersModal = document.getElementById('commanders-modal');
    if (commandersModal) {
        updateCommandersList();
        commandersModal.classList.remove('hidden');
        commandersModal.style.zIndex = '1100';
        if (overlay) overlay.classList.remove('hidden');
    }
}

function getShadowStatTotal(cmd) {
    return (cmd.STR || 0) + (cmd.AGI || 0) + (cmd.PER || 0) + (cmd.VIT || 0) + (cmd.INT || 0);
}

function getHighestShadowCommander() {
    const shadows = gameState.commanders.filter(c => c.isShadow);
    if (shadows.length === 0) return null;
    let highest = shadows[0];
    let highestValue = getShadowStatTotal(highest);
    shadows.forEach(cmd => {
        const total = getShadowStatTotal(cmd);
        if (total > highestValue) {
            highestValue = total;
            highest = cmd;
        }
    });
    return highest;
}

function hasGrandMarshal() {
    return gameState.commanders.some(c => c.isShadow && c.shadowRank === 'Grand Marshal');
}

function upgradeShadowRank(commanderId) {
    const shadow = gameState.commanders.find(cmd => cmd.id === commanderId);
    if (!shadow || !shadow.isShadow) return;

    const currentRankIdx = shadowRankOrder.indexOf(shadow.shadowRank);
    if (currentRankIdx === -1) {
        console.error('Invalid shadowRank for commander:', shadow);
        alert('⚠️ Lỗi: xếp hạng Shadow không tồn tại. Vui lòng kiểm tra lại dữ liệu.');
        return;
    }

    if (currentRankIdx >= shadowRankOrder.length - 1) {
        alert('Shadow đã ở bậc cao nhất!');
        return;
    }

    const nextRank = shadowRankOrder[currentRankIdx + 1];
    const nextRankConfig = shadowRankConfig[nextRank];
    const currentRankConfig = shadowRankConfig[shadow.shadowRank];

    if (!nextRankConfig || !currentRankConfig) {
        console.error('Shadow rank config missing', shadow.shadowRank, nextRank);
        alert('⚠️ Lỗi cấu hình xếp hạng Shadow.');
        return;
    }

    // Grand Marshal bonus rule
    if (nextRank === 'Grand Marshal') {
        const existingGM = gameState.commanders.find(c => c.isShadow && c.shadowRank === 'Grand Marshal');
        if (existingGM && existingGM.id !== commanderId) {
            alert('🔒 Chỉ có duy nhất 1 Grand Marshal. Đã có tướng lĩnh khác đạt Grand Marshal.');
            return;
        }

        const highest = getHighestShadowCommander();
        if (highest && highest.id !== commanderId) {
            alert('🔒 Chỉ tướng lĩnh có chỉ số cao nhất mới được lên Grand Marshal.');
            return;
        }
    }

    const baseFrags = nextRankConfig.baseFrag;
    const fragCost = Math.floor(baseFrags * Math.pow(1.5, currentRankIdx));

    if (gameState.resources.shadowFragments < fragCost) {
        alert(`💎 Không đủ Shadow Fragments! Cần ${fragCost}, có ${gameState.resources.shadowFragments}`);
        return;
    }

    // Save old stats for notification
    const oldRank = shadow.shadowRank;
    const oldSTR = shadow.STR;
    const oldAGI = shadow.AGI;
    const oldPER = shadow.PER;
    const oldVIT = shadow.VIT;
    const oldINT = shadow.INT;

    // Deduct fragments
    gameState.resources.shadowFragments -= fragCost;

    // Upgrade rank
    shadow.shadowRank = nextRank;
    const newConfig = shadowRankConfig[nextRank];
    const statMultiplier = newConfig.statMultiplier / shadowRankConfig[oldRank].statMultiplier;

    shadow.STR = Math.floor(shadow.STR * statMultiplier);
    shadow.AGI = Math.floor(shadow.AGI * statMultiplier);
    shadow.PER = Math.floor(shadow.PER * statMultiplier);
    shadow.VIT = Math.floor(shadow.VIT * statMultiplier);
    shadow.INT = Math.floor(shadow.INT * statMultiplier);

    // Show upgrade notification
    showShadowUpgradeNotification(oldRank, nextRank, oldSTR, oldAGI, oldPER, oldVIT, oldINT, shadow);

    // Update displays
    updateDisplay();
    updateCommandersList();
    closeShadowDetailModal();
}

function showShadowUpgradeNotification(oldRank, newRank, oldSTR, oldAGI, oldPER, oldVIT, oldINT, shadow) {
    // Hide shadow detail modal if open
    const shadowDetailModal = document.getElementById('shadow-detail-modal');
    if (shadowDetailModal) {
        shadowDetailModal.classList.add('hidden');
        shadowDetailModal.style.zIndex = '1050';
    }
    
    // Hide commanders modal if open (do not remove)
    const commandersModal = document.getElementById('commanders-modal');
    if (commandersModal) {
        commandersModal.classList.add('hidden');
        commandersModal.style.zIndex = '1100';
    }
    
    const modal = document.createElement('div');
    modal.id = 'shadow-upgrade-notification';
    modal.className = 'modal';
    modal.style.zIndex = '99999';
    modal.innerHTML = `
        <div class="battle-panel" style="background: linear-gradient(135deg, #0fa, #00ff44, #0f0);">
            <div class="status-title" style="color: #000; text-shadow: none;">${oldRank.toUpperCase()} → ${newRank.toUpperCase()}</div>
            <div style="padding: 20px; color: #000; text-align: center;">
                <div style="font-size: 20px; margin-bottom: 20px; font-weight: bold;">🎊 Nâng cấp thành công!</div>
                <div style="border: 2px solid #000; padding: 15px; margin-bottom: 20px; border-radius: 5px;">
                    <div style="margin-bottom: 10px; font-weight: bold;">Chỉ Số Sau Nâng Cấp:</div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px; text-align: left;">
                        <div>STR: ${shadow.STR}</div>
                        <div>AGI: ${shadow.AGI}</div>
                        <div>PER: ${shadow.PER}</div>
                        <div>VIT: ${shadow.VIT}</div>
                        <div>INT: ${shadow.INT}</div>
                    </div>
                    <div style="margin-top: 10px; font-size: 13px; color: #222;">(Tăng từ STR ${oldSTR}, AGI ${oldAGI}, PER ${oldPER}, VIT ${oldVIT}, INT ${oldINT})</div>
                </div>
                <button class="battle-btn" onclick="closeShadowUpgradeModal();" 
                    style="background: #000; color: #0fa; width: 100%; font-weight: bold;">
                    ✅ Return to Shadow Commanders
                </button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    // Force move to end to ensure correct stacking
    document.body.appendChild(modal);
}

function closeShadowUpgradeModal() {
    // Close upgrade notification modal by ID
    const upgradeModal = document.getElementById('shadow-upgrade-notification');
    if (upgradeModal) upgradeModal.remove();

    // Ensure commander list is refreshed immediately
    updateCommandersList();
    
    // Show commanders modal again if it was hidden
    const commandersModal = document.getElementById('commanders-modal');
    if (commandersModal && commandersModal.classList.contains('hidden')) {
        commandersModal.classList.remove('hidden');
        commandersModal.style.zIndex = '1100';
    }
    
    const overlay = document.getElementById('modal-overlay');
    if (overlay) {
        overlay.classList.add('hidden');
        overlay.style.zIndex = '99997';
    }
}

function openRenameModal(commanderId) {
    const shadow = gameState.commanders.find(cmd => cmd.id === commanderId);
    if (!shadow || !shadow.isShadow) return;

    const displayName = shadow.customName || shadow.name;
    const newName = prompt(`Nhập tên mới cho Shadow (hiện tại: ${displayName}):`, displayName);

    if (newName && newName.trim()) {
        shadow.customName = newName.trim();
        updateDisplay();
        updateCommandersList();
        closeShadowDetailModal();
        alert(`✅ Đã đặt tên Shadow thành: ${newName}`);
    }
}

// Combat helper
function fight(attacker, defender) {
    const res = applyDamage(attacker, defender);
    console.log(`${attacker.name} hits ${defender.name} for ${res.damage}${res.isCrit ? ' (CRIT!)' : ''}`);
    return res;
}

// Parse quests from README.md content
const readmeContent = "Solo Leveling Quest list";

// Demon Castle functions
function openDemonCastleModal() {
    let modal = document.getElementById('demon-castle-modal');
    if (!modal) {
        modal = createDemonCastleModal();
    }
    updateDemonCastleDisplay();
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeDemonCastleModal() {
    const modal = document.getElementById('demon-castle-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

function createDemonCastleModal() {
    const modal = document.createElement('div');
    modal.id = 'demon-castle-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="battle-panel" style="background: url('image/Demon Castle Dungeon.png') center center / cover no-repeat; color: #FFD700; max-height: 80vh; overflow-y: auto;">
            <button class="status-close" id="close-demon-castle-panel" style="color: #FFD700;">×</button>
            <div class="status-title" style="color: #FFD700; text-shadow: 0 0 10px #FF0000;">🔥 DEMON CASTLE 🔥</div>
            <div id="demon-castle-content"></div>
        </div>
    `;
    document.body.appendChild(modal);
    document.getElementById('close-demon-castle-panel').onclick = closeDemonCastleModal;
    return modal;
}

function updateDemonCastleDisplay() {
    const content = document.getElementById('demon-castle-content');
    if (!content) return;

    if (!gameState.demonCastle.cerberusDefeated) {
        // Show Cerberus battle
        content.innerHTML = `
            <div style="text-align: center; padding: 20px;">
                <div style="font-size: 24px; margin-bottom: 20px;">🐕‍🦺 Cerberus - High A-Rank Boss</div>
                <div style="font-size: 16px; margin-bottom: 20px;">Phải đánh bại Cerberus để mở cửa vào Lâu đài quỷ!</div>
                <button class="battle-btn" onclick="startCerberusBattle()" style="background: #8B0000; border: 2px solid #FFD700;">⚔️ Chiến đấu với Cerberus</button>
            </div>
        `;
    } else {
        // Show floor selection
        const currentFloor = gameState.demonCastle.currentFloor;
        const defeatedFloors = gameState.demonCastle.defeatedFloors;
        const nextFloor = defeatedFloors.length > 0 ? Math.max(...defeatedFloors) + 1 : 1;

        let floorButtons = '';
        for (let i = 1; i <= 100; i++) {
            const isDefeated = defeatedFloors.includes(i);
            const isCurrent = i === nextFloor;
            // Check accessibility: must pass nextFloor and if floor >= 76, must complete MQ137
            let isAccessible = i <= nextFloor;
            if (isAccessible && i >= 76) {
                isAccessible = gameState.mainQuests.completedQuests.includes('MQ137');
            }
            
            let buttonStyle = 'background: #333; color: #666;';
            if (isDefeated) buttonStyle = 'background: #228B22; color: #FFF;';
            else if (isCurrent) buttonStyle = 'background: #FFD700; color: #000;';
            else if (isAccessible) buttonStyle = 'background: #8B0000; color: #FFF;';
            
            const buttonText = isDefeated ? `✅ Tầng ${i}` : isCurrent ? `🎯 Tầng ${i}` : isAccessible ? `🔥 Tầng ${i}` : `🔒 Tầng ${i}`;
            
            floorButtons += `<button class="battle-btn" style="${buttonStyle} margin: 5px; width: 120px;" 
                ${isAccessible ? `onclick="enterDemonFloor(${i})"` : 'disabled'}>${buttonText}</button>`;
        }

        content.innerHTML = `
            <div style="text-align: center; padding: 20px;">
                <div style="font-size: 20px; margin-bottom: 20px;">🏰 Lâu đài quỷ - 100 tầng</div>
                <div style="font-size: 16px; margin-bottom: 20px;">Tầng hiện tại: ${nextFloor > 100 ? 'Hoàn thành!' : nextFloor}</div>
                <div style="display: grid; grid-template-columns: repeat(10, 1fr); gap: 5px; max-height: 400px; overflow-y: auto;">
                    ${floorButtons}
                </div>
            </div>
        `;
    }
}

function startCerberusBattle() {
    const cerberus = demonCastleConfig.cerberus;
    const cerberusHp = cerberus.hp + ((cerberus.vit * 50) * 5); // Boss formula
    const enemy = {
        name: cerberus.name,
        STR: cerberus.str,
        PER: cerberus.per,
        ATK: cerberus.atk,
        hp: cerberusHp,
        maxHp: cerberusHp,
        EnemyDefense: cerberus.def,
        AGI: cerberus.per,
        Armor: cerberus.def * 2,
        MagicResistance: cerberus.def * 1.5,
        isBoss: true
    };

    gameState.battle.isInBattle = true;
    gameState.battle.currentEnemy = { ...enemy };
    gameState.battle.dungeonReward = { type: 'demon', goldReward: 10000, expReward: 5000, isQuest: false };
    gameState.demonCastle.inCerberusBattle = true;

    closeDemonCastleModal();
    setTimeout(() => {
        openBattleModal(enemy);
        addBattleLog(`⚔️ Chiến đấu bắt đầu với ${enemy.name}!`);
        updateBattleDisplay();
    }, 100);
}

function enterDemonFloor(floor) {
    if (gameState.demonCastle.defeatedFloors.includes(floor)) {
        alert('Tầng này đã hoàn thành!');
        return;
    }

    // Check quest requirement for floor 76+
    if (floor >= 76) {
        if (!gameState.mainQuests.completedQuests.includes('MQ137')) {
            alert('🔒 Bạn phải hoàn thành MQ137 trước khi vào tầng 76 và cao hơn!');
            return;
        }
    }

    gameState.demonCastle.currentFloor = floor;
    gameState.demonCastle.inFloorBattle = true;
    gameState.demonCastle.floorEnemiesDefeated = 0;

    // Generate 5 demons for the floor (wave system with max 4 active)
    const demons = [];
    for (let i = 0; i < 5; i++) {
        const demon = generateDemonForFloor(floor);
        demons.push(demon);
    }
    gameState.demonCastle.currentFloorDemons = demons;

    closeDemonCastleModal();
    startDemonFloorBattle();
}

function generateDemonForFloor(floor) {
    let minRank, maxRank;
    if (floor <= 50) {
        minRank = 'C';
        maxRank = 'Low A';
    } else if (floor <= 75) {
        minRank = 'Low A';
        maxRank = 'Mid A';
    } else {
        minRank = 'Mid A';
        maxRank = 'Mid A';
    }

    const rank = Math.random() < 0.5 ? minRank : maxRank;
    const baseStats = getStatsByRank(rank);
    const multiplier = 1 + (floor - 1) * 0.05; // Increase with floor

    // Monster HP formula: MonsterBaseHP + ((monstervit * 20) * 2)
    const monsterVit = baseStats.vit || 40; // fallback for safety
    const calculatedHp = Math.floor(baseStats.hp * multiplier) + ((monsterVit * 20) * 2);

    return {
        name: `Demon ${floor}-${Math.floor(Math.random() * 1000)}`,
        STR: Math.floor(baseStats.str * multiplier),
        PER: Math.floor(baseStats.per * multiplier),
        ATK: Math.floor(baseStats.atk * multiplier),
        hp: calculatedHp,
        maxHp: calculatedHp,
        EnemyDefense: Math.floor(baseStats.def * multiplier),
        AGI: Math.floor(baseStats.per * multiplier),
        Armor: Math.floor(baseStats.def * multiplier * 2),
        MagicResistance: Math.floor(baseStats.def * multiplier * 1.5),
        isBoss: false
    };
}

function getStatsByRank(rank) {
    const stats = {
        'C': { str: 30, per: 20, atk: 25, hp: 1500, vit: 30, def: 15 },
        'Low A': { str: 50, per: 35, atk: 40, hp: 2500, vit: 45, def: 25 },
        'Mid A': { str: 70, per: 50, atk: 55, hp: 3500, vit: 60, def: 35 }
    };
    return stats[rank] || stats['C'];
}

function startDemonFloorBattle() {
    const demons = gameState.demonCastle.currentFloorDemons;
    if (demons.length === 0) {
        completeDemonFloor();
        return;
    }

    // Start with up to 4 active enemies
    gameState.battle.currentEnemies = [];
    for (let i = 0; i < 4 && demons.length > 0; i++) {
        gameState.battle.currentEnemies.push(demons.shift());
    }

    gameState.battle.currentTargetIndex = 0;
    gameState.battle.currentEnemy = gameState.battle.currentEnemies[0];
    gameState.battle.isInBattle = true;
    gameState.battle.dungeonReward = { type: 'demon', goldReward: 200, expReward: 100, isQuest: false };

    setTimeout(() => {
        openBattleModal(gameState.battle.currentEnemy);
        addBattleLog(`⚔️ Bắt đầu tầng ${gameState.demonCastle.currentFloor} với ${gameState.battle.currentEnemies.length} kẻ địch!`);
        updateBattleDisplay();
    }, 100);
}

function completeDemonFloor() {
    const floor = gameState.demonCastle.currentFloor;

    // Mark floor as defeated for progression
    if (!gameState.demonCastle.defeatedFloors.includes(floor)) {
        gameState.demonCastle.defeatedFloors.push(floor);
    }

    // Check for boss
    if (demonCastleConfig.bosses[floor]) {
        // Boss battle - keep inFloorBattle = true for proper handler routing
        const boss = demonCastleConfig.bosses[floor];
        // Calculate Demon Castle Boss HP: BASEHP + ((VIT * 100) * 5)
        const demonBossVit = boss.vit || 100;
        const calculatedDemonBossHp = boss.hp + ((demonBossVit * 50) * 5);
        
        const enemy = {
            name: boss.name,
            STR: boss.str,
            PER: boss.per,
            ATK: boss.atk,
            hp: calculatedDemonBossHp,
            maxHp: calculatedDemonBossHp,
            EnemyDefense: boss.def,
            AGI: boss.per,
            Armor: boss.def * 2,
            MagicResistance: boss.def * 1.5,
            isBoss: true
        };

        gameState.battle.isInBattle = true;
        gameState.battle.currentEnemy = { ...enemy };
        gameState.battle.dungeonReward = { type: 'demon', goldReward: 20000, expReward: 10000, items: boss.rewards, isQuest: false };

        // CRITICAL: Keep inFloorBattle = true so boss victory is handled correctly!
        gameState.demonCastle.inFloorBattle = true;

        setTimeout(() => {
            openBattleModal(enemy);
            addBattleLog(`👹 Boss xuất hiện: ${enemy.name}!`);
            updateBattleDisplay();
        }, 100);
    } else {
        // Normal floor completion - set flag to false since there's no boss
        gameState.demonCastle.inFloorBattle = false;
        addExp(500);
        addGold(1000);
        addBattleLog(`✅ Hoàn thành tầng ${floor}! Nhận giấy phép lên tầng tiếp theo.`);

        // Close battle modal before showing continue modal
        closeBattleModal();
        showDemonFloorContinueModal();
    }
}

function showDemonFloorContinueModal() {
    const modal = document.createElement('div');
    modal.id = 'demon-floor-continue-modal';
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="battle-panel" style="background: linear-gradient(135deg, #8B0000, #DC143C, #FF4500); color: #FFD700;">
            <div class="status-title" style="color: #FFD700;">🏰 Hoàn thành tầng!</div>
            <div style="text-align: center; padding: 20px;">
                <div style="font-size: 18px; margin-bottom: 20px;">Bạn nhận được giấy phép để lên tầng tiếp theo!</div>
                <button class="battle-btn" onclick="continueToNextFloor()" style="background: #FFD700; color: #000; margin: 10px;">🔥 Tiếp tục lên tầng</button>
                <button class="battle-btn" onclick="exitDemonCastle()" style="background: #333; color: #FFF; margin: 10px;">🚪 Ra ngoài</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function continueToNextFloor() {
    const modal = document.getElementById('demon-floor-continue-modal');
    if (modal) modal.remove();
    document.getElementById('modal-overlay').classList.add('hidden');

    const nextFloor = (gameState.demonCastle.currentFloor || 0) + 1;
    
    // Save current progression
    gameState.demonCastle.currentFloor = nextFloor;

    // If already cleared, open Demon Castle UI to select
    if (gameState.demonCastle.defeatedFloors.includes(nextFloor)) {
        openDemonCastleModal();
        return;
    }

    // Immediately enter the next floor battle
    enterDemonFloor(nextFloor);
}

function exitDemonCastle() {
    document.getElementById('demon-floor-continue-modal').remove();
    document.getElementById('modal-overlay').classList.add('hidden');
    // Return to main screen
}

// ========== DOUBLE DUNGEON FUNCTIONS ==========

// Open Double Dungeon modal
function openDoubleDungeonModal() {
    let modal = document.getElementById('double-dungeon-modal');
    if (!modal) {
        modal = createDoubleDungeonModal();
    }
    modal.classList.remove('hidden');
    document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeDoubleDungeonModal() {
    const modal = document.getElementById('double-dungeon-modal');
    if (modal) modal.classList.add('hidden');
    document.getElementById('modal-overlay').classList.add('hidden');
}

function createDoubleDungeonModal() {
    const modal = document.createElement('div');
    modal.id = 'double-dungeon-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
        <div class="battle-panel" style="background: linear-gradient(135deg, #1a0033, #330066, #000033); color: #b300ff; text-align: center; padding: 30px;">
            <button class="status-close" id="close-double-dungeon-panel" style="color: #b300ff;">×</button>
            <div class="status-title" style="color: #b300ff; text-shadow: 0 0 15px #6600ff;">🌑 DOUBLE DUNGEON 🌑</div>
            <div style="font-size: 18px; margin: 20px 0; line-height: 1.8;">
                <p>Hầm ngục kép với các tượng đá bí ẩn...</p>
                <p style="color: #ff6600;">⚠️ CẢNH BÁO: SKILL sẽ bị khóa!</p>
            </div>
            <div style="margin-top: 30px;">
                <button class="battle-btn" onclick="startDoubleDungeonBattle()" style="background: #b300ff; border: 2px solid #ff6600; color: #FFF; font-weight: bold; padding: 12px 24px; font-size: 16px;">⚔️ Vào Hầm Ngục</button>
                <button class="battle-btn" onclick="closeDoubleDungeonModal()" style="background: #333; border: 2px solid #666; color: #aaa; padding: 12px 24px; margin-left: 10px;">❌ Hủy</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    document.getElementById('close-double-dungeon-panel').onclick = closeDoubleDungeonModal;
    const panel = modal.querySelector('.battle-panel');
    panel.addEventListener('click', e => e.stopPropagation());
    return modal;
}

// Start Double Dungeon battle
function startDoubleDungeonBattle() {
    closeDoubleDungeonModal();
    
    // Lock Job Skills
    gameState.battle.jobSkillsLocked = true;
    gameState.doubleDungeon = gameState.doubleDungeon || {
        inProgress: true,
        currentRound: 1, // 1 or 2 for Stone Statues
        stoneStatuesDefeated: 0,
        statueOfGodDefeated: false,
        kandiaru: null
    };
    
    gameState.doubleDungeon.inProgress = true;
    gameState.doubleDungeon.currentRound = 1;
    gameState.doubleDungeon.stoneStatuesDefeated = 0;
    gameState.doubleDungeon.statueOfGodDefeated = false;
    
    startRound1DoubleDungeon();
}

// Round 1: Fight 10 Stone Statues
function startRound1DoubleDungeon() {
    const roundNum = gameState.doubleDungeon.currentRound;
    
    // Get Mid S-Rank stats (approx Lv 85)
    const midSRankStats = getStatsByLevel(85);
    const baseStat = Math.floor(midSRankStats.str * 5); // 5x multiplier for boss
    
    // Create 10 Stone Statues for this round (20 total, 10 per round)
    const stoneStatues = [];
    for (let i = 0; i < 10; i++) {
        const stoneHp = 2000 + ((90 * 50) * 5); // BaseHP + ((VIT * 50) * 5) - Boss formula
        stoneStatues.push({
            name: `Stone Statue ${gameState.doubleDungeon.stoneStatuesDefeated + i + 1}`,
            STR: Math.floor(baseStat * 1.2),
            PER: Math.floor(baseStat * 0.8),
            AGI: Math.floor(baseStat * 0.8),
            ATK: Math.floor(baseStat * 0.5),
            hp: stoneHp,
            maxHp: stoneHp,
            EnemyDefense: Math.floor(baseStat * 0.6),
            Armor: Math.floor(baseStat * 0.6),
            MagicResistance: Math.floor(baseStat * 0.3)
        });
    }
    
    gameState.doubleDungeon.currentRoundEnemies = stoneStatues;
    
    // Start first battle of round
    startDoubleDungeonEnemyBattle();
}

// Fight next enemy in current round
function startDoubleDungeonEnemyBattle() {
    const enemies = gameState.doubleDungeon.currentRoundEnemies;

    if (enemies.length === 0) {
        // Round completed - check if need next round or move to Statue of God
        if (gameState.doubleDungeon.currentRound === 1) {
            gameState.doubleDungeon.currentRound = 2;
            startRound1DoubleDungeon(); // Same enemies, 10 more
        } else {
            // All 20 Stone Statues defeated - Face Statue of God
            startStatueOfGodBattle();
        }
        return;
    }

    const enemy = enemies.shift();

    // Setup battle state for Double Dungeon enemy
    gameState.battle.isInBattle = true;
    gameState.battle.currentEnemy = { ...enemy };
    gameState.battle.battleLog = [];
    gameState.battle.pendingReward = null;
    gameState.battle.enemyStatus = [];

    gameState.battle.stealthActive = false;
    gameState.battle.enemyDamageMultiplier = 1;
    gameState.battle.enemyDamageBuffTurns = 0;
    gameState.battle.shadowSoldiers = [];
    gameState.battle.shadowRegenTurns = 0;
    gameState.battle.monarchDomainTurns = 0;
    gameState.battle.playerDamageMultiplier = 1;

    gameState.battle.turnQueue = buildBattleTurnQueue();
    gameState.battle.currentTurnIndex = 0;
    gameState.battle.speed = 1;
    gameState.battle.playerStunned = false;
    gameState.battle.enemyStunned = false;

    gameState.battle.jobSkillsLocked = true;
    gameState.battle.dungeonReward = { type: 'doubleDungeon', goldReward: 0, expReward: 1000, isQuest: false };
    gameState.doubleDungeon.stoneStatuesDefeated++;

    const attackBtn = document.getElementById('battle-attack-btn');
    const skillsBtn = document.getElementById('battle-skills-btn');
    if (attackBtn) attackBtn.disabled = false;
    if (skillsBtn) skillsBtn.disabled = true;

    setTimeout(() => {
        openBattleModal(enemy);
        const remaining = gameState.doubleDungeon.currentRoundEnemies.length;
        addBattleLog(`⚔️ Round ${gameState.doubleDungeon.currentRound}: ${enemy.name}!`);
        addBattleLog(`📊 Còn lại trong vòng: ${remaining}`);
        updateBattleDisplay();
        updateTurnOrderUI();
    }, 100);
}

// Fight Statue of God
function startStatueOfGodBattle() {
    // High S-Rank stats (approx Lv 95)
    const highSRankStats = getStatsByLevel(95);
    const baseStat = Math.floor(highSRankStats.str * 5); // 5x multiplier for boss
    
    const statueOfGodHp = 3000 + ((104 * 50) * 5); // BaseHP + ((VIT * 50) * 5) - Boss formula
    
    const enemy = {
        name: 'Statue of God',
        STR: Math.floor(baseStat * 1.2),
        PER: Math.floor(baseStat * 0.8),
        ATK: Math.floor(baseStat * 0.5),
        hp: statueOfGodHp,
        maxHp: statueOfGodHp,
        EnemyDefense: Math.floor(baseStat * 0.6)
    };
    
    gameState.battle.isInBattle = true;
    gameState.battle.currentEnemy = { ...enemy };
    gameState.battle.battleLog = [];
    gameState.battle.pendingReward = null;
    gameState.battle.enemyStatus = [];

    gameState.battle.stealthActive = false;
    gameState.battle.enemyDamageMultiplier = 1;
    gameState.battle.enemyDamageBuffTurns = 0;
    gameState.battle.shadowSoldiers = [];
    gameState.battle.shadowRegenTurns = 0;
    gameState.battle.monarchDomainTurns = 0;
    gameState.battle.playerDamageMultiplier = 1;

    gameState.battle.turnQueue = buildBattleTurnQueue();
    gameState.battle.currentTurnIndex = 0;
    gameState.battle.speed = 1;
    gameState.battle.playerStunned = false;
    gameState.battle.enemyStunned = false;

    gameState.battle.jobSkillsLocked = true;
    gameState.battle.dungeonReward = { type: 'doubleDungeon', goldReward: 0, expReward: 5000, isQuest: false };
    gameState.doubleDungeon.inStatueOfGodBattle = true;

    const attackBtn = document.getElementById('battle-attack-btn');
    const skillsBtn = document.getElementById('battle-skills-btn');
    if (attackBtn) attackBtn.disabled = false;
    if (skillsBtn) skillsBtn.disabled = true;

    setTimeout(() => {
        openBattleModal(enemy);
        addBattleLog(`⚔️ Mini-Boss xuất hiện: ${enemy.name}!`);
        addBattleLog('👹 Bộ ba vật phẩm hiếm có...');
        updateBattleDisplay();
        updateTurnOrderUI();
    }, 100);
}

// Fight Kandiaru (Final Boss)
function startKandiarus() {
    // National level stats (Lv 140)
    const nationalStats = getStatsByLevel(140);
    const baseStat = Math.floor(nationalStats.str * 5); // 5x multiplier for boss
    
    const kandiaruHp = 5000 + ((239 * 50) * 5); // BaseHP + ((VIT * 50) * 5) - Boss formula
    
    const enemy = {
        name: 'Kandiaru',
        STR: Math.floor(baseStat * 1.2),
        PER: Math.floor(baseStat * 0.8),
        ATK: Math.floor(baseStat * 0.5),
        hp: kandiaruHp,
        maxHp: kandiaruHp,
        EnemyDefense: Math.floor(baseStat * 0.6)
    };
    
    gameState.battle.isInBattle = true;
    gameState.battle.currentEnemy = { ...enemy };
    gameState.battle.battleLog = [];
    gameState.battle.pendingReward = null;
    gameState.battle.enemyStatus = [];

    gameState.battle.stealthActive = false;
    gameState.battle.enemyDamageMultiplier = 1;
    gameState.battle.enemyDamageBuffTurns = 0;
    gameState.battle.shadowSoldiers = [];
    gameState.battle.shadowRegenTurns = 0;
    gameState.battle.monarchDomainTurns = 0;
    gameState.battle.playerDamageMultiplier = 1;

    gameState.battle.turnQueue = buildBattleTurnQueue();
    gameState.battle.currentTurnIndex = 0;
    gameState.battle.speed = 1;
    gameState.battle.playerStunned = false;
    gameState.battle.enemyStunned = false;

    gameState.battle.jobSkillsLocked = true;
    gameState.battle.dungeonReward = { type: 'doubleDungeon', goldReward: 50000, expReward: 20000, isQuest: false };
    gameState.doubleDungeon.inKandiaruBattle = true;

    const attackBtn = document.getElementById('battle-attack-btn');
    const skillsBtn = document.getElementById('battle-skills-btn');
    if (attackBtn) attackBtn.disabled = false;
    if (skillsBtn) skillsBtn.disabled = true;

    setTimeout(() => {
        openBattleModal(enemy);
        addBattleLog(`⚔️ BOSS CUỐI CÙNG xuất hiện: ${enemy.name}!`);
        addBattleLog('💀 Kandiaru - Thách thức cuối!');
        updateBattleDisplay();
        updateTurnOrderUI();
    }, 100);
}

// Handle Double Dungeon battle victory
function handleDoubleDungeonVictory() {
    const enemyName = gameState.battle.currentEnemy.name;
    addBattleLog(`✅ ${enemyName} bị tiêu diệt!`);

    // Check which stage was defeated
    if (enemyName.includes('Stone Statue')) {
        // Stone Statue defeated
        const enemiesLeft = gameState.doubleDungeon.currentRoundEnemies.length;
        if (enemiesLeft === 0 && gameState.doubleDungeon.currentRound === 2) {
            // All 20 Stone Statues defeated - move to Statue of God
            addBattleLog(`🏆 Tất cả 20 Stone Statue đã bị đánh bại!`);
            setTimeout(() => {
                closeBattleModal();
                setTimeout(() => {
                    startStatueOfGodBattle();
                }, 500);
            }, 800);
        } else {
            // Continue with next enemy
            setTimeout(() => {
                closeBattleModal();
                setTimeout(() => {
                    startDoubleDungeonEnemyBattle();
                }, 500);
            }, 800);
        }
    } else if (enemyName === 'Statue of God') {
        // Mini-boss Statue of God defeated
        gameState.doubleDungeon.statueOfGodDefeated = true;
        addBattleLog(`👹 Mini-Boss Statue of God bị bại! Sắp gặp Boss Kandiaru...`);
        addExp(5000);
        
        setTimeout(() => {
            closeBattleModal();
            setTimeout(() => {
                startKandiarus();
            }, 500);
        }, 800);
    } else if (enemyName === 'Kandiaru') {
        // Final Boss Kandiaru defeated
        gameState.doubleDungeon.inProgress = false;
        gameState.battle.jobSkillsLocked = false;
        
        // Mark as completed
        const keystoneIndex = gameState.keystones.available.indexOf('doubleDungeon');
        if (keystoneIndex > -1) {
            gameState.keystones.available.splice(keystoneIndex, 1);
        }
        
        // Add Black Heart reward
        gameState.player.blackHeart = true;
        // update attributes with recalc to avoid reset from later recalcPlayerAttributes()
        recalcPlayerAttributes();
        gameState.player.mp = Math.min(gameState.player.mp + 100000, gameState.player.maxMp);
        
        addBattleLog(`💀 KANDIARU BỊ ĐÁNH BẠI!!!`);
        addBattleLog(`🌑 Nhận được Black Heart!`);
        addBattleLog(`⭐ Nhận được 70000 EXP!`); // 20000 (Kandiaru) + 50000 (from MQ217)
        addBattleLog(`💰 Nhận được 150000 Gold!`); // 50000 (Kandiaru) + 100000 (from MQ217)
        
        addExp(70000); // 20000 (Kandiaru) + 50000 (from MQ217)
        addGold(150000); // 50000 (Kandiaru) + 100000 (from MQ217)
        
        updateProfileDisplay();
        
        setTimeout(() => {
            // Mark double dungeon completion in main quest state for story progression
            if (!gameState.mainQuests) gameState.mainQuests = {};
            gameState.mainQuests.doubleDungeonCompleted = true;

            // Try to advance the main quest chain from MQ216 to MQ217
            tryAdvanceMainQuest('MQ216');

            // Update on-screen quest panel if open
            updateMainQuestDisplay();

            closeBattleModal();
            setTimeout(() => {
                alert('🎉 Bạn đã hoàn thành Double Dungeon!');
                updateKeystoneStatus();
            }, 500);
        }, 800);
    }
}

function parseQuests(content) {
    const lines = content.split('\n');
    const quests = [];
    let currentArc = '';
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (line.startsWith('ARC ')) {
            currentArc = line;
        } else if (line.match(/^\d+\s+MQ/)) {
            const parts = line.split('\t');
            if (parts.length >= 6) {
                quests.push({
                    arc: currentArc,
                    level: parseInt(parts[0]),
                    id: parts[1],
                    name: parts[2],
                    description: parts[3],
                    requirement: parts[4],
                    reward: parts[5]
                });
            }
        }
    }
    return quests;
}

const quests = parseQuests(readmeContent);

// fallback elements for any legacy code that may still use them
const statsDiv = document.getElementById('stats') ? document.getElementById('stats') : {innerHTML: ''};
const inventoryDiv = document.getElementById('inventory') ? document.getElementById('inventory') : {innerHTML: ''};

// legacy canvas/battle/map section removed

// ===== SPLASH SCREEN & MAIN MENU =====
document.addEventListener('DOMContentLoaded', () => {
    setupSplashScreen();
    setupEventListeners();
    setupAutoSave();
    updateDisplay();
});

function setupSplashScreen() {
    const splashScreen = document.getElementById('splash-screen');
    const tapArea = document.getElementById('splash-tap-area');

    if (!splashScreen) return;

    const handleTap = () => {
        const fade = document.getElementById('fade-screen');
        if (fade) fade.classList.remove('hidden');

        setTimeout(() => {
            splashScreen.classList.add('hidden');
            showMainMenu();
            if (fade) fade.classList.add('hidden');
        }, 300);
    };

    if (tapArea) tapArea.addEventListener('click', handleTap);
    splashScreen.addEventListener('click', handleTap);
}

function showMainMenu() {
    const mainMenu = document.getElementById('main-menu');
    if (mainMenu) {
        mainMenu.classList.remove('hidden');
        setupMainMenu();
    }
}

function setupMainMenu() {
    const newGameBtn = document.getElementById('new-game-btn');
    const continueBtn = document.getElementById('continue-btn');
    const exitBtn = document.getElementById('exit-menu-btn');
    const settingsBtn = document.getElementById('settings-btn-main');
    const confirmNewGameBtn = document.getElementById('confirm-new-game-btn');
    const cancelNewGameBtn = document.getElementById('cancel-new-game-btn');
    const closeNewGameConfirmBtn = document.getElementById('close-new-game-confirm');

    if (newGameBtn) newGameBtn.addEventListener('click', handleNewGameClick);
    if (continueBtn) continueBtn.addEventListener('click', handleContinueClick);
    if (exitBtn) exitBtn.addEventListener('click', () => {
        const confirmed = confirm('Bạn có muốn thoát game không?');
        if (confirmed) {
            window.close();
        }
    });
    if (settingsBtn) settingsBtn.addEventListener('click', openSettingsPanel);
    if (confirmNewGameBtn) confirmNewGameBtn.addEventListener('click', () => {
        closeNewGameConfirm();
        startFromMenu('new');
    });
    if (cancelNewGameBtn) cancelNewGameBtn.addEventListener('click', closeNewGameConfirm);
    if (closeNewGameConfirmBtn) closeNewGameConfirmBtn.addEventListener('click', closeNewGameConfirm);

    updateMainMenuButtons();
    updateMainMenuStatus();
}

function updateMainMenuButtons() {
    const continueBtn = document.getElementById('continue-btn');
    if (!continueBtn) return;
    const hasSave = Boolean(localStorage.getItem('soloLevelingGameSave'));
    if (hasSave) {
        continueBtn.classList.remove('disabled');
        continueBtn.style.display = 'block';
    } else {
        continueBtn.classList.add('disabled');
        continueBtn.style.display = 'none';
    }
}

function updateMainMenuStatus() {
    const status = document.getElementById('main-menu-status');
    if (!status) return;
    const online = navigator.onLine;
    status.textContent = online ? 'Đã kết nối' : 'Ngoại tuyến';
}

function handleNewGameClick() {
    if (localStorage.getItem('soloLevelingGameSave')) {
        openNewGameConfirm();
    } else {
        startFromMenu('new');
    }
}

function handleContinueClick() {
    if (!localStorage.getItem('soloLevelingGameSave')) {
        return;
    }
    startFromMenu('continue');
}

function openNewGameConfirm() {
    const modal = document.getElementById('confirm-new-game-modal');
    const overlay = document.getElementById('modal-overlay');
    if (modal) modal.classList.remove('hidden');
    if (overlay) overlay.classList.remove('hidden');
}

function closeNewGameConfirm() {
    const modal = document.getElementById('confirm-new-game-modal');
    const overlay = document.getElementById('modal-overlay');
    if (modal) modal.classList.add('hidden');
    if (overlay) overlay.classList.add('hidden');
}

function openSettingsPanel() {
    alert('⚙️ Settings chưa có trong phiên bản này.');
}

function hideMainMenu() {
    const menu = document.getElementById('main-menu');
    if (menu) menu.classList.add('hidden');
}

function startFromMenu(mode) {
    const fade = document.getElementById('fade-screen');
    const menu = document.getElementById('main-menu');
    if (fade) fade.classList.remove('hidden');

    setTimeout(() => {
        if (mode === 'new') {
            resetGame();
            updateDisplay();
        }
        if (mode === 'continue') {
            const loaded = loadGame();
            if (!loaded) {
                if (fade) fade.classList.add('hidden');
                return;
            }
        }
        if (menu) menu.classList.add('hidden');
        if (fade) fade.classList.add('hidden');
    }, 750);
}

// Setup auto-save mechanism
function setupAutoSave() {
    // Auto-save every 30 seconds during gameplay
    setInterval(() => {
        // Only auto-save if not in splash screen or main menu
        const splashScreen = document.getElementById('splash-screen');
        const mainMenu = document.getElementById('main-menu');
        
        if (splashScreen && !splashScreen.classList.contains('hidden')) return;
        if (mainMenu && mainMenu.classList.contains('hidden')) {
            // Game is active, auto-save
            autoSave();
        }
    }, 30000); // 30 seconds
    
    // Also auto-save on important events
    const importantEvents = [
        'levelUp', 'battleVictory', 'itemObtained', 'skillUnlocked', 'shadowRecruited'
    ];
    
    // Save on page unload
    window.addEventListener('beforeunload', () => {
        autoSave();
    });
}
